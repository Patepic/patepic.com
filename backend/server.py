from dotenv import load_dotenv
from pathlib import Path
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

import os
import re
import html
import json
import hashlib
import time
import logging
import uuid
import email.utils
from collections import defaultdict
from datetime import datetime, timedelta, timezone
from typing import List, Optional

import resend
from fastapi import FastAPI, APIRouter, HTTPException, Depends, Query, Response, Request
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, EmailStr, Field, ConfigDict

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    require_admin,
    is_admin,
)
from twitch import get_playing_game
from igdb import search_games, get_game_images
from og import render_share_image

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("patepic")

RESEND_API_KEY = os.environ.get("RESEND_API_KEY", "").strip()
ADMIN_EMAIL = os.environ.get("ADMIN_EMAIL", "").lower().strip()
ADMIN_PASSWORD = os.environ.get("ADMIN_PASSWORD", "")


def normalize_email_address(value: str, fallback: str) -> str:
    value = (value or "").strip()
    name, addr = email.utils.parseaddr(value)
    return addr or fallback

SENDER_EMAIL = normalize_email_address(os.environ.get("SENDER_EMAIL", "contact@patepic.com"), "contact@patepic.com")
CONTACT_RECIPIENT_EMAIL = normalize_email_address(os.environ.get("CONTACT_RECIPIENT_EMAIL", "contact@patepic.com"), "contact@patepic.com").lower()

if not RESEND_API_KEY or RESEND_API_KEY.startswith("re_placeholder"):
    logger.warning("RESEND_API_KEY is missing or placeholder; contact email will be disabled.")
resend.api_key = RESEND_API_KEY

mongo_url = os.environ["MONGO_URL"]
mongo_client = AsyncIOMotorClient(mongo_url)
db = mongo_client[os.environ["DB_NAME"]]

app = FastAPI(title="Patepic API")
api_router = APIRouter(prefix="/api")

DEFAULT_CORS_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://patepic.com",
    "https://www.patepic.com",
]


def get_cors_origins() -> list[str]:
    configured = os.environ.get("CORS_ORIGINS", "")
    origins = [origin.strip() for origin in configured.split(",") if origin.strip()]
    return sorted(set(DEFAULT_CORS_ORIGINS + origins))


class AwardIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    name: str = Field(..., min_length=1, max_length=100)
    explanation: str = Field("", max_length=2000)


class ReviewIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str = Field(..., min_length=1, max_length=200)
    platform: str = Field("", max_length=60)
    genre: List[str] = Field(default_factory=list)
    series: List[str] = Field(default_factory=list)
    rating: str = Field("", max_length=20)
    date: str = Field("", max_length=50)
    summary: str = Field("", max_length=400)
    body: str = Field("", max_length=20000)
    igdb_id: Optional[int] = None
    card_image: str = Field("", max_length=64)
    hero_image: str = Field("", max_length=64)
    gallery: List[str] = Field(default_factory=list, max_length=2)
    recommended: Optional[str] = None
    contentType: Optional[str] = None
    # how I got the game: bought, key, gift or subscription; a key or gift shows a disclosure on the review
    acquired: Optional[str] = None
    pros: List[str] = Field(default_factory=list)
    cons: List[str] = Field(default_factory=list)
    isFeatured: bool = False
    playTime: str = Field("", max_length=60)
    awards: List[AwardIn] = Field(default_factory=list)
    # an optional link to use instead of one made from the title; empty means follow the title
    customSlug: str = Field("", max_length=120)

class ReviewOut(ReviewIn):
    id: str
    slug: str
    created_at: str
    updated_at: str


class ReviewUpdate(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: Optional[str] = None
    platform: Optional[str] = None
    genre: Optional[List[str]] = None
    series: Optional[List[str]] = None
    rating: Optional[str] = None
    date: Optional[str] = None
    summary: Optional[str] = None
    body: Optional[str] = None
    igdb_id: Optional[int] = None
    card_image: Optional[str] = Field(None, max_length=64)
    hero_image: Optional[str] = Field(None, max_length=64)
    gallery: Optional[List[str]] = Field(None, max_length=2)
    recommended: Optional[str] = None
    contentType: Optional[str] = None
    acquired: Optional[str] = None
    pros: Optional[List[str]] = None
    cons: Optional[List[str]] = None
    isFeatured: Optional[bool] = None
    playTime: Optional[str] = None
    awards: Optional[List[AwardIn]] = None
    customSlug: Optional[str] = Field(None, max_length=120)

class LoginIn(BaseModel):
    email: EmailStr
    password: str


class ContactRequest(BaseModel):
    name: str = Field(..., min_length=1, max_length=120)
    email: EmailStr
    subject: str = Field(..., min_length=1, max_length=200)
    message: str = Field(..., min_length=1, max_length=300)


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


FIRST_AWARD_YEAR = 2026
CHARCOAL_BROWN = "#504440"
WHITE = "#FFF8EB"
STRAW = "#FBDDA6"
TWITCH_HANDLE = os.environ.get("TWITCH_HANDLE", "Patepic")


def extract_review_year(date_str: Optional[str]) -> Optional[int]:
    if not date_str:
        return None
    match = re.search(r"(\d{4})", date_str)
    return int(match.group(1)) if match else None


def normalize_awards(awards: Optional[list]) -> list:
    cleaned = []
    for award in awards or []:
        if isinstance(award, str):
            name = award.strip()
            explanation = ""
        elif isinstance(award, dict):
            name = (award.get("name") or "").strip()
            explanation = (award.get("explanation") or "").strip()
        else:
            name = (getattr(award, "name", None) or "").strip()
            explanation = (getattr(award, "explanation", None) or "").strip()
        if name:
            cleaned.append({"name": name, "explanation": explanation})
    return cleaned


def validate_awards(date_str: Optional[str], awards: Optional[list]) -> None:
    if not awards:
        return
    year = extract_review_year(date_str)
    if year is None or year < FIRST_AWARD_YEAR:
        raise HTTPException(
            status_code=400,
            detail=f"Game Awards are only available for reviews dated {FIRST_AWARD_YEAR} or later.",
        )


# Same list and order as src/lib/awards.js, so award names can't drift between the site and the API.
AWARD_NAMES = [
    "Game of the Year", "Best Gameplay", "Best Level Design", "Best World Design", "Best Boss Fights",
    "Best Narrative", "Best Characters", "Best Ending", "Best Art Direction", "Best Soundtrack",
    "Best Replayability", "Best Aged Classic", "Hidden Gem", "Biggest Disappointment", "Biggest Surprise",
]


async def check_award_clashes(date_str: Optional[str], awards: list, exclude_slug: Optional[str] = None) -> None:
    """Each award goes to one game per year, and only names from AWARD_NAMES are allowed."""
    names = [a["name"] for a in awards]
    unknown = [n for n in names if n not in AWARD_NAMES]
    if unknown:
        raise HTTPException(status_code=400, detail=f"Unknown award: {unknown[0]}.")
    if len(set(names)) != len(names):
        raise HTTPException(status_code=400, detail="The same award can't be given twice to one review.")
    year = extract_review_year(date_str)
    if not names or year is None:
        return
    query = {"awards.name": {"$in": names}}
    if exclude_slug:
        query["slug"] = {"$ne": exclude_slug}
    async for other in db.reviews.find(query, {"_id": 0, "title": 1, "date": 1, "awards": 1}):
        if extract_review_year(other.get("date")) != year:
            continue
        for award in other.get("awards") or []:
            if award.get("name") in names:
                raise HTTPException(status_code=400, detail=f"“{award['name']}” already went to {other.get('title')} in {year}.")


def slugify(value: str) -> str:
    value = re.sub(r"[^\w\s-]", "", value.lower()).strip()
    value = re.sub(r"[\s_-]+", "-", value)
    return value or uuid.uuid4().hex[:8]


def clean_custom_slug(value: Optional[str]) -> str:
    """A typed link tidied into slug form, or empty when nothing usable was typed. A pasted full link keeps its last part."""
    value = (value or "").strip().rstrip("/").split("/")[-1]
    value = re.sub(r"[^\w\s-]", "", value.lower()).strip()
    return re.sub(r"[\s_-]+", "-", value).strip("-")


def serialize_review(doc: dict) -> dict:
    doc.pop("_id", None)
    return doc


async def unique_slug(base: str, exclude_slug: Optional[str] = None) -> str:
    """A free slug, avoiding ones other reviews had before a rename too, so their old links keep working."""
    candidate = base
    suffix = 2
    while True:
        existing = await db.reviews.find_one({"$or": [{"slug": candidate}, {"old_slugs": candidate}]}, {"_id": 0, "slug": 1})
        if not existing or existing["slug"] == exclude_slug:
            return candidate
        candidate = f"{base}-{suffix}"
        suffix += 1


async def find_review(slug: str) -> Optional[dict]:
    """A review by its slug, or by a slug it had before it was renamed."""
    return await db.reviews.find_one({"slug": slug}, {"_id": 0}) or await db.reviews.find_one({"old_slugs": slug}, {"_id": 0})


async def clear_other_featured(slug: str) -> None:
    await db.reviews.update_many(
        {"slug": {"$ne": slug}, "isFeatured": True},
        {"$set": {"isFeatured": False, "updated_at": now_iso()}},
    )


@api_router.get("/")
async def root():
    return {"message": "Patepic API up"}


@api_router.get("/health")
async def health():
    try:
        await db.command("ping")
        db_ok = True
    except Exception:
        db_ok = False
    return {
        "status": "ok",
        "db": db_ok,
        "resend_configured": bool(RESEND_API_KEY) and not RESEND_API_KEY.startswith("re_placeholder"),
    }


def client_ip(request: Request) -> str:
    """
    The visitor's address. Behind Cloudflare and Render every request comes from a proxy, so the address they pass on
    is used; without it, everyone would share one limit and a few bad logins would lock out the admin too.
    """
    forwarded = request.headers.get("cf-connecting-ip") or request.headers.get("x-forwarded-for", "").split(",")[0]
    return forwarded.strip() or (request.client.host if request.client else "unknown")


class RateLimit:
    """At most `limit` hits per `window` seconds for each key, kept in memory."""

    def __init__(self, limit: int, window: int, message: str):
        self.limit, self.window, self.message = limit, window, message
        self.hits: dict[str, list[float]] = defaultdict(list)

    def check(self, key: str) -> None:
        now = time.time()
        hits = [t for t in self.hits.pop(key, []) if now - t < self.window]
        if len(hits) >= self.limit:
            self.hits[key] = hits
            raise HTTPException(status_code=429, detail=self.message)
        hits.append(now)
        # keys only live while they have recent hits, so made-up addresses can't fill memory
        self.hits[key] = hits
        for old in [k for k, v in self.hits.items() if not v or now - v[-1] >= self.window]:
            del self.hits[old]


# a few messages per visitor an hour, and a ceiling for the whole site a day so a bot can't drain the email quota
contact_per_visitor = RateLimit(3, 3600, "You've sent a few messages already. Try again in an hour.")
contact_per_day = RateLimit(30, 86400, "The contact form is busy right now. Try again tomorrow, or email me directly.")


@api_router.post("/contact")
async def send_contact(request: Request, req: ContactRequest):
    contact_per_visitor.check(client_ip(request))
    contact_per_day.check("all")
    safe_name = html.escape(req.name)
    safe_email = html.escape(req.email)
    safe_subject = html.escape(req.subject)
    safe_message = html.escape(req.message)
    email_html = f"""
    <div style="font-family: Arial, sans-serif; max-width:600px; margin:0 auto; background:{WHITE}; color:{CHARCOAL_BROWN}; padding:24px; border-radius:12px;">
      <h2 style="color:{CHARCOAL_BROWN}; margin-top:0;">New Patepic Contact Submission</h2>
      <table style="width:100%; border-collapse:collapse;">
        <tr><td style="padding:8px 0; color:{CHARCOAL_BROWN}; opacity:0.7;">Name</td><td style="padding:8px 0;">{safe_name}</td></tr>
        <tr><td style="padding:8px 0; color:{CHARCOAL_BROWN}; opacity:0.7;">Email</td><td style="padding:8px 0;">{safe_email}</td></tr>
        <tr><td style="padding:8px 0; color:{CHARCOAL_BROWN}; opacity:0.7;">Subject</td><td style="padding:8px 0;">{safe_subject}</td></tr>
      </table>
      <hr style="border:none; border-top:1px solid {STRAW}; margin:16px 0;" />
      <p style="white-space:pre-wrap; line-height:1.6;">{safe_message}</p>
    </div>
    """
    if not SENDER_EMAIL:
        raise HTTPException(status_code=500, detail="Sender email is not configured.")
    if not CONTACT_RECIPIENT_EMAIL:
        raise HTTPException(status_code=500, detail="Contact recipient email is not configured.")

    logger.info("Sending contact email from %s to %s", SENDER_EMAIL, CONTACT_RECIPIENT_EMAIL)
    params = {
        "from": SENDER_EMAIL,
        "to": [CONTACT_RECIPIENT_EMAIL],
        "reply_to": req.email,
        "subject": f"{req.subject}",
        "html": email_html,
        "text": f"Name: {req.name}\nEmail: {req.email}\nSubject: {req.subject}\n\n{req.message}",
    }
    try:
        result = await resend.Emails.send_async(params)
        return {"status": "success", "email_id": result.get("id")}
    except Exception as e:
        logger.error(f"Resend send failed: {e}")
        raise HTTPException(status_code=500, detail="Failed to send email")


def hide_unreleased_awards(doc: dict) -> dict:
    """A review without its awards while its year's awards aren't out yet; the admin still gets them, to edit."""
    year = extract_review_year(doc.get("date"))
    if doc.get("awards") and year and datetime.now(timezone.utc) < awards_release(year):
        return {**doc, "awards": []}
    return doc


@api_router.get("/reviews")
async def list_reviews(response: Response, admin: bool = Depends(is_admin)):
    # checked on every load, so a save in the admin shows straight away; visitors on patepic.com get the worker's saved copy
    response.headers["Cache-Control"] = "no-cache"
    reviews = await db.reviews.find({}, {"_id": 0}).sort("created_at", -1).to_list(length=None)
    return reviews if admin else [hide_unreleased_awards(r) for r in reviews]


@api_router.get("/reviews/{slug}")
async def get_review(slug: str, response: Response, admin: bool = Depends(is_admin)):
    doc = await find_review(slug)
    if not doc:
        raise HTTPException(status_code=404, detail="Review not found")
    response.headers["Cache-Control"] = "no-cache"
    return doc if admin else hide_unreleased_awards(doc)


HIGHLIGHT_KEYS = ("moments", "changed", "surprises", "disappointments", "nextYear")


def awards_release(year: int) -> datetime:
    """10am EST (15:00 UTC) on the second Saturday of December: when the year's awards and its writing go public.
    The same rule as awardsReleaseDate in src/lib/year.js."""
    first = datetime(year, 12, 1, 15, tzinfo=timezone.utc)
    return first + timedelta(days=(5 - first.weekday()) % 7 + 7)


def check_year_in_gaming_year(year: int) -> None:
    current = datetime.now(timezone.utc).year
    if year < FIRST_AWARD_YEAR or year > current:
        raise HTTPException(status_code=404, detail=f"Year in Gaming covers {FIRST_AWARD_YEAR} to {current}.")


def year_in_gaming_view(doc: Optional[dict]) -> dict:
    doc = doc or {}
    highlights = doc.get("highlights") or {}
    return {
        "highlights": {key: highlights.get(key, "") for key in HIGHLIGHT_KEYS},
        "goals": doc.get("goals") or [],
    }


@api_router.get("/year-in-gaming/{year}")
async def get_year_in_gaming(year: int, response: Response):
    check_year_in_gaming_year(year)
    response.headers["Cache-Control"] = "no-cache"
    # the year's highlights and next year's goals stay private until its awards come out (the admin sees them all);
    # last year's goals went public with last year's awards, so the check-in and Home's goals card always get them
    out = datetime.now(timezone.utc) >= awards_release(year)
    this_year = await db.year_in_gaming.find_one({"_id": year}) if out else None
    last_year = await db.year_in_gaming.find_one({"_id": year - 1}) if year > FIRST_AWARD_YEAR else None
    return {"year": year, **year_in_gaming_view(this_year), "previousGoals": year_in_gaming_view(last_year)["goals"]}


class GoalStepIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(..., min_length=1, max_length=64)
    text: str = Field("", max_length=300)
    done: bool = False


class GoalIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    id: str = Field(..., min_length=1, max_length=64)
    text: str = Field("", max_length=500)
    # list: named steps to tick; count: a number toward a target, each optionally named; once: a single yes or no
    kind: str = "list"
    steps: List[GoalStepIn] = Field(default_factory=list, max_length=30)
    target: int = Field(1, ge=1, le=100)
    count: int = Field(0, ge=0, le=100)
    names: List[str] = Field(default_factory=list, max_length=100)
    done: bool = False
    # an optional stretch for after the main goal: a higher target for a count, or one extra to tick off
    stretch: str = Field("", max_length=300)
    stretchTarget: int = Field(0, ge=0, le=100)
    stretchDone: bool = False
    note: str = Field("", max_length=4000)


class YearInGamingIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    highlights: dict = Field(default_factory=dict)
    goals: List[GoalIn] = Field(default_factory=list)


@api_router.get("/admin/year-in-gaming/{year}")
async def admin_get_year_in_gaming(year: int, admin=Depends(require_admin)):
    check_year_in_gaming_year(year)
    return {"year": year, **year_in_gaming_view(await db.year_in_gaming.find_one({"_id": year}))}


@api_router.put("/admin/year-in-gaming/{year}")
async def admin_save_year_in_gaming(year: int, payload: YearInGamingIn, admin=Depends(require_admin)):
    check_year_in_gaming_year(year)
    highlights = {key: str(payload.highlights.get(key) or "")[:8000] for key in HIGHLIGHT_KEYS}

    # the goals written on this year's page are for next year: their steps, ticks and notes are all kept here
    goals = [
        {
            "id": g.id,
            "text": g.text.strip(),
            "kind": g.kind if g.kind in ("list", "count", "once") else "list",
            "steps": [{"id": s.id, "text": s.text.strip(), "done": s.done} for s in g.steps if s.text.strip()],
            "target": g.target,
            "count": min(g.count, max(g.target, g.stretchTarget)),
            "names": [n.strip()[:200] for n in g.names[: min(g.count, max(g.target, g.stretchTarget))]],
            "done": g.done,
            "stretch": g.stretch.strip(),
            "stretchTarget": g.stretchTarget if g.stretchTarget > g.target else 0,
            "stretchDone": g.stretchDone,
            "note": g.note.strip(),
        }
        for g in payload.goals if g.text.strip()
    ]
    await db.year_in_gaming.update_one(
        {"_id": year},
        {"$set": {"highlights": highlights, "goals": goals, "updated_at": now_iso()}},
        upsert=True,
    )

    return await admin_get_year_in_gaming(year, admin)


class PlayingIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    title: str = Field(..., min_length=1, max_length=200)
    igdb_id: Optional[int] = None
    cover: str = Field("", max_length=64)
    note: str = Field("", max_length=200)


class StreamDayIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    # 0 is Monday; the time is Eastern, as "HH:MM"
    day: int = Field(..., ge=0, le=6)
    time: str = Field(..., pattern=r"^([01]\d|2[0-3]):[0-5]\d$")


class HomeIn(BaseModel):
    model_config = ConfigDict(extra="ignore")

    playing: Optional[PlayingIn] = None
    schedule: List[StreamDayIn] = Field(default_factory=list, max_length=7)


def home_view(doc: Optional[dict]) -> dict:
    doc = doc or {}
    return {"playing": doc.get("playing"), "schedule": doc.get("schedule") or []}


# what I'm playing now and my stream days, shown on Home; the site hides the game once a review of it is up
@api_router.get("/home")
async def get_home(response: Response):
    response.headers["Cache-Control"] = "no-cache"
    return home_view(await db.site.find_one({"_id": "home"}))


@api_router.get("/admin/home")
async def admin_get_home(admin=Depends(require_admin)):
    return home_view(await db.site.find_one({"_id": "home"}))


@api_router.put("/admin/home")
async def admin_save_home(payload: HomeIn, admin=Depends(require_admin)):
    playing = None
    if payload.playing and payload.playing.title.strip():
        playing = {**payload.playing.model_dump(), "title": payload.playing.title.strip(), "note": payload.playing.note.strip()}
    # one stream a day, Monday first
    schedule = sorted({s.day: {"day": s.day, "time": s.time} for s in payload.schedule}.values(), key=lambda s: s["day"])
    await db.site.update_one(
        {"_id": "home"},
        {"$set": {"playing": playing, "schedule": schedule, "updated_at": now_iso()}},
        upsert=True,
    )
    return await admin_get_home(admin)


@api_router.get("/og/{slug}.png")
async def share_image(slug: str):
    doc = await find_review(slug)
    if not doc:
        raise HTTPException(status_code=404, detail="Review not found")
    png = await render_share_image(doc)
    return Response(content=png, media_type="image/png", headers={"Cache-Control": "public, max-age=3600"})


@api_router.get("/now-playing")
async def now_playing(request: Request):
    game = await get_playing_game(TWITCH_HANDLE)
    data = {**game, "note": "Live on Twitch now"} if game else None
    body = json.dumps(data, separators=(",", ":"), sort_keys=True)
    etag = '"' + hashlib.sha1(body.encode()).hexdigest() + '"'
    headers = {"Cache-Control": "no-cache", "ETag": etag}
    if request.headers.get("if-none-match") == etag:
        return Response(status_code=304, headers=headers)
    return Response(content=body, media_type="application/json", headers=headers)


login_attempts = RateLimit(5, 900, "Too many login attempts. Try again later.")
# the address a visitor sends can be faked, so there's also a ceiling for everyone together
login_attempts_all = RateLimit(30, 900, "Too many login attempts. Try again later.")


@api_router.post("/auth/login")
async def login(request: Request, payload: LoginIn):
    login_attempts.check(client_ip(request))
    login_attempts_all.check("all")
    email = payload.email.lower().strip()
    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user.get("password_hash", "")):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    token = create_access_token(user_id=user["id"], email=user["email"])
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": {"id": user["id"], "email": user["email"], "role": user.get("role", "admin")},
    }


@api_router.get("/auth/me")
async def me(admin=Depends(require_admin)):
    return {"id": admin.get("sub"), "email": admin.get("email"), "role": "admin"}


# 503, not 502: Cloudflare in front of the API swaps a 502 for its own page without CORS headers, hiding the reason
@api_router.get("/admin/igdb/search")
async def admin_igdb_search(q: str = Query(..., min_length=1, max_length=100), admin=Depends(require_admin)):
    try:
        return await search_games(q)
    except Exception as e:
        logger.error(f"IGDB search failed: {e}")
        raise HTTPException(status_code=503, detail=f"IGDB search failed: {e}")


@api_router.get("/admin/igdb/games/{game_id}")
async def admin_igdb_game(game_id: int, admin=Depends(require_admin)):
    try:
        game = await get_game_images(game_id)
    except Exception as e:
        logger.error(f"IGDB lookup failed: {e}")
        raise HTTPException(status_code=503, detail=f"IGDB lookup failed: {e}")
    if not game:
        raise HTTPException(status_code=404, detail="Game not found on IGDB")
    return game


@api_router.post("/admin/reviews")
async def create_review(payload: ReviewIn, admin=Depends(require_admin)):
    validate_awards(payload.date, payload.awards)
    awards = normalize_awards(payload.awards)
    await check_award_clashes(payload.date, awards)
    custom = clean_custom_slug(payload.customSlug)
    slug = await unique_slug(custom or slugify(payload.title))
    doc = payload.model_dump()
    doc["customSlug"] = custom
    doc["awards"] = awards
    doc.update(
        {
            "id": str(uuid.uuid4()),
            "slug": slug,
            "created_at": now_iso(),
            "updated_at": now_iso(),
        }
    )
    await db.reviews.insert_one(doc)
    if doc.get("isFeatured"):
        await clear_other_featured(slug)
    return serialize_review(doc)


@api_router.put("/admin/reviews/{slug}")
async def update_review(slug: str, payload: ReviewUpdate, admin=Depends(require_admin)):
    existing = await db.reviews.find_one({"slug": slug})
    if not existing:
        raise HTTPException(status_code=404, detail="Review not found")

    updates = payload.model_dump(exclude_unset=True)

    date = updates.get("date", existing.get("date"))
    awards = updates.get("awards", existing.get("awards") or [])
    validate_awards(date, awards)
    awards = normalize_awards(awards)
    await check_award_clashes(date, awards, exclude_slug=slug)
    if "awards" in updates:
        updates["awards"] = awards

    new_slug = slug

    # a link set by hand wins over the title; clearing it hands the link back to the title
    custom = existing.get("customSlug") or ""
    custom_changed = False
    if "customSlug" in updates:
        typed = clean_custom_slug(updates["customSlug"])
        custom_changed = typed != custom
        custom = updates["customSlug"] = typed
    title = updates.get("title", existing.get("title"))
    title_changed = "title" in updates and updates["title"] != existing.get("title")
    if custom_changed or (title_changed and not custom):
        new_slug = await unique_slug(custom or slugify(title), exclude_slug=slug)

    updates["slug"] = new_slug
    updates["updated_at"] = now_iso()

    change = {"$set": updates}
    # a renamed review remembers its old slug, so links to it still find it
    if new_slug != slug:
        change["$addToSet"] = {"old_slugs": slug}
    await db.reviews.update_one({"slug": slug}, change)
    if new_slug != slug:
        await db.reviews.update_one({"slug": new_slug}, {"$pull": {"old_slugs": new_slug}})
    # only one Favorite: ticking it on an edit takes it off the old one, as creating a review does
    if updates.get("isFeatured"):
        await clear_other_featured(new_slug)

    return await db.reviews.find_one({"slug": new_slug}, {"_id": 0})


@api_router.delete("/admin/reviews/{slug}")
async def delete_review(slug: str, admin=Depends(require_admin)):
    existing = await db.reviews.find_one({"slug": slug})
    if not existing:
        raise HTTPException(status_code=404, detail="Review not found")
    await db.reviews.delete_one({"slug": slug})
    return {"deleted": True, "slug": slug}


app.include_router(api_router)
app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=get_cors_origins(),
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    try:
        await db.users.create_index("email", unique=True)
        await db.reviews.create_index("slug", unique=True)
        await db.reviews.create_index("old_slugs")
    except Exception as e:
        logger.warning(f"Index creation: {e}")

    if not ADMIN_EMAIL or not ADMIN_PASSWORD:
        logger.warning("ADMIN_EMAIL or ADMIN_PASSWORD not set, so admin seeding was skipped.")
        return

    existing = await db.users.find_one({"email": ADMIN_EMAIL})
    if existing is None:
        await db.users.insert_one(
            {
                "id": str(uuid.uuid4()),
                "email": ADMIN_EMAIL,
                "password_hash": hash_password(ADMIN_PASSWORD),
                "role": "admin",
                "created_at": now_iso(),
            }
        )
        logger.info(f"Seeded admin user: {ADMIN_EMAIL}")
    elif not verify_password(ADMIN_PASSWORD, existing.get("password_hash", "")):
        await db.users.update_one(
            {"email": ADMIN_EMAIL},
            {"$set": {"password_hash": hash_password(ADMIN_PASSWORD)}},
        )
        logger.info("Admin password updated from .env")


@app.on_event("shutdown")
async def shutdown():
    mongo_client.close()
