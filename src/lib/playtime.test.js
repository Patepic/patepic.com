import { test } from "node:test";
import assert from "node:assert/strict";
import { playHours } from "./playtime.js";

test("play times turn into hours", () => {
  assert.equal(playHours("21h 10m"), 21 + 10 / 60);
  assert.equal(playHours("3h 49min"), 3 + 49 / 60);
  assert.equal(playHours("4h"), 4);
  assert.equal(playHours("45m"), 0.75);
  assert.equal(playHours(""), null);
  assert.equal(playHours(undefined), null);
});
