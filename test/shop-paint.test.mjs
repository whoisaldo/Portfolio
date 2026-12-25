// test/shop-paint.test.mjs: the workshop's paint (src/world/shop-paint.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHOP_FRONT, SHOP_LOFT, SHOP_ROOM } from "../src/world/shop-paint.js";

const materials = readFileSync(new URL("../src/world/garage-materials.js", import.meta.url), "utf8");

test("the walls and the floor come up once and never flash with the tubes", () => {
  assert.match(SHOP_ROOM, /float roomLit\(\) \{ return mix\(0\.35, 1\.0, smoothstep\(0\.0, 0\.6, uTubeClock\)\); \}/);
  for (const paint of ["roomWall(vWorld, n, grain)", "roomFloor(vWorld)"]) assert.ok(materials.includes(`${paint} * roomLit()`), paint);
});

test("its colours are written as numbers a shader can read", () => {
  for (const source of [SHOP_FRONT, SHOP_LOFT, SHOP_ROOM]) assert.doesNotMatch(source, /NaN|undefined|#[0-9a-f]{6}/);
});

test("the office's paint covers the deck and the stair the builder makes", () => {
  const kit = readFileSync(new URL("../scripts/blender/ncw/districts/garage_interior.py", import.meta.url), "utf8");
  const [x1, z0, y] = kit.match(/^MZ_X1, MZ_Z0, MZ_Y = (.*)$/m)[1].split(",").map(Number);
  const stair = Number(kit.match(/^STAIR_X0, STAIR_X1, STAIR_Z0 = MZ_X1, ([\d.]+),/m)[1]);
  const [, far, near] = SHOP_LOFT.match(/p\.x < ([\d.]+) && p\.z > (-[\d.]+)/).map(Number);
  assert.ok(far > stair && far - stair < 0.5 && near < z0 && z0 - near < 0.5);
  const [, edgeY, half, edgeX] = SHOP_LOFT.match(/p\.y - ([\d.]+)\), ([\d.]+)\) \* max\(step\(abs\(p\.x - ([\d.]+)\)/).map(Number);
  assert.equal(edgeX, x1);
  assert.ok(Math.abs(edgeY + half - y) < 0.03, "the orange ends at the deck's top");
});
