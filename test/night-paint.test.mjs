// test/night-paint.test.mjs: the city's paint at night stands on what the
// builder made (src/world/cel-key.js, kinds.js, prop-surfaces.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CEL_GROUND, CEL_KEY, DISTRICT_KEYS, PLACE_KEYS } from "../src/world/cel-key.js";
import { KIND_SOURCE } from "../src/world/kinds.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("a wall's light is one of two inks in every district", () => {
  const ink = CEL_KEY.slice(CEL_KEY.indexOf("vec3 celInk("), CEL_KEY.indexOf("float celMedian("));
  assert.match(ink, /return celNearer\(h, [^?]+\)\s+\? vec3\([^?:]+\)\s+: vec3\([^?:]+\);/);
  const west = [...ink.matchAll(/celWithin\(p, vec4\(([^)]+)\), vec4\(([^)]+)\)/g)].flatMap((m) => m.slice(1).map((lanes) => lanes.split(",").map(Number)));
  const wide = [0, 2, 4].flatMap((k) => west[k].map((x0, i) => west[k + 1][i] - x0));
  assert.equal(wide.filter((w) => w > 0).length, DISTRICT_KEYS.length + PLACE_KEYS.length);
  for (const source of [CEL_KEY, CEL_GROUND, KIND_SOURCE]) assert.doesNotMatch(source, /NaN|undefined|#[0-9a-f]{6}/);
});

test("the tank farm's light is on the tanks the builder stands there", () => {
  const santo = read("../scripts/blender/ncw/districts/santo.py");
  const farm = santo.slice(santo.indexOf("def tank_farm"), santo.indexOf("def frame("));
  const tanks = [...farm.matchAll(/K\.tank\(([\d.]+), (-[\d.]+), ([\d.]+)/g)].map((m) => m.slice(1).map(Number));
  assert.equal(tanks.length, 7);
  for (const [x, z, r] of tanks) {
    const big = z < -129;
    assert.equal(z, big ? -146 : -113);
    assert.equal(r, big ? 10.5 : 7);
    assert.equal((x - (big ? 328 : 324)) % (big ? 29 : 21), 0);
  }
  assert.deepEqual([...farm.matchAll(/K\.sphere\(([\d.]+), (-[\d.]+), ([\d.]+)/g)].map((m) => m.slice(1).map(Number)), [[414, -152, 6.4], [414, -132, 6.4]]);
});

test("the leaves are drawn on the planters' greens, and no other paint", () => {
  const greens = read("../scripts/blender/ncw/districts/avenue_street.py").match(/green = rng\.choice\((.*)\)$/m)[1];
  for (const [, r, g, b] of greens.matchAll(/\(([\d.]+), ([\d.]+), ([\d.]+), 1\)/g)) assert.ok(KIND_SOURCE.includes(`distance(paint, vec3(${r}, ${g}, ${b}))`), `${r} ${g} ${b}`);
});

test("a railing's bars are counted across it, not measured from the pixel", () => {
  const rail = read("../src/world/prop-surfaces.js").split("A guard rail:")[1].split("} else if")[0];
  assert.match(rail, /fract\(uv\.x \* 15\.0\)/);
  assert.doesNotMatch(rail, /fwidth\(m/);
});
