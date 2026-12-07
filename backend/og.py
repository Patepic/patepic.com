import asyncio
import io
import math
import re
import time
import logging
from datetime import datetime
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
MINT_PALE = (228, 255, 244)
JADE = (50, 107, 96)
FOREST = (32, 59, 53)
SAGE = (95, 117, 109)
TIER_INK = (23, 28, 26)
SILVER = (233, 233, 235)
GOLD = (239, 203, 118)
GOLD_MARK = (255, 211, 77)
RAINBOW = [(255, 194, 212), (255, 227, 163), (196, 242, 210), (179, 220, 255), (220, 196, 255), (255, 194, 212)]

# each tier's card colours, from src/lib/tier.js and src/lib/elements.jsx: [main, dark, light]
TIER_COLOR = {
    "★": (241, 95, 121),
    "S+": (150, 204, 231),
    "S": (90, 149, 224),
    "A": (243, 149, 182),
    "B": (115, 191, 102),
    "C": (245, 194, 87),
    "D": (245, 138, 89),
    "F": (185, 107, 222),
}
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


def get_rarity(score: float, tier: str) -> tuple[str, int, bool]:
    """The card's rarity marks as (shape, count, gold); the same as getRarity in src/lib/tier.js."""
    if tier == "★":
        return "star", 3, True
    if score >= 10:
        return "star", 2, True
    if score >= 9:
        return "star", 1, True
    if tier == "A":
        return "star", 1, False
    if tier in ("B", "C"):
        return "diamond", 1, False
    return "circle", 1, False


FONT_FILES = {
    "sans": "Fredoka.woff2",
    "display": "Coiny.woff2",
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


def _font(name: str, size: float, weight: Optional[int] = None, width: Optional[int] = None) -> ImageFont.FreeTypeFont:
    data = _load_font_bytes(name)
    if data is None:
        return ImageFont.load_default(round(size))
    font = ImageFont.truetype(io.BytesIO(data), max(1, round(size)))
    if weight or width:
        # Fredoka has a width axis as well as weight; any axis not asked for keeps its default
        wanted = {"Weight": min(weight or 0, 700) or None, "Width": width}
        try:
            axes = font.get_variation_axes()
            names = [a["name"].decode() if isinstance(a["name"], bytes) else a["name"] for a in axes]
            font.set_variation_by_axes([wanted.get(n) or a["default"] for n, a in zip(names, axes)])
        except Exception as e:
            logger.warning("Share image: could not set font weight %s / width %s: %s", weight, width, e)
    return font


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
    """The card's box art, else the review page's wide art; the same choice as the cards on the site."""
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


def _card_year(review: dict) -> Optional[int]:
    match = re.search(r"(\d{4})", review.get("date") or "")
    if match:
        return int(match.group(1))
    try:
        return datetime.fromisoformat((review.get("created_at") or "").replace("Z", "+00:00")).year
    except ValueError:
        return None


# ---------- the card, drawn in the same 580 x 821 space as VCardFace in src/components/ReviewCard.jsx ----------

CARD_W, CARD_H = 580, 821
K = 1.5  # drawn this much bigger than the card space, then scaled down so the edges come out smooth
ART_Y = 81


def _hex(cx: float, cy: float, r: float) -> list[tuple[float, float]]:
    return [(cx + r * math.cos(math.radians(a)), cy + r * math.sin(math.radians(a))) for a in (-90, -30, 30, 90, 150, 210)]


def _star(cx: float, cy: float, r: float) -> list[tuple[float, float]]:
    return [
        (cx + (r if i % 2 == 0 else r * 0.45) * math.cos(-math.pi / 2 + i * math.pi / 5),
         cy + (r if i % 2 == 0 else r * 0.45) * math.sin(-math.pi / 2 + i * math.pi / 5))
        for i in range(10)
    ]


def _arc(cx: float, cy: float, r: float, start: float, end: float, steps: int = 10) -> list[tuple[float, float]]:
    return [(cx + r * math.cos(math.radians(start + (end - start) * i / steps)), cy + r * math.sin(math.radians(start + (end - start) * i / steps))) for i in range(steps + 1)]


def _rainbow() -> Image.Image:
    """The favorite card's rainbow metal, running corner to corner like the site's gradient."""
    w, h = CARD_W // 10, CARD_H // 10
    img = Image.new("RGB", (w, h))
    px = img.load()
    span = CARD_W * CARD_W + CARD_H * CARD_H
    for y in range(h):
        for x in range(w):
            t = min(1.0, (x * 10 * CARD_W + y * 10 * CARD_H) / span) * (len(RAINBOW) - 1)
            i = min(int(t), len(RAINBOW) - 2)
            px[x, y] = _mix(RAINBOW[i + 1], RAINBOW[i], t - i)
    return img.resize((round(CARD_W * K), round(CARD_H * K)), Image.BILINEAR)


class _Card:
    def __init__(self, metal):
        self.img = Image.new("RGBA", (round(CARD_W * K), round(CARD_H * K)), (0, 0, 0, 0))
        self.metal = metal

    def s(self, points):
        return [(x * K, y * K) for x, y in points]

    def draw(self):
        return ImageDraw.Draw(self.img, "RGBA")

    def fill(self, shape, paint):
        """Paints a shape drawn on a mask by `shape(draw)` with a colour, or with the metal when it's an image."""
        if isinstance(paint, Image.Image):
            mask = Image.new("L", self.img.size, 0)
            shape(ImageDraw.Draw(mask), 255)
            self.img.paste(paint, (0, 0), mask)
        else:
            shape(self.draw(), paint)

    def poly(self, points, paint):
        self.fill(lambda d, c: d.polygon(self.s(points), fill=c), paint)

    def rect(self, x0, y0, x1, y1, paint, r=0):
        self.fill(lambda d, c: d.rounded_rectangle((x0 * K, y0 * K, x1 * K, y1 * K), radius=r * K, fill=c), paint)

    def text(self, xy, text, font, fill, anchor="mm", stroke=0, stroke_fill=None):
        self.draw().text((xy[0] * K, xy[1] * K), text, font=font, fill=fill, anchor=anchor, stroke_width=round(stroke * K), stroke_fill=stroke_fill)


def _draw_card(review: dict, tier: str, cover: Optional[Image.Image]) -> Image.Image:
    try:
        score = float(review.get("rating") or "nan")
    except ValueError:
        score = float("nan")
    full = score >= 9
    c1, c2, c3 = TIER_CARD[tier]
    metal = _rainbow() if tier == "★" else GOLD if full else SILVER
    card = _Card(metal)
    summary = (review.get("summary") or "").strip()
    art_end = 596
    inner_end = 801
    row_h = 42 if full else 44
    row_y = 779 - row_h
    text_on = (255, 255, 255) if full else TIER_INK
    # the dark outline full art text gets so it reads over the art
    outline = {"stroke": 1.5, "stroke_fill": FOREST} if full else {}

    card.rect(0, 0, CARD_W, CARD_H, FOREST, r=CARD_W * 0.048)

    if full:
        inner = (round(518 * K), round((inner_end - 30) * K))
        if cover is not None:
            card.img.paste(ImageOps.fit(cover, inner, Image.LANCZOS, centering=(0.5, 0.5)), (round(31 * K), round(30 * K)))
        else:
            card.rect(31, 30, 549, inner_end, c1)
        shade = Image.new("L", (1, 100))
        for y in range(100):
            shade.putpixel((0, y), round(max(0.0, min(1.0, (y / 100 - 0.5) / 0.35)) * 140))
        shade = shade.resize(inner)
        card.img.paste(Image.new("RGB", inner, (0, 0, 0)), (round(31 * K), round(30 * K)), shade)
    else:
        card.rect(31, 30, 549, inner_end, c1)
        # the faint diagonal streaks across the card body
        streaks = Image.new("L", card.img.size, 0)
        d = ImageDraw.Draw(streaks)
        for i in range(-20, 40):
            x = i * 60 * K / math.cos(math.radians(35))
            d.polygon([(x, 0), (x + 22 * K / math.cos(math.radians(35)), 0), (x + 22 * K / math.cos(math.radians(35)) - card.img.size[1] * math.tan(math.radians(35)), card.img.size[1]), (x - card.img.size[1] * math.tan(math.radians(35)), card.img.size[1])], fill=20)
        inner_mask = Image.new("L", card.img.size, 0)
        ImageDraw.Draw(inner_mask).rectangle((31 * K, 30 * K, 549 * K, inner_end * K), fill=255)
        streaks = Image.composite(streaks, Image.new("L", card.img.size, 0), inner_mask)
        card.img.paste(Image.new("RGB", card.img.size, (255, 255, 255)), (0, 0), streaks)

        card.rect(49, 74, 531, art_end + 4, SILVER, r=6)
        art = (round(474 * K), round((art_end - ART_Y) * K))
        art_mask = Image.new("L", art, 0)
        ImageDraw.Draw(art_mask).rounded_rectangle((0, 0, art[0] - 1, art[1] - 1), radius=4 * K, fill=255)
        art_img = ImageOps.fit(cover, art, Image.LANCZOS) if cover is not None else Image.new("RGB", art, c2)
        card.img.paste(art_img, (round(53 * K), round(ART_Y * K)), art_mask)

    # the metal frame, with the inner window cut out of it
    mask = Image.new("L", card.img.size, 0)
    md = ImageDraw.Draw(mask)
    md.polygon(card.s([(28, 14), (552, 14), (566, 28), (566, 793), (552, 807), (28, 807), (14, 793), (14, 28)]), fill=255)
    md.rectangle((31 * K, 30 * K, 549 * K, inner_end * K), fill=0)
    card.img.paste(metal if isinstance(metal, Image.Image) else Image.new("RGB", card.img.size, metal), (0, 0), mask)

    card.poly([(186, 15), (199, 4), (381, 4), (394, 15)], metal)
    card.rect(221, 7, 275, 12, JADE, r=2.5)
    card.rect(305, 7, 359, 12, JADE, r=2.5)
    corner = _arc(531, 102, 18, 0, -90)
    if full:
        card.poly([(290, 23), (552, 23), (552, 102), *corner, (332, 84), (316, 68), (290, 68)], metal)
    else:
        card.poly([(290, 23), (552, 23), (552, 102), *corner, (332, 84), (322, 76), (262, 76), (262, 68), (290, 68)], metal)
        card.poly([(88, 30), (284, 30), (284, 69), (95, 69), *_arc(95, 62, 7, 90, 180, 6)], c1)
        card.poly([(114, 59), (272, 59), (280, 76), (106, 76)], SILVER)
        card.rect(136, 65, 196, 70, JADE, r=2.5)

    # the score, in a diamond on full art cards and a circle on the rest
    if full:
        card.poly([(290, 48 - 39.6), (290 + 39.6, 48), (290, 48 + 39.6), (290 - 39.6, 48)], metal)
        card.poly([(290, 48 - 32.5), (290 + 32.5, 48), (290, 48 + 32.5), (290 - 32.5, 48)], FOREST)
    else:
        card.fill(lambda d, c: d.ellipse((264 * K, 22 * K, 316 * K, 74 * K), fill=c), metal)
        card.fill(lambda d, c: d.ellipse((267.5 * K, 25.5 * K, 312.5 * K, 70.5 * K), fill=c), FOREST)
    score_text = str(review.get("rating") or "?")
    card.text((290, 48), score_text, _font("sans", (27 if len(score_text) > 1 else 31) * K, 800), (255, 255, 255))

    # the tier's hexagon coin
    card.poly(_hex(79, 74, 40), FOREST)
    card.poly(_hex(79, 74, 38), metal)
    card.poly(_hex(79, 74, 32.4), FOREST)
    card.poly(_hex(79, 74, 31), _mix(c1, c3, 0.45))
    card.poly(_hex(77, 72, 22), _mix(c1, c3, 0.2))
    if tier == "★":
        card.poly(_star(79, 75, 15), c2)
    else:
        card.text((79, 75), tier, _font("sans", (24 if len(tier) > 1 else 30) * K, 800), c2)

    # the name, right-aligned in the banner: big on one line, shrinking to fit, then two lines
    title = (review.get("title") or "").upper()
    draw = card.draw()
    size = 34.8
    while size > 21.6 and draw.textlength(title, font=_font("sans", size * K, 800)) > 198 * K:
        size -= 1
    font = _font("sans", size * K, 800)
    lines = [title] if draw.textlength(title, font=font) <= 198 * K else _wrap(draw, title, font, 198 * K, 2)
    line_h = size * 1.0
    for i, line in enumerate(lines):
        card.text((536, 49 + (i - (len(lines) - 1) / 2) * line_h), line, font, TIER_INK, anchor="rm")

    genres = review.get("genre") or []
    if isinstance(genres, str):
        genres = [genres]
    year = _card_year(review)
    stats = " · ".join(str(x) for x in [review.get("platform"), ", ".join(g for g in genres if g), year, review.get("playTime")] if x)
    stats_size = min(22, 22 * 46 / max(len(stats), 1))
    sum_font = _font("sans", 22.3 * K, 800)
    if full:
        sum_lines = _wrap(draw, summary, sum_font, 440 * K, 3) if summary else []
        y = 698 - len(sum_lines) * 27.9
        for i, line in enumerate(sum_lines):
            card.text((278, y + i * 27.9 + 14), line, sum_font, text_on, **outline)
        if stats:
            card.text((278, y - 14), stats, _font("sans", 22.3 * K, 700, 75), text_on, **outline)
    else:
        card.poly([(64, 590), (516, 590), (506, 620), (74, 620)], SILVER)
        if stats:
            card.text((290, 606), stats, _font("sans", stats_size * K, 700, 75), TIER_INK)
        sum_lines = _wrap(draw, summary, sum_font, 450 * K, 3) if summary else []
        for i, line in enumerate(sum_lines):
            card.text((277, 663 + (i - (len(sum_lines) - 1) / 2) * 27.9), line, sum_font, TIER_INK)

    # the bottom row: the wordmark cell, then pros and cons
    cons = review.get("cons") if isinstance(review.get("cons"), list) else []
    pros = len(review.get("pros") or []) if isinstance(review.get("pros"), list) else 0
    flaws = len([c for c in cons if c != NO_FLAWS])
    card.rect(29, row_y - 2, 205, row_y + row_h + 2, metal)
    card.text((117, row_y + row_h / 2 + 1), "PATEPIC", _font("display", 26 * K), TIER_INK)
    holes = Image.new("L", card.img.size, 0)
    hd = ImageDraw.Draw(holes)
    hd.rectangle((201 * K, (row_y - 2) * K, 551 * K, (row_y + row_h + 2) * K), fill=255)
    for x in (205, 378):
        hd.rounded_rectangle((x * K, (row_y + 2) * K, (x + 169) * K, (row_y + row_h - 2) * K), radius=6 * K, fill=0)
    if full:
        for x in (205, 378):
            card.rect(x, row_y + 2, x + 169, row_y + row_h - 2, (*FOREST, 140), r=6)
    card.img.paste(metal if isinstance(metal, Image.Image) else Image.new("RGB", card.img.size, metal), (0, 0), holes)
    mid = row_y + row_h / 2
    card.poly([(376, mid - 8.5), (384.5, mid), (376, mid + 8.5), (367.5, mid)], metal)
    card.poly([(366, row_y), (386, row_y), (376, row_y + 10)], metal)
    card.poly([(366, row_y + row_h), (386, row_y + row_h), (376, row_y + row_h - 10)], metal)
    pill_font = _font("sans", 20 * K, 800)
    card.text((289.5, mid), f"Pros: +{pros}" if pros else "Pros: 0", pill_font, text_on, **({"stroke": 2, "stroke_fill": FOREST} if full else {}))
    card.text((462.5, mid), f"Cons: −{flaws}" if flaws else "Cons: 0", pill_font, text_on, **({"stroke": 2, "stroke_fill": FOREST} if full else {}))

    # the copyright line, tier and rarity marks along the bottom edge
    small = {"stroke": 1, "stroke_fill": FOREST} if full else {}
    shape, count, gold = get_rarity(score, tier)
    if year:
        card.text((37, 791), f"©{year}, Patepic", _font("sans", 15 * K, 700), text_on, anchor="lm", **small)
    plate = "Favorite" if tier == "★" else f"{tier} · {TIER_LABEL[tier]}"
    card.text((543 - count * 13 - 5, 791), plate, _font("sans", 15 * K, 800), text_on, anchor="rm", **small)
    mark = GOLD_MARK if gold else text_on
    for i in range(count):
        cx = 543 - 6.5 - i * 13
        if shape == "circle":
            card.fill(lambda d, c, cx=cx: d.ellipse(((cx - 4) * K, 787 * K, (cx + 4) * K, 795 * K), fill=c), mark)
        elif shape == "diamond":
            card.poly([(cx, 786), (cx + 5, 791), (cx, 796), (cx - 5, 791)], mark)
        else:
            points = card.s(_star(cx, 791.6, 6.3))
            card.draw().polygon(points, fill=mark, outline=FOREST if gold or full else None, width=max(1, round(1.2 * K)))

    return card.img


def _render(review: dict, cover: Optional[Image.Image]) -> bytes:
    tier = get_tier(review)
    label = TIER_LABEL[tier]

    img = Image.new("RGB", (WIDTH, HEIGHT), WARM_WHITE)
    draw = ImageDraw.Draw(img, "RGBA")
    # a mint band along the bottom, like the site's footer
    draw.rectangle((0, HEIGHT - 22, WIDTH, HEIGHT), fill=MINT)
    draw.rectangle((0, HEIGHT - 26, WIDTH, HEIGHT - 22), fill=FOREST)

    card_h = 556
    card_w = round(card_h * CARD_W / CARD_H)
    cx0, cy0 = 84, (HEIGHT - 26 - card_h) // 2
    shadow = Image.new("RGBA", (WIDTH, HEIGHT), (0, 0, 0, 0))
    ImageDraw.Draw(shadow).rounded_rectangle((cx0 + 8, cy0 + 16, cx0 + card_w - 8, cy0 + card_h + 8), radius=24, fill=(*FOREST, 70))
    shadow = shadow.filter(ImageFilter.GaussianBlur(14))
    img.paste(shadow, (0, 0), shadow)
    card = _draw_card(review, tier, cover).resize((card_w, card_h), Image.LANCZOS)
    img.paste(card, (cx0, cy0), card)
    draw = ImageDraw.Draw(img, "RGBA")

    tx = cx0 + card_w + 70
    tw = WIDTH - tx - 60
    draw.text((tx, 112), "PATEPIC REVIEW", font=_font("sans", 26, 700, 75), fill=JADE)

    title = (review.get("title") or "").upper()
    size = 70
    title_lines = _wrap(draw, title, _font("display", size), tw, 3)
    # a long single word (GENERATIONS) can be wider than the space even on its own line, so width counts too
    while size > 44 and (len(title_lines) > 2 or " ".join(title_lines) != title or max(draw.textlength(line, font=_font("display", size)) for line in title_lines) > tw):
        size -= 4
        title_lines = _wrap(draw, title, _font("display", size), tw, 3)
    title_font = _font("display", size)
    ty = 152
    for line in title_lines:
        draw.text((tx, ty), line, font=title_font, fill=MINT, stroke_width=4, stroke_fill=FOREST)
        ty += round(size * 1.05)

    ty += 22
    pill_font = _font("sans", 26, 700, 75)
    pill_text = (label if tier == "★" else f"{tier} · {label}").upper()
    pw = round(draw.textlength(pill_text, font=pill_font)) + 40
    draw.rounded_rectangle((tx, ty, tx + pw, ty + 46), radius=23, fill=TIER_COLOR[tier], outline=FOREST, width=3)
    draw.text((tx + pw / 2, ty + 24), pill_text, font=pill_font, fill=TIER_INK, anchor="mm")
    if review.get("rating"):
        draw.text((tx + pw + 22, ty + 26), f"{review.get('rating')}/10", font=_font("sans", 40, 700), fill=FOREST, anchor="lm")

    genres = review.get("genre") or []
    if isinstance(genres, str):
        genres = [genres]
    facts = " · ".join(x for x in [review.get("platform") or "", ", ".join(g for g in genres if g)] if x)
    if facts:
        fact_font = _font("sans", 24, 700)
        for i, line in enumerate(_wrap(draw, facts, fact_font, tw, 2)):
            draw.text((tx, ty + 72 + i * 32), line, font=fact_font, fill=SAGE)

    draw.text((tx, HEIGHT - 64), "patepic.com", font=_font("sans", 24, 900), fill=FOREST, anchor="ls")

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
