import { useCallback, useId, useLayoutEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { NO_FLAWS, getTier, getTierLabel } from "../lib/tier";
import { ELEMENTS, ElementBadge, getElement } from "../lib/elements";
import { getYearFromDate } from "../lib/year";
import { creator } from "../data/creator";

export const coverUrl = (review) => {
  if (!review?.cover_url) return null;
  return review.cover_url.startsWith("http") ? review.cover_url : `https://${review.cover_url}`;
};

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

const hex = (cx, cy, r) => {
  const w = r * 0.866;
  return `${cx},${cy - r} ${cx + w},${cy - r / 2} ${cx + w},${cy + r / 2} ${cx},${cy + r} ${cx - w},${cy + r / 2} ${cx - w},${cy - r / 2}`;
};

const Sparkle = ({ x, y, s, fill }) => (
  <path transform={`translate(${x} ${y}) scale(${s})`} d="M0-10C.7-4.5 4.5-.7 10 0 4.5.7.7 4.5 0 10-.7 4.5-4.5.7-10 0-4.5-.7-.7-4.5 0-10z" fill={fill} />
);

/**
 * Every title prints at one size in the top-right plate, like a real card set: it wraps to two balanced lines, and a
 * name too long even for that gets narrower letters, never smaller ones.
 */
const TITLE_SIZE = 13;

function useFitTitle(ref, text) {
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return undefined;
    const fit = () => {
      const span = el.firstElementChild;
      el.style.fontSize = `${(TITLE_SIZE * el.parentElement.clientWidth) / 300}px`;
      let squeeze = 1;
      const apply = () => {
        span.style.width = `${el.clientWidth / squeeze}px`;
        span.style.transform = squeeze < 1 ? `scaleX(${squeeze})` : "none";
      };
      apply();
      while (squeeze > 0.4 && span.offsetHeight > el.clientHeight) {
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

// the art window starts just below the top bar
const ART_Y = 81;

/**
 * The vCard drawing itself, shared by review cards and the creator card. `full` swaps the silver frame for gold with the
 * art filling the card; the score shows in a circle, or a diamond when `diamond` is set. `coverTop` keeps the top of tall art in view.
 * `plain` swaps the element-coloured body for silver, for cards that are mostly text.
 */
export function VCardFace({ element: el, score, diamond = false, full = false, plain = false, title, cover, coverTop = false, stats = "", body, pills, year, plate, footer }) {
  const uid = useId().replace(/:/g, "");
  const titleRef = useRef(null);
  useFitTitle(titleRef, title);

  const [c1, c2, c3] = el.c;
  const id = (name) => `${name}-${uid}`;
  const url = (name) => `url(#${id(name)})`;
  const metal = full ? url("gold") : url("silver");
  const pillText = full ? "#fff" : el.ink;
  const scoreText = String(score);
  // with no text box the art runs down into its space, and the stats bar moves down with it
  const artEnd = body || full ? 596 : 666;
  const statsDrop = artEnd - 596;
  const fit = coverTop ? "xMidYMin slice" : "xMidYMid slice";

  return (
    <>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
          <defs>
            <linearGradient id={id("silver")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="821"><stop offset="0" stopColor="#fff" /><stop offset=".55" stopColor="#e6e9ee" /><stop offset="1" stopColor="#c8cfd9" /></linearGradient>
            <linearGradient id={id("gold")} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="580" y2="821"><stop offset="0" stopColor="#fff1c0" /><stop offset=".4" stopColor="#e0bb62" /><stop offset=".6" stopColor="#f4d98c" /><stop offset="1" stopColor="#c39a45" /></linearGradient>
            <radialGradient id={id("body")} cx=".5" cy=".45" r=".75"><stop offset="0" stopColor={c1} /><stop offset=".5" stopColor={c1} /><stop offset="1" stopColor={c2} /></radialGradient>
            <linearGradient id={id("bar")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c2} /><stop offset=".45" stopColor={c1} /><stop offset="1" stopColor={`color-mix(in srgb, ${c1} 75%, #fff)`} /></linearGradient>
            <linearGradient id={id("pill")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`color-mix(in srgb, ${c1} 80%, #fff)`} /><stop offset="1" stopColor={c1} /></linearGradient>
            <linearGradient id={id("navy")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2a3552" /><stop offset="1" stopColor="#121a2e" /></linearGradient>
            <linearGradient id={id("dark")} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={`color-mix(in srgb, ${c2} 75%, #fff)`} /><stop offset="1" stopColor={c2} /></linearGradient>
            <linearGradient id={id("credit")} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={c2} stopOpacity=".95" /><stop offset=".7" stopColor={c2} stopOpacity=".6" /><stop offset="1" stopColor={c2} stopOpacity="0" /></linearGradient>
            <linearGradient id={id("shade")} x1="0" y1="0" x2="0" y2="1"><stop offset=".5" stopColor="#000" stopOpacity="0" /><stop offset=".85" stopColor="#000" stopOpacity=".55" /></linearGradient>
            <radialGradient id={id("orb")} cx=".42" cy=".38" r=".7"><stop offset="0" stopColor={c3} /><stop offset=".55" stopColor={`color-mix(in srgb, ${c3} 70%, ${c1})`} /><stop offset="1" stopColor={`color-mix(in srgb, ${c3} 35%, ${c1})`} /></radialGradient>
            <pattern id={id("streak")} width="60" height="60" patternUnits="userSpaceOnUse" patternTransform="rotate(-35)"><rect width="22" height="60" fill="#fff" opacity=".08" /></pattern>
            <clipPath id={id("art")}><rect x="53" y={ART_Y} width="474" height={artEnd - ART_Y} rx="4" /></clipPath>
            <clipPath id={id("inner")}><rect x="31" y="30" width="518" height="759" /></clipPath>
          </defs>

          {/* slivers of the element colour peeking out around the frame */}
          <g fill={full ? c2 : plain ? url("silver") : url("body")}>
            <rect x="18" y="120" width="10" height="440" rx="3" /><rect x="552" y="96" width="10" height="500" rx="3" />
            <rect x="62" y="792" width="150" height="10" rx="3" /><rect x="380" y="792" width="150" height="10" rx="3" />
          </g>

          {/* the body: element colour on regular cards, the cover itself on full art */}
          {full ? (
            <g clipPath={url("inner")}>
              <rect x="31" y="30" width="518" height="759" fill={url("body")} />
              {cover && <image href={cover} x="31" y="30" width="518" height="759" preserveAspectRatio={fit} />}
              <rect x="31" y="30" width="518" height="759" fill={url("shade")} />
            </g>
          ) : (
            <>
              <rect x="31" y="30" width="518" height="759" fill={plain ? url("silver") : url("body")} />
              {!plain && <rect x="31" y="30" width="518" height="759" fill={url("streak")} />}
              {body && <Sparkle x={70} y={655} s={1.1} fill="rgba(255,255,255,.35)" />}
              {body && <Sparkle x={505} y={690} s={0.8} fill="rgba(255,255,255,.3)" />}
              <Sparkle x={150} y={760} s={0.7} fill="rgba(255,255,255,.3)" />
              {body && <Sparkle x={470} y={640} s={0.6} fill="rgba(255,255,255,.25)" />}
              {/* the art's thin silver frame, tucked under the top bar */}
              <rect x="49" y="74" width="482" height={artEnd + 4 - 74} rx="6" fill={url("silver")} />
              <rect x="53" y={ART_Y} width="474" height={artEnd - ART_Y} fill={c2} clipPath={url("art")} />
              {cover && <image href={cover} x="53" y={ART_Y} width="474" height={artEnd - ART_Y} preserveAspectRatio={fit} clipPath={url("art")} />}
            </>
          )}

          {/* frame line, thicker along the bottom, with the notch at the bottom centre */}
          <path fillRule="evenodd" fill={metal} d="M33 23H547L555 31V787L547 795H305L290 809 275 795H33L25 787V31Z M31 30V783H549V30Z" />
          {/* raised tab over the score */}
          <path fill={metal} d="M192 24 L203 13 H377 L388 24Z" />
          <rect x="221" y="15.5" width="54" height="6.5" rx="3.25" fill="#123056" />
          <rect x="305" y="15.5" width="54" height="6.5" rx="3.25" fill="#123056" />
          {/* title plate in the top-right corner; the element strip beside the art meets it with a rounded corner, like the real card; on regular cards it also runs under the score to meet the shelf */}
          <path fill={metal} d={full ? "M296 23H547L555 31V97H549A18 18 0 0 0 531 79H332L320 67H296Z" : "M290 23H547L555 31V97H549A18 18 0 0 0 531 79H330L322 76H262V68H290Z"} />
          {!full && !plain && (
            <>
              {/* the element bar from the badge to the score, with a silver shelf under it */}
              <path d="M88 30H284V69H95Q88 69 88 62Z" fill={url("bar")} />
              <path fill={url("silver")} d="M114 59H272L280 76H106Z" />
              <rect x="136" y="65" width="60" height="5" rx="2.5" fill="#123056" />
            </>
          )}

          {/* score: a circle, or a diamond for the best */}
          {diamond ? (
            <>
              <rect x="262" y="20" width="56" height="56" rx="5" transform="rotate(45 290 48)" fill={metal} />
              <rect x="267" y="25" width="46" height="46" rx="4" transform="rotate(45 290 48)" fill="#123056" />
            </>
          ) : (
            <>
              <circle cx="290" cy="48" r="26" fill="#fff" />
              <circle cx="290" cy="48" r="22.5" fill="#123056" />
            </>
          )}
          <text x="290" y="48" textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize={scoreText.length > 1 ? 27 : 31} fill="#fff">{scoreText}</text>

          {/* element badge */}
          <polygon points={hex(77, 72, 39)} fill={metal} />
          <polygon points={hex(77, 72, 35.5)} fill="#b4823a" />
          <polygon points={hex(77, 72, 33.5)} fill={url("orb")} />
          <svg x="56" y="51" width="42" height="42" viewBox={el.viewBox}><el.Glyph D={c2} L={c3} /></svg>

          {!full && (
            <>
              <path fill={url("silver")} d="M64 590H516L506 620H74Z" transform={`translate(0 ${statsDrop})`} />
              <text x="290" y={606 + statsDrop} textAnchor="middle" dominantBaseline="central" fontFamily="Barlow Condensed" fontWeight="700" fontSize={Math.min(22, (22 * 46) / Math.max(stats.length, 1))} fill="#0f2440">{stats}</text>
            </>
          )}
          {body && <g transform={`translate(518 ${full ? 668 : 640})`}>
            <Sparkle x={0} y={0} s={1.1} fill={pillText} />
            <Sparkle x={9} y={9} s={0.45} fill={pillText} />
          </g>}

          {/* pros and cons run out into the frame on both sides */}
          {!full && <rect x="31" y="705" width="518" height="46" fill={url("silver")} />}
          <path d="M31 711H279Q285 711 285 717V739Q285 745 279 745H31Z" fill={full ? url("navy") : url("pill")} stroke={full ? "#e9c66a" : c2} strokeWidth="1.5" />
          <path d="M301 711Q295 711 295 717V739Q295 745 301 745H549V711Z" fill={full ? url("dark") : url("pill")} stroke={full ? "#e9c66a" : c2} strokeWidth="1.5" />
          <path d="M290 718L296 728 290 738 284 728Z" fill={metal} />
          <text x="158" y="729" textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="22" fill={pillText}>{pills[0]}</text>
          <text x="422" y="729" textAnchor="middle" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="22" fill={pillText}>{pills[1]}</text>

          {/* credit strip and tier plate */}
          <rect x="36" y="755" width="400" height="23" rx="5" fill={full ? url("credit") : c2} opacity={full ? 1 : 0.55} />
          {year && <text x="48" y="767" dominantBaseline="central" fontFamily="Barlow" fontWeight="700" fontSize="15" fill="#fff">©{year}, Patepic</text>}
          <path fill={metal} d="M402 769H549V783H395Z" />
          <rect x="452" y="762" width="60" height="4" rx="2" fill="#123056" />
          <text x="540" y="777" textAnchor="end" dominantBaseline="central" fontFamily="Barlow" fontWeight="800" fontSize="15" fill="#0f2440">{plate} {full ? "★" : "◆"}</text>
          <g fill="#8fb4e6">
            <Sparkle x={290} y={814} s={0.45} fill="#e05a4a" />
            <circle cx="268" cy="813" r="1.6" /><circle cx="312" cy="813" r="1.6" />
          </g>
        </svg>

        <span ref={titleRef} className="v3-vcard-title" style={box(336, 27, 194, 50)}><span>{title}</span></span>
        {full ? (
          <span className="v3-vcard-fa-text" style={box(58, 560, 440, 138)}>
            {stats && <small>{stats}</small>}
            {body && <span className="v3-vcard-sum">{body}</span>}
          </span>
        ) : (
          <span className="v3-vcard-box" style={box(52, 624, 450, 78)}>
            {body && <span className="v3-vcard-sum">{body}</span>}
          </span>
        )}
        {footer && <span className="v3-vcard-footer" style={box(year ? 190 : 48, 756, 200, 21)}>{footer}</span>}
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
export function useCardTilt() {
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

/** The back every card shares: the Sakura emblem with a name, a label and a hint to turn it over. Goes inside a .v3-vcard-face. */
export const CardBack = ({ name, sub, tap }) => (
  <span className="v3-cardback-frame">
    <ElementBadge element={ELEMENTS.sakura} className="v3-cardback-badge" />
    <span className="v3-cardback-name logo-type">{name}</span>
    <span className="v3-cardback-sub">{sub}</span>
    {tap && <span className="v3-cardback-tap">{tap}</span>}
  </span>
);

/** A face-down card standing in for a review while the list loads. */
export const LoadingCard = () => (
  <div className="pc-wrap v3-vcard is-loading" aria-hidden="true">
    <span className="v3-vcard-face"><CardBack name={creator.name} sub="Review card" /></span>
  </div>
);

/** Rainbow foil that lights up on A tier and better cards while you hover them: the art window on regular cards, the whole card on full art. */
export const CardShine = ({ holo }) => (holo ? <span className="v3-vcard-holo" aria-hidden="true" /> : null);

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
    <div className={`pc-wrap v3-vcard${full ? " is-full" : ""}${size === "lg" ? " is-lg" : ""}`} data-tier={tier} style={{ "--el-ink": el.ink }}>
      <Link to={`/reviews/${review.slug}`} className="v3-vcard-face" data-testid={`review-card-${review.slug}`} aria-label={`${review.title}, ${review.rating} out of 10${fresh ? ", new" : ""}`} {...tilt}>
        <VCardFace
          element={el}
          score={review.rating}
          diamond={full}
          full={full}
          title={review.title}
          cover={coverUrl(review)}
          stats={[review.platform, genres.join(", "), year, review.playTime].filter(Boolean).join(" · ")}
          body={review.summary}
          pills={[`Pros: ${pros > 0 ? `+${pros}` : 0}`, `Cons: ${cons > 0 ? `−${cons}` : 0}`]}
          year={year}
          plate={tier === "★" ? "Favorite" : `${tier} · ${getTierLabel(tier)}`}
        />
        <CardShine holo={holo} />
      </Link>
      {fresh && <span className="v3-new-sticker" aria-hidden="true">New</span>}
    </div>
  );
}
