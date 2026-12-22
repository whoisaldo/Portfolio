import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, statSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { createNav, CAR, WALK } from "../src/braindance/roam/nav.js";
import { navUrl } from "../src/data/nav-asset.js";
import { worldPackUrl } from "../src/data/world-assets.js";
import { worldScreens } from "../src/data/world-screens.js";
import { JACKED_SOLIDS } from "../src/world/jacked.js";
import { PLACES, SCREEN_SOLIDS } from "../src/world/street-places.js";

const file = (url) => new URL(`../public${url.split("?")[0]}`, import.meta.url);
const SOLIDS = [...SCREEN_SOLIDS, ...JACKED_SOLIDS];

test("each poster hangs in two to four places, no two of one kind in one view", () => {
  const kinds = Map.groupBy(PLACES, (p) => p.ad ?? p.sign);
  assert.deepEqual([...kinds.keys()].sort(), ["eye", "hotel", "medics", "mil", "moon", "tales"]);
  for (const [kind, all] of kinds) {
    assert.ok(all.length >= 2 && all.length <= 4, `${kind}: ${all.length}`);
    // One street apart at the least, with a block between the two.
    for (const [i, a] of all.entries()) for (const b of all.slice(i + 1)) {
      assert.ok(Math.hypot(a.at[0] - b.at[0], a.at[2] - b.at[2]) > 80, `two of ${kind} are neighbours`);
      const together = a.yaw === b.yaw && Math.abs(a.at[0] - b.at[0]) < 60;
      assert.ok(!together, `two of ${kind} face the same way down one street`);
    }
  }
});

test("the pictures come in one file under 700 kB", () => {
  assert.ok(statSync(file(worldScreens.url)).size < 700_000);
});

test("nothing new stands where the car drives, and a walker cannot walk through it", () => {
  const bytes = gunzipSync(readFileSync(file(navUrl)));
  const nav = createNav(unpackNav(Uint8Array.from(bytes).buffer));
  nav.open((1 << (Object.keys(worldPackUrl.high).length - 1)) - 1);
  for (const { min, max } of SOLIDS) {
    const [x, z] = [(min[0] + max[0]) / 2, (min[2] + max[2]) / 2];
    // The avenue's road is ten metres either side of its middle.
    assert.ok(Math.min(Math.abs(min[0]), Math.abs(max[0])) > 10.2, `${x},${z} is on the road`);
    assert.ok(!nav.fits(x, z, 0.3, 0.14, CAR, 0.6), `the car drives through ${x},${z}`);
    if (max[0] - min[0] > 0.5) assert.ok(!nav.fits(x, z, 0.2, 0.14, WALK, 0.4), `a walker walks through ${x},${z}`);
  }
  for (const x of [-7.5, -3, 3, 7.5]) for (let z = 20; z > -215; z--) assert.ok(nav.fits(x, z, 1, 0, CAR, 0.6), `shut at ${x},${z}`);
});

test("no poster is shown before the wall it hangs on: only the bar and the screens under the deck are early", async () => {
  const { EARLY, PLACES: places, SCREEN_SOLIDS: solids } = await import("../src/world/street-places.js");
  const { JACKED_SOLIDS } = await import("../src/world/jacked.js");
  const early = (x, z) => EARLY.some((e) => x > e.x[0] && x < e.x[1] && z > e.z[0] && z < e.z[1]);
  for (const { ad, sign, at: [x, , z] } of places) assert.ok(!early(x, z), `${ad ?? sign} at ${x}, ${z}`);
  for (const { min, max } of [...solids, ...JACKED_SOLIDS]) assert.ok(early(min[0], min[2]) && early(max[0], max[2]));
});
