// What the named places sound of from the street (roam/place-sounds.js): how
// loud, from which side, and that only what is near is made.
import assert from "node:assert/strict";
import { test } from "node:test";
import { PLACES, createPlaceSounds, heard } from "../src/braindance/roam/place-sounds.js";
import { STOPS } from "../src/braindance/roam/people.js";

test("nearer is louder, on the side it is on, and nothing past its edge", () => {
  const north = [0, -1];
  assert.equal(heard([0, -50], 50, [0, 0], north).loud, 0);
  assert.equal(heard([0, -4], 50, [0, 0], north).loud, 1);
  assert.ok(heard([0, -20], 50, [0, 0], north).loud > heard([0, -30], 50, [0, 0], north).loud);
  assert.ok(heard([20, 0], 50, [0, 0], north).side > 0.7, "east of one who looks north is on the right");
  assert.ok(heard([-20, 0], 50, [0, 0], north).side < -0.7);
  assert.ok(Math.abs(heard([0, -20], 50, [0, 0], north).side) < 1e-9);
  assert.equal(heard([3, 3], 50, [3, 3], north).side, 0);
});

test("a place is made as one comes near it, plays, and is put away behind", (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let [made, running] = [0, 0];
  const param = () => ({ value: 0, setTargetAtTime(v) { assert.ok(Number.isFinite(v)); }, setValueAtTime(v) { assert.ok(Number.isFinite(v)); }, exponentialRampToValueAtTime(v) { assert.ok(v > 0); } });
  const node = () => ({ connect: (to) => to, disconnect() {}, gain: param(), frequency: param(), Q: param(), pan: param() });
  const source = () => (made++, { ...node(), start: () => running++, stop(at) { if (at === undefined) running--; else running--; } });
  const context = { currentTime: 0, sampleRate: 100, createGain: node, createBiquadFilter: node, createStereoPanner: node, createOscillator: source, createBufferSource: source, createBuffer: (_, n) => ({ getChannelData: () => new Float32Array(n) }) };
  const sounds = createPlaceSounds({ context, city: node() });
  sounds.frame(0.1, [5000, 5000], [0, -1]);
  assert.equal(made, 0, "far from all of it, nothing is made");
  for (const id of Object.keys(PLACES)) {
    const [x, z] = STOPS.find((s) => s.id === id).at;
    made = 0;
    for (let i = 0; i < 400; i++) sounds.frame(0.1, [x + 1, z + 9], [0, -1]);
    assert.ok(made > 0, id);
    for (let i = 0; i < 20; i++) sounds.frame(0.1, [x, z], [0, -1], true);
    t.mock.timers.tick(1000);
    assert.equal(running, 0, `${id} is put away`);
  }
});
