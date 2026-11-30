import {
  BookOpen, Clapperboard, CloudRain, Flag, Gamepad2, Gem, Layers, Lightbulb, Music, Palette, PartyPopper, Repeat, Sparkles, Swords, Trophy,
} from "lucide-react";

const GOLD = "#FFA875";
const PINK = "#F3A8D3";
const PINK_SOFT = "#FBD3E9";
const SAND = "#BD9A8E";
const SAND_SOFT = "#EAD8CC";
const CHESTNUT = "#C9937F";
const CHESTNUT_SOFT = "#E8C2B2";

/** Every award, in the admin's order, each with its own fixed badge: an icon and a colour from its family. */
const AWARDS = [
  { name: "Game of the Year", Icon: Trophy, color: GOLD },
  { name: "Best Game Direction", Icon: Clapperboard, color: PINK },
  { name: "Best Narrative", Icon: BookOpen, color: PINK_SOFT },
  { name: "Best Art Direction", Icon: Palette, color: PINK },
  { name: "Best Soundtrack", Icon: Music, color: PINK_SOFT },
  { name: "Hidden Gem", Icon: Gem, color: CHESTNUT },
  { name: "Biggest Surprise", Icon: Sparkles, color: CHESTNUT_SOFT },
  { name: "Biggest Disappointment", Icon: CloudRain, color: CHESTNUT },
  { name: "Most Innovative", Icon: Lightbulb, color: SAND_SOFT },
  { name: "Best Replayability", Icon: Repeat, color: SAND },
  { name: "Best Boss Fights", Icon: Swords, color: SAND },
  { name: "Series Standout", Icon: Layers, color: CHESTNUT_SOFT },
  { name: "Best Gameplay", Icon: Gamepad2, color: SAND },
  { name: "Most Fun", Icon: PartyPopper, color: SAND_SOFT },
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
