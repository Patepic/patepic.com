import { test } from "node:test";
import assert from "node:assert/strict";
import { awardsReleaseDate } from "./year.js";
import { goalStatus, pickGoals } from "./goals.js";

test("awards come out the second Saturday of December at 10:00 Eastern", () => {
  assert.equal(awardsReleaseDate(2026).toISOString(), "2026-12-12T15:00:00.000Z");
  assert.equal(awardsReleaseDate(2027).toISOString(), "2027-12-11T15:00:00.000Z");
});

test("a goal stays in progress until awards day, then locks", () => {
  const half = { kind: "count", target: 4, count: 2 };
  const quarter = { kind: "count", target: 4, count: 1 };
  assert.equal(goalStatus(half, 2026, new Date("2026-12-12T14:59:00Z")).key, "progress");
  assert.equal(goalStatus(half, 2026, new Date("2026-12-12T15:00:00Z")).key, "partly");
  assert.equal(goalStatus(quarter, 2026, new Date("2026-12-12T15:00:00Z")).key, "missed");
  assert.equal(goalStatus({ kind: "once", done: true }, 2026, new Date("2026-06-01")).key, "met");
});

test("Home switches to next year's goals on awards day, once they're written", () => {
  const goal = (text) => [{ text, kind: "once" }];
  const both = { goals: goal("2027"), previousGoals: goal("2026") };
  const before = new Date("2026-12-12T14:59:00Z");
  const after = new Date("2026-12-12T15:00:00Z");
  assert.deepEqual(pickGoals(both, 2026, before), { year: 2026, list: goal("2026") });
  assert.deepEqual(pickGoals(both, 2026, after), { year: 2027, list: goal("2027") });
  assert.deepEqual(pickGoals({ goals: [], previousGoals: goal("2026") }, 2026, after), { year: 2026, list: goal("2026") });
  assert.deepEqual(pickGoals({ goals: [{ text: "  " }], previousGoals: [] }, 2026, after), { year: 2026, list: [] });
});
