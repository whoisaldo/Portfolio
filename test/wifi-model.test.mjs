// test/wifi-model.test.mjs: what one iPad in "Break the Wi-Fi" shows and
// counts (src/front/wifi-model.js), from made-up frames: when it is frozen,
// the three numbers under it, and the clock on its screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FROZEN_AFTER, PRESETS, START, advanceSide, clockText, glideAt, isFrozen, isRestoring, newSide, newTally, numbersOf } from "../src/front/wifi-model.js";

const ms = (n) => n * 1000;
/** A frame's fate as the engine reports it. */
const frame = (seq, captured, known, { keyframe = false, shown = true } = {}) => [seq, keyframe ? 1 : 0, ms(captured), ms(known), shown ? 1 : 0];

test("a side is frozen while the newest picture it shows is more than 100 ms old", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 5, { keyframe: true }), ms(100));
  assert.equal(side.captured, 0);
  assert.equal(isFrozen(side), false, "exactly 100 ms old");
  advanceSide(side, [], ms(101));
  assert.equal(isFrozen(side), true);
  // A newer picture thaws it at once, however late it arrives.
  advanceSide(side, frame(2, 17, 101), ms(101));
  assert.equal(isFrozen(side), false);
  assert.equal(FROZEN_AFTER, ms(100));
});

test("a frame that is lost, or older than the picture, does not change the picture", () => {
  const side = newSide();
  advanceSide(side, [...frame(1, 0, 3, { keyframe: true }), ...frame(2, 17, 20, { shown: false })], ms(30));
  assert.equal(side.captured, 0);
  assert.equal(side.shownAt, ms(3));
  assert.deepEqual(side.frames.map((f) => [f.captured, f.keyframe, f.shown]), [[0, true, true], [ms(17), false, false]]);
});

test("time frozen and the longest freeze are counted exactly, between the moments frames arrive", () => {
  const side = newSide();
  // Shown at once, then nothing until 1.5 s, when a frame captured at 1.4 s
  // arrives; then 2 s with nothing.
  advanceSide(side, frame(1, 0, 2, { keyframe: true }), ms(1000));
  advanceSide(side, frame(2, 1400, 1500), ms(1500));
  assert.equal(side.tally.frozen, ms(1400));
  assert.equal(side.tally.longest, ms(1500));
  advanceSide(side, [], ms(3500));
  // Frozen from 1.5 s (the picture already 100 ms old) to 3.5 s.
  assert.equal(side.tally.frozen, ms(1400 + 2000));
  assert.equal(side.tally.longest, ms(2100));
  assert.deepEqual(numbersOf(side), { longest: "2.1 s", frozen: "97%", keyframes: "1 of 1" });
});

test("the numbers start again from a new tally, and count only frames captured since", () => {
  const side = newSide();
  advanceSide(side, [...frame(1, 0, 2, { keyframe: true }), ...frame(31, 500, 900, { keyframe: true, shown: false })], ms(1000));
  assert.equal(side.tally.keyframes, 2);
  assert.equal(side.tally.whole, 1);
  side.tally = newTally(side.now);
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", frozen: "0%", keyframes: "0 of 0" });
  // A keyframe captured before the change, known after it, is not counted;
  // the freeze already going on counts from the change.
  advanceSide(side, [...frame(55, 950, 1100, { keyframe: true }), ...frame(61, 1010, 1200, { keyframe: true })], ms(1500));
  assert.equal(side.tally.keyframes, 1);
  assert.equal(side.tally.whole, 1);
  assert.equal(side.tally.frozen, ms(500));
  assert.equal(side.tally.longest, ms(1500 - 1010));
  assert.deepEqual(numbersOf(side), { longest: "0.5 s", frozen: "100%", keyframes: "1 of 1" });
});

test("the iPad says it is restoring the picture once nothing new has shown for a second", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 4, { keyframe: true }), ms(1003));
  assert.equal(isRestoring(side), false);
  advanceSide(side, [], ms(1004));
  assert.equal(isRestoring(side), true);
  advanceSide(side, frame(2, 900, 1100), ms(1100));
  assert.equal(isRestoring(side), false);
});

test("frames older than the trace keeps are let go", () => {
  const side = newSide();
  const settled = [];
  for (let i = 0; i < 600; i++) settled.push(...frame(i + 1, i * 16.667, i * 16.667 + 3));
  advanceSide(side, settled, ms(10_000), ms(5000));
  assert.ok(side.frames.every((f) => f.captured >= ms(5000)));
  assert.equal(side.frames.length, 300);
});

test("the screen's clock reads minutes, seconds and hundredths of the picture's moment", () => {
  assert.equal(clockText(0), "00:00.00");
  assert.equal(clockText(ms(9.999)), "00:00.00");
  assert.equal(clockText(ms(1234.5)), "00:01.23");
  assert.equal(clockText(ms(61_005)), "01:01.00");
  assert.equal(clockText(ms(3_599_990)), "59:59.99");
  assert.equal(clockText(ms(3_600_000)), "00:00.00");
});

test("the window glides from the left to the right and back every 4 s", () => {
  assert.equal(glideAt(0), 0);
  assert.equal(glideAt(ms(2000)), 1);
  assert.ok(Math.abs(glideAt(ms(1000)) - 0.5) < 1e-12);
  assert.equal(glideAt(ms(4000)), 0);
  assert.ok(glideAt(ms(500)) < glideAt(ms(1000)));
});

test("four presets, Bad Wi-Fi first in effect", () => {
  assert.deepEqual(PRESETS.map((p) => [p.name, p.loss, p.held]), [
    ["Clean", 0, 0],
    ["Home Wi-Fi", 1, 30],
    ["Bad Wi-Fi", 10, 30],
    ["Worst", 20, 60],
  ]);
  assert.equal(START.name, "Bad Wi-Fi");
});
