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

// the Awards page's sections, in order; Game of the Year sits above them on its own
const PLAY = "How it plays";
const STORY = "Story and presentation";
const SPECIAL = "Special picks";
export const AWARD_GROUPS = [PLAY, STORY, SPECIAL];

/**
 * Every award, in the admin's order, each with its own fixed badge: an icon and a colour from its family. Gold is the
 * top award, mint how it plays, pink its story and presentation, sage the special picks.
 */
const AWARDS = [
  { name: "Game of the Year", Icon: Trophy, color: GOLD },
  { name: "Best Gameplay", Icon: Gamepad2, color: MINT, group: PLAY },
  { name: "Best Level Design", Icon: Blocks, color: MINT_SOFT, group: PLAY },
  { name: "Best World Design", Icon: MapIcon, color: MINT, group: PLAY },
  { name: "Best Boss Fights", Icon: Swords, color: MINT_SOFT, group: PLAY },
  { name: "Best Narrative", Icon: BookOpen, color: PINK, group: STORY },
  { name: "Best Characters", Icon: Drama, color: PINK_SOFT, group: STORY },
  { name: "Best Ending", Icon: Flag, color: PINK, group: STORY },
  { name: "Best Art Direction", Icon: Palette, color: PINK_SOFT, group: STORY },
  { name: "Best Soundtrack", Icon: Music, color: PINK, group: STORY },
  { name: "Best Replayability", Icon: Repeat, color: MINT, group: PLAY },
  { name: "Best Aged Classic", Icon: Hourglass, color: SAGE_SOFT, group: SPECIAL },
  { name: "Hidden Gem", Icon: Gem, color: SAGE, group: SPECIAL },
  { name: "Biggest Disappointment", Icon: CloudRain, color: SAGE_SOFT, group: SPECIAL },
  { name: "Biggest Surprise", Icon: Sparkles, color: SAGE, group: SPECIAL },
];

export const AWARD_NAMES = AWARDS.map((a) => a.name);

const BY_NAME = new Map(AWARDS.map((a) => [a.name.toLowerCase(), a]));

/** The badge for an award name; names outside the list get a plain gold trophy. */
export const awardBadge = (name = "") => BY_NAME.get(name.trim().toLowerCase()) ?? { name, Icon: Trophy, color: GOLD, group: SPECIAL };

export const normalizeAwards = (list) =>
  (Array.isArray(list) ? list : [])
    .map((a) => (typeof a === "string" ? { name: a, explanation: "" } : a))
    .filter((a) => a && typeof a.name === "string" && a.name.trim());
