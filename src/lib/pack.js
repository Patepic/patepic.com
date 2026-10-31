import { getTier } from "./tier";

/** 1 in this many packs is a god pack: five 10s */
const GOD_PACK_ODDS = 200;

// slot 5 picks a group first, then a card in it, so a big group like S doesn't show up just for having more cards
const RARE_SLOT = [
  { key: "a8", weight: 55 },
  { key: "a9", weight: 15 },
  { key: "s", weight: 20 },
  { key: "splus", weight: 8 },
  { key: "fav", weight: 2 },
];
// percent chance card 4 is an A tier 8 instead of B or under
const SLOT_4_A8 = 10;

const groupOf = (review) => {
  const tier = getTier(review.rating, review);
  const score = parseFloat(review.rating);
  if (tier === "★") return "fav";
  if (tier === "S+") return "splus";
  if (tier === "S") return "s";
  if (tier === "A") return score >= 9 ? "a9" : "a8";
  return "low";
};

const RANK = { low: 0, a8: 1, a9: 2, s: 3, splus: 4, fav: 5 };

/**
 * Deals five review cards: three B or under, a fourth that's sometimes an A tier 8, and a rarer fifth.
 * About 1 in 200 packs is a god pack of five 10s, best last.
 */
export function openPack(reviews, random = Math.random) {
  const groups = { low: [], a8: [], a9: [], s: [], splus: [], fav: [] };
  reviews.filter((r) => !Number.isNaN(parseFloat(r.rating))).forEach((r) => groups[groupOf(r)].push(r));
  const taken = new Set();
  const draw = (list) => {
    const left = list.filter((r) => !taken.has(r.slug));
    if (!left.length) return null;
    const pick = left[Math.floor(random() * left.length)];
    taken.add(pick.slug);
    return pick;
  };

  const tens = reviews.filter((r) => parseFloat(r.rating) === 10);
  if (tens.length >= 5 && random() < 1 / GOD_PACK_ODDS) {
    const cards = Array.from({ length: 5 }, () => draw(tens)).sort((a, b) => RANK[groupOf(a)] - RANK[groupOf(b)]);
    return { cards, god: true };
  }

  const cards = [draw(groups.low), draw(groups.low), draw(groups.low)];
  cards.push((random() * 100 < SLOT_4_A8 && draw(groups.a8)) || draw(groups.low));
  // groups with nothing left to draw drop out, and the rest share their odds
  const open = RARE_SLOT.filter(({ key }) => groups[key].some((r) => !taken.has(r.slug)));
  let roll = random() * open.reduce((sum, { weight }) => sum + weight, 0);
  const slot = open.find(({ weight }) => (roll -= weight) < 0) ?? open.at(-1);
  cards.push(slot ? draw(groups[slot.key]) : draw(groups.low));
  return { cards: cards.filter(Boolean), god: false };
}
