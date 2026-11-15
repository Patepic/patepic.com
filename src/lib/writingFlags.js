/**
 * Phrases that turn up in so many reviews they start to sound the same. Used by the admin editor to point them out
 * while writing; nothing on the public site uses this. Each only shows once a review uses it 4 times or more.
 */
const MIN_USES = 4;
export const PHRASES = [
  { label: "polished", re: /\bpolished\b/gi, tip: "Fix filler swaps it for “well-made”" },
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
  // sentence shapes
  { label: "lists of three", re: /, (?:(?! and )[^,.;!?\n]){1,30}, and /g, tip: "cut some to the one or two that matter" },
  { label: "while…", re: /\bwhile\b/gi, tip: "split some into two plain sentences" },
  { label: "rather than", re: /\brather than\b/gi, tip: "Fix filler swaps some for “instead of”; say what it is for the rest" },
  { label: "feels like", re: /\bfeels? like\b/gi, tip: "say what it is" },
  { label: "memorable", re: /\bmemorable\b/gi, tip: "name the moment you remember" },
  { label: "one of the best", re: /\bone of the (best|most|strongest|greatest)\b/gi, tip: "save it for the one that is" },
  { label: "sense of", re: /\bsense of\b/gi, tip: "describe what you felt" },
  { label: "standout", re: /\bstand(s)? ?out\b|\bstandout\b/gi, tip: "name what stood out" },
  { label: "consistently", re: /\bconsistently\b/gi, tip: "Fix filler cuts most of them" },
  // words most reviews use; "feels" is in nearly every review, so it waits for twice as many
  { label: "feels", re: /\bfeel(s|ing)?\b/gi, tip: "Fix filler swaps the simple ones for “is”; say what the rest are", min: 8 },
  { label: "remains", re: /\bremain(s|ed)?\b/gi, tip: "Fix filler swaps most for “is still”" },
  { label: "journey", re: /\bjourneys?\b/gi, tip: "Fix filler swaps “throughout the journey”; try “story” or “playthrough” for the rest" },
  { label: "personality", re: /\bpersonalit(y|ies)\b/gi, tip: "name what's funny or likable about it" },
  { label: "identity", re: /\bidentit(y|ies)\b/gi, tip: "say what makes it different" },
];

// most summaries opened the same way, so this one only applies to the summary
const SUMMARY_START = { label: "starts with A", re: /^an? /i, tip: "start with the game's name or your opinion", min: 1 };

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
    .map(({ label, re, tip, fixable, min = MIN_USES }) => {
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

// words "feels" can be swapped for "is" before; a "more"/"so"/… can sit between them
const FEEL_WORDS = [
  "natural", "different", "distinct", "earned", "complete", "alive", "fresh", "sharp", "stiff", "unique", "lively",
  "unnecessary", "repetitive", "awkward", "dated", "responsive", "fair", "unfair", "tight", "rewarding", "satisfying",
  "consistent", "inconsistent", "cohesive", "smooth", "slow", "fast", "polished", "refined", "focused", "varied", "empty",
  "shallow", "punishing", "forgiving", "limited", "simple", "familiar", "deliberate", "intentional", "purposeful",
  "meaningful", "rushed", "short", "long", "easy", "hard", "difficult", "clean", "flat", "generic", "safe", "big", "small",
  "large", "connected", "disconnected", "confident", "modern", "outdated", "fun", "great", "good", "bad", "strong", "weak",
  "bland", "chaotic", "cheap", "grounded", "personal", "special", "important", "uneven", "clunky", "floaty", "heavy",
  "tense", "frustrating", "tedious", "underwhelming", "overwhelming", "engaging", "enjoyable", "impressive", "rewarding",
  "restrictive", "linear", "open", "massive", "huge", "tiny", "unfinished", "finished", "incomplete", "balanced",
  "unbalanced", "fluid", "precise", "loose", "sluggish", "snappy", "cramped", "spacious", "busy", "clear", "readable",
  "messy", "polished", "thin", "padded", "worthwhile", "pointless", "random", "predictable", "unpredictable", "stale",
  "old", "new", "dull", "boring", "exciting", "intense", "relaxing", "calm", "cozy", "creepy", "dark", "bright",
  "abrupt", "gimmicky", "lazy", "artificial", "arbitrary", "overwhelming", "tacked-on", "frustrating", "cheap",
];
const COMPARATIVE = "(?:better|worse|faster|slower|easier|harder|bigger|smaller|longer|shorter|stronger|weaker|cleaner|simpler)";
const BEFORE = "(?:(?:much |far |a bit |a little |slightly |noticeably |surprisingly |somewhat |oddly |overly |too |very |so |almost |especially |fully |completely |really |pretty |quite |incredibly |more |less |both )*)";
const FEEL_ADVERB = "(?:still|never|rarely|often|always|usually|sometimes|also|initially|almost|now|even|just|actually|definitely|immediately|quickly|eventually)";
// "feels far more worthwhile than it did" can't become "is", so a "than it did" later on leaves it alone
const feelRule = (lead) => new RegExp(`\\b${lead} ${BEFORE}(?:${FEEL_WORDS.join("|")}|${COMPARATIVE})\\b(?![^.!?]*\\bthan (?:it|they) did\\b)`, "g");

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
  // "feels natural" says the same as "is natural"; only before a word from FEEL_WORDS, since "feels like a Wii game"
  // isn't the same as being one
  // "also feels" reads as "is also", so the word moves in front
  [feelRule(`${FEEL_ADVERB} feels`), (m) => m.replace(/(\w+) feels/, "is $1")],
  [feelRule("doesn't feel"), (m) => m.replace("doesn't feel", "isn't")],
  [feelRule("feels"), (m) => m.replace("feels", "is")],
  [feelRule("(?:can|could|may|might|will|would|should) feel"), (m) => m.replace("feel", "be")],
  // "starts to be repetitive" reads oddly, so "start to feel" stays
  [feelRule("(?<!\\b(?:start|starts|started|starting|begin|begins|began|beginning) )to feel"), (m) => m.replace("feel", "be")],
  [feelRule("they feel"), (m) => m.replace("they feel", "they are")],
  [feelRule("(?:without|from) feeling"), (m) => m.replace("feeling", "being")],
  // "remains fun" is "is still fun"; left alone at the end of a sentence ("the question remains.")
  [/\bstill remains\b(?= \w)/g, "is still"],
  [/\b(also|now) remains\b(?= \w)/g, "is $1 still"],
  [/(?<!\b(?:[Tt]he|[Ii]ts|[Tt]heir|[Hh]is|[Hh]er|[Ww]hose) )\bremains\b(?= \w)/g, "is still"],
  [/\b(they|these|those|both) remain\b(?= \w)/gi, "$1 are still"],
  // "consistently fun" says the same as "fun"; "how consistently", "consistently paced" and "to consistently have"
  // lose their point without it, and "a consistently enjoyable" needs "an"
  [/\b(an?) consistently (\w)/gi, (_, article, letter) => {
    const a = /[aeiou]/i.test(letter) ? "an" : "a";
    return `${article[0] === "A" ? `A${a.slice(1)}` : a} ${letter}`;
  }],
  [/(?<!\b(?:[Hh]ow|to) )\bconsistently (?!paced\b)/g, ""],
  [/\b(?:more|better) polished\b/g, "better made"],
  [/(?<!\bless )\bpolished\b/g, "well-made"],
  // "rather than rushing" is "instead of rushing"; "natural rather than forced" is "natural, not forced"
  [/\brather than (?:just |simply )?(\w+ing)\b/g, "instead of $1"],
  [new RegExp(`,? rather than (${FEEL_WORDS.join("|")}|\\w+ed)(?=[.,;!?])`, "g"), ", not $1"],
  // "throughout the journey" is the whole game
  [/\b(throughout|across|during|for the rest of) (?:the|your) (entire |whole )?journey\b/gi, "$1 the $2game"],
];

/** The text with the filler cut, giving the next word its capital back where a sentence lost its start. */
export function trimFiller(text = "") {
  const trimmed = text.replace(LEADING, (_, start, letter) => start + letter.toUpperCase());
  return INLINE.reduce((t, [re, repl]) => t.replace(re, repl), trimmed);
}
