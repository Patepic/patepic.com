import { ArrowUpRight, Twitch, Youtube } from "lucide-react";
import { creator } from "../../data/creator";

const TILES = [
  { href: creator.twitch.url, Icon: Twitch, title: `Twitch · ${creator.twitch.handle}`, body: "Long sessions and full playthroughs, live.", color: "#b28ae0" },
  { href: creator.youtube.url, Icon: Youtube, title: `YouTube · ${creator.youtube.handle}`, body: "My main channel. No new uploads for now.", color: "#e0607a" },
];

/** Twitch and YouTube as paper tiles that lift on hover. Used on About and Contact. */
export function WatchTiles({ className = "" }) {
  return (
    <div className={`v3-watch ${className}`}>
      {TILES.map(({ href, Icon, title, body, color }) => (
        <a key={href} href={href} target="_blank" rel="noopener noreferrer" className="v3-wt" style={{ "--c": color }}>
          <i aria-hidden="true"><Icon /></i>
          <div className="min-w-0"><b>{title}</b><span>{body}</span></div>
          <ArrowUpRight className="v3-wt-go" aria-hidden="true" />
        </a>
      ))}
    </div>
  );
}
