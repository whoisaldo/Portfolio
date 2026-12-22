import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import { buildNav } from "../src/braindance/roam/nav-build.js";
import { NEED, packNav, trimNav, unpackNav } from "../src/braindance/roam/nav-pack.js";
import { createNav, CAR, WALK } from "../src/braindance/roam/nav.js";
import { navUrl } from "../src/data/nav-asset.js";
import { worldPackUrl } from "../src/data/world-assets.js";

const PACKS = Object.keys(worldPackUrl.high).filter((name) => name !== "garage");
const ALL = (1 << PACKS.length) - 1;
const shipped = () => {
  const bytes = gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)));
  return createNav(unpackNav(Uint8Array.from(bytes).buffer));
};
const json = (name) => JSON.parse(readFileSync(new URL(`../public/scenes/world/${name}`, import.meta.url), "utf8"));
const spawn = json("anchors.json").anchors.find((a) => a.name === "spawn_drive").at;

test("a map comes back from its file as the builder made it", () => {
  // A street with a deck over part of it, a ramp's worth of steps, a tower.
  const boxes = Float32Array.from([
    0, -1, 0, 60, 0, 40,
    10, 3, 0, 30, 3.5, 40,
    40, 0, 10, 50, 9, 20,
    ...Array.from({ length: 12 }, (_, n) => [30 + n, 0, 30, 31 + n, 3.5 - n * 0.3, 34]).flat(),
  ]);
  const make = () => buildNav({ positions: new Float32Array(0), index: new Uint32Array(0), boxes, bounds: { x0: 0, z0: 0, x1: 60, z1: 40 }, walkFrom: [[2, 0, 2]], carFrom: [[2, 0, 2]] });
  const nav = trimNav(make());
  for (const [n, t] of nav.tiles.entries()) t.need = Uint16Array.from({ length: NEED }, (_, k) => (n * k) % 512);
  const back = unpackNav(packNav(nav).buffer);
  assert.ok(nav.tiles.some((t) => t.xc), "no floor over another in the sample");
  for (const key of ["x0", "z0", "tw", "th"]) assert.equal(back[key], nav[key]);
  assert.equal(back.tiles.length, nav.tiles.length);
  for (const [n, t] of nav.tiles.entries()) {
    for (const key of ["need", "y", "m", "xc", "xy", "xm"]) assert.deepEqual(back.tiles[n][key] && [...back.tiles[n][key]], t[key] && [...t[key]], `tile ${n}: ${key}`);
  }
  // Trimming took no floor anybody stands on.
  for (const [n, t] of make().tiles.entries()) {
    for (let c = 0; c < t.m.length; c++) if (t.m[c] & (WALK | CAR)) assert.ok(back.tiles[n].y[c] === t.y[c] && back.tiles[n].m[c] === t.m[c]);
  }
});

test("the avenue can be driven before any district is in, and the rest once it is", () => {
  const nav = shipped();
  const lane = (x, z, y = 0) => nav.fits(x, z, 1, y, CAR, 0.6);
  assert.ok(lane(spawn[0], spawn[2]), "the car does not stand where it starts");
  for (let z = spawn[2]; z > -560; z--) assert.ok(lane(spawn[0], z), `the avenue is shut at z=${z}`);
  // Santo Domingo's street, x120 by the plaza, Japantown's west street, and
  // the deck over the avenue.
  const away = [[300, 4], [124, -100], [-76, -400]];
  const deck = json("road-graph.json").loop.deck;
  const over = nav.floor(0, deck.z, 7, CAR, 6);
  assert.ok(Number.isNaN(over) || over < 1, "the deck is open before it is drawn");
  for (const [x, z] of away) assert.ok(!lane(x, z), `${x},${z} is open before its district is in`);
  nav.open(ALL);
  for (const [x, z] of away) assert.ok(lane(x, z), `${x},${z} stays shut`);
  assert.ok(nav.floor(0, deck.z, 7, CAR, 6) > 2, "the deck stays shut");
});
