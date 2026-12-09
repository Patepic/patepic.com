import { useState } from "react";
import { Link } from "react-router-dom";
import { Twitch, Youtube, Mail } from "lucide-react";
import { creator } from "../data/creator";
import { Blossom } from "./ui/decor";

const HeadingBlossom = () => <Blossom className="heading-blossom" stroke="var(--ink)" strokeWidth={14} />;

/** A binder divider: the heading sits in a tab standing on a line across the section. */
export const SectionHeading = ({ children, sub, as: Tag = "h2" }) => (
  <>
    <Tag className="h logo-type divider"><span className="divider-tab"><HeadingBlossom />{children}</span></Tag>
    {sub && <p className="sub">{sub}</p>}
  </>
);

// blossoms resting on the wave that ends the top dark block, and on the footer's: [left, how far below the block's
// bottom, size, colour]; the wave repeats every quarter of the width, so the spots line up with its dips and crests at
// any width, and the footer's wave is the same one flipped
const EDGE_BLOSSOMS = [["6.4%", 18, 30, "#f3a8d3"], ["18.5%", 11, 20, "#91dcc2"], ["81.4%", 18, 30, "#91dcc2"], ["93.5%", 11, 20, "#f3a8d3"]];

export const EdgeBlossoms = ({ flipped = false }) => (
  <div className="edge-blossoms" aria-hidden="true">
    {EDGE_BLOSSOMS.map(([left, down, size, color]) => (
      <Blossom key={left} detailed stroke="var(--ink)" strokeWidth={10} style={{ left, top: flipped ? 1 - down : down, width: size, color }} />
    ))}
  </div>
);

export const PageHead =({ title, children, centered = false }) => (
  <>
    <header className={`pagehead${centered ? " is-centered" : ""}`}>
      <h1 className="h page-title logo-type">{title}</h1>
      {children && <p className="lede">{children}</p>}
    </header>
    <EdgeBlossoms />
  </>
);

export const TextBox = ({ name, children, className = "", ...props }) => (
  <div className={`box${name ? " has-flag" : ""} ${className}`} {...props}>
    {name && <span className="flag">{name}</span>}
    {children}
  </div>
);

/** Chunky block button. Internal paths render a router Link, anything else an anchor. */
export const PaperButton = ({ to, href, alt = false, className = "", children, ...props }) => {
  const cls = `btn${alt ? " is-alt" : ""} ${className}`;
  if (to) return <Link to={to} className={cls} {...props}>{children}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
  return <button type="button" className={cls} {...props}>{children}</button>;
};

/**
 * Art shown whole, never cropped. Art the frame's shape (16:9 in a 16:9 frame) fills it; wider art spans the width
 * and taller art the height, with a blurred copy of itself filling the rest and a line where the two meet.
 */
export function FitArt({ src, className = "", lazy = false }) {
  const [shape, setShape] = useState("tall");
  const measure = (e) => {
    const img = e.currentTarget;
    const frame = img.parentElement.getBoundingClientRect();
    const ratio = img.naturalWidth / img.naturalHeight / (frame.width / frame.height);
    setShape(Math.abs(ratio - 1) < 0.04 ? "filled" : ratio > 1 ? "wide" : "tall");
  };
  return (
    <span className={`fit is-${shape} ${className}`} style={src ? { "--art": `url("${src}")` } : undefined}>
      {src && <img src={src} alt="" loading={lazy ? "lazy" : undefined} onLoad={measure} />}
    </span>
  );
}


const socialLinks = () => [
  { href: creator.twitch.url, label: "Twitch", Icon: Twitch, platform: "Twitch", handle: creator.twitch.handle },
  ...creator.youtubeChannels.map((c) => ({ href: c.url, label: `YouTube: ${c.name}`, Icon: Youtube, platform: "YouTube", handle: c.handle })),
];

export const SocialTiles = () => (
  <div className="soc-tiles">
    {socialLinks().map(({ href, label, Icon, platform, handle }) => (
      <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="soc-tile">
        <Icon aria-hidden="true" />
        <span><small>{platform}</small>{handle}</span>
      </a>
    ))}
  </div>
);

export const SocialStickers = ({ email = false, className = "" }) => (
  <div className={`socials ${className}`}>
    {socialLinks().map(({ href, label, Icon }) => (
      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="soc">
        <Icon aria-hidden="true" />
      </a>
    ))}
    {email && (
      <a href="mailto:contact@patepic.com" aria-label="Email" title="Email" className="soc">
        <Mail aria-hidden="true" />
      </a>
    )}
  </div>
);
