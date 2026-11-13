import logging
import re
import unicodedata
from datetime import datetime, timezone
from typing import Optional

import httpx

from twitch import TWITCH_CLIENT_ID, _get_app_token

logger = logging.getLogger(__name__)

IGDB_URL = "https://api.igdb.com/v4"


async def _query(endpoint: str, body: str) -> list:
    """IGDB signs in with the same Twitch app as the live check; queries are written in its Apicalypse syntax."""
    token = await _get_app_token()
    if not token:
        raise RuntimeError("TWITCH_CLIENT_ID and TWITCH_CLIENT_SECRET are needed for IGDB.")
    async with httpx.AsyncClient(timeout=10) as client:
        resp = await client.post(
            f"{IGDB_URL}/{endpoint}",
            content=body,
            headers={"Client-ID": TWITCH_CLIENT_ID, "Authorization": f"Bearer {token}"},
        )
    resp.raise_for_status()
    return resp.json()


def _year(timestamp: Optional[int]) -> Optional[int]:
    return datetime.fromtimestamp(timestamp, timezone.utc).year if timestamp else None


def same_name(a: str, b: str) -> bool:
    """Titles that only differ by accents, punctuation or a trailing "Version" (Pokemon Pearl, Pokémon Pearl Version)."""
    def norm(s: str) -> str:
        s = unicodedata.normalize("NFKD", s).encode("ascii", "ignore").decode().lower()
        s = re.sub(r"[^a-z0-9]+", " ", s).strip()
        return re.sub(r"\s+version$", "", s)
    return norm(a) == norm(b)


async def search_games(q: str, limit: int = 12) -> list[dict]:
    """
    Games matching a title, without editions and bundles. Exact name matches come first, the most rated first, so the
    original outranks fan remakes and re-releases that share its name.
    """
    safe = q.replace("\\", "").replace('"', "").strip()
    if not safe:
        return []
    fields = "fields name,first_release_date,platforms.abbreviation,cover.image_id,total_rating_count; where version_parent = null; limit 50;"
    games = await _query("games", f'search "{safe}"; {fields}')
    # IGDB's search misses some long names outright ("Pokemon Legends: Z-A - Mega Dimension" finds nothing, while
    # "Legends: Z-A - Mega Dimension" finds it), so without an exact match it tries again without the first words
    words = safe.split()
    for start in range(1, min(4, len(words) - 1)):
        if any(same_name(g.get("name", ""), safe) for g in games):
            break
        seen = {g["id"] for g in games}
        games += [g for g in await _query("games", f'search "{" ".join(words[start:])}"; {fields}') if g["id"] not in seen]
    games.sort(key=lambda g: (not same_name(g.get("name", ""), safe), -(g.get("total_rating_count") or 0)))
    return [
        {
            "id": g["id"],
            "name": g.get("name", ""),
            "year": _year(g.get("first_release_date")),
            "platforms": [p.get("abbreviation") for p in g.get("platforms") or [] if p.get("abbreviation")],
            "cover": (g.get("cover") or {}).get("image_id", ""),
            "exact": same_name(g.get("name", ""), safe),
        }
        for g in games[:limit]
    ]


# the site's platform names as IGDB abbreviates them
IGDB_PLATFORMS = {
    "3DS": "3DS", "DS": "NDS", "Game Boy": "Game Boy", "Game Boy Advance": "GBA", "Game Boy Color": "GBC",
    "GameCube": "NGC", "N64": "N64", "PC": "PC", "Playstation": "PS1", "SNES": "SNES", "Switch": "Switch",
    "Switch 2": "Switch 2", "Wii": "Wii", "Wii U": "WiiU",
}


async def match_game(title: str, platform: str = "") -> Optional[dict]:
    """
    The IGDB game a review is about, or None. Takes an exact name match, preferring one on the review's platform (the
    GameCube or the Switch Thousand-Year Door), then the most rated. Failing that it drops words off the end, so DLC
    IGDB doesn't list lands on its base game.
    """
    on_platform = IGDB_PLATFORMS.get(platform, platform)
    words = title.split()
    for drop in range(0, min(4, len(words))):
        exact = [h for h in await search_games(" ".join(words[: len(words) - drop]), limit=50) if h["exact"]]
        if exact:
            return next((h for h in exact if on_platform in h["platforms"]), exact[0])
    return None


WIDE = 16 / 9


def _ratio(image: dict) -> float:
    return (image.get("width") or 0) / (image.get("height") or 1)


async def get_game_images(game_id: int) -> Optional[dict]:
    """
    A game's cover plus every artwork and screenshot, as IGDB image ids. Artworks come widest first, `hero` is the
    pick for the top of the review page (a wide artwork, else a screenshot, else whatever artwork there is), and
    `gallery` is two in-game shots to break up the review text.
    """
    games = await _query(
        "games",
        f"fields name,cover.image_id,artworks.image_id,artworks.width,artworks.height,screenshots.image_id; where id = {int(game_id)};",
    )
    if not games:
        return None
    g = games[0]
    artworks = sorted((a for a in g.get("artworks") or [] if a.get("image_id")), key=lambda a: abs(_ratio(a) - WIDE))
    screenshots = [s["image_id"] for s in g.get("screenshots") or [] if s.get("image_id")]
    wide = [a["image_id"] for a in artworks if _ratio(a) >= 1.5]
    hero = (wide or screenshots or [a["image_id"] for a in artworks] or [""])[0]
    return {
        "id": g["id"],
        "name": g.get("name", ""),
        "cover": (g.get("cover") or {}).get("image_id", ""),
        "artworks": [a["image_id"] for a in artworks],
        "screenshots": screenshots,
        "hero": hero,
        "gallery": [s for s in screenshots if s != hero][:2],
    }
