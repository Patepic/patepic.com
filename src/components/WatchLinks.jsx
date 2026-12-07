import { Twitch, Youtube } from "lucide-react";
import { creator } from "../data/creator";

export const WATCH_LINKS = [
  { href: creator.twitch.url, Icon: Twitch, name: "Twitch", handle: creator.twitch.handle, body: "My streaming home, once I go live." },
  { href: creator.youtube.url, Icon: Youtube, name: "YouTube", handle: creator.youtube.handle, body: "My main channel. No new uploads for now." },
];
