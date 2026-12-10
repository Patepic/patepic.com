import { test } from "node:test";
import assert from "node:assert/strict";
import * as years from "./year.js";
import { withCollectorNumbers } from "./year.js";

test("collector numbers count up from the first review, whatever order the list comes in", () => {
  const list = [{ slug: "c", date: "2026-03-01" }, { slug: "a", date: "2026-01-01" }, { slug: "b", date: "2026-02-01" }];
  assert.deepEqual(withCollectorNumbers(list).map((r) => [r.slug, r.number]), [["c", 3], ["a", 1], ["b", 2]]);
});

test("a year's awards are out from 10am EST on its second Saturday of December", () => {
  const { awardsOut } = years;
  assert.equal(awardsOut("2026-03-01", new Date("2026-12-12T14:59:00Z")), false);
  assert.equal(awardsOut("2026-03-01", new Date("2026-12-12T15:00:00Z")), true);
  assert.equal(awardsOut("2025-03-01", new Date("2026-01-01T00:00:00Z")), true);
  assert.equal(awardsOut("", new Date()), true);
});
