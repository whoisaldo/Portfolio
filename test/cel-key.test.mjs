// test/cel-key.test.mjs: the cel city's colour keys stand on the districts
// the builder exports (src/world/cel-key.js, public/scenes/world/districts.json).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DISTRICT_KEYS, hueOf, mainOf } from "../src/world/cel-key.js";

const { districts } = JSON.parse(readFileSync(new URL("../public/scenes/world/districts.json", import.meta.url)));

test("every district has its key, on its own ground, in the builder's order", () => {
  assert.deepEqual(DISTRICT_KEYS.map(([name, bounds]) => [name, bounds]), districts.map(({ name, bounds: b }) => [name, [b.x0, b.z0, b.x1, b.z1]]));
});

test("a hue is read in linear light", () => {
  assert.equal(hueOf("#ff0000"), 0);
  assert.ok(Math.abs(hueOf("#00ff00") - 1 / 3) < 1e-9);
  assert.ok(Math.abs(hueOf("#0000ff") - 2 / 3) < 1e-9);
});

test("a place's name is painted in its district's main colour", () => {
  assert.equal(mainOf("corpo"), "#19e6ff");
  for (const { name } of districts) assert.match(mainOf(name), /^#[0-9a-f]{6}$/);
  // (Before there is a place: the avenue's.)
  assert.equal(mainOf(""), mainOf("avenue"));
});
