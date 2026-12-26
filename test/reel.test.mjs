// test/reel.test.mjs: the homepage's opening as a film (scripts/film-reel.mjs,
// src/front/reel.js), against the story it stands in for.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { madeFrom } from "../scripts/reel/made-from.mjs";
import { NAMED } from "../src/front/named.js";
import { NAMES, PLACES, STEPS, frameAt } from "../src/front/reel-frames.js";
import { CHAPTERS, caughtUp, stateAt } from "../src/front/story.js";

function open(name) {
  const file = readFileSync(new URL(`../src/assets/front/reel-${name}.bin`, import.meta.url));
  const long = file.readUInt32LE(0);
  return { file, head: JSON.parse(file.subarray(4, 4 + long)), start: 4 + long };
}

test("the film is of the page's first two chapters, start to finish", () => {
  assert.deepEqual(NAMES, Object.keys(CHAPTERS).slice(0, 2));
  assert.equal(PLACES[0], 0);
  assert.equal(PLACES.at(-1), STEPS.length);
  for (let i = 1; i < PLACES.length; i++) assert.ok(PLACES[i] > PLACES[i - 1]);
});

test("a place is on its own frame, and between two is between them", () => {
  PLACES.forEach((place, i) => assert.ok(Math.abs(frameAt(place) - i) < 1e-9));
  assert.equal(frameAt((PLACES[4] + PLACES[5]) / 2), 4.5);
  assert.equal(frameAt(-1), 0);
  assert.equal(frameAt(9), PLACES.length - 1);
});

test("nothing jumps from one frame to the next", () => {
  for (const tall of [false, true])
    for (let i = 1; i < PLACES.length; i++) {
      const [a, b] = [PLACES[i - 1], PLACES[i]].map((place) => stateAt(NAMES, STEPS, place, tall));
      assert.ok(Math.abs(a.burst - b.burst) < 0.06 && Math.abs(a.az - b.az) < 3, `frame ${i}`);
    }
});

for (const name of ["wide", "tall"])
  test(`the ${name} film has every frame once, all of it, and where the named parts are`, () => {
    const { file, head, start } = open(name);
    assert.equal(head.from, madeFrom(name === "tall"), "the cars or what they do in the opening have changed: run npm run home:reel");
    assert.deepEqual(head.parts.map(([frame]) => frame).sort((a, b) => a - b), PLACES.map((_, i) => i), "run npm run home:reel after changing which moments are filmed");
    assert.equal(head.parts[0][0], 0, "its first part stands alone");
    assert.equal(file.length, start + head.parts.reduce((sum, [, size]) => sum + size, 0));
    assert.equal(head.scales.length, PLACES.length);
    assert.match(head.codec, /^avc1\.[0-9a-f]{6}$/);
    // (H.264 is in blocks of sixteen, half as many of each colour.)
    for (const size of [head.width, head.height]) assert.equal(size % 16, 0);
    for (const { piece } of NAMED) {
      assert.equal(head.labels[piece].length, PLACES.length);
      for (const [x, y] of head.labels[piece]) assert.ok(Math.abs(x) < 6 && Math.abs(y) < 4, `${piece} at ${x}, ${y}`);
    }
  });

test("cars that come late catch the page up, quickly and then gently", () => {
  assert.equal(caughtUp(0), 0);
  assert.ok(caughtUp(300) > 0.6);
  assert.equal(caughtUp(900), 1);
  assert.equal(caughtUp(5000), 1);
});
