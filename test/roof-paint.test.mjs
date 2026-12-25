// test/roof-paint.test.mjs: the rooftop's paint (src/world/roof-paint.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { BULBS } from "../src/world/roof-bulbs.js";
import { LENS, ROOF, ROOF_INK, ROOF_PAINT, ROOF_STEAM } from "../src/world/roof-paint.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("it covers the roof the builder makes, and no more of the street", () => {
  const [x0, x1, z0, z1, h] = read("../scripts/blender/ncw/districts/rooftop.py").match(/^RX0, RX1, RZ0, RZ1, RH = (.*)$/m)[1].split(",").map(Number);
  assert.ok(ROOF.x0 < x0 && ROOF.x1 > x1 && ROOF.z0 < z0 && ROOF.z1 > z1 && ROOF.y0 < h && ROOF.y0 > h - 0.2);
  assert.ok(x0 - ROOF.x0 < 0.6 && ROOF.x1 - x1 < 0.6 && z0 - ROOF.z0 < 0.6 && ROOF.z1 - z1 < 0.6);
});

test("the lines are light only from the page's own lens there", () => {
  assert.ok(read("../src/world/glsl.js").includes(`uCam - vec3(${LENS.map((v) => v.toFixed(1)).join(", ")})`), "the lens glsl.js knows");
  assert.match(ROOF_INK, /distance\(eye, vec3\(476\.00, 37\.40, -266\.00\)\) > 6\.0/);
});

test("its colours are written as numbers a shader can read", () => {
  for (const source of [ROOF_PAINT, ROOF_INK, ...ROOF_STEAM]) assert.doesNotMatch(source, /NaN|undefined|#[0-9a-f]{6}/);
});

test("a glass bulb hangs over each of the kit's cubes on the wire", () => {
  const kit = read("../scripts/blender/ncw/districts/rooftop.py");
  const hut = kit.match(/^hx0, hx1, hz0, hz1, hh = (.*)$/m)[1].split(",").map(Number);
  const [, top, z] = kit.match(/Vector\(\(460\.0, RH \+ ([\d.]+), (-[\d.]+)\)\)/).map(Number);
  assert.match(kit, /Vector\(\(0, 1\.3 \* 4 \* t_ \* \(1 - t_\), 0\)\)/);
  assert.match(kit, /if 0 < k < 28 and k % 2 == 0:/);
  const a = [hut[1], 34 + hut[4] + 0.1, hut[3]];
  const b = [460, 34 + top, z];
  assert.equal(BULBS.length, 13);
  BULBS.forEach((p, n) => {
    const t = (2 * n + 2) / 28;
    const want = a.map((v, i) => v + (b[i] - v) * t);
    want[1] -= 5.2 * t * (1 - t) + 0.1;
    want.forEach((v, i) => assert.ok(Math.abs(v - p[i]) < 1e-6, `bulb ${n}`));
  });
});
