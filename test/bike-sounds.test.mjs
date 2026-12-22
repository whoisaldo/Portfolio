// The two bikers' engines (src/braindance/roam/bike-sounds.js): the revs, the
// notes and the pitch they are given, and what is made and when. How it
// sounds is rendered and measured outside the tests.
import assert from "node:assert/strict";
import test from "node:test";
import { HERON, TUG, closingAt, createBikeSounds, doppler, firing, gearAt, revsAt } from "../src/braindance/roam/bike-sounds.js";
import { TOP } from "../src/braindance/roam/chase-bikers.js";

const DT = 1 / 60;

test("each bike goes up through every gear once, and down again once", () => {
  for (const bike of [TUG, HERON]) {
    let gear = 1;
    const seen = [gear];
    for (const up of [true, false]) {
      for (let i = 0; i <= 600; i++) {
        const v = (TOP * (up ? i : 600 - i)) / 600;
        const next = gearAt(bike, v, gear);
        if (next !== gear) seen.push((gear = next));
        const rpm = revsAt(bike, v, gear);
        assert.ok(rpm >= bike.idle && rpm <= bike.top, `${rpm} rpm at ${v} m/s`);
      }
    }
    const n = bike.gears.length;
    assert.deepEqual(seen, [...Array(n).keys()].map((g) => g + 1).concat([...Array(n - 1).keys()].map((g) => n - 1 - g)));
  }
  assert.equal(revsAt(TUG, 0, 1), 900);
  assert.equal(Math.round(revsAt(TUG, TOP, 5)), 5200);
  assert.equal(revsAt(HERON, 0, 1), 1500);
  assert.equal(Math.round(revsAt(HERON, TOP, 6)), 11000);
});

test("a speed that shakes about a change does not flutter between two gears", () => {
  for (const bike of [TUG, HERON]) {
    for (let v = 1; v < TOP; v += 0.25) {
      let gear = gearAt(bike, v, 1);
      let changes = 0;
      for (let i = 0; i < 60; i++) {
        const next = gearAt(bike, v + 1.2 * Math.sin(i), gear);
        if (next !== gear) changes++;
        gear = next;
      }
      assert.ok(changes <= 1, `${changes} changes at ${v} m/s`);
    }
  }
});

test("the harmonics are those of when the cylinders fire", () => {
  const size = ({ real, imag }, k) => Math.hypot(real[k], imag[k]);
  // Two beats 315 degrees apart agree on the seventh, and cancel on the
  // eighth.
  const twin = firing([[0, 1], [315, 1]], 20);
  assert.ok(size(twin, 8) < 1e-6);
  assert.ok(size(twin, 7) > 4 * size(twin, 1));
  // Four alike, evenly: only every fourth.
  const four = firing([[0, 1], [180, 1], [360, 1], [540, 1]], 20);
  for (const k of [1, 2, 3, 5, 6, 7]) assert.ok(size(four, k) < 1e-5);
  assert.ok(size(four, 4) > 3);
  // Tug's wave itself: two beats a turn of it, seven eighths of a turn of
  // the crank apart.
  const { real, imag } = firing(TUG.fires, TUG.sharp[1]);
  const at = (turn) => real.reduce((sum, r, k) => sum + r * Math.cos(2 * Math.PI * k * turn) + imag[k] * Math.sin(2 * Math.PI * k * turn), 0);
  const beats = Array.from({ length: 720 }, (_, i) => at(i / 720));
  const peaks = beats.map((v, i) => [v, i]).filter(([v, i]) => v > Math.max(...beats) * 0.5 && v >= beats.at(i - 1) && v > beats[(i + 1) % 720]).map(([, i]) => i);
  assert.equal(peaks.length, 2);
  assert.ok(Math.abs(peaks[1] - peaks[0] - 315) <= 4, String(peaks));
});

test("the note rises as it closes, falls as it leaves, and a camera cut is not heard", () => {
  assert.equal(doppler(0), 1);
  assert.ok(doppler(20) > 1.05 && doppler(20) < 1.07);
  assert.ok(doppler(-20) < 0.95);
  assert.ok(doppler(1e6) < 1.4 && doppler(-1e6) > 0.7);
  let far = 40;
  let closing = 0;
  for (let i = 0; i < 60; i++) {
    closing = closingAt(far, far - 12 * DT, DT, closing);
    far -= 12 * DT;
  }
  assert.ok(Math.abs(closing - 12) < 0.1);
  // Moved 30 m off, and back.
  assert.equal(closingAt(far, far + 30, DT, closing), closing);
  assert.equal(closingAt(far + 30, far, DT, closing), closing);
});

/** An AudioContext that only counts, and keeps what each value was last sent
 *  to. */
function fake() {
  const count = { nodes: 0, sent: 0, started: 0, stopped: 0 };
  const param = () => {
    const p = { value: 0 };
    const send = (v) => {
      assert.ok(Number.isFinite(v), "a value that is not a number");
      p.value = v;
      count.sent++;
    };
    return Object.assign(p, { setValueAtTime: send, setTargetAtTime: send, linearRampToValueAtTime: send, cancelScheduledValues() {} });
  };
  const node = () => {
    count.nodes++;
    const params = Object.fromEntries(["gain", "frequency", "detune", "Q", "positionX", "positionY", "positionZ"].map((k) => [k, param()]));
    return { ...params, to: null, connect(into) { this.to ??= into; return into; }, disconnect() { this.to = null; }, start: () => count.started++, stop: () => count.stopped++, setPeriodicWave() {} };
  };
  const made = [];
  const make = () => {
    const n = node();
    made.push(n);
    return n;
  };
  const context = { currentTime: 0, sampleRate: 8000, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }), createPeriodicWave: () => ({}) };
  for (const k of ["Gain", "BiquadFilter", "Panner", "BufferSource", "Oscillator", "WaveShaper"]) context[`create${k}`] = make;
  return { count, made, audio: { context, city: node() } };
}
const rider = (more) => ({ mode: "ride", x: 2, y: 0, z: -10, v: 25, t: 5, rest: 0, gap: 10, ...more });
const hook = { x: 2, y: 0, z: -11, on: true };
const camera = { x: 0, y: 2, z: 0 };

test("nothing is made before a chase, and nothing done once both are gone", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const { count, made, audio } = fake();
  const before = count.nodes;
  const sounds = createBikeSounds(audio);
  const gone = [rider({ mode: "gone" }), rider({ mode: "gone" })];
  sounds.frame(DT, DT, { riders: gone, hook, camera });
  sounds.hide();
  assert.equal(count.nodes, before);
  const chase = () => {
    for (let i = 0; i < 200; i++) sounds.frame(DT, DT, { riders: [rider({ v: 25 + 20 * Math.sin(i / 20) }), rider({ x: -2, v: 25 + 20 * Math.sin(i / 20) })], hook, camera });
  };
  chase();
  const { nodes } = count;
  const [all] = made;
  assert.equal(all.to, audio.city);
  assert.equal(all.gain.value, 1);
  sounds.frame(DT, DT, { riders: gone, hook, camera });
  assert.equal(all.gain.value, 0);
  t.mock.timers.tick(500);
  assert.equal(all.to, null, "still on the bus");
  const { sent } = count;
  for (let i = 0; i < 10; i++) sounds.frame(DT, DT, { riders: gone, hook, camera });
  assert.equal(count.sent, sent);
  // The next chase is played on the same ones.
  chase();
  assert.equal(count.nodes, nodes);
  assert.equal(all.to, audio.city);
  // A world that is held is silent, and one that goes on is not.
  sounds.frame(0, 0, { riders: [rider(), rider()], hook, camera });
  assert.equal(all.gain.value, 0);
  sounds.frame(DT / 12, DT, { riders: [rider(), rider()], hook, camera });
  assert.equal(all.gain.value, 1);
  sounds.dispose();
  assert.equal(count.stopped, count.started);
  assert.equal(all.to, null);
});

test("a speed that twitches does not shake the throttle or the note", () => {
  const { audio } = fake();
  const oscillators = [];
  const create = audio.context.createOscillator;
  audio.context.createOscillator = () => {
    const o = create();
    oscillators.push(o);
    return o;
  };
  const sounds = createBikeSounds(audio);
  let last = null;
  for (let i = 0; i < 240; i++) {
    // (Half a metre of place, three frames of every seven.)
    const v = 27 + (i % 7 < 3 ? 0.4 : 0);
    sounds.frame(DT, DT, { riders: [rider({ v }), rider({ v })], hook, camera });
    // Tug's pulling voice: how hard, and its note.
    const pull = oscillators[2];
    const now = [pull.to.gain.value, pull.frequency.value];
    if (i > 60) {
      assert.ok(Math.abs(now[0] - last[0]) < 0.03, `throttle ${last[0]} to ${now[0]}`);
      assert.ok(Math.abs(now[1] / last[1] - 1) < 0.005, `note ${last[1]} to ${now[1]}`);
    }
    last = now;
  }
});

test("without sound it is all still there to be called", () => {
  const sounds = createBikeSounds(null);
  sounds.frame(DT, DT, { riders: [], hook, camera });
  sounds.hide();
  sounds.dispose();
});
