import { Link } from "react-router-dom";
import { Twitch, Youtube, Mail } from "lucide-react";
import { creator } from "../../data/creator";
import { Blossom } from "../ui/decor";
import { getTierLabel } from "../../lib/tier";

export const SectionHeading = ({ children, sub, as: Tag = "h2", className = "" }) => (
  <>
    <Tag className={`v3-h logo-type ${className}`}>{children}</Tag>
    {sub && <p className="v3-sub">{sub}</p>}
  </>
);

/** TTYD dialogue box; `name` puts a straight pink name flag on its top edge. */
export const TextBox = ({ name, children, className = "", ...props }) => (
  <div className={`v3-box${name ? " has-flag" : ""} ${className}`} {...props}>
    {name && <span className="v3-flag">{name}</span>}
    {children}
  </div>
);

/** Chunky block button. Internal paths render a router Link, anything else an anchor. */
export const PaperButton = ({ to, href, alt = false, className = "", children, ...props }) => {
  const cls = `v3-btn${alt ? " is-alt" : ""} ${className}`;
  if (to) return <Link to={to} className={cls} {...props}>{children}</Link>;
  if (href) return <a href={href} className={cls} target="_blank" rel="noopener noreferrer" {...props}>{children}</a>;
  return <button type="button" className={cls} {...props}>{children}</button>;
};

export const Tag = ({ children }) => <span className="v3-tag">{children}</span>;

/** Tier label as a playing-card corner: big letter over the tier name. */
export const TierCorner = ({ tier }) => (
  <span className="v3-corner" title={`${tier} tier`}>
    {tier}
    <small>{getTierLabel(tier)}</small>
  </span>
);

export const BlossomDivider = () => (
  <div className="v3-divider" aria-hidden="true">
    <Blossom className="text-pink-dusty" stroke="var(--ink)" strokeWidth={10} />
    <Blossom className="text-mango-yellow" stroke="var(--ink)" strokeWidth={10} />
    <Blossom className="text-pink-dusty" stroke="var(--ink)" strokeWidth={10} />
  </div>
);

export const socialLinks = () => [
  { href: creator.twitch.url, label: "Twitch", Icon: Twitch },
  ...creator.youtubeChannels.map((c) => ({ href: c.url, label: `YouTube: ${c.name}`, Icon: Youtube })),
];

/** Paper sticker buttons for Twitch, YouTube and (optionally) email. */
export const SocialStickers = ({ email = false, className = "" }) => (
  <div className={`v3-socials ${className}`}>
    {socialLinks().map(({ href, label, Icon }) => (
      <a key={label} href={href} target="_blank" rel="noopener noreferrer" aria-label={label} title={label} className="v3-soc">
        <Icon aria-hidden="true" />
      </a>
    ))}
    {email && (
      <a href="mailto:contact@patepic.com" aria-label="Email" title="Email" className="v3-soc">
        <Mail aria-hidden="true" />
      </a>
    )}
  </div>
);
