import { Twitch, Youtube } from "lucide-react";
import { creator } from "../data/creator";

/** Where to watch: Twitch and YouTube, each with a line on what goes there. The About page lists them. */
export const WATCH_LINKS = [
  { href: creator.twitch.url, Icon: Twitch, name: "Twitch", handle: creator.twitch.handle, body: "Long sessions and full playthroughs, live." },
  { href: creator.youtube.url, Icon: Youtube, name: "YouTube", handle: creator.youtube.handle, body: "My main channel. No new uploads for now." },
];
