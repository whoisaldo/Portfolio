import test from "node:test";
import assert from "node:assert/strict";
import { AGAIN, ANYWAY, FAST, FIRST, STAYS, createMind } from "../src/braindance/roam/capri.js";
import { FOOT, HEADS, POSES, SPAN, cut } from "../src/braindance/roam/capri-art.js";

const run = (mind, seconds, what = {}) => {
  for (let t = 0; t < seconds; t += 1 / 60) mind.step(1 / 60, what);
};
const DRIVING = { speed: 15 };

test("Capri comes once the driving has got going, stays, and goes", () => {
  const mind = createMind();
  run(mind, 20, { speed: 0 });
  assert.equal(mind.here, false, "not to a parked car");
  run(mind, FIRST - 0.5, DRIVING);
  assert.equal(mind.here, false);
  run(mind, 1, DRIVING);
  assert.equal(mind.here, true);
  run(mind, STAYS + 1, DRIVING);
  assert.equal(mind.here, false);
  run(mind, AGAIN - 5, DRIVING);
  assert.equal(mind.here, false);
  run(mind, 8, { ...DRIVING, thrill: true });
  assert.equal(mind.here, true, "back for something worth seeing");
  run(mind, STAYS + 1, DRIVING);
  run(mind, ANYWAY + 1, DRIVING);
  assert.equal(mind.here, true, "and in the end for nothing");
});

test("they leave whoever is to be alone, and come back to them after", () => {
  const mind = createMind();
  run(mind, FIRST + 1, { ...DRIVING, alone: true });
  assert.equal(mind.here, false);
  run(mind, 1, DRIVING);
  assert.equal(mind.here, true);
  run(mind, 0.1, { ...DRIVING, alone: true });
  assert.equal(mind.here, false);
  run(mind, ANYWAY + 1, { ...DRIVING, alone: true, thrill: true });
  assert.equal(mind.here, false);
  run(mind, 1, DRIVING);
  assert.equal(mind.here, true);
});

test("V calls them to stay, and sends them off for good", () => {
  const mind = createMind();
  mind.ask();
  assert.equal(mind.here, true);
  run(mind, STAYS * 3, { speed: 0 });
  assert.equal(mind.here, true, "asked to, they stay, parked or not");
  mind.ask();
  assert.equal(mind.here, false);
  run(mind, ANYWAY * 2, { ...DRIVING, thrill: true, hit: false });
  assert.equal(mind.here, false);
  mind.ask();
  assert.equal(mind.here, true);
});

test("they hold on when it is fast, are thrown open by a crash, and lie about otherwise", () => {
  const mind = createMind();
  mind.ask();
  run(mind, 2, DRIVING);
  assert.ok(["lounge", "prone"].includes(mind.pose));
  run(mind, 0.2, { speed: FAST + 1 });
  assert.equal(mind.pose, "hold");
  run(mind, 1, { speed: FAST * 0.9 });
  assert.equal(mind.pose, "hold", "and do not flicker about that speed");
  mind.step(1 / 60, { speed: 4, hit: true });
  assert.equal(mind.pose, "burst");
  run(mind, 1.5, { speed: 4 });
  assert.ok(["lounge", "prone"].includes(mind.pose));
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    run(mind, 1, DRIVING);
    seen.add(mind.pose);
  }
  assert.deepEqual([...seen].sort(), ["lounge", "prone"]);
});

test("reduced motion: they are there or not, and nothing tears", () => {
  const mind = createMind({ reduced: true });
  mind.ask();
  assert.equal(mind.torn, 0);
  mind.ask();
  assert.equal(mind.shown, false, "gone at once");
  const other = createMind();
  other.ask();
  assert.equal(other.torn, 1);
});

test("the drawings: a limb is cut as one closed piece, and every head is on its sheet", () => {
  const points = cut([[0, 0, 0.1], [0.4, 0.3, 0.06], [0.6, -0.3, 0.01]]);
  assert.equal(points.length, 6);
  for (const p of points.flat()) assert.ok(Number.isFinite(p));
  for (const pose of POSES) {
    const [x, y] = HEADS[pose].at;
    assert.ok(x > FOOT[0] + 0.3 && x < FOOT[0] + SPAN - 0.3 && y > FOOT[1] && y < FOOT[1] + SPAN - 0.3, pose);
  }
});
