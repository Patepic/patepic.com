import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { Menu, X } from "lucide-react";
import { creator } from "../data/creator";
import { useNowPlaying } from "../hooks/useNowPlaying";
import { Blossom } from "./ui/decor";
import { SocialTiles } from "./paper";
import { EMBLEM, Coin } from "../lib/elements";
import { scrollMotion } from "../lib/utils";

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
const TABS = ["/reviews", "/tier-list", "/awards", "/year-in-gaming", "/about"];

// blossoms resting on the banner's wavy edge and on the footer's: [left, how far down the
// banner's wave, size, colour]; the wave repeats every quarter of the width, so the spots line up with its dips and
// crests at any width, and the footer's wave is the same one flipped
const EDGE_BLOSSOMS = [["6.4%", 27, 30, "#f3a8d3"], ["18.5%", 16, 20, "#91dcc2"], ["81.4%", 27, 30, "#91dcc2"], ["93.5%", 16, 20, "#f3a8d3"]];

export const EdgeBlossoms = ({ flipped = false }) => (
  <div className="edge-blossoms" aria-hidden="true">
    {EDGE_BLOSSOMS.map(([left, down, size, color]) => (
      <Blossom key={left} detailed stroke="var(--ink)" strokeWidth={10} style={{ left, top: flipped ? 1 - down : down, width: size, color }} />
    ))}
  </div>
);

const navClass = (base) => ({ isActive }) => `${base}${isActive ? " is-on" : ""}`;

export const Banner = () => {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);
  const live = useNowPlaying();

  return (
    <header className="banner">
      <div className="bar">
        <Link to="/" className="logo logo-type flipin d1" data-text={creator.name.toUpperCase()} aria-label={`${creator.name} home`}>
          {creator.name.toUpperCase()}
          <small>Reviewer · Streamer · VTuber</small>
        </Link>
        {/* the binder's index tabs: the logo goes home, and Contact and Guidelines live in the footer and the phone menu */}
        <nav className="topnav" aria-label="Main">
          {NAV.filter((item) => TABS.includes(item.to)).map((item) => (
            <NavLink key={item.to} to={item.to} end={item.to === "/"} className={navClass("topnav-link")}>{item.label}</NavLink>
          ))}
        </nav>
        {/* only while I'm streaming; the rest of the time Twitch is linked from the hero and the footer */}
        {live && (
          <a href={creator.twitch.url} target="_blank" rel="noopener noreferrer" className="btn is-small topnav-live is-live">
            <span className="dot" aria-hidden="true" />Live now
          </a>
        )}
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

export const PageBody = ({ children, banded = false }) => (
  <div className="page">
    <div className="sheet is-bare">
      {banded ? children : <div className="band"><div className="band-inner">{children}</div></div>}
    </div>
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

const scrollTop = () => window.scrollTo({ top: 0, behavior: scrollMotion() });

// the admin's `slim` footer keeps only the copyright line
export const Footer = ({ slim = false }) => (
  <footer className="footer">
    <EdgeBlossoms flipped />
    {!slim && <>
    <div className="fgrid">
      <div>
        <h2 className="fh logo-type">Socials</h2>
        <SocialTiles />
      </div>
      <div>
        <h2 className="fh logo-type">Links</h2>
        <nav className="flinks" aria-label="Footer">
          {FOOTER_LINKS.map((l) => <Link key={l.to} to={l.to}>{l.label}</Link>)}
        </nav>
      </div>
    </div>
    <div className="bigname logo-type">{creator.name.toUpperCase()}</div>
    </>}
    <p className="copy">© {new Date().getFullYear()} {creator.name} · contact@patepic.com</p>
  </footer>
);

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
      <svg viewBox="0 0 100 100" aria-hidden="true">
        <Coin cx={50} cy={50} r={48} c={EMBLEM.c}>
          <path d="M43.5 54 L50 47 L56.5 54" fill="none" stroke="var(--ink)" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M43.5 54 L50 47 L56.5 54" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
        </Coin>
      </svg>
    </button>
  );
};
