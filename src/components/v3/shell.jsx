import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUp, Menu, X } from "lucide-react";
import { creator } from "../../data/creator";
import { Blossom, PokerChip } from "../ui/decor";
import { SocialStickers } from "./paper";

const NAV = [
  { to: "/", label: "Home", color: "c1", tilt: -3 },
  { to: "/reviews", label: "Reviews", color: "c2", tilt: 2 },
  { to: "/tier-list", label: "Tier List", color: "c3", tilt: 2 },
  { to: "/awards", label: "Awards", color: "c4", tilt: -2 },
  { to: "/year-in-gaming", label: "Year in Gaming", color: "c5", tilt: 3 },
  { to: "/about", label: "About", color: "c6", tilt: -2 },
  { to: "/contact", label: "Contact", color: "c2", tilt: -3 },
  { to: "/guidelines", label: "Guidelines", color: "c1", tilt: 2 },
];

const PETALS = [
  { left: "6%", delay: "0s", size: 20 },
  { left: "30%", delay: "-3s", size: 14 },
  { left: "68%", delay: "-5s", size: 20 },
  { left: "92%", delay: "-1.5s", size: 14 },
];

const NavButton = ({ item, delay, onClick }) => (
  <NavLink
    to={item.to}
    end={item.to === "/"}
    onClick={onClick}
    className={({ isActive }) => `v3-navbtn ${item.color} flipin d${delay}${isActive ? " is-on" : ""}`}
    style={{ "--tilt": `${item.tilt}deg` }}
  >
    {item.label}
  </NavLink>
);

/** Pink banner. Home gets the big logo with four sticker buttons on each side; inner pages get the slim bar. */
export const Banner = ({ home = false }) => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const toggle = (
    <button type="button" className="v3-navbtn c3 v3-menu-toggle" aria-expanded={open} aria-controls="v3-menu" onClick={() => setOpen((o) => !o)}>
      {open ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
      Menu
    </button>
  );

  return (
    <header className={`v3-banner ${home ? "is-home" : "is-slim"}`}>
      <div className="v3-petals" aria-hidden="true">
        {PETALS.map((p) => (
          <Blossom key={p.left} style={{ left: p.left, width: p.size, animationDelay: p.delay }} />
        ))}
      </div>

      {home ? (
        <nav className="v3-bar" aria-label="Main">
          <div className="v3-navcol">
            {NAV.slice(0, 4).map((item, i) => <NavButton key={item.to} item={item} delay={[1, 2, 2, 3][i]} />)}
          </div>
          <Link to="/" className="v3-logo logo-type flipin d1" aria-label={`${creator.name} home`}>
            {creator.name.toUpperCase()}
            <small>Reviewer · Streamer · VTuber</small>
          </Link>
          <div className="v3-navcol">
            {NAV.slice(4).map((item, i) => <NavButton key={item.to} item={item} delay={[2, 3, 3, 4][i]} />)}
          </div>
          {toggle}
        </nav>
      ) : (
        <nav className="v3-sbar" aria-label="Main">
          <Link to="/" className="v3-mini-logo logo-type flipin d1">{creator.name.toUpperCase()}</Link>
          <div className="v3-btns">
            {NAV.map((item, i) => <NavButton key={item.to} item={item} delay={[1, 2, 2, 3, 3, 4, 4, 4][i]} />)}
          </div>
          {toggle}
        </nav>
      )}

      <div id="v3-menu" className={`v3-menu${open ? " is-open" : ""}`}>
        {open && NAV.map((item) => <NavButton key={item.to} item={item} delay={1} onClick={close} />)}
      </div>
    </header>
  );
};

/* One set of tossed pieces per side; it repeats down the page with small shifts and flipped tilts. */
const TOSS_SET = [
  { kind: "card", side: "left", x: 650, y: 120, r: -16 },
  { kind: "face", suit: "♥", side: "left", x: 628, y: 420, r: 11 },
  { kind: "blossom", color: "text-pink-dusty", side: "left", x: 660, y: 330 },
  { kind: "blossom", color: "text-mango-yellow", side: "left", x: 640, y: 900, size: 30 },
  { kind: "face", suit: "♠", side: "right", x: 652, y: 220, r: 14 },
  { kind: "card", side: "right", x: 640, y: 760, r: -9 },
  { kind: "blossom", color: "text-mango-yellow", side: "right", x: 664, y: 560 },
  { kind: "blossom", color: "text-pink-dusty", side: "right", x: 630, y: 1180, size: 30 },
];
const TOSS_BAND = 1260;

const TossedPiece = ({ piece, band, index }) => {
  const shift = band === 0 ? 0 : (band + index) % 2 ? 60 : -40;
  const tilt = (piece.r ?? 0) * (band % 2 ? -1 : 1);
  const style = { [piece.side]: `calc(50% - ${piece.x}px)`, top: piece.y + band * TOSS_BAND + shift, rotate: `${tilt}deg` };
  if (piece.kind === "blossom") {
    return <Blossom className={`v3-toss is-blossom ${piece.color}`} stroke="var(--ink)" strokeWidth={10} style={{ ...style, width: piece.size }} />;
  }
  if (piece.kind === "face") {
    return <span className={`v3-toss is-card is-face ${piece.suit === "♥" ? "is-red" : "is-black"}`} style={style}>{piece.suit}</span>;
  }
  return <span className="v3-toss is-card" style={style} />;
};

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

  const limit = height - 80;
  const pieces = [];
  for (let band = 0; band * TOSS_BAND < limit; band++) {
    TOSS_SET.forEach((piece, i) => {
      const top = piece.y + band * TOSS_BAND;
      if (top > limit - 60) return;
      pieces.push(<TossedPiece key={`${band}-${i}`} piece={piece} band={band} index={i} />);
    });
  }
  return <div ref={ref} aria-hidden="true">{pieces}</div>;
};

/** Brown stage with spotlights and tossed cards, holding the wide rounded cream sheet. */
export const PageBody = ({ children }) => (
  <div className="v3-page">
    <TossedCards />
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
      <PokerChip still />
      <span aria-hidden="true"><ArrowUp className="w-6 h-6" strokeWidth={3} /></span>
    </button>
  );
};
