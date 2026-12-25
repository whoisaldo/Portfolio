// test/hero-brush.test.mjs: the hero's far street is painted flat (post.js
// inkBrush), and nothing of the show's that stands in it is painted over.
import { test } from "node:test";
import assert from "node:assert/strict";
import { PAINTED_NOT } from "../src/world/post.js";
import { PLACES, SCREEN_SOLIDS } from "../src/world/street-places.js";

const kept = (p) => Object.values(PAINTED_NOT).some(([a, b]) => p.every((v, i) => v > a[i] && v < b[i]));
const HERO = [0.6, 1.2, 24]; // where the page's first picture is taken from (shots.js)

test("the show's screens and posters down the avenue are left as they are", () => {
  // (Those that face it, past where the brush begins and in what it sees.)
  const seen = PLACES.filter(({ at, yaw }) => yaw === 0 && HERO[2] - at[2] > 54 && Math.abs(at[0]) < 60);
  assert.ok(seen.length >= 1);
  for (const { ad, sign, at, w } of seen) {
    if (sign === "hotel") continue; // five hundred metres off, behind the bend
    for (const x of [-w / 2, w / 2]) assert.ok(kept([at[0] + x, at[1], at[2]]), `${ad ?? sign} at ${at}`);
  }
  for (const { min, max } of SCREEN_SOLIDS.slice(0, 2)) assert.ok(kept(min.map((v, i) => (v + max[i]) / 2)), "the screens under the line");
});

test("so are the NCART and Jacked and Coke, and the street between them is painted", () => {
  for (const x of [-60, 0, 60]) assert.ok(kept([x, 18, -80]), `the line at ${x}`);
  assert.ok(kept([-20, 4, -190]));
  assert.ok(!kept([0, 8, -80]) && !kept([-20, 20, -120]) && !kept([20, 8, -140]));
});
