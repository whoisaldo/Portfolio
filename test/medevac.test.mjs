import test from "node:test";
import assert from "node:assert/strict";
import { TRAIN_ROUND, trainAt, trainClock } from "../src/world/ncart.js";
import { medevacAt } from "../src/world/medevac.js";

const flights = () => {
  const seen = [];
  for (let c = 0; c < TRAIN_ROUND * 2; c += 0.1) {
    const at = medevacAt(c, {});
    if (at) seen.push({ c, call: c + 1 > TRAIN_ROUND, ...at });
  }
  return seen;
};

test("the flyer drifts beside the train, the same way, then clears the girder", () => {
  const pass = flights().filter((f) => !f.call);
  const beside = pass.filter((f) => f.t > 15 && f.t < 22);
  assert.ok(beside.some((f) => Math.abs(trainAt(trainClock(f.c), {})?.x ?? 99) < 8), "the train is not there to pass");
  for (const f of beside) {
    assert.ok((trainAt(trainClock(f.c), {})?.dir ?? 1) === 1, "it flies against the train");
    // Clear of the train's flank and of the avenue's own walls.
    assert.ok(f.z > -72 && Math.abs(f.x) < 8 && f.y > 16.5 && f.y < 20.5, `off its line at ${f.t}`);
  }
  for (const f of pass) if (f.z < -73 && f.z > -87) assert.ok(f.y > 27, `into the girder at ${f.t}`);
});

test("on its other round it stands on the plaza, still, with its fans still", () => {
  const down = flights().filter((f) => f.call && f.t > 20 && f.t < 39);
  assert.ok(down.length > 100);
  for (const f of down) assert.ok(Math.abs(f.y - 2.5) < 0.02 && f.push < 0.01 && Math.abs(f.pitch) < 0.01);
});

test("it never jumps while it is in the city", () => {
  const seen = flights();
  for (let i = 1; i < seen.length; i++) {
    const [a, b] = [seen[i - 1], seen[i]];
    if (b.t < a.t || b.c - a.c > 0.11) continue;
    assert.ok(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) < 2.2 && Math.abs(b.yaw - a.yaw) < 0.06, `jump at ${b.t}`);
    assert.ok(b.y > 2.35, `into the ground at ${b.t}`);
  }
});
