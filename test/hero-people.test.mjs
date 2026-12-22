// test/hero-people.test.mjs: the people before the page's first lens are dark
// shapes (crowd-cel.js), and street steam is vapour (steam.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CEL_VERTEX_PAINT, HERO_NEAR } from "../src/world/crowd-cel.js";

const read = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("only the page's first picture darkens anybody", () => {
  assert.match(CEL_VERTEX_PAINT, /float framing = uHero \* /);
  assert.match(read("../src/world/world-scene.js"), /shared\.uHero\.value = alwaysDirected \|\| directed \? 0 :/);
});

test("across the crossing they wear their colours", () => {
  const [all, none] = HERO_NEAR.map(Number);
  assert.ok(all < none && none <= 26, `dark out to ${none} m`);
});

test("no plume is cut out of the picture", () => {
  assert.doesNotMatch(read("../src/world/steam.js"), /density = cut/);
});
