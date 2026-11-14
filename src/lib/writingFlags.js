/**
 * Phrases that turn up in so many reviews they start to sound the same. Used by the admin editor to point them out
 * while writing; nothing on the public site uses this.
 */
export const PHRASES = [
  { label: "polished", re: /\bpolished\b/gi, tip: "“well-made”, or name what's good about it" },
  { label: "held back", re: /\b(held|holds?|holding) (it |them )?back\b/gi, tip: "end the sentence, then “But…” with the problem" },
  // normal words on their own, so only the uses Fix filler can change count: "the experience" that can be "the game",
  // "overall" that can go without the sentence losing anything
  { label: "experience", re: /\bexperiences?\b/gi, tip: "Fix filler swaps it for “game”", fixable: true },
  { label: "one of those", re: /\bone of those\b/gi, tip: "start with what you thought of it" },
  { label: "isn't just", re: /\b(isn't|aren't|wasn't|not) (just|simply|only)\b/gi, tip: "skip the setup and just say the second half" },
  { label: "genuinely", re: /\bgenuine(ly)?\b/gi, tip: "cut it" },
  { label: "at its core", re: /\bat (its|their) core\b/gi, tip: "cut it" },
  { label: "more importantly", re: /\bmore importantly\b/gi, tip: "cut it" },
  { label: "ultimately", re: /\bultimately\b/gi, tip: "cut it" },
  { label: "overall", re: /\boverall\b/gi, tip: "Fix filler cuts it", fixable: true },
  { label: "considerably", re: /\bconsiderably\b/gi, tip: "“much” or “a lot”" },
  { label: "charming", re: /\bcharm(ing)?\b/gi, tip: "say what made you smile" },
  // sentence shapes that are fine once or twice; they only show once a review leans on them
  { label: "lists of three", re: /, (?:(?! and )[^,.;!?\n]){1,30}, and /g, tip: "cut some to the one or two that matter", min: 4 },
  { label: "while…", re: /\bwhile\b/gi, tip: "split some into two plain sentences", min: 4 },
  { label: "rather than", re: /\brather than\b/gi, tip: "say what it is, not what it isn't", min: 3 },
  { label: "feels like", re: /\bfeels? like\b/gi, tip: "say what it is", min: 3 },
  { label: "memorable", re: /\bmemorable\b/gi, tip: "name the moment you remember", min: 2 },
  { label: "one of the best", re: /\bone of the (best|most|strongest|greatest)\b/gi, tip: "save it for the one that is", min: 2 },
  { label: "sense of", re: /\bsense of\b/gi, tip: "describe what you felt", min: 2 },
  { label: "standout", re: /\bstand(s)? ?out\b|\bstandout\b/gi, tip: "name what stood out", min: 2 },
  { label: "consistently", re: /\bconsistently\b/gi, tip: "cut it", min: 2 },
];

// most summaries opened the same way, so this one only applies to the summary
const SUMMARY_START = { label: "starts with A", re: /^an? /i, tip: "start with the game's name or your opinion" };

// a full stop after these doesn't end the sentence ("Super Mario Bros. 3", "Bowser Jr.")
const ABBREVIATION = /\b(Bros|Jr|Mr|Mrs|Ms|Dr|St|vs|etc|Lt)$/i;

// the sentence a match sits in, split around the match so the editor can mark it
function spotAt(text, start, end) {
  const isEnd = (i) =>
    /[.!?]/.test(text[i]) && (i + 1 === text.length || /\s/.test(text[i + 1])) && !(text[i] === "." && ABBREVIATION.test(text.slice(0, i)));
  let from = start;
  while (from > 0 && text[from - 1] !== "\n" && !(/\s/.test(text[from - 1]) && isEnd(from - 2))) from--;
  let to = end;
  while (to < text.length && text[to] !== "\n" && !isEnd(to)) to++;
  if (to < text.length && isEnd(to)) to++;
  return { from, before: text.slice(from, start), phrase: text.slice(start, end), after: text.slice(end, to) };
}

/**
 * Each phrase found in the text with how many times, most first, and the sentences it's in so they can be found
 * and reworded. The Fix filler words have no sentences listed, since the button handles those.
 */
export function findFlags(text, { summary = false } = {}) {
  text = text || "";
  const list = summary ? [SUMMARY_START, ...PHRASES] : PHRASES;
  return list
    .map(({ label, re, tip, fixable, min = 1 }) => {
      const uses = (t) => (t.trim().match(new RegExp(re.source, re.flags)) || []).length;
      const count = fixable ? uses(text) - uses(trimFiller(text)) : uses(text);
      // matchAll needs the g flag, which "starts with A" doesn't have since it only checks the start
      const spots = fixable ? [] : [...text.matchAll(new RegExp(re.source, re.flags.includes("g") ? re.flags : `${re.flags}g`))]
        .map((m) => spotAt(text, m.index, m.index + m[0].length))
        .filter((s, i, all) => all.findIndex((o) => o.from === s.from) === i);
      return { label, tip, min, count, spots };
    })
    .filter((f) => f.count >= f.min)
    .sort((a, b) => b.count - a.count);
}

// Fix filler: words that can go without changing what a sentence says
const LEADING = /(^|[.!?]\s+|\n\s*)(?:At (?:its|their) core|More importantly|Ultimately|Overall|Genuinely), (\w)/g;
const INLINE = [
  [/\bgenuinely /g, ""],
  [/\bultimately /g, ""],
  [/, ultimately,/g, ","],
  // "much" only reads right before a comparison; at the end of a phrase it becomes "a lot"
  [/\bconsiderably (?=(?:more|less|better|worse|\w+er)\b)/g, "much "],
  [/\bconsiderably(?=[,.;!?])/g, "a lot"],
  // "the overall presentation" says the same as "the presentation"; "an" may need to become "a" once it's gone
  [/\b(the|its|their|this|that|his|her|your|my|our) overall /gi, "$1 "],
  [/(\w['’]s) overall /g, "$1 "],
  [/\b(an?) overall (\w)/gi, (_, article, letter) => {
    const a = /[aeiou]/i.test(letter) ? "an" : "a";
    return `${article[0] === "A" ? `A${a.slice(1)}` : a} ${letter}`;
  }],
  [/\b(but|and|so|yet) overall, /gi, "$1 "],
  [/, overall,/g, ""],
  [/,? overall(?=[.!?])/g, ""],
  // "the experience" is almost always the game itself; "experience of …" and the verb are left alone
  [/\b(the|this|that|its|whole|entire) experience(?! of)\b/gi, "$1 game"],
  [/\b(A)n experience(?! of)\b/gi, "$1 game"],
];

/** The text with the filler cut, giving the next word its capital back where a sentence lost its start. */
export function trimFiller(text = "") {
  const trimmed = text.replace(LEADING, (_, start, letter) => start + letter.toUpperCase());
  return INLINE.reduce((t, [re, repl]) => t.replace(re, repl), trimmed);
}
