// Kabuki Market over the avenue: the road under its gate clear, nobody in
// anybody's way, its names on it, and cheap enough.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { K, KINDS, kabukiModel } from "../src/world/kabuki-model.js";
import { LETTERS } from "../src/world/kabuki-letters.js";
import { CUTS, SHEET } from "../src/world/kabuki-paint.js";
import { FOLK, GATE, KABUKI_SOLIDS, PAVE, STALLS, TRADES, WALL, inMarket, nearIt, seenFrom } from "../src/world/kabuki-places.js";
import { folkModel } from "../src/world/kabuki-people.js";
import { BODIES, FACES, standIn } from "../src/world/stand-in.js";
import { STOPS } from "../src/braindance/roam/people.js";

const KERB = 9.6; // metres from the road's middle
const built = (making) => {
  for (;;) {
    const { value, done } = making.next();
    if (done) return value;
  }
};
const market = built(kabukiModel());
const folk = built(folkModel());

test("a truck goes under it, and nothing low is in the road", () => {
  const p = market.attributes.position;
  let top = 0;
  for (let i = 0; i < p.count; i++) {
    const [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
    assert.ok([x, y, z].every(Number.isFinite));
    if (Math.abs(x) < KERB) assert.ok(y > 5.2, `${y.toFixed(2)} up at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(Math.abs(x) < WALL + 0.8 && z < -308 && z > -394, `${x.toFixed(1)}, ${z.toFixed(1)}`);
    top = Math.max(top, y);
  }
  assert.ok(top > 24 && top < 30);
  assert.ok(p.count / 3 < 22_000, `${p.count / 3} triangles`);
  assert.ok(folk.attributes.position.count / 3 < 30_000, `${folk.attributes.position.count / 3} triangles of people`);
});

test("everybody has a place, and there is room to walk past them", () => {
  assert.ok(FOLK.length >= 36);
  for (const [i, { at: [x, y, z] }] of FOLK.entries()) {
    assert.ok(Math.abs(x) > KERB, "nobody stands in the road");
    for (const { at: [a, b, c] } of FOLK.slice(i + 1)) assert.ok(Math.hypot(x - a, y - b, z - c) > 0.5);
  }
  // Two metres of pavement left clear to the kerb, but for the gate's legs.
  for (const { min, max } of KABUKI_SOLIDS) {
    assert.ok(min.every((v, i) => v < max[i]));
    const inner = Math.min(Math.abs(min[0]), Math.abs(max[0]));
    assert.ok(inner > (Math.abs((min[2] + max[2]) / 2 - GATE.z) < 4 ? 10.5 : 11.2), `${inner.toFixed(2)}`);
  }
  for (const { side, z } of STALLS) {
    assert.ok(inMarket(side * 13, z));
    assert.ok(!inMarket(side * 10.4, z));
  }
});

test("its shops are the ones there are, and every sign is drawn", () => {
  const text = readFileSync(new URL("../src/world/kabuki-paint.js", import.meta.url), "utf8");
  for (const name of ["KNJ's", "EdgeNet", "Gun-O-Rama", "Snapped Synapse"]) assert.ok(text.includes(name), name);
  for (const { trade } of STALLS) assert.ok(TRADES.includes(trade));
  assert.ok(new Set(STALLS.map((s) => s.trade)).size >= 12);
  for (const [name, [wide, line]] of Object.entries(LETTERS)) assert.ok(wide > 20 && /^M/.test(line) && !/NaN/.test(line), name);
  for (const [name, [x, y, w, h]] of Object.entries(CUTS)) assert.ok(x >= 0 && y >= 0 && x + w <= SHEET && y + h <= SHEET, name);
  assert.equal(new Set(market.attributes.aKind.array).size, KINDS.length);
  assert.ok(Array.from(market.attributes.aKind.array).filter((k) => k === K.SIGN).length >= 30 * 6);
});

test("its stand-ins are the shape of it, and it is on the map", () => {
  for (const [shape, g] of [[FACES, market], [BODIES, folk]]) {
    const from = standIn(shape);
    assert.deepEqual(Object.keys(from.attributes).sort(), Object.keys(g.attributes).sort());
    for (const [name, a] of Object.entries(g.attributes)) assert.equal(from.attributes[name].itemSize, a.itemSize, name);
  }
  const stop = STOPS.find((s) => s.id === "kabuki");
  assert.equal(stop.title, "Kabuki Market");
  assert.ok(Math.abs(stop.drop[0]) < 8 && nearIt(...stop.at) && seenFrom(...stop.drop));
  assert.ok(PAVE > 0);
});
