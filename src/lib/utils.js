/** Class names joined, skipping the empty ones. */
export const cn = (...classes) => classes.filter(Boolean).join(" ");

/** Smooth scrolling, or an instant jump for visitors who turn motion off. */
export const scrollMotion = () => (window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth");

export const wordCount = (markdown = "") => markdown.split(/\s+/).filter(Boolean).length;

/** Minutes to read a Markdown text at about 200 words a minute, never less than one. */
export const readMinutes = (markdown = "") => Math.max(1, Math.ceil(wordCount(markdown) / 200));

/**
 * The short form of an award's write-up: what follows a "Final Verdict" heading, else the first paragraph. `more` says
 * whether the full write-up has anything beyond it.
 */
export const awardSummary = (markdown = "") => {
  const full = markdown.trim();
  const isHeading = (line) => /^(#{1,6}\s+.+|\*\*[^*]+\*\*:?)$/.test(line.trim());
  const lines = full.split("\n");
  const verdictAt = lines.findIndex((line) => isHeading(line) && /final verdict/i.test(line));
  let short;
  if (verdictAt !== -1) {
    const rest = lines.slice(verdictAt + 1);
    const end = rest.findIndex(isHeading);
    short = (end === -1 ? rest : rest.slice(0, end)).join("\n").trim();
  }
  if (!short) short = lines.filter((line) => !isHeading(line)).join("\n").split(/\n\s*\n/).map((p) => p.trim()).find(Boolean) || full;
  return { short, more: short !== full };
};
