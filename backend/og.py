import asyncio
import io
import math
import time
import logging
from pathlib import Path
from typing import Optional

import httpx
from PIL import Image, ImageDraw, ImageFilter, ImageFont, ImageOps

logger = logging.getLogger(__name__)

WIDTH, HEIGHT = 1200, 630
FONT_DIR = Path(__file__).parent.parent / "public" / "fonts"
FONT_URL = "https://patepic.com/fonts"

# the site's palette, from src/index.css
WARM_WHITE = (255, 248, 235)
MINT = (145, 220, 194)
FOREST = (32, 59, 53)
TIER_INK = (23, 28, 26)
RAINBOW = [(255, 194, 212), (255, 227, 163), (196, 242, 210), (179, 220, 255), (220, 196, 255), (255, 194, 212)]

# each tier's element colours, from src/lib/tier.js and src/lib/elements.jsx: [main, dark, light]
TIER_CARD = {
    "★": ((232, 48, 95), (138, 16, 51), (255, 224, 233)),
    "S+": ((191, 228, 244), (63, 127, 171), (255, 255, 255)),
    "S": ((61, 151, 234), (20, 70, 143), (220, 237, 253)),
    "A": ((245, 154, 185), (194, 69, 122), (255, 240, 245)),
    "B": ((98, 194, 79), (34, 111, 39), (228, 245, 217)),
    "C": ((246, 194, 28), (192, 122, 0), (255, 244, 198)),
    "D": ((245, 131, 46), (196, 38, 30), (253, 224, 207)),
    "F": ((184, 71, 224), (67, 32, 143), (243, 228, 255)),
}

TIER_LABEL = {
    "★": "Favorite",
    "S+": "Masterpiece",
    "S": "Elite",
    "A": "Excellent",
    "B": "Great",
    "C": "Above Average",
    "D": "Below Average",
    "F": "Avoid",
}

NO_FLAWS = "Hard to point to any real flaws"

_cache: dict[str, tuple[str, bytes]] = {}
_CACHE_LIMIT = 200


def get_tier(review: dict) -> str:
    if review.get("isFeatured"):
        return "★"
    try:
        score = float(review.get("rating") or "nan")
    except ValueError:
        score = float("nan")
    cons = review.get("cons") if isinstance(review.get("cons"), list) else None
    flaws = len(cons) if cons is not None else 0
    no_flaws = cons is not None and NO_FLAWS in cons
    if score <= 3 or review.get("recommended") == "no":
        return "F"
    if score <= 5:
        return "D"
    if score <= 6:
        return "C"
    if score == 7:
        return "B" if flaws <= 2 else "C"
    if score == 8:
        return "A" if flaws <= 2 else "B"
    if score == 9:
        if no_flaws:
            return "S+"
        return "S" if flaws <= 2 else "A"
    if score == 10:
        return "S+" if no_flaws else "S"
    return "C"


FONT_FILES = {
    "heading": "BarlowCondensed-800.woff2",
    "wordmark": "RubikDirt-caps.woff2",
}
_font_bytes: dict[str, bytes] = {}
_font_failed_at: dict[str, float] = {}


def _load_font_bytes(name: str) -> Optional[bytes]:
    if name in _font_bytes:
        return _font_bytes[name]
    if time.time() - _font_failed_at.get(name, 0) < 600:
        return None
    file = FONT_FILES[name]
    local = FONT_DIR / file
    try:
        if local.exists():
            data = local.read_bytes()
        else:
            res = httpx.get(f"{FONT_URL}/{file}", timeout=10)
            res.raise_for_status()
            data = res.content
        ImageFont.truetype(io.BytesIO(data), 12)
    except Exception as e:
        logger.warning("Share image: font %s unavailable: %s", file, e)
        _font_failed_at[name] = time.time()
        return None
    _font_bytes[name] = data
    return data


def _font(name: str, size: float) -> ImageFont.FreeTypeFont:
    data = _load_font_bytes(name)
    if data is None:
        return ImageFont.load_default(round(size))
    return ImageFont.truetype(io.BytesIO(data), max(1, round(size)))


def _mix(a: tuple, b: tuple, t: float) -> tuple:
    """`t` of a mixed into b."""
    return tuple(round(a[i] * t + b[i] * (1 - t)) for i in range(3))


def _wrap(draw: ImageDraw.ImageDraw, text: str, font, width: float, max_lines: int) -> list[str]:
    words = text.split()
    lines: list[str] = []
    line = ""
    for word in words:
        candidate = f"{line} {word}".strip()
        if draw.textlength(candidate, font=font) <= width:
            line = candidate
            continue
        if line:
            lines.append(line)
        line = word
        if len(lines) == max_lines:
            break
    if line and len(lines) < max_lines:
        lines.append(line)
    if len(lines) == max_lines and " ".join(lines) != " ".join(words):
        last = lines[-1]
        while last and draw.textlength(last + "...", font=font) > width:
            last = last[:-1]
        lines[-1] = last.rstrip() + "..."
    return lines


def _cover_url(review: dict) -> Optional[str]:
    """The box art, else the review page's wide art; the same choice as the album sleeves on the site."""
    if review.get("card_image"):
        return f"https://images.igdb.com/igdb/image/upload/t_cover_big_2x/{review['card_image']}.jpg"
    if review.get("hero_image"):
        return f"https://images.igdb.com/igdb/image/upload/t_720p/{review['hero_image']}.jpg"
    return None


async def _fetch_cover(review: dict) -> Optional[Image.Image]:
    url = _cover_url(review)
    if not url:
        return None
    try:
        async with httpx.AsyncClient(timeout=8, follow_redirects=True) as client:
            res = await client.get(url)
            res.raise_for_status()
        return Image.open(io.BytesIO(res.content)).convert("RGB")
    except Exception as e:
        logger.warning("Share image: cover fetch failed for %s: %s", url, e)
        return None


# ---------- the share image: the review as an album, like the album sleeves on the site ----------

# the dark of the site's bands (forest pushed most of the way to black)
BAND = _mix(FOREST, (0, 0, 0), 0.45)
# each finish's record: the two groove colours, as on the album sleeves (src/styles/site.css)
RECORD = {
    "black": ((11, 15, 14), (29, 37, 35)),
    "copper": ((122, 61, 31), (217, 138, 91)),
    "gold": ((184, 134, 11), (241, 207, 106)),
    "platinum": ((169, 178, 188), (242, 244, 247)),
}


def _finish(review: dict, tier: str) -> str:
    """The record's finish, the same rule as the album sleeves in src/components/ReviewCard.jsx."""
    try:
        score = float(review.get("rating") or "nan")
    except ValueError:
        score = float("nan")
    if tier == "★":
        return "holo"
    if tier == "S+":
        return "platinum"
    if tier == "S" or score >= 9:
        return "gold"
    return "copper" if tier == "A" else "black"


def _record(size: int, finish: str, label: tuple, tier: str) -> Image.Image:
    """A vinyl record: grooves in the finish's colours, the tier on a label in its element colour."""
    k = 2  # drawn at twice the size, then scaled down so the circles come out smooth
    n = size * k
    disc = Image.new("RGBA", (n, n), (0, 0, 0, 0))
    d = ImageDraw.Draw(disc)
    if finish == "holo":
        # a picture disc: the rainbow around the record, with faint light grooves over it
        for i in range(180):
            t = i / 180 * (len(RAINBOW) - 1)
            j = min(int(t), len(RAINBOW) - 2)
            d.pieslice((0, 0, n - 1, n - 1), i * 2 - 90, i * 2 - 87, fill=_mix(RAINBOW[j + 1], RAINBOW[j], t - j))
        for r in range(n // 2, n // 7, -6 * k):
            d.ellipse((n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r), outline=(255, 255, 255, 70), width=k)
    else:
        dark, light = RECORD[finish]
        for i, r in enumerate(range(n // 2, n // 7, -4 * k)):
            d.ellipse((n / 2 - r, n / 2 - r, n / 2 + r, n / 2 + r), fill=dark if i % 2 == 0 else light)
    lr = n * 0.19
    d.ellipse((n / 2 - lr - 3 * k, n / 2 - lr - 3 * k, n / 2 + lr + 3 * k, n / 2 + lr + 3 * k), fill=(0, 0, 0, 110))
    d.ellipse((n / 2 - lr, n / 2 - lr, n / 2 + lr, n / 2 + lr), fill=label)
    if tier == "★":
        # the heading font has no star, so the favorite's is drawn
        r = lr * 0.55
        d.polygon([(n / 2 + (r if i % 2 == 0 else r * 0.45) * math.cos(-math.pi / 2 + i * math.pi / 5),
                    n / 2 + (r if i % 2 == 0 else r * 0.45) * math.sin(-math.pi / 2 + i * math.pi / 5)) for i in range(10)], fill=TIER_INK)
    else:
        d.text((n / 2, n / 2), tier, font=_font("heading", (lr * 0.95) if len(tier) == 1 else lr * 0.75), fill=TIER_INK, anchor="mm")
    return disc.resize((size, size), Image.LANCZOS)


def _render(review: dict, cover: Optional[Image.Image]) -> bytes:
    tier = get_tier(review)
    finish = _finish(review, tier)
    accent = TIER_CARD[tier][0]

    img = Image.new("RGB", (WIDTH, HEIGHT), BAND)
    draw = ImageDraw.Draw(img, "RGBA")
    # the site's fishnet: two sets of faint mint diagonals
    for x in range(-HEIGHT, WIDTH + HEIGHT, 22):
        draw.line((x, 0, x + HEIGHT, HEIGHT), fill=(*MINT, 22), width=1)
        draw.line((x, HEIGHT, x + HEIGHT, 0), fill=(*MINT, 22), width=1)


    # the album: the cover at 3:4, the record sliding out from behind it
    cover_h = 380
    cover_w = cover_h * 3 // 4
    cx0, cy0 = 80, (HEIGHT - cover_h) // 2
    disc = _record(cover_h, finish, accent, tier)
    img.paste(disc, (cx0 + round(cover_w * 0.67), cy0), disc)
    shade = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ImageDraw.Draw(shade).rectangle((cx0 + 8, cy0 + 4, cx0 + cover_w + 14, cy0 + cover_h + 4), fill=(0, 0, 0, 150))
    shade = shade.filter(ImageFilter.GaussianBlur(10))
    img.paste(shade, (0, 0), shade)
    art = ImageOps.fit(cover, (cover_w, cover_h), Image.LANCZOS) if cover is not None else Image.new("RGB", (cover_w, cover_h), accent)
    img.paste(art, (cx0, cy0))
    draw = ImageDraw.Draw(img, "RGBA")

    tx = cx0 + round(cover_w * 0.67) + cover_h + 44
    tw = WIDTH - tx - 56
    draw.text((tx, 96), "PATEPIC REVIEW", font=_font("heading", 28), fill=MINT)

    # the title like a band name, in the site's distressed capitals, shrinking to fit three lines
    title = (review.get("title") or "").upper()
    size = 58
    lines = _wrap(draw, title, _font("wordmark", size), tw, 3)
    while size > 30 and (" ".join(lines) != title or max(draw.textlength(line, font=_font("wordmark", size)) for line in lines) > tw):
        size -= 4
        lines = _wrap(draw, title, _font("wordmark", size), tw, 3)
    ty = 140
    for line in lines:
        draw.text((tx, ty), line, font=_font("wordmark", size), fill=WARM_WHITE)
        ty += round(size * 1.08)

    # the score and the verdict, the way the sleeve's tracklist ends
    ty += 16
    if review.get("rating"):
        draw.text((tx, ty), str(review.get("rating")), font=_font("heading", 110), fill=accent)
        score_w = draw.textlength(str(review.get("rating")), font=_font("heading", 110))
    else:
        score_w = 0
    verdict = "FAVORITE" if tier == "★" else f"{tier} • {TIER_LABEL[tier].upper()}"
    vx = tx + score_w + (24 if score_w else 0)
    draw.text((vx, ty + 34), verdict, font=_font("heading", 34), fill=accent)
    genres = review.get("genre") or []
    if isinstance(genres, str):
        genres = [genres]
    facts = " · ".join(x for x in [review.get("platform") or "", ", ".join(g for g in genres[:2] if g)] if x).upper()
    if facts:
        draw.text((vx, ty + 76), facts, font=_font("heading", 24), fill=(*WARM_WHITE, 190))

    draw.text((tx, HEIGHT - 52), "PATEPIC.COM", font=_font("heading", 28), fill=MINT, anchor="ls")

    out = io.BytesIO()
    img.save(out, "PNG", optimize=True)
    return out.getvalue()


async def render_share_image(review: dict) -> bytes:
    slug = review.get("slug") or ""
    version = review.get("updated_at") or ""
    hit = _cache.get(slug)
    if hit and hit[0] == version:
        return hit[1]
    cover = await _fetch_cover(review)
    png = await asyncio.to_thread(_render, review, cover)
    if len(_cache) >= _CACHE_LIMIT:
        _cache.pop(next(iter(_cache)))
    _cache[slug] = (version, png)
    return png
