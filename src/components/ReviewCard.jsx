import { useCallback, useId, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { NO_FLAWS, getRarity, getTier, getTierLabel } from "../lib/tier";
import { Coin, EMBLEM, ElementBadge, getElement } from "../lib/elements";
import { getYearFromDate } from "../lib/year";
import { creator } from "../data/creator";
import { cardArt } from "../lib/igdb";

const cardYear = (review) => {
  const fromDate = getYearFromDate(review?.date);
  if (fromDate) return fromDate;
  const d = review?.created_at ? new Date(review.created_at) : null;
  return d && !Number.isNaN(d.getTime()) ? d.getFullYear() : null;
};

// the card is drawn in a 580 x 821 space traced from a real vCard; html overlays are placed in % of it
const W = 580;
const H = 821;
const box = (x, y, w, h) => ({ left: `${(x / W) * 100}%`, top: `${(y / H) * 100}%`, width: `${(w / W) * 100}%`, height: `${(h / H) * 100}%` });

/** A rounded rectangle as path data, for cutting rounded windows out of a shape. */
const roundedRect = (x, y, w, h, r) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

const Sparkle = ({ x, y, s, fill }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-10C.7-4.5 4.5-.7 10 0 4.5.7.7 4.5 0 10-.7 4.5-4.5.7-10 0-4.5-.7-.7-4.5 0-10z" fill={fill} />
);

/**
 * The name prints big on one line in the top-right banner, like a real card. A longer name shrinks to fit that line; one
 * too long even at the smallest size wraps to two balanced lines, and if that still overflows its letters get narrower.
 */
const TITLE_SIZE = 18;
const TITLE_MIN = 0.62;

function useFitTitle(ref, text) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      const span = el.firstElementChild;
      const base = (TITLE_SIZE * el.parentElement.clientWidth) / 300;
      let size = base;
      let squeeze = 1;
      const apply = () => {
        el.style.fontSize = `${size}px`;
        span.style.width = `${el.clientWidth / squeeze}px`;
        span.style.transform = squeeze < 1 ? `scaleX(${squeeze})` : "none";
      };
      // one line first, as big as fits
      span.style.whiteSpace = "nowrap";
      span.style.width = "auto";
      span.style.transform = "none";
      el.style.fontSize = `${size}px`;
      while (size > base * TITLE_MIN && span.scrollWidth > el.clientWidth) {
        size -= base * 0.03;
        el.style.fontSize = `${size}px`;
      }
      if (span.scrollWidth <= el.clientWidth) return;
      // too long for one line: two lines at the smallest size, never three, narrowing the letters if even that won't fit
      span.style.whiteSpace = "";
      apply();
      const twoLines = Math.min(el.clientHeight, size * 2.1);
      while (squeeze > 0.4 && span.offsetHeight > twoLines) {
        squeeze -= 0.04;
        apply();
      }
    };
    fit();
    document.fonts?.ready.then(fit);
    const observer = new ResizeObserver(fit);
    observer.observe(el.parentElement);
    return () => observer.disconnect();
  }, [ref, text]);
}

// the dark forest green the card's text and outlines are drawn in, the same as the site's --forest
const INK = "#203b35";

// the art window starts just below the top bar
const ART_Y = 81;

/**
 * The vCard drawing itself, shared by review cards and the creator card. `full` swaps the silver frame for gold with the
 * art filling the card; the score shows in a circle, or a diamond when `diamond` is set. `coverTop` keeps the top of tall art in view.
 * `plain` swaps the element-coloured body for silver, for cards that are mostly text.
 */
export function VCardFace({ element: el, score, diamond = false, full = false, holoFrame = false, plain = false, title, cover, coverTop = false, stats = "", body, pills, year, plate, rarity, footer }) {
  const uid = useId().replace(/:/g, "");
  const titleRef = useRef(null);
  useFitTitle(titleRef, title);

  const [c1, c2] = el.c;
  const id = (name) => `${name}-${uid}`;
  const url = (name) => `url(#${id(name)})`;
  // the frame's metal: rainbow holo for favorites, gold for full art, silver for the rest
  const metal = holoFrame ? url("rainbow") : full ? url("gold") : url("silver");
  const pillText = full ? "#fff" : el.ink;
  const scoreText = String(score);
  // the rarity mark after the tier, drawn as shapes so each sits square in the middle of the pill: black on everyday
  // cards, gold on the full art ones, like the Pokémon TCG
  const mark = rarity?.symbol ?? (full ? "★" : "●");
  const markShape = mark[0] === "★" ? "star" : mark[0] === "◆" ? "diamond" : "circle";
  const markCount = [...mark].length;
  const markWidth = markCount * 13;
  // the tier pill fits its words (Barlow's bold letters at this size run about 8.4 units wide) and its marks
  const plateWidth = Math.round(plate.length * 8.4 + markWidth + 26);
  // with no text box the art runs down into its space, and the stats bar moves down with it
  const artEnd = body || full ? 596 : 666;
  const statsDrop = artEnd - 596;
  const fit = coverTop ? "xMidYMin slice" : "xMidYMid slice";
  // the body runs all the way down to a thin frame edge, so the credit and tier print on the card itself, not on metal
  const innerEnd = 801;
  // the bottom row sits just above the credit line
  const rowH = full ? 42 : 44;
  const rowY = 779 - rowH;
  // the three cells are outlined in the frame's own metal, so the lines blend into the frame rather than standing out
  const cellLine = { stroke: metal, strokeWidth: 4 };
  // words printed straight over full art get a dark outline so they read on any picture
  const overArt = full ? { stroke: INK, strokeWidth: 3, paintOrder: "stroke", strokeLinejoin: "round" } : {};

  return (
    <>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id={id("silver")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="821"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#e6e9ee" /><stop offset="1" stopColor="#c8cfd9" /></linearGradient>
            <linearGradient id={id("gold")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="580" y2="821"><stop offset="0" stopColor="#fff2d1" /><stop offset=".4" stopColor="#efcb76" /><stop offset=".6" stopColor="#f7dea0" /><stop offset="1" stopColor="#cfa046" /></linearGradient>
            <linearGradient id={id("rainbow")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="580" y2="821"><stop offset="0" stopColor="#ffc2d4" /><stop offset=".2" stopColor="#ffe3a3" /><stop offset=".4" stopColor="#c4f2d2" /><stop offset=".6" stopColor="#b3dcff" /><stop offset=".8" stopColor="#dcc4ff" /><stop offset="1" stopColor="#ffc2d4" /></linearGradient>
            <linearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset=".85" stopColor="#000" stopOpacity=".55" /></linearGradient>
            <pattern id={id("streak")} width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="22" height="60" fill="#fff" opacity=".08" /></pattern>
            <clipPath id={id("art")}><rect x="53" y={ART_Y} width="474" height={artEnd - ART_Y} rx="4" /></clipPath>
            <clipPath id={id("inner")}><rect x="31" y="30" width="518" height={innerEnd - 30} /></clipPath>
          </defs>

          {/* the body: element colour on regular cards, the cover itself on full art */}
          {full ? (
            <g clipPath={url("inner")}>
              <rect x="31" y="30" width="518" height={innerEnd - 30} fill={c1} />
              {cover && <image href={cover} x="31" y="30" width="518" height={innerEnd - 30} preserveAspectRatio={fit} />}
              <rect x="31" y="30" width="518" height={innerEnd - 30} fill={url("shade")} />
            </g>
          ) : (
            <>
              {/* a regular card is its tier's own colour, with faint diagonal streaks */}
              <rect x="31" y="30" width="518" height={innerEnd - 30} fill={plain ? url("silver") : c1} />
              {!plain && <rect x="31" y="30" width="518" height={innerEnd - 30} fill={url("streak")} />}
              {body && <Sparkle x={70} y={655} s={1.1} fill="rgba(255,255,255,.35)" />}
              {body && <Sparkle x={505} y={690} s={0.8} fill="rgba(255,255,255,.3)" />}
              {body && <Sparkle x={470} y={640} s={0.6} fill="rgba(255,255,255,.25)" />}
              {/* the art's thin silver frame, tucked under the top bar */}
              <rect x="49" y="74" width="482" height={artEnd + 4 - 74} rx="6" fill={url("silver")} />
              {/* a plain card has text over its art window, so the window stays silver rather than showing a strip of colour */}
              <rect x="53" y={ART_Y} width="474" height={artEnd - ART_Y} fill={plain ? url("silver") : c2} clipPath={url("art")} />
              {cover && <image href={cover} x="53" y={ART_Y} width="474" height={artEnd - ART_Y} preserveAspectRatio={fit} clipPath={url("art")} />}
            </>
          )}

          {/* the metal frame runs right up to the thin dark border, with clipped corners */}
          <path fillRule="evenodd" fill={metal} d={`M28 14H552L566 28V793L552 807H28L14 793V28Z M31 30V${innerEnd}H549V30Z`} />
          {/* raised tab over the score */}
          <path fill={metal} d="M186 15 L199 4 H381 L394 15Z" />
          <rect x="221" y="7" width="54" height="5" rx="2.5" style={{ fill: "var(--deck-mid)" }} />
          <rect x="305" y="7" width="54" height="5" rx="2.5" style={{ fill: "var(--deck-mid)" }} />
          {/* the name banner: a deep strip across the top right, with one slanted end by the score and a curved corner where it meets the frame; on regular cards it also runs under the score to meet the shelf */}
          <path fill={metal} d={full ? "M290 23H552V102H549A18 18 0 0 0 531 84H332L316 68H290Z" : "M290 23H552V102H549A18 18 0 0 0 531 84H332L322 76H262V68H290Z"} />
          {!full && !plain && (
            <>
              {/* the element bar from the badge to the score, with a silver shelf under it */}
              <path d="M88 30H284V69H95Q88 69 88 62Z" fill={c1} />
              <path fill={url("silver")} d="M114 59H272L280 76H106Z" />
              <rect x="136" y="65" width="60" height="5" rx="2.5" style={{ fill: "var(--deck-mid)" }} />
            </>
          )}

          {/* score: a circle, or a diamond for the best, in the tier's colour and ringed in the frame's metal */}
          {diamond ? (
            <>
              <rect x="262" y="20" width="56" height="56" rx="5" transform="rotate(45 290 48)" fill={metal} />
              <rect x="267" y="25" width="46" height="46" rx="4" transform="rotate(45 290 48)" fill={plain ? url("silver") : c1} />
            </>
          ) : (
            <>
              <circle cx="290" cy="48" r="26" fill={metal} />
              <circle cx="290" cy="48" r="22.5" fill={plain ? url("silver") : c1} />
            </>
          )}
          <text x="290" y="48" textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize={scoreText.length > 1 ? 27 : 31} fill={INK}>{scoreText}</text>

          {/* the element badge: a hexagon coin with a dark edge, a ring of the frame's metal, and the element's colour in the middle */}
          <Coin cx={79} cy={74} r={40} c={el.c} rim={metal}>
            <svg x="63" y="58" width="32" height="32" viewBox={el.viewBox}><el.Glyph D={c2} L="#fff" /></svg>
          </Coin>

          {!full && (
            <>
              <path fill={url("silver")} d="M64 590H516L506 620H74Z" transform={`translate(0 ${statsDrop})`} />
              <text x="290" y={606 + statsDrop} textAnchor="middle" dominantBaseline="central" fontFamily="Barlow Condensed" fontWeight="700" fontSize={Math.min(22, (22 * 46) / Math.max(stats.length, 1))} fill={INK}>{stats}</text>
            </>
          )}
          {body && <g transform={`translate(518 ${full ? 668 : 640})`}>
            <Sparkle x={0} y={0} s={1.1} fill={pillText} />
            <Sparkle x={9} y={9} s={0.45} fill={pillText} />
          </g>}

          {/* the bottom row: the wordmark, then pros and cons, three cells filling the row edge to edge with no gaps; only the
              wordmark is metal, and pros and cons are open windows over what's behind them */}
          <rect x="31" y={rowY} width="172" height={rowH} fill={metal} {...cellLine} />
          <text x="117" y={rowY + rowH / 2} textAnchor="middle" dominantBaseline="central" fontFamily="Luckiest Guy" fontSize="27" letterSpacing="1" fill={INK}>PATEPIC</text>
          {/* pros and cons are two rounded windows cut into a strip of the frame's metal, so their corners stay filled; on full
              art a soft dark wash sits in them so their words read over busy art */}
          {full && <path fill={INK} opacity=".55" d={`${roundedRect(205, rowY + 2, 169, rowH - 4, 6)} ${roundedRect(378, rowY + 2, 169, rowH - 4, 6)}`} />}
          <path fillRule="evenodd" fill={metal} d={`M201 ${rowY - 2}H551V${rowY + rowH + 2}H201Z ${roundedRect(205, rowY + 2, 169, rowH - 4, 6)} ${roundedRect(378, rowY + 2, 169, rowH - 4, 6)}`} />
          {/* on the line between pros and cons, in the frame's metal: a small diamond, with a triangle pointing down at it from
              the top and one pointing up at it from the bottom */}
          <rect x="370" y={rowY + rowH / 2 - 6} width="12" height="12" transform={`rotate(45 376 ${rowY + rowH / 2})`} fill={metal} />
          <path d={`M366 ${rowY}H386L376 ${rowY + 10}Z M366 ${rowY + rowH}H386L376 ${rowY + rowH - 10}Z`} fill={metal} />
          <text x="289.5" y={rowY + rowH / 2} textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="20" fill={pillText} {...overArt}>{pills[0]}</text>
          <text x="462.5" y={rowY + rowH / 2} textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="20" fill={pillText} {...overArt}>{pills[1]}</text>

          {/* the credit on the left and the tier and its rarity on the right, printed on the card under the bottom row */}
          {year && <text x="37" y="791" dominantBaseline="central" fontFamily="Barlow" fontWeight="700" fontSize="15" fill={full ? "#fff" : el.ink} {...overArt}>©{year}, Patepic</text>}
          {/* the tier and its rarity sit on a small pill in the tier's colour */}
          {/* it sits centred in the gap between the bottom row and the frame's edge, touching neither, as far in from the
              right as the credit is from the left */}
          <path fill={plain ? url("silver") : full ? c1 : `color-mix(in srgb, ${c1} 45%, #fff)`} d={roundedRect(543 - plateWidth, 781.5, plateWidth, 19, 9.5)} />
          <text x={543 - 10 - markWidth - 4} y="791" textAnchor="end" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="15" fill={INK}>{plate}</text>
          <g fill={rarity?.gold ? "#ffd34d" : INK} stroke={rarity?.gold ? INK : "none"} strokeWidth="1.2" strokeLinejoin="round">
            {Array.from({ length: markCount }, (_, i) => {
              const cx = 543 - 10 - 6.5 - i * 13;
              if (markShape === "circle") return <circle key={i} cx={cx} cy="791" r="4" />;
              if (markShape === "diamond") return <rect key={i} x={cx - 3.5} y="787.5" width="7" height="7" transform={`rotate(45 ${cx} 791)`} />;
              return <path key={i} transform={`translate(${cx} 791.6)`} d="M0-6.3 1.85-2.15 6.3-1.95 2.95 1 4 5.5 0 3.1-4 5.5-2.95 1-6.3-1.95-1.85-2.15Z" />;
            })}
          </g>
        </svg>

        <span ref={titleRef} className="vcard-title" style={box(338, 18, 198, 62)}><span>{title}</span></span>
        {full ? (
          <span className="vcard-fa-text" style={box(58, 560, 440, 138)}>
            {stats && <small>{stats}</small>}
            {body && <span className="vcard-sum">{body}</span>}
          </span>
        ) : (
          <span className="vcard-box" style={box(52, 624, 450, 78)}>
            {body && <span className="vcard-sum">{body}</span>}
          </span>
        )}
        {footer && <span className="vcard-footer" style={box(48, 698, 260, 26)}>{footer}</span>}
    </>
  );
}

const WEEK = 7 * 24 * 60 * 60 * 1000;

/** Posted in the last week, so it wears a New sticker. */
export const isNewReview = (review) => {
  const posted = Date.parse(review.created_at || review.date || "");
  return !Number.isNaN(posted) && Date.now() - posted < WEEK;
};

// A tier and up are printed in holo foil
const HOLO_TIERS = new Set(["★", "S+", "S", "A"]);

/**
 * Tilts a card toward the mouse like it's being held, and tells the foil where the light is.
 * Only for a real mouse, and never when someone has asked for less motion.
 */
function useCardTilt() {
  const frame = useRef(0);
  const onPointerMove = useCallback((e) => {
    if (e.pointerType !== "mouse" || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = e.currentTarget;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width;
    const y = (e.clientY - r.top) / r.height;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      el.style.setProperty("--mx", `${x * 100}%`);
      el.style.setProperty("--my", `${y * 100}%`);
      el.style.setProperty("--rx", `${(0.5 - y) * 14}deg`);
      el.style.setProperty("--ry", `${(x - 0.5) * 16}deg`);
      el.style.setProperty("--light", Math.min(1, Math.hypot(x - 0.5, y - 0.5) * 2.2).toFixed(3));
      el.classList.add("is-tilting");
    });
  }, []);
  const onPointerLeave = useCallback((e) => {
    cancelAnimationFrame(frame.current);
    const el = e.currentTarget;
    ["--mx", "--my", "--rx", "--ry", "--light"].forEach((v) => el.style.removeProperty(v));
    el.classList.remove("is-tilting");
  }, []);
  return { onPointerMove, onPointerLeave };
}

/** The back every card shares: the Sakura emblem with a name, a label and a hint to turn it over. Goes inside a .vcard-face. */
export const CardBack = ({ name, sub, tap }) => (
  <span className="cardback-frame">
    <ElementBadge element={EMBLEM} className="cardback-badge" />
    <span className="cardback-name logo-type">{name}</span>
    <span className="cardback-sub">{sub}</span>
    {tap && <span className="cardback-tap">{tap}</span>}
  </span>
);

/** A face-down card standing in for a review while the list loads. */
export const LoadingCard = () => (
  <div className="pc-wrap vcard is-loading" aria-hidden="true">
    <span className="vcard-face"><CardBack name={creator.name} sub="Review card" /></span>
  </div>
);

/** Rainbow foil that lights up on A tier and better cards while you hover them: the art window on regular cards, the whole card on full art. */
const CardShine = ({ holo }) => (holo ? <span className="vcard-holo" aria-hidden="true" /> : null);

/** A review as a vCard-style trading card. Its tier sets the element colours; 9s and 10s get the full art gold frame. */
export function ReviewCard({ review, size = "sm" }) {
  const tilt = useCardTilt();
  const tier = getTier(review.rating, review);
  const el = getElement(tier);
  const full = parseFloat(review.rating) >= 9;
  const genres = (Array.isArray(review.genre) ? review.genre : [review.genre]).filter(Boolean);
  const year = cardYear(review);
  const pros = Array.isArray(review.pros) ? review.pros.length : 0;
  const cons = Array.isArray(review.cons) ? review.cons.filter((con) => con !== NO_FLAWS).length : 0;

  const holo = HOLO_TIERS.has(tier);
  const fresh = isNewReview(review);

  return (
    <div className={`pc-wrap vcard${full ? " is-full" : ""}${size === "lg" ? " is-lg" : ""}`} data-tier={tier} style={{ "--el-ink": el.ink }}>
      <Link to={`/reviews/${review.slug}`} className="vcard-face" aria-label={`${review.title}, ${review.rating} out of 10${fresh ? ", new" : ""}`} {...tilt}>
        <VCardFace
          element={el}
          score={review.rating}
          diamond={full}
          full={full}
          title={review.title}
          cover={cardArt(review)}
          stats={[review.platform, genres.join(", "), year, review.playTime].filter(Boolean).join(" · ")}
          body={review.summary}
          pills={[`Pros: ${pros > 0 ? `+${pros}` : 0}`, `Cons: ${cons > 0 ? `−${cons}` : 0}`]}
          holoFrame={tier === "★"}
          year={year}
          plate={tier === "★" ? "Favorite" : `${tier} · ${getTierLabel(tier)}`}
          rarity={getRarity(review.rating, tier)}
        />
        <CardShine holo={holo} />
      </Link>
      {fresh && <span className="new-sticker" aria-hidden="true">New</span>}
    </div>
  );
}
