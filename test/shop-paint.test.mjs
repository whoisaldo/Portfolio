// test/shop-paint.test.mjs: the workshop's paint (src/world/shop-paint.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { SHOP_FRONT, SHOP_ROOM } from "../src/world/shop-paint.js";

const materials = readFileSync(new URL("../src/world/garage-materials.js", import.meta.url), "utf8");

test("the walls and the floor come up once and never flash with the tubes", () => {
  assert.match(SHOP_ROOM, /float roomLit\(\) \{ return mix\(0\.35, 1\.0, smoothstep\(0\.0, 0\.6, uTubeClock\)\); \}/);
  for (const paint of ["roomWall(vWorld, n, grain)", "roomFloor(vWorld)"]) assert.ok(materials.includes(`${paint} * roomLit()`), paint);
});

test("its colours are written as numbers a shader can read", () => {
  for (const source of [SHOP_FRONT, SHOP_ROOM]) assert.doesNotMatch(source, /NaN|undefined|#[0-9a-f]{6}/);
});
