// The page's hero has the moon to itself; the drive keeps its own.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MOONS, moonFor } from "../src/world/painted-sky.js";

test("in the avenue the page and the drive each have their own moon", () => {
  assert.equal(moonFor(0.6, 1.2, 24, true), "hero");
  assert.equal(moonFor(0.6, 1.2, 24), "avenue");
});

test("everywhere else they share one", () => {
  for (const at of [[73, 13, -204], [120, 30, -230], [0.6, 40, 24]]) assert.equal(moonFor(...at, true), moonFor(...at));
});

test("the page's moon stands clear of the hologram at the avenue's end", () => {
  const her = Math.atan2(-640 - 24, -8 - 0.6);
  assert.ok(Math.abs(MOONS.hero.azimuth - her) > (11 * Math.PI) / 180);
});
