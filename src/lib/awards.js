import {
  Blocks, BookOpen, CloudRain, Drama, Flag, Gamepad2, Gem, Hourglass, Map as MapIcon, Music, Palette, Repeat, Sparkles, Swords, Trophy,
} from "lucide-react";

const GOLD = "#EDBD52";
const PINK = "#F3A8D3";
const PINK_SOFT = "#FBD3E9";
const MINT = "#91DCC2";
const MINT_SOFT = "#C9F0E1";
const SAGE = "#8FB8A8";
const SAGE_SOFT = "#C8DDD3";

/**
 * Every award, in the admin's order, each with its own fixed badge: an icon and a colour from its family. Gold is the
 * top award, mint how it plays, pink its story and presentation, sage the special picks.
 */
const AWARDS = [
  { name: "Game of the Year", Icon: Trophy, color: GOLD },
  { name: "Best Gameplay", Icon: Gamepad2, color: MINT },
  { name: "Best Level Design", Icon: Blocks, color: MINT_SOFT },
  { name: "Best World Design", Icon: MapIcon, color: MINT },
  { name: "Best Boss Fights", Icon: Swords, color: MINT_SOFT },
  { name: "Best Narrative", Icon: BookOpen, color: PINK },
  { name: "Best Characters", Icon: Drama, color: PINK_SOFT },
  { name: "Best Ending", Icon: Flag, color: PINK },
  { name: "Best Art Direction", Icon: Palette, color: PINK_SOFT },
  { name: "Best Soundtrack", Icon: Music, color: PINK },
  { name: "Best Replayability", Icon: Repeat, color: MINT },
  { name: "Best Aged Classic", Icon: Hourglass, color: SAGE_SOFT },
  { name: "Hidden Gem", Icon: Gem, color: SAGE },
  { name: "Biggest Disappointment", Icon: CloudRain, color: SAGE_SOFT },
  { name: "Biggest Surprise", Icon: Sparkles, color: SAGE },
];

export const AWARD_NAMES = AWARDS.map((a) => a.name);

const BY_NAME = new Map(AWARDS.map((a) => [a.name.toLowerCase(), a]));

/** The badge for an award name; names outside the list get a plain gold trophy. */
export const awardBadge = (name = "") => BY_NAME.get(name.trim().toLowerCase()) ?? { name, Icon: Trophy, color: GOLD };

export const normalizeAwards = (list) =>
  (Array.isArray(list) ? list : [])
    .map((a) => (typeof a === "string" ? { name: a, explanation: "" } : a))
    .filter((a) => a && typeof a.name === "string" && a.name.trim());
