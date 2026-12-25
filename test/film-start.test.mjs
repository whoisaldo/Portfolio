// The first half second after Enter city: nothing that can wait is done in it.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { heavyDrawn, stage } from "../src/world/stage.js";

const read = (p) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("the door waits for the heaviest draws under way, and never longer than it is told", async () => {
  // (Which comes first, and not how long by the clock: a busy machine is late
  // with both.)
  const before = (ms, wait) => Promise.race([wait.then(() => true), new Promise((done) => { setTimeout(() => done(false), ms); })]);
  assert.ok(await before(25, heavyDrawn(2000)), "nothing under way: no wait");
  stage.heavy = "drawing";
  let drawn = false;
  setTimeout(() => { drawn = true; stage.heavy = null; }, 120);
  assert.ok(await before(400, heavyDrawn(2000)), "let go of soon after it is drawn");
  assert.ok(drawn, "and not before");
  stage.heavy = "drawing";
  assert.ok(await before(450, heavyDrawn(150)), "or when it has waited as long as it was told");
  stage.heavy = null;
});

test("the film's sound, its name and its pictures are made before the click, and the districts let in after it", () => {
  const gate = read("components/EntryGate.jsx");
  assert.match(gate, /setTimeout\(prepareIntroSfx, \d+\)/);
  assert.match(gate, /onPointerDown=\{\(\) => \{ if \(sound\) audio\.current \?\?= unlockAudio\(\); \}\}/);
  assert.match(gate, /drawnName\(name/);
  // (From an <img> it is unpacked there and then; from its file, elsewhere.)
  assert.match(read("components/intro/relief.js"), /res\.blob\(\)[\s\S]{0,120}createImageBitmap\(blob/);
  const world = read("world/world-scene.js");
  assert.match(world, /queueMicrotask\(\(\) => \{\s*looking = false;\s*startPostIntro\(\);/);
  assert.ok(Number(world.match(/IN_BEHIND = (\d+)/)[1]) >= 2000);
});
