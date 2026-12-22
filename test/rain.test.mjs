// test/rain.test.mjs: when a heavy shower comes (src/world/rain.js), and
// where its water lies on the edges of things (src/world/splash.js), on the
// city's own map.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { SHOWER, createWeather } from "../src/world/rain.js";
import { carEdges, edgesIn } from "../src/world/splash.js";
import { WALK } from "../src/braindance/roam/nav-build.js";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { createNav } from "../src/braindance/roam/nav.js";
import { navUrl } from "../src/data/nav-asset.js";

const run = (weather, seconds, step = 0.25) => Array.from({ length: seconds / step }, (_, i) => ({ t: (i + 1) * step, k: weather.step(step) }));
const showers = (seen) => seen.filter((s, i) => s.k > 0 && !(seen[i - 1]?.k > 0)).map((s) => {
  const end = seen.find((x) => x.t > s.t && x.k === 0);
  return { from: s.t, to: end?.t };
});

test("a heavy shower comes after a minute and a half, builds in six seconds and dies in ten", () => {
  for (const d of [0, 0.5, 0.999]) {
    const seen = run(createWeather({ dice: () => d }), 1200);
    const all = showers(seen);
    assert.ok(Math.abs(all[0].from - 90) < 0.6, `at ${all[0].from}`);
    assert.equal(seen.find((s) => s.k === 1).t, 96);
    const last = seen.filter((s) => s.t < all[0].to && s.k === 1).at(-1).t - 90;
    assert.ok(last >= 59.5 && last <= 80.5, `lasts ${last}`);
    assert.ok(Math.abs(all[0].to - 90 - last - SHOWER.dies) < 0.6);
    for (let i = 1; i < all.length; i++) assert.ok(all[i].from - all[i - 1].from >= 239 && all[i].from - all[i - 1].from <= 301);
    for (let i = 1; i < seen.length; i++) assert.ok(Math.abs(seen[i].k - seen[i - 1].k) < 0.05, "it never jumps");
  }
});

test("?rain= holds one, and reduced motion never has a heavy one", () => {
  assert.deepEqual(["heavy", "light", "dry"].map((hold) => createWeather({ hold }).step(1)), [1, 0, -1]);
  const calm = createWeather({ hold: "heavy", reduced: true });
  assert.ok(run(calm, 600).every((s) => s.k === 0));
  assert.equal(createWeather({ hold: "dry", reduced: true }).step(1), -1);
});

test("the sky starts again when the night does", () => {
  const w = createWeather({ dice: () => 0 });
  run(w, 100);
  w.clear();
  assert.ok(run(w, 89).every((s) => s.k === 0));
});

test("an awning's edge is where a roof meets the sky, facing out", () => {
  // A roof 3 m up over x 4 to 8 of a flat floor, and a wall from z 12.
  const nav = {
    room: 0,
    floor(x, z, y, bit) {
      assert.equal(bit, WALK);
      if (z > 12) return NaN;
      this.room = x > 4 && x < 8 ? 3 : Infinity;
      return 0.1;
    },
  };
  const found = edgesIn(nav, 0, 0);
  assert.equal(found.length, 2 * 48);
  for (const e of found) {
    assert.ok(Math.abs(e.under - 3.1) < 1e-5 && Math.abs(e.floor - 0.1) < 1e-5);
    assert.equal(e.ox, e.x < 6 ? -1 : 1);
    assert.equal(e.oz, 0);
  }
});

test("the city's own deck has edges, a tile is read in a few milliseconds, and the spots fit", () => {
  const bytes = gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)));
  const nav = createNav(unpackNav(Uint8Array.from(bytes).buffer));
  nav.open(0xffff);
  const deck = [-16, 0].flatMap((x) => [-96, -80].flatMap((z) => edgesIn(nav, x, z)));
  assert.ok(deck.filter((e) => e.under > 6 && Math.abs(e.oz) > 0.9).length > 60, `${deck.length} edges, ${[...new Set(deck.map((e) => e.under.toFixed(1)))]}`);
  let most = 0;
  for (let x = -96; x < 112; x += 16) for (let z = -304; z < 80; z += 16) most = Math.max(most, edgesIn(nav, x, z).length);
  assert.ok(most > 0 && most < 1500, `${most} in a tile`);
});

test("a car's ticks lie on its roof, its bonnet and its boot", () => {
  const spots = carEdges(1.36, 0.96, 2.45);
  assert.equal(spots.length, 44);
  for (const [x, y, z] of spots) assert.ok(Math.abs(x) < 0.96 && y > 0.7 && y < 1.36 && Math.abs(z) < 2.45);
  assert.ok(spots.some((s) => s[1] > 1.3) && spots.some((s) => s[2] > 1.5));
});
