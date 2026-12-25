import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CUTS, TILE, elevation } from "../src/world/facade-paint.js";

const KEYS = Object.keys(CUTS);

test("every lit room lies in one bay and one storey of the grid the shader deals light by", () => {
  for (const key of KEYS) {
    const cuts = [0, ...CUTS[key], 1].map((c) => c * TILE.w);
    const { rooms } = elevation(key);
    assert.ok(rooms.length >= 24, `${key} has ${rooms.length} rooms`);
    for (const [x0, y0, x1, y1] of rooms) {
      assert.equal(Math.floor(y0 / TILE.storey), Math.floor((y1 - 1e-6) / TILE.storey), `${key}: a room across two storeys`);
      assert.ok(cuts.some((c, i) => i && x0 >= cuts[i - 1] && x1 <= c), `${key}: a room across a pier, ${x0} to ${x1}`);
    }
  }
});

test("the drawn elevations and the shader cut their bays in the same places", () => {
  const src = readFileSync(new URL("../src/world/materials.js", import.meta.url), "utf8");
  for (const key of KEYS) {
    const [, list] = src.match(new RegExp(`${key}: \\[([^\\]]+)\\]`));
    assert.deepEqual(list.split(",").map(Number).filter((v) => v <= 1), CUTS[key]);
  }
});

test("walls are grey and rooms are warm, which is how the shader tells them apart", () => {
  const linear = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  for (const key of KEYS) {
    const { shapes, rooms } = elevation(key);
    const lit = new Set();
    for (const { c, p } of shapes) {
      const [r, , b] = [1, 3, 5].map((i) => linear(parseInt(c.slice(i, i + 2), 16) / 255));
      const warm = r - b * 1.3;
      assert.ok(warm >= 0.02 || warm <= 0.004, `${key}: ${c} is neither wall nor room`);
      if (warm < 0.02) continue;
      lit.add(c);
      const x = p.filter((_, i) => i % 2 === 0), y = p.filter((_, i) => i % 2);
      assert.ok(rooms.some(([x0, y0, x1, y1]) => Math.min(...x) >= x0 - 0.5 && Math.max(...x) <= x1 + 0.5 && Math.min(...y) >= y0 - 0.1 && Math.max(...y) <= y1 + 0.1), `${key}: room light outside a room`);
    }
    assert.ok(lit.size >= 2);
  }
});

test("a wall is the same wall every visit", () => {
  for (const key of KEYS) assert.deepEqual(elevation(key), elevation(key));
});
