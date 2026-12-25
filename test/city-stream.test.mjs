import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cityMayStream, DRIVE_PACKS } from "../src/world/stage.js";
import { worldPackUrl } from "../src/data/world-assets.js";

test("the door and the intro film hold the districts back", () => {
  assert.equal(cityMayStream({ mode: "stage", gated: true }), false);
  assert.equal(cityMayStream({ mode: "cinematic", intro: true }), false);
  // The film sets the mode a moment before it marks the page.
  assert.equal(cityMayStream({ mode: "cinematic" }), false);
  assert.equal(cityMayStream({ mode: "stage", filming: true }), false);
  assert.equal(cityMayStream({ mode: "stage" }), true);
});

test("the braindance brings the districts in, which free roam needs before it can start", () => {
  assert.equal(cityMayStream({ mode: "cinematic", alwaysDirected: true }), true);
  assert.equal(cityMayStream({ mode: "cinematic", alwaysDirected: true, gated: true }), false);
  const engine = readFileSync(new URL("../src/braindance/engine.js", import.meta.url), "utf8");
  assert.match(engine, /createWorldScene\(canvas, \{[\s\S]*?alwaysDirected: true,[\s\S]*?\n {2}\}\);/);
});

test("a drive loads every district there is, the ones it starts among first", () => {
  const all = Object.keys(worldPackUrl.high).filter((name) => name !== "garage");
  assert.deepEqual([...DRIVE_PACKS].sort(), all.sort());
  assert.deepEqual(DRIVE_PACKS.slice(0, 4).sort(), ["canyon", "deck", "plaza", "south"]);
});
