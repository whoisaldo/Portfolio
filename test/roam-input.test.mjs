// Free roam's analogue controls and the bar's dials: the merge with the keys,
// the stick, the thumb on the glass, a pad coming and going, and the revs.
import assert from "node:assert/strict";
import { test } from "node:test";
import { DEAD_ZONE, REST, larger, mergeInput, readPad, stick, touchSteer, touchWalk } from "../src/braindance/roam/analog.js";
import { dash, revsLit } from "../src/braindance/roam/dash.js";
import { gearing, squealLevel } from "../src/braindance/sounds.js";
import { createPad } from "../src/braindance/gamepad.js";

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) <= e, `${a} is not ${b}`);
const merged = (ahead, left, hand, analog) => mergeInput(ahead, left, hand, { ...REST, ...analog }, {});

test("keys alone and analogue alone each drive", () => {
  assert.deepEqual(merged(1, -1, false, {}), { throttle: 1, brake: 0, steer: -1, hand: false });
  assert.deepEqual(merged(-1, 0, true, {}), { throttle: 0, brake: 1, steer: 0, hand: true });
  assert.deepEqual(merged(0, 0, false, { throttle: 0.4, brake: 0.2, steer: 0.3, hand: true }), { throttle: 0.4, brake: 0.2, steer: 0.3, hand: true });
});

test("whichever is pushed further wins, whatever its sign", () => {
  assert.equal(larger(1, -0.5), 1);
  assert.equal(larger(0, -0.5), -0.5);
  assert.equal(merged(1, 1, false, { throttle: 0.3, steer: -0.6 }).throttle, 1);
  assert.equal(merged(1, 1, false, { throttle: 0.3, steer: -0.6 }).steer, 1);
  assert.equal(merged(0, 0, false, { steer: -0.6 }).steer, -0.6);
});

test("the stick: a 0.12 dead zone, then a square from its edge to full", () => {
  assert.equal(DEAD_ZONE, 0.12);
  for (const v of [0, 0.05, -0.12, 0.12]) assert.equal(stick(v), 0);
  near(stick(1), 1);
  near(stick(-1), -1);
  near(stick(0.56), 0.25);
  near(stick(-0.56), -0.25);
  assert.ok(stick(0.13) < 0.001);
  assert.equal(stick(1.2), 1);
});

test("the thumb: 90 px is full lock, left is positive, and it is centred where it lands", () => {
  assert.equal(touchSteer(0), 0);
  assert.equal(touchSteer(90), -1);
  assert.equal(touchSteer(-90), 1);
  assert.equal(touchSteer(-45), 0.5);
  assert.equal(touchSteer(400), -1);
  assert.deepEqual(touchWalk(4, -6), { throttle: 0, brake: 0, steer: 0 });
  assert.deepEqual(touchWalk(0, -90), { throttle: 1, brake: 0, steer: 0 });
  assert.deepEqual(touchWalk(-45, 90), { throttle: 0, brake: 1, steer: 0.5 });
});

const button = (value = 0) => ({ value, pressed: value > 0.5 });
const fakePad = ({ axes = [0, 0, 0, 0], ...held } = {}) => ({ index: 0, connected: true, mapping: "standard", axes, buttons: Array.from({ length: 17 }, (_, i) => button(held[i] ?? 0)) });

test("a pad's triggers are the pedals in the car, and its stick the feet on foot", () => {
  const car = readPad(fakePad({ axes: [1, -1, 0, 0], 7: 0.6, 6: 0.02, 0: 1 }), false);
  assert.equal(car.throttle, 0.6);
  assert.equal(car.brake, 0);
  assert.equal(car.steer, -1);
  assert.equal(car.hand, true);
  const feet = readPad(fakePad({ axes: [-1, -1, 0, 0], 7: 0.6 }), true);
  assert.equal(feet.throttle, 1);
  assert.equal(feet.steer, 1);
  assert.equal(feet.hand, false);
});

test("a pad is picked up mid-drive, presses once per press, and lets go when pulled out", () => {
  let pads = [null];
  const calls = [];
  const player = { analog: (v) => calls.push(v ? ["analog", v.throttle] : ["let go"]), drag: (x) => calls.push(["drag", Math.round(x)]), toggleCar: () => calls.push(["door"]), reset: () => calls.push(["road"]) };
  const used = [];
  const pad = createPad({ roam: () => player, pads: () => pads, onUse: (v) => used.push(v) });
  pad.poll(0.016);
  assert.deepEqual(calls, []);
  // It arrives with B down, which is what woke it: not a press.
  pads = [fakePad({ 1: 1 })];
  pad.poll(0.016);
  pads = [fakePad()];
  pad.poll(0.016);
  assert.deepEqual(calls, []);
  pads = [fakePad({ 1: 1, 7: 1 })];
  pad.poll(0.016);
  pad.poll(0.016);
  assert.deepEqual(calls.splice(0), [["analog", 1], ["door"], ["analog", 1]]);
  pads = [fakePad({ axes: [0, 0, 1, 0] })];
  pad.poll(0.1);
  assert.deepEqual(calls.splice(0), [["let go"], ["drag", 70]]);
  // Idle, it says nothing, so a thumb or a key is not wiped.
  pads = [fakePad()];
  pad.poll(0.016);
  assert.deepEqual(calls, []);
  pads = [fakePad({ 7: 1 })];
  pad.poll(0.016);
  pads = [null];
  pad.poll(0.016);
  pad.poll(0.016);
  assert.deepEqual(calls.splice(0), [["analog", 1], ["let go"]]);
  assert.equal(used.at(-1), false);
});

test("the bar reads the car, and falls back to its speed", () => {
  assert.deepEqual(dash({ v: 20, gear: 3, rpm: 5200 }), { gear: "3", rpm: 5200 });
  assert.equal(dash({ v: -2, gear: 0, rpm: 2000 }).gear, "R");
  assert.equal(dash({ v: -2 }).gear, "R");
  assert.deepEqual(dash({ v: 22 }), { gear: "4", rpm: gearing(22).rpm });
  assert.equal(revsLit(700), 0);
  assert.equal(revsLit(900), 1);
  assert.equal(revsLit(6399), 10);
  assert.equal(revsLit(6400), 11);
  assert.equal(revsLit(7000), 12);
});

test("the tyres squeal from 6 degrees up to full at 25, and never standing", () => {
  const rad = Math.PI / 180;
  assert.equal(squealLevel(5.9 * rad, 20), 0);
  near(squealLevel(15.5 * rad, 20), 0.5);
  near(squealLevel(-25 * rad, 20), 1);
  assert.equal(squealLevel(60 * rad, 20), 1);
  assert.equal(squealLevel(60 * rad, 0), 0);
});

test("with both pedals down the brake has it", () => {
  assert.equal(merged(0, 0, false, { throttle: 1, brake: 1 }).throttle, 0);
  assert.equal(merged(1, 0, false, { brake: 1 }).throttle, 0);
  assert.equal(merged(1, 0, false, { brake: 0.25 }).throttle, 1);
});
