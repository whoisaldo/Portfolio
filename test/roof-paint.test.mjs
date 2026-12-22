// test/roof-paint.test.mjs: the rooftop's paint (src/world/roof-paint.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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
