export const TIERS = ["★", "S+", "S", "A", "B", "C", "D", "F"];

// each tier's colour comes from its card element (Heart, Diamond, Water, Sakura, Grass, Lightning, Fire, Glitch): the
// original hues as deeper pastels, so they stand clear of the silver frame and still sit with the mint
const TIER_COLOR = {
  "★": "#E9677F",
  "S+": "#86C3DD",
  "S": "#6A9BD8",
  "A": "#EE8DB4",
  "B": "#7DBB6E",
  "C": "#EDBD52",
  "D": "#EE8A5C",
  "F": "#A979D4",
};

const TIER_META = {
  "★": "Favorite",
  "S+": "Masterpiece",
  "S": "Elite",
  "A": "Excellent",
  "B": "Great",
  "C": "Above Average",
  "D": "Below Average",
  "F": "Avoid",
};

export const getTierLabel = (tier) => TIER_META[tier] || "";

// what each tier means, in a line, as the Guidelines lists them
const TIER_DESCRIPTIONS = {
  "★": "My personal favorites. Not always the best games, but the ones that stuck with me most.",
  "S+": "As good as it gets for me. I'd change almost nothing, and I still think about it.",
  "S": "Great from start to end. It has a few small flaws, but they never got in my way.",
  "A": "Easy to recommend. It has a few flaws, but I had fun almost the whole time.",
  "B": "Worth playing, but it has some flaws I couldn't ignore.",
  "C": "Some really good parts, with too much filler around them.",
  "D": "It had some good ideas, but not much else worked.",
  "F": "Scored 3 or below, or a game I wouldn't recommend no matter the score.",
};

export const getTierDescription = (tier) => TIER_DESCRIPTIONS[tier] || "";

// how strongly I recommend a game, by its tier; a "no" always makes it F, so a yes there is only a low score
const RECOMMEND_LINES = {
  "★": "One of my favorites. Play it.",
  "S+": "A must-play. Drop what you're doing.",
  "S": "A must-play. I can't recommend it enough.",
  "A": "Easy to recommend. You'll have a great time.",
  "B": "Worth playing if it's your kind of game.",
  "C": "Worth a look, maybe on sale.",
  "D": "Only if you really love this kind of game.",
  "F": "Only if you're curious.",
};

export const getRecommendLine = (tier, recommended) => {
  if (recommended === "no") return "I wouldn't recommend it.";
  return recommended ? RECOMMEND_LINES[tier] || "" : "";
};

export const NO_FLAWS = "Hard to point to any real flaws";

export const getTier = (rating, { recommended, cons, isFeatured } = {}) => {
  if (isFeatured) return "★";
  const score = parseFloat(rating);
  const flawCount = Array.isArray(cons) ? cons.length : 0;
  const hasNoFlaws = Array.isArray(cons) && cons.includes(NO_FLAWS);
  if (score <= 3 || recommended === "no") return "F";
  if (score <= 5) return "D";
  if (score <= 6) return "C";
  if (score === 7) return flawCount <= 2 ? "B" : "C";
  if (score === 8) return flawCount <= 2 ? "A" : "B";
  if (score === 9) { if (hasNoFlaws) return "S+"; return flawCount <= 2 ? "S" : "A"; }
  if (score === 10) return hasNoFlaws ? "S+" : "S";
  return "C";
};

export const getTierColor = (tier) => TIER_COLOR[tier] || TIER_COLOR.A;

/**
 * A card's rarity, the way the Pokémon TCG marks it: a black circle, diamond or star for the everyday cards, and gold
 * stars for the full art ones. D and F are common, B and C uncommon, A a holo rare, a 9 an illustration rare, a 10 a
 * special illustration rare, and a favorite a hyper rare.
 */
export const getRarity = (rating, tier) => {
  const score = parseFloat(rating);
  if (tier === "★") return { name: "Hyper Rare", symbol: "★★★", gold: true };
  if (score >= 10) return { name: "Special Illustration Rare", symbol: "★★", gold: true };
  if (score >= 9) return { name: "Illustration Rare", symbol: "★", gold: true };
  if (tier === "A") return { name: "Holo Rare", symbol: "★", gold: false };
  if (tier === "B" || tier === "C") return { name: "Uncommon", symbol: "◆", gold: false };
  return { name: "Common", symbol: "●", gold: false };
};

const proCount = (review) => (Array.isArray(review?.pros) ? review.pros.length : 0);

const conCount = (review) => {
  const cons = review?.cons;
  if (!Array.isArray(cons)) return 0;
  if (cons.includes(NO_FLAWS)) return 0;
  return cons.length;
};

const reviewScore = (review) => parseFloat(review?.rating) || 0;

const reviewTimestamp = (review) =>
  new Date(review?.date || review?.created_at || 0).getTime();

/** Higher pros, fewer cons, higher score, then newer date. */
export const compareReviewsByStanding = (a, b) => {
  const byPros = proCount(b) - proCount(a);
  if (byPros !== 0) return byPros;

  const byCons = conCount(a) - conCount(b);
  if (byCons !== 0) return byCons;

  const byScore = reviewScore(b) - reviewScore(a);
  if (byScore !== 0) return byScore;

  return reviewTimestamp(b) - reviewTimestamp(a);
};

/** Tier list order: tier first, then standing within the tier. */
export const compareReviewsByRank = (a, b) => {
  const byTier = TIERS.indexOf(getTier(a.rating, a)) - TIERS.indexOf(getTier(b.rating, b));
  if (byTier !== 0) return byTier;
  return compareReviewsByStanding(a, b);
};
