import { Twitch, Youtube } from "lucide-react";
import { creator } from "../data/creator";

export const WATCH_LINKS = [
  { href: creator.twitch.url, Icon: Twitch, name: "Twitch", handle: creator.twitch.handle, body: "Long sessions and full playthroughs, live." },
  { href: creator.youtube.url, Icon: Youtube, name: "YouTube", handle: creator.youtube.handle, body: "My main channel. No new uploads for now." },
];

/** Where to watch: Twitch and YouTube as plain links with a line on each. Used on About and Contact. */
export function WatchLinks({ className = "" }) {
  return (
    <ul className={`watch ${className}`}>
      {WATCH_LINKS.map(({ href, Icon, name, handle, body }) => (
        <li key={href}>
          <a href={href} target="_blank" rel="noopener noreferrer" className="link">
            <Icon aria-hidden="true" />{name} · {handle}
          </a>
          <span>{body}</span>
        </li>
      ))}
    </ul>
  );
}
