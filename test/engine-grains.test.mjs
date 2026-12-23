// The S4's engine out of a recording: at any speed, never silent, and round.
import assert from "node:assert/strict";
import test from "node:test";
import { HELD, mixAt, round } from "../src/braindance/engine-loops.js";
import { RECORDED, grainSamples } from "../src/lib/engine-grains.js";

// A stand-in for the recording: a V6's firing note where it says it is, with
// its half orders, so that what comes out can be measured.
const RATE = 24000;
const tape = new Float32Array(Math.ceil(RATE * 7));
for (const part of [RECORDED.pull, RECORDED.over]) {
  let phase = 0;
  for (let i = 0; i < part.long * RATE; i++) {
    const u = (i / RATE / part.long) * (part.rpm.length - 1);
    const k = Math.min(part.rpm.length - 2, Math.floor(u));
    phase += (part.rpm[k] + (part.rpm[k + 1] - part.rpm[k]) * (u - k)) / 20 / RATE;
    tape[Math.floor(part.at * RATE) + i] = 0.2 * Math.sin(phase * 2 * Math.PI) + 0.06 * Math.sin((phase / 3) * 2 * Math.PI);
  }
}
/** How much of `hz` there is in it. */
const at = (x, hz, sr) => {
  let [re, im] = [0, 0];
  x.forEach((v, i) => { re += v * Math.cos((2 * Math.PI * hz * i) / sr); im += v * Math.sin((2 * Math.PI * hz * i) / sr); });
  return Math.hypot(re, im) / x.length;
};

test("held at a speed, the engine fires at that speed, pulling or let off, and has no holes", () => {
  for (const [rpm, on] of [[1400, 1], [3000, 1], [5200, 1], [6600, 1], [1500, 0], [4000, 0]]) {
    const x = grainSamples(RATE, tape, RATE, [[0, rpm, on, 1], [1.2, rpm, on, 1]]);
    assert.ok(x.every(Number.isFinite));
    const note = at(x, rpm / 20, RATE);
    for (const off of [0.9, 1.1]) assert.ok(note > 4 * at(x, (rpm / 20) * off, RATE), `${rpm} ${on}`);
    for (let t = 0.05; t < 1.1; t += 0.05) {
      const s = x.slice(Math.floor(t * RATE), Math.floor((t + 0.05) * RATE));
      assert.ok(Math.sqrt(s.reduce((a, v) => a + v * v, 0) / s.length) > 0.12, `a hole at ${t} of ${rpm}`);
    }
  }
});

test("a held speed goes round without a step", () => {
  const rpm = 2700;
  const raw = grainSamples(RATE, tape, RATE, [[0, rpm, 1, 1], [2.62, rpm, 1, 1]]);
  const loop = round(raw, RATE, rpm);
  assert.ok(loop.length > 2 * RATE && loop.length < 2.4 * RATE);
  let most = 0;
  for (let i = 1; i < loop.length; i++) most = Math.max(most, Math.abs(loop[i] - loop[i - 1]));
  assert.ok(Math.abs(loop[0] - loop.at(-1)) <= most * 1.2);
});

test("between two held speeds it is as loud as at either, and never more than two are heard", () => {
  for (let rpm = 600; rpm < 7400; rpm += 37) {
    const mix = mixAt(rpm);
    assert.equal(mix.length, HELD.length);
    assert.ok(mix.filter((v) => v > 1e-9).length <= 2);
    assert.ok(Math.abs(Math.hypot(...mix) - 1) < 1e-9);
  }
});
