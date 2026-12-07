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

/** A graded card case: a clear rigid holder with a label strip, for the cards that matter most. */
export const Slab = ({ title, sub, grade, className = "", children }) => (
  <div className={`slab ${className}`}>
    <div className="slab-label">
      <span className="min-w-0"><b>{title}</b>{sub && <small>{sub}</small>}</span>
      {grade != null && <strong className="slab-grade logo-type">{grade}</strong>}
    </div>
    <div className="slab-well">{children}</div>
  </div>
);

export const PageHead = ({ title, children, centered = false }) => (
  <header className={`pagehead flipin d2${centered ? " is-centered" : ""}`}>
    <h1 className="h page-title logo-type">{title}</h1>
    {children && <p className="lede">{children}</p>}
  </header>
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
