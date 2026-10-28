import {
  BookOpen, Clapperboard, CloudRain, Flag, Gamepad2, Gem, Layers, Lightbulb, Music, Palette, PartyPopper, Repeat, Sparkles, Swords, Trophy,
} from "lucide-react";

const GOLD = "#FDC76C";
const PINK = "#DE5A94";
const PINK_SOFT = "#E192B1";
const BLUE = "#6FB1E0";
const BLUE_SOFT = "#B1DFF7";
const PURPLE = "#A08FDD";
const PURPLE_SOFT = "#b28ae0";

/** Every award, in the admin's order, each with its own fixed badge: an icon and a colour from its family. */
export const AWARDS = [
  { name: "Game of the Year", Icon: Trophy, color: GOLD },
  { name: "Best Game Direction", Icon: Clapperboard, color: PINK },
  { name: "Best Narrative", Icon: BookOpen, color: PINK_SOFT },
  { name: "Best Art Direction", Icon: Palette, color: PINK },
  { name: "Best Soundtrack", Icon: Music, color: PINK_SOFT },
  { name: "Hidden Gem", Icon: Gem, color: PURPLE },
  { name: "Biggest Surprise", Icon: Sparkles, color: PURPLE_SOFT },
  { name: "Biggest Disappointment", Icon: CloudRain, color: PURPLE },
  { name: "Most Innovative", Icon: Lightbulb, color: BLUE_SOFT },
  { name: "Best Replayability", Icon: Repeat, color: BLUE },
  { name: "Best Boss Fights", Icon: Swords, color: BLUE },
  { name: "Series Standout", Icon: Layers, color: PURPLE_SOFT },
  { name: "Best Gameplay", Icon: Gamepad2, color: BLUE },
  { name: "Most Fun", Icon: PartyPopper, color: BLUE_SOFT },
  { name: "Best Ending", Icon: Flag, color: PINK_SOFT },
];

export const AWARD_NAMES = AWARDS.map((a) => a.name);

const BY_NAME = new Map(AWARDS.map((a) => [a.name.toLowerCase(), a]));

/** The badge for an award name; names outside the list get a plain gold trophy. */
export const awardBadge = (name = "") => BY_NAME.get(name.trim().toLowerCase()) ?? { name, Icon: Trophy, color: GOLD };

/** Awards on a review as { name, explanation } objects, dropping blanks. */
export const normalizeAwards = (list) =>
  (Array.isArray(list) ? list : [])
    .map((a) => (typeof a === "string" ? { name: a, explanation: "" } : a))
    .filter((a) => a && typeof a.name === "string" && a.name.trim());
