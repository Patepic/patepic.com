// Each tier is an element, vCard style. `c` is [main, dark, light]: the card body, its deep edge, and the badge orb.
// `ink` is the text colour that reads on the main colour. Glyphs are one dark silhouette plus one light inner detail.

const Star4 = ({ x, y, r, fill }) => (
  <path transform={`translate(${x} ${y}) scale(${r})`} d="M0-1C.1-.3.3-.1 1 0 .3.1.1.3 0 1-.1.3-.3.1-1 0-.3-.1-.1-.3 0-1z" fill={fill} />
);

const SAKURA_PETAL = "M12 12C9.6 9.2 9.4 5.6 10.9 3.8L12 5 13.1 3.8C14.6 5.6 14.4 9.2 12 12Z";

export const ELEMENTS = {
  heart: {
    name: "Heart", c: ["#e8305f", "#8a1033", "#ffe0e9"], ink: "#fff", viewBox: "2 1.2 20 20.4",
    Glyph: ({ D, L }) => (
      <>
        <path fill={D} d="M12 20.8s-8.3-5-8.3-11.2A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8.3 2.6c0 6.2-8.3 11.2-8.3 11.2z" />
        <path d="M7.1 9.5a2.7 2.7 0 0 1 2.5-2.1" stroke={L} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path fill={L} opacity=".55" d="M12 16.4s-3.4-2.1-3.4-4.6a1.9 1.9 0 0 1 3.4-1.1 1.9 1.9 0 0 1 3.4 1.1c0 2.5-3.4 4.6-3.4 4.6z" />
        <path fill={D} d="M19.6 5.6s-1.9-1.1-1.9-2.5a1 1 0 0 1 1.9-.6 1 1 0 0 1 1.9.6c0 1.4-1.9 2.5-1.9 2.5z" />
      </>
    ),
  },
  diamond: {
    name: "Diamond", c: ["#bfe4f4", "#3f7fab", "#ffffff"], ink: "#231a40", viewBox: "1.4 1.6 21.2 20.8",
    Glyph: ({ D, L }) => (
      <>
        <path fill={D} d="M6.2 4h11.6l4 5.4L12 21.2 2.2 9.4z" />
        <path d="M2.2 9.4h19.6M8.8 4 7 9.4l5 11.8M15.2 4 17 9.4l-5 11.8M8.8 4 12 9.4 15.2 4" stroke={L} strokeWidth=".9" fill="none" strokeLinejoin="round" />
        <path fill={L} opacity=".6" d="M7 9.4 8.8 4 12 9.4z" />
        <Star4 x={20.6} y={3} r={1.9} fill={D} />
        <Star4 x={3.2} y={3.6} r={1.1} fill={D} />
      </>
    ),
  },
  water: {
    name: "Water", c: ["#3d97ea", "#14468f", "#dcedfd"], ink: "#fff", viewBox: "2.6 1.6 19.6 21",
    Glyph: ({ D, L }) => (
      <>
        <path fill={D} d="M11.4 2.3c-2.5 3.6-6.6 8-6.6 12.2a6.6 6.6 0 0 0 13.2 0c0-4.2-4.1-8.6-6.6-12.2z" />
        <path d="M8 15.1c1.2 1.7 3.3 2 4.7 1 1.3-.9 1.3-2.8.1-3.4-1-.5-2.1.2-1.8 1.1" stroke={L} strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M8.3 10.4c.5-1.1 1.2-2 1.9-2.9" stroke={L} strokeWidth="1.3" fill="none" strokeLinecap="round" />
        <circle cx="19.3" cy="4.6" r="1.2" fill={D} />
        <circle cx="20.8" cy="8" r=".7" fill={D} />
      </>
    ),
  },
  sakura: {
    name: "Sakura", c: ["#f59ab9", "#c2457a", "#fff0f5"], ink: "#231a40", viewBox: "3.6 3.6 17 17.4",
    Glyph: ({ D, L }) => (
      <>
        <g fill={D}>{[0, 72, 144, 216, 288].map((a) => <path key={a} d={SAKURA_PETAL} transform={`rotate(${a} 12 12.4)`} />)}</g>
        <circle cx="12" cy="12.4" r="2.5" fill={L} />
        <g fill={D}>
          <circle cx="12" cy="10.9" r=".55" /><circle cx="13.4" cy="11.9" r=".55" /><circle cx="12.9" cy="13.6" r=".55" />
          <circle cx="11.1" cy="13.6" r=".55" /><circle cx="10.6" cy="11.9" r=".55" />
        </g>
      </>
    ),
  },
  grass: {
    name: "Grass", c: ["#62c24f", "#226f27", "#e4f5d9"], ink: "#231a40", viewBox: "1.4 1.2 21.4 21.4",
    Glyph: ({ D, L }) => (
      <>
        <path d="M12 21V11.4" stroke={D} strokeWidth="2.4" strokeLinecap="round" />
        <path fill={D} d="M12 13.4C7.4 13.8 3.4 11.2 2.8 6.2c4.8-.4 8.8 2.4 9.2 7.2z" />
        <path fill={D} d="M12 11.8C12.2 5.8 16.2 2.4 21.4 2.4c.2 5.8-3.8 9.6-9.4 9.4z" />
        <path d="M11.2 12.6 5.4 7.8M12.8 10.8l6.2-6.2" stroke={L} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <path d="M7.2 21.4c1.6-1.3 8-1.3 9.6 0" stroke={D} strokeWidth="1.6" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  lightning: {
    name: "Lightning", c: ["#f6c21c", "#c07a00", "#fff4c6"], ink: "#231a40", viewBox: "1.4 1 21.6 22",
    Glyph: ({ D, L }) => (
      <>
        <path fill={D} d="M15.2 1.8 6.4 13h5L8.6 22.2l9.6-12.4H13l2.2-8z" />
        <path fill={L} opacity=".75" d="M13.1 6.4 10 10.8h2.4l-.7 2.6 2.7-3.6h-2.3l1-3.4z" />
        <path d="M20.6 13.8l-1.7 1.8 1.5.4-1.5 1.9M4 3.8l1.4 1.6-1.3.5 1.3 1.6" stroke={D} strokeWidth="1.1" fill="none" strokeLinecap="round" strokeLinejoin="round" />
      </>
    ),
  },
  fire: {
    name: "Fire", c: ["#f5832e", "#c4261e", "#fde0cf"], ink: "#231a40", viewBox: "2.6 1.6 19.6 20",
    Glyph: ({ D, L }) => (
      <>
        <path fill={D} d="M12 2.2c.6 2.6 2.4 3.9 3.8 5.4 1.8 1.9 2.9 4 2.9 6.6A6.7 6.7 0 0 1 12 21a6.7 6.7 0 0 1-6.7-6.8c0-2.4 1-4.3 2.6-5.8.1 1.6.8 2.8 2 3.4-.5-3.3.4-6.8 2.1-9.6z" />
        <path fill={D} d="M17.7 4.9c1.3.6 2 1.8 1.9 3.2-.8-.7-1.8-1-2.7-.8.7-.6 1-1.5.8-2.4z" />
        <path fill={L} d="M12 11.3c.4 1.8 2.5 2.7 2.5 5.1a2.5 2.5 0 0 1-5 0c0-1.3.6-2.1 1.5-2.7 0 .8.4 1.4 1 1.6-.5-1.3-.4-2.7 0-4z" />
        <circle cx="6.4" cy="4.8" r="1" fill={D} />
        <circle cx="4.6" cy="8" r=".6" fill={D} />
      </>
    ),
  },
  glitch: {
    name: "Glitch", c: ["#b847e0", "#43208f", "#f3e4ff"], ink: "#fff", viewBox: "0 1.2 23.6 22",
    Glyph: ({ D, L }) => (
      <>
        <g fill={D}>
          <rect x="4" y="3.5" width="12" height="4" /><rect x="7" y="7.5" width="12" height="4.5" />
          <rect x="2.5" y="12" width="12" height="4" /><rect x="6.5" y="16" width="10" height="3.5" />
          <rect x="19.5" y="4" width="2" height="2" /><rect x="1.5" y="19.5" width="2" height="2" /><rect x="20" y="16.5" width="1.6" height="1.6" />
        </g>
        <g fill={L}><rect x="9" y="9.2" width="7" height="1.1" /><rect x="4.5" y="13.6" width="4" height="1.1" /><rect x="11" y="5" width="3" height="1.1" /></g>
      </>
    ),
  },
};

const TIER_ELEMENT = { "★": "heart", "S+": "diamond", "S": "water", "A": "sakura", "B": "grass", "C": "lightning", "D": "fire", "F": "glitch" };

export const getElement = (tier) => ELEMENTS[TIER_ELEMENT[tier]] || ELEMENTS.glitch;

const hexPoints = (r) => {
  const w = r * 0.866;
  return `${50},${50 - r} ${50 + w},${50 - r / 2} ${50 + w},${50 + r / 2} ${50},${50 + r} ${50 - w},${50 + r / 2} ${50 - w},${50 - r / 2}`;
};

// a rupee is a hex stretched tall and narrow; the same shape again at a smaller size makes its centre facet
const rupeePoints = (cx, cy, r) => {
  const w = r * 0.62;
  return `${cx},${cy - r} ${cx + w},${cy - r / 2} ${cx + w},${cy + r / 2} ${cx},${cy + r} ${cx - w},${cy + r / 2} ${cx - w},${cy - r / 2}`;
};

/**
 * A faceted rupee built like the card's own trim: a dark edge, a silver rim, a thin gold line, then the gem in the
 * element's colours with a shaded left side, a light centre facet and a glint.
 */
export function Rupee({ cx, cy, r, c: [c1, c2, c3], className = "", children }) {
  const g = r * 0.8;
  const w = g * 0.62;
  const outer = rupeePoints(cx, cy, g).split(" ");
  const inner = rupeePoints(cx, cy, g * 0.55).split(" ");
  return (
    <g className={className}>
      <polygon points={rupeePoints(cx, cy, r)} style={{ fill: "var(--deck-ink)" }} />
      <polygon points={rupeePoints(cx, cy, r * 0.93)} fill="#e6e9ee" />
      <polygon points={rupeePoints(cx, cy, r * 0.85)} fill="#b4823a" />
      <polygon points={rupeePoints(cx, cy, g)} fill={c1} />
      <polygon points={`${cx},${cy - g} ${cx - w},${cy - g / 2} ${cx - w},${cy + g / 2} ${cx},${cy + g}`} fill={c2} opacity=".28" />
      <polygon points={rupeePoints(cx, cy, g * 0.55)} fill={`color-mix(in srgb, ${c3} 55%, ${c1})`} />
      <path d={outer.map((p, i) => `M${p} L${inner[i]}`).join(" ")} stroke={c3} strokeOpacity=".6" strokeWidth={r * 0.035} />
      <polygon points={`${cx - w * 0.5},${cy - g * 0.62} ${cx - w * 0.15},${cy - g * 0.8} ${cx - w * 0.15},${cy - g * 0.52}`} fill="#fff" opacity=".7" />
      {children}
    </g>
  );
}

/**
 * An element badge. On its own it's the element's rupee with the glyph on the centre facet; with an icon inside (the
 * About page's hobbies and watch links) it's the round-cornered hex: silver rim, bronze line and a tinted orb.
 */
export function ElementBadge({ element, children, className = "" }) {
  const [c1, c2, c3] = element.c;
  return (
    <span className={`el-badge ${className}`} style={{ "--el-dark": c2 }} aria-hidden="true">
      {children ? (
        <svg className="el-badge-hex" viewBox="0 0 100 100">
          <defs>
            <linearGradient id={`elb-rim-${element.name}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff" /><stop offset="1" stopColor="#c8cfd9" /></linearGradient>
            <radialGradient id={`elb-orb-${element.name}`} cx=".42" cy=".38" r=".7"><stop offset="0" stopColor={c3} /><stop offset=".55" stopColor={`color-mix(in srgb, ${c3} 70%, ${c1})`} /><stop offset="1" stopColor={`color-mix(in srgb, ${c3} 35%, ${c1})`} /></radialGradient>
          </defs>
          <polygon points={hexPoints(49)} style={{ fill: "var(--deck-ink)" }} />
          <polygon points={hexPoints(46)} fill={`url(#elb-rim-${element.name})`} />
          <polygon points={hexPoints(41)} fill="#b4823a" />
          <polygon points={hexPoints(38.5)} fill={`url(#elb-orb-${element.name})`} />
        </svg>
      ) : (
        <svg className="el-badge-hex" viewBox="0 0 100 100">
          <Rupee cx={50} cy={50} r={49} c={element.c}>
            <svg x="37.5" y="37.5" width="25" height="25" viewBox={element.viewBox}><element.Glyph D={c2} L="#fff" /></svg>
          </Rupee>
        </svg>
      )}
      {children}
    </span>
  );
}
