import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { cityMayStream } from "../src/world/stage.js";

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
