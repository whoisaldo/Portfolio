// test/daylight.test.mjs: free roam's night, day and dusk (src/world/daylight.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { changed, sunTo } from "../src/world/daylight.js";
import { nextLight } from "../src/braindance/roam/words.js";

test("L goes from night to day to dusk and back to night", () => {
  assert.deepEqual(["night", "day", "dusk"].map(nextLight), ["day", "dusk", "night"]);
});

test("a change of light is drawn twelve pictures a second and is over in 0.8 s", () => {
  assert.equal(changed(0), 0);
  assert.equal(changed(0.8), 1);
  const drawn = new Set(Array.from({ length: 81 }, (_, i) => changed(i / 100)));
  assert.equal(drawn.size, 10);
});

test("the day's sun is in the south-east at 35 degrees, the dusk's low in the west", () => {
  const day = sunTo("day");
  assert.ok(day.x > 0 && day.z > 0);
  assert.ok(Math.abs(Math.asin(day.y) - (35 * Math.PI) / 180) < 1e-9);
  const dusk = sunTo("dusk");
  assert.ok(dusk.x < -0.9 && dusk.y > 0 && dusk.y < 0.25);
});
