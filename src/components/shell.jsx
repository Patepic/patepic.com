import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { creator } from "../data/creator";
import { Blossom, Petal } from "./ui/decor";
import { PackWrapper } from "./PackOpener";
import { SocialStickers } from "./paper";
import { ELEMENTS, ElementBadge, Rupee } from "../lib/elements";

const NAV = [
  { to: "/", label: "Home" },
  { to: "/reviews", label: "Reviews" },
  { to: "/tier-list", label: "Tier List" },
  { to: "/awards", label: "Awards" },
  { to: "/year-in-gaming", label: "Year in Gaming" },
  { to: "/about", label: "About" },
  { to: "/contact", label: "Contact" },
  { to: "/guidelines", label: "Guidelines" },
];

const PETALS = [
  { left: "6%", delay: "0s", size: 14 },
  { left: "30%", delay: "-3s", size: 11 },
  { left: "68%", delay: "-5s", size: 14 },
  { left: "92%", delay: "-1.5s", size: 11 },
];

// blossoms resting on the banner's wavy edge, where its petals fall, and on the footer's: [left, how far down the
// banner's wave, size, colour]; the wave repeats every quarter of the width, so the spots line up with its dips and
// crests at any width, and the footer's wave is the same one flipped
const EDGE_BLOSSOMS = [["6.4%", 27, 30, "#f7b6d5"], ["18.5%", 16, 20, "#ffd1e6"], ["81.4%", 27, 30, "#ffd1e6"], ["93.5%", 16, 20, "#f7b6d5"]];

export const EdgeBlossoms = ({ flipped = false }) => (
  <div className="edge-blossoms" aria-hidden="true">
    {EDGE_BLOSSOMS.map(([left, down, size, color]) => (
      <Blossom key={left} detailed stroke="var(--ink)" strokeWidth={10} style={{ left, top: flipped ? 1 - down : down, width: size, color }} />
    ))}
  </div>
);

const navClass = (base) => ({ isActive }) => `${base}${isActive ? " is-on" : ""}`;

/** The banner: the logo on every page, plus a Menu button on phones, where the tabs don't fit. */
export const Banner = ({ home = false }) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className={`banner ${home ? "is-home" : "is-slim"}`}>
      <div className="petals" aria-hidden="true">
        {PETALS.map((p) => (
          <Petal key={p.left} style={{ left: p.left, width: p.size, animationDelay: p.delay }} />
        ))}
      </div>

      <div className="bar">
        <Link to="/" className="logo logo-type flipin d1" data-text={creator.name.toUpperCase()} aria-label={`${creator.name} home`}>
          {creator.name.toUpperCase()}
          <small>Reviewer · Streamer · VTuber</small>
        </Link>
        <button type="button" className="menu-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          Menu
        </button>
      </div>

      <nav id="menu" className={`menu${open ? " is-open" : ""}`} aria-label="Main">
        {open && NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} onClick={close} className={navClass("menu-link")}>{item.label}</NavLink>
        ))}
      </nav>
    </header>
  );
};

/** The pages as binder index tabs along the top edge of the sheet; the current one is joined to it. */
const SheetTabs = () => (
  <nav className="tabs" aria-label="Main">
    {NAV.map((item) => (
      <NavLink key={item.to} to={item.to} end={item.to === "/"} className={navClass("tab")}>{item.label}</NavLink>
    ))}
  </nav>
);

/*
 * The stage is a card table mid-session. The top of every page has a little scene (a torn-open pack, a messy pile of
 * cards, a few dropped rupees), and further down a single card and a blossom repeat so long pages never go bare.
 */
const TABLE_SCENE = [
  { kind: "pack", side: "left", x: 676, y: 100, r: -12 },
  { kind: "pile", side: "right", x: 688, y: 230 },
  { kind: "rupees", side: "left", x: 650, y: 720 },
  { kind: "blossom", color: "text-pink-dusty", side: "right", x: 694, y: 900 },
  { kind: "back", side: "right", x: 652, y: 1120, r: 10 },
];
const TABLE_REPEAT = [
  { kind: "back", side: "left", x: 660, y: 0, r: -14 },
  { kind: "blossom", color: "text-sakura", side: "right", x: 690, y: 520, size: 30 },
];
// the scene takes the first stretch of the page; the repeating pieces start below it, one set per band
const SCENE_HEIGHT = 1500;
const TOSS_BAND = 1500;

const CardBackMini = ({ className = "", style }) => <span className={`mini-back ${className}`} style={style}><ElementBadge element={ELEMENTS.sakura} /></span>;

const TossedPiece = ({ piece, top, flip }) => {
  const tilt = (piece.r ?? 0) * (flip ? -1 : 1);
  const style = { [piece.side]: `calc(50% - ${piece.x}px)`, top, rotate: `${tilt}deg` };
  if (piece.kind === "blossom") {
    return <Blossom className={`toss is-blossom ${piece.color}`} stroke="var(--ink)" strokeWidth={10} style={{ ...style, width: piece.size }} />;
  }
  if (piece.kind === "pack") return <span className="toss is-pack" style={style}><PackWrapper phase="opened" /></span>;
  if (piece.kind === "pile") {
    return (
      <span className="toss is-pile" style={style}>
        {[-9, 5, 14].map((r, i) => <CardBackMini key={r} style={{ rotate: `${r}deg`, translate: `${i * 10}px ${i * -6}px` }} />)}
      </span>
    );
  }
  if (piece.kind === "rupees") {
    return (
      <span className="toss is-rupees" style={style}>
        {/* a few rupees dropped on the table: green, blue and red */}
        <svg viewBox="0 0 100 110" aria-hidden="true">
          <Rupee cx={30} cy={62} r={30} c={ELEMENTS.grass.c} />
          <g transform="rotate(18 70 46)"><Rupee cx={70} cy={46} r={26} c={ELEMENTS.water.c} /></g>
          <g transform="rotate(-24 62 88)"><Rupee cx={62} cy={88} r={20} c={ELEMENTS.heart.c} /></g>
        </svg>
      </span>
    );
  }
  return <CardBackMini className="toss" style={style} />;
};

// how much slower than the page the tossed pieces scroll, so the sheet seems to float above them
const DRIFT = 0.15;

/** Cards and blossoms tossed on the stage on both sides of the sheet, the whole way down. */
const TossedCards = () => {
  const ref = useRef(null);
  const [height, setHeight] = useState(0);
  useLayoutEffect(() => {
    const el = ref.current?.parentElement;
    if (!el) return;
    const measure = () => setHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // the pieces lag behind the scroll; only where they show, and never when someone has asked for less motion
  useEffect(() => {
    const el = ref.current;
    const still = window.matchMedia("(prefers-reduced-motion: reduce), (max-width: 1299px)");
    if (!el) return undefined;
    let frame = 0;
    const place = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.style.transform = still.matches ? "" : `translate3d(0, ${Math.round(window.scrollY * DRIFT)}px, 0)`;
      });
    };
    place();
    window.addEventListener("scroll", place, { passive: true });
    still.addEventListener("change", place);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", place);
      still.removeEventListener("change", place);
    };
  }, []);

  const limit = height - 80;
  const pieces = [];
  TABLE_SCENE.forEach((piece, i) => {
    if (piece.y < limit - 60) pieces.push(<TossedPiece key={`scene-${i}`} piece={piece} top={piece.y} />);
  });
  for (let band = 0; SCENE_HEIGHT + band * TOSS_BAND < limit; band++) {
    TABLE_REPEAT.forEach((piece, i) => {
      // every other band mirrors the sides and tilts, so the repeat doesn't read as a pattern
      const flip = band % 2 === 1;
      const top = SCENE_HEIGHT + band * TOSS_BAND + piece.y;
      if (top > limit - 60) return;
      const placed = flip ? { ...piece, side: piece.side === "left" ? "right" : "left" } : piece;
      pieces.push(<TossedPiece key={`${band}-${i}`} piece={placed} top={top} flip={flip} />);
    });
  }
  return <div ref={ref} className="toss-layer" aria-hidden="true">{pieces}</div>;
};

/** Brown stage with spotlights and tossed cards, holding the wide rounded cream sheet. */
export const PageBody = ({ children }) => (
  <div className="page">
    <TossedCards />
    <SheetTabs />
    <div className="sheet">{children}</div>
  </div>
);

const FOOTER_LINKS = [
  { to: "/reviews", label: "Reviews" },
  { to: "/about", label: "About" },
  { to: "/tier-list", label: "Tier List" },
  { to: "/contact", label: "Contact" },
  { to: "/awards", label: "Awards" },
  { to: "/guidelines", label: "Guidelines" },
  { to: "/year-in-gaming", label: "Year in Gaming" },
  { to: "/credits", label: "Credits" },
];

const scrollTop = () => window.scrollTo({ top: 0, behavior: "smooth" });

export const Footer = () => (
  <footer className="footer">
    <EdgeBlossoms flipped />
    <div className="fgrid">
      <div>
        <h2 className="fh logo-type">Socials</h2>
        <SocialStickers className="justify-center" />
      </div>
      <div>
        <h2 className="fh logo-type">Links</h2>
        <nav className="flinks" aria-label="Footer">
          {FOOTER_LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
        </nav>
      </div>
      <button type="button" className="gameover logo-type" onClick={scrollTop} title="Back to top">
        GAME OVER.<br />CONTINUE?
      </button>
    </div>
    <div className="bigname logo-type">{creator.name.toUpperCase()}</div>
    <p className="copy">© {new Date().getFullYear()} {creator.name} · contact@patepic.com</p>
  </footer>
);

/** Pink poker chip in the corner; appears after scrolling, spins faster on hover. */
export const BackToTopChip = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const onScroll = () => setVisible(window.scrollY > 400);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return (
    <button type="button" onClick={scrollTop} aria-label="Back to top" tabIndex={visible ? 0 : -1} className={`to-top${visible ? " is-visible" : ""}`}>
      {/* a rupee waiting to be picked up, with an up chevron on its centre facet */}
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <Rupee cx={50} cy={50} r={48} c={ELEMENTS.sakura.c}>
          {/* a small up chevron on the centre facet: a plum stroke under a white one */}
          <path d="M43.5 54 L50 47 L56.5 54" fill="none" stroke="var(--ink)" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M43.5 54 L50 47 L56.5 54" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </Rupee>
      </svg>
    </button>
  );
};
