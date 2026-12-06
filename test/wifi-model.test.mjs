// test/wifi-model.test.mjs: what one iPad in "Break the Wi-Fi" shows and
// counts (src/front/wifi-model.js), from made-up frames: what a freeze is,
// the three numbers under it, and the clock on its screen.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FREEZE, LONG_FREEZE, PRESETS, START, advanceSide, clockText, glideAt, isRestoring, newSide, newTally, numbersOf } from "../src/front/wifi-model.js";

const ms = (n) => n * 1000;
/** A frame's fate as the engine reports it. */
const frame = (seq, captured, known, { keyframe = false, shown = true } = {}) => [seq, keyframe ? 1 : 0, ms(captured), ms(known), shown ? 1 : 0];

test("a freeze is a gap of more than 100 ms between two pictures shown, however old the pictures are", () => {
  const side = newSide();
  // Late but moving: every picture is shown 300 ms after it was captured,
  // 50 ms after the one before. No freeze.
  for (let i = 0; i < 20; i++) advanceSide(side, frame(i + 1, i * 50, 300 + i * 50, { keyframe: i === 0 }), ms(300 + i * 50));
  // The 300 ms before the first picture are a wait, not a freeze.
  assert.equal(side.tally.longest, 0);
  side.tally = newTally(side.now);
  for (let i = 20; i < 40; i++) advanceSide(side, frame(i + 1, i * 50, 300 + i * 50), ms(300 + i * 50));
  assert.equal(side.tally.longest, 0);
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", over: "0", keyframes: "0 of 0" });
  // A gap of exactly 100 ms is not one; a gap still open counts as it grows.
  const t = side.now;
  advanceSide(side, [], t + ms(100));
  assert.equal(side.tally.longest, 0);
  advanceSide(side, [], t + ms(101));
  assert.equal(side.tally.longest, ms(101));
  assert.equal(FREEZE, ms(100));
  assert.equal(LONG_FREEZE, ms(1000));
});

test("a frame that is lost, or older than the picture, does not change the picture or close the gap", () => {
  const side = newSide();
  advanceSide(side, [...frame(1, 0, 3, { keyframe: true }), ...frame(2, 17, 20, { shown: false })], ms(30));
  assert.equal(side.captured, 0);
  assert.equal(side.shownAt, ms(3));
  assert.deepEqual(side.frames.map((f) => [f.captured, f.keyframe, f.shown]), [[0, true, true], [ms(17), false, false]]);
  advanceSide(side, frame(0, -10, 400), ms(400));
  assert.equal(side.shownAt, ms(3));
  assert.equal(side.tally.longest, ms(397));
});

test("the longest freeze and the freezes over a second are counted exactly, between the moments frames are shown", () => {
  const side = newSide();
  // Shown at 2 ms, then nothing until 1.5 s; then 2 s with nothing.
  advanceSide(side, frame(1, 0, 2, { keyframe: true }), ms(1000));
  assert.equal(side.tally.longest, ms(998));
  assert.equal(side.tally.over, 0);
  advanceSide(side, frame(2, 1400, 1500), ms(1500));
  assert.equal(side.tally.longest, ms(1498));
  assert.equal(side.tally.over, 1);
  // Open: counted once it passes a second, and only once.
  advanceSide(side, [], ms(2500));
  assert.equal(side.tally.over, 1);
  advanceSide(side, [], ms(2501));
  assert.equal(side.tally.over, 2);
  advanceSide(side, [], ms(3500));
  assert.equal(side.tally.over, 2);
  assert.equal(side.tally.longest, ms(2000));
  assert.deepEqual(numbersOf(side), { longest: "2.0 s", over: "2", keyframes: "1 of 1" });
  // When it closes it is not counted again; a gap of exactly a second is
  // not one over a second.
  advanceSide(side, [...frame(3, 3400, 3500), ...frame(4, 3417, 4500)], ms(4500));
  assert.equal(side.tally.over, 2);
  advanceSide(side, frame(5, 4400, 5501), ms(5501));
  assert.equal(side.tally.over, 3);
});

test("the longest freeze is cut to tenths, so it reads 1.0 s only once one freeze has passed a second", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 0, { keyframe: true }), ms(999));
  assert.deepEqual(numbersOf(side), { longest: "0.9 s", over: "0", keyframes: "1 of 1" });
  advanceSide(side, [], ms(1001));
  assert.deepEqual(numbersOf(side), { longest: "1.0 s", over: "1", keyframes: "1 of 1" });
  advanceSide(side, [], ms(12_345));
  assert.equal(numbersOf(side).longest, "12.3 s");
});

test("the numbers start again from a new tally, and count only frames captured since", () => {
  const side = newSide();
  advanceSide(side, [...frame(1, 0, 2, { keyframe: true }), ...frame(31, 500, 900, { keyframe: true, shown: false })], ms(1300));
  assert.equal(side.tally.keyframes, 2);
  assert.equal(side.tally.whole, 1);
  assert.equal(side.tally.over, 1);
  side.tally = newTally(side.now);
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", over: "0", keyframes: "0 of 0" });
  // A keyframe captured before the change, known after it, is not counted;
  // the gap already open (since 2 ms) counts from the change, at 1.3 s.
  advanceSide(side, frame(55, 950, 1390, { keyframe: true }), ms(1390));
  assert.equal(side.tally.longest, 0);
  advanceSide(side, frame(61, 1310, 1600, { keyframe: true }), ms(1700));
  assert.equal(side.tally.keyframes, 1);
  assert.equal(side.tally.whole, 1);
  assert.equal(side.tally.longest, ms(1600 - 1390));
  advanceSide(side, [], ms(2700));
  assert.equal(side.tally.longest, ms(1100));
  assert.deepEqual(numbersOf(side), { longest: "1.1 s", over: "1", keyframes: "1 of 1" });
});

test("before its first picture a side has no freeze and does not say it is restoring, however long the wait", () => {
  const side = newSide();
  // Frames are lost for 1.5 s, as at Worst before 0.3.4 gets its first
  // keyframe through; then the first picture.
  advanceSide(side, [...frame(1, 0, 400, { keyframe: true, shown: false }), ...frame(2, 17, 400, { shown: false })], ms(1500));
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", over: "0", keyframes: "0 of 1" });
  assert.equal(isRestoring(side), false);
  // A change of settings before it does not start one either.
  side.tally = newTally(side.now);
  advanceSide(side, [], ms(2700));
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", over: "0", keyframes: "0 of 0" });
  assert.equal(isRestoring(side), false);
  // The first picture opens the first gap.
  advanceSide(side, frame(61, 2600, 2700, { keyframe: true }), ms(2800));
  assert.deepEqual(numbersOf(side), { longest: "0.0 s", over: "0", keyframes: "1 of 1" });
  advanceSide(side, [], ms(3801));
  assert.deepEqual(numbersOf(side), { longest: "1.1 s", over: "1", keyframes: "1 of 1" });
  assert.equal(isRestoring(side), true);
});

test("the pill and the freezes over a second agree: neither at exactly a second, both just past it", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 0, { keyframe: true }), ms(1000));
  assert.equal(isRestoring(side), false);
  assert.equal(numbersOf(side).over, "0");
  advanceSide(side, [], ms(1000) + 1);
  assert.equal(isRestoring(side), true);
  assert.equal(numbersOf(side).over, "1");
});

test("a change of settings while the pill shows takes it away with the count, until the new gap passes a second", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 0, { keyframe: true }), ms(1500));
  assert.equal(isRestoring(side), true);
  side.tally = newTally(side.now);
  assert.equal(isRestoring(side), false);
  assert.equal(numbersOf(side).over, "0");
  advanceSide(side, [], ms(2500));
  assert.equal(isRestoring(side), false);
  advanceSide(side, [], ms(2500) + 1);
  assert.equal(isRestoring(side), true);
  assert.equal(numbersOf(side).over, "1");
});

test("the iPad says it is restoring the picture once nothing new has shown for a second", () => {
  const side = newSide();
  advanceSide(side, frame(1, 0, 4, { keyframe: true }), ms(1004));
  assert.equal(isRestoring(side), false);
  advanceSide(side, [], ms(1004) + 1);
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
