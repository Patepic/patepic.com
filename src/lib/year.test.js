import { test } from "node:test";
import assert from "node:assert/strict";
import { withCollectorNumbers } from "./year.js";

test("collector numbers count up from the first review, whatever order the list comes in", () => {
  const list = [{ slug: "c", date: "2026-03-01" }, { slug: "a", date: "2026-01-01" }, { slug: "b", date: "2026-02-01" }];
  assert.deepEqual(withCollectorNumbers(list).map((r) => [r.slug, r.number]), [["c", 3], ["a", 1], ["b", 2]]);
});
