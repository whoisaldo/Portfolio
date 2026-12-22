import test from "node:test";
import assert from "node:assert/strict";
import { createMind } from "../src/braindance/roam/capri.js";
import { createStatic, createTears } from "../src/braindance/roam/static.js";

const heard = (mind, began, seconds, what = {}) => {
  const list = [];
  for (let t = 0; t < seconds; t += 1 / 60) {
    mind.step(1 / 60, what);
    const w = began(mind);
    if (w) list.push(w);
  }
  return list;
};

test("one burst as Capri comes, one as they go, one tick for each new pose", () => {
  const mind = createMind();
  const began = createTears();
  assert.deepEqual(heard(mind, began, 5, { speed: 15 }), [], "silent before they come");
  mind.ask();
  assert.equal(began(mind), "come");
  assert.equal(began(mind), null, "once, not every frame");
  assert.deepEqual(heard(mind, began, 2, { speed: 15 }), ["turn"], "settling out of the arrival");
  assert.deepEqual(heard(mind, began, 9, { speed: 15 }), ["turn"]);
  mind.ask();
  assert.equal(began(mind), "go");
  assert.deepEqual(heard(mind, began, 20, { speed: 15 }), [], "and silent once they are gone");
});

test("with reduced motion they are still heard to come and go, and nothing ticks", () => {
  const mind = createMind({ reduced: true });
  const began = createTears();
  mind.ask();
  assert.equal(began(mind), "come");
  assert.deepEqual(heard(mind, began, 12, { speed: 15 }), []);
  mind.ask();
  assert.equal(began(mind), "go");
});

test("without sound it is there and does nothing", () => {
  const quiet = createStatic(null);
  quiet.frame({ here: true, torn: 1 });
  quiet.dispose();
});
