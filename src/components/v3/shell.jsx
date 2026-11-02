import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUp, Menu, X } from "lucide-react";
import { creator } from "../../data/creator";
import { Blossom, PokerChip } from "../ui/decor";
import { PackWrapper } from "../PackOpener";
import { SocialStickers } from "./paper";
import { ELEMENTS, ElementBadge } from "../../lib/elements";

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
  { left: "6%", delay: "0s", size: 20 },
  { left: "30%", delay: "-3s", size: 14 },
  { left: "68%", delay: "-5s", size: 20 },
  { left: "92%", delay: "-1.5s", size: 14 },
];

const BANNER_ELEMENTS = ["heart", "diamond", "water", "sakura", "grass", "lightning", "fire", "glitch"];
// how far each badge rises, so the row bows up gently in the middle
const ARC = [0, 5, 9, 11, 11, 9, 5, 0];

const navClass = (base) => ({ isActive }) => `${base}${isActive ? " is-on" : ""}`;

/** The banner: the logo on every page, plus a Menu button on phones, where the tabs don't fit. */
export const Banner = ({ home = false }) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <header className={`v3-banner ${home ? "is-home" : "is-slim"}`}>
      <div className="v3-petals" aria-hidden="true">
        {PETALS.map((p) => (
          <Blossom key={p.left} style={{ left: p.left, width: p.size, animationDelay: p.delay }} />
        ))}
      </div>

      <div className="v3-bar">
        <Link to="/" className="v3-logo logo-type flipin d1" data-text={creator.name.toUpperCase()} aria-label={`${creator.name} home`}>
          {creator.name.toUpperCase()}
          <small>Reviewer · Streamer · VTuber</small>
        </Link>
        {/* the tier elements in a gentle arc, best to worst, like the energy row on a card */}
        <div className="v3-banner-elements flipin d2" aria-hidden="true">
          {BANNER_ELEMENTS.map((key, i) => (
            <span key={key} className="v3-banner-el" style={{ translate: `0 ${-ARC[i]}px` }}><ElementBadge element={ELEMENTS[key]} /></span>
          ))}
        </div>
        <button type="button" className="v3-menu-toggle" aria-expanded={open} aria-controls="v3-menu" onClick={() => setOpen((o) => !o)}>
          {open ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
          Menu
        </button>
      </div>

      <nav id="v3-menu" className={`v3-menu${open ? " is-open" : ""}`} aria-label="Main">
        {open && NAV.map((item) => (
          <NavLink key={item.to} to={item.to} end={item.to === "/"} onClick={close} className={navClass("v3-menu-link")}>{item.label}</NavLink>
        ))}
      </nav>
    </header>
  );
};

/** The pages as binder index tabs along the top edge of the sheet; the current one is joined to it. */
const SheetTabs = () => (
  <nav className="v3-tabs" aria-label="Main">
    {NAV.map((item) => (
      <NavLink key={item.to} to={item.to} end={item.to === "/"} className={navClass("v3-tab")}>{item.label}</NavLink>
    ))}
  </nav>
);

/*
 * The stage is a card table mid-session. The top of every page has a little scene (a torn-open pack, a messy pile of
 * cards, a stack of chips), and further down a single card and a blossom repeat so long pages never go bare.
 */
const TABLE_SCENE = [
  { kind: "pack", side: "left", x: 676, y: 100, r: -12 },
  { kind: "pile", side: "right", x: 688, y: 230 },
  { kind: "chips", side: "left", x: 650, y: 720 },
  { kind: "blossom", color: "text-pink-dusty", side: "right", x: 694, y: 900 },
  { kind: "back", side: "right", x: 652, y: 1120, r: 10 },
];
const TABLE_REPEAT = [
  { kind: "back", side: "left", x: 660, y: 0, r: -14 },
  { kind: "blossom", color: "text-mango-yellow", side: "right", x: 690, y: 520, size: 30 },
];
// the scene takes the first stretch of the page; the repeating pieces start below it, one set per band
const SCENE_HEIGHT = 1500;
const TOSS_BAND = 1500;

const CardBackMini = ({ className = "", style }) => <span className={`v3-mini-back ${className}`} style={style}><ElementBadge element={ELEMENTS.sakura} /></span>;

const TossedPiece = ({ piece, top, flip }) => {
  const tilt = (piece.r ?? 0) * (flip ? -1 : 1);
  const style = { [piece.side]: `calc(50% - ${piece.x}px)`, top, rotate: `${tilt}deg` };
  if (piece.kind === "blossom") {
    return <Blossom className={`v3-toss is-blossom ${piece.color}`} stroke="var(--ink)" strokeWidth={10} style={{ ...style, width: piece.size }} />;
  }
  if (piece.kind === "pack") return <span className="v3-toss is-pack" style={style}><PackWrapper phase="opened" /></span>;
  if (piece.kind === "pile") {
    return (
      <span className="v3-toss is-pile" style={style}>
        {[-9, 5, 14].map((r, i) => <CardBackMini key={r} style={{ rotate: `${r}deg`, translate: `${i * 10}px ${i * -6}px` }} />)}
      </span>
    );
  }
  if (piece.kind === "chips") {
    return (
      <span className="v3-toss is-chips" style={style}>
        {["c1", "c3", "c2"].map((c, i) => <span key={c} className={`v3-chip ${c}`} style={{ translate: `${i * 4}px ${i * -9}px` }}><PokerChip /></span>)}
      </span>
    );
  }
  return <CardBackMini className="v3-toss" style={style} />;
};

// how much slower than the page the tossed pieces scroll, so the sheet seems to float above them
const DRIFT = 0.15;

/** Cards and blossoms tossed on the stage on both sides of the sheet, the whole way down. */
export const TossedCards = () => {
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
  return <div ref={ref} className="v3-toss-layer" aria-hidden="true">{pieces}</div>;
};

/** Brown stage with spotlights and tossed cards, holding the wide rounded cream sheet. */
export const PageBody = ({ children }) => (
  <div className="v3-page">
    <TossedCards />
    <SheetTabs />
    <div className="v3-sheet">{children}</div>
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
  <footer className="v3-footer">
    <div className="v3-fgrid">
      <div>
        <h2 className="v3-fh logo-type">Socials</h2>
        <SocialStickers className="justify-center" />
      </div>
      <div>
        <h2 className="v3-fh logo-type">Links</h2>
        <nav className="v3-flinks" aria-label="Footer">
          {FOOTER_LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
        </nav>
      </div>
      <button type="button" className="v3-gameover logo-type" onClick={scrollTop} title="Back to top">
        GAME OVER.<br />CONTINUE?
      </button>
    </div>
    <div className="v3-bigname logo-type">{creator.name.toUpperCase()}</div>
    <p className="v3-copy">copyright © {new Date().getFullYear()} {creator.name} · contact@patepic.com</p>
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
    <button type="button" onClick={scrollTop} aria-label="Back to top" tabIndex={visible ? 0 : -1} className={`v3-to-top${visible ? " is-visible" : ""}`}>
      <PokerChip />
      <span aria-hidden="true"><ArrowUp className="w-6 h-6" strokeWidth={3} /></span>
    </button>
  );
};
