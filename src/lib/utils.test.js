import { test } from "node:test";
import assert from "node:assert/strict";
import { awardSummary } from "./utils.js";

test("an award's short form is its final verdict, else its first paragraph", () => {
  const sections = "### Why It Won\nGreat levels.\n\n### What Stood Out\n- Bosses\n\n### Final Verdict\nA classic.\n";
  assert.deepEqual(awardSummary(sections), { short: "A classic.", more: true });
  assert.deepEqual(awardSummary("**Final Verdict**\nOne of the best."), { short: "One of the best.", more: true });
  assert.deepEqual(awardSummary("First part.\n\nSecond part."), { short: "First part.", more: true });
  assert.deepEqual(awardSummary("### Why It Won\nJust this."), { short: "Just this.", more: true });
  assert.deepEqual(awardSummary("Only one line."), { short: "Only one line.", more: false });
  assert.deepEqual(awardSummary(""), { short: "", more: false });
});
