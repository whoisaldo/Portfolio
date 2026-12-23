// The Cyberskeleton's pull (roam/heavy-rules.js): whoever looks at them, holds
// and lets go gets all of them; a short pull does not do for a Basilisk; too many
// one after another and nobody is at the controls for a moment; and it always
// comes to an end.
import assert from "node:assert/strict";
import test from "node:test";
import { FULL, createPull, falls, wide } from "../src/braindance/roam/heavy-rules.js";
import { FIELD, MANY, WAVES } from "../src/world/inside/skeleton-places.js";

const EYE = [3, 4.3, 6.6];
const him = [0, 0];
const ray = (to) => {
  const d = to.map((v, i) => v - EYE[i]);
  const l = Math.hypot(...d);
  return d.map((v) => v / l);
};
/** Somebody plays it: looks at the nearest that is there, holds `hold` seconds,
 *  lets go, and waits `rest`. */
function play({ hold = FULL + 0.05, rest = 0.5, most = 200 } = {}) {
  const pull = createPull(WAVES);
  const all = [];
  let t = 0;
  let since = 0;
  let held = false;
  let to = [0, 0, -14];
  while (t < most && pull.you.down < pull.foes.length) {
    const there = pull.foes.filter((f) => f.wave <= pull.you.wave && !["waits", "down"].includes(f.state));
    if (!held && there.length) {
      const near = there.sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0];
      to = [near.x, near.kind === "bird" ? near.y : 0, near.z];
    }
    since += 1 / 60;
    if (held ? since > hold : since > rest && there.length) {
      held = !held;
      since = 0;
    }
    all.push(...pull.step(1 / 60, { eye: EYE, ray: ray(to), held, him }));
    t += 1 / 60;
  }
  return { pull, t, all };
}

test("looked at, held and let go, all of Militech comes down", () => {
  const { pull, t, all } = play();
  assert.equal(pull.you.down, MANY);
  assert.ok(t > 20 && t < 110, `${t.toFixed(0)} s`);
  assert.equal(all.filter((e) => e.what === "wave").length, WAVES.length);
  assert.equal(all.at(-1).what, "done");
  // (Those of the last blow fall after it: heavy.js sees to that.)
  assert.ok(pull.foes.some((f) => f.flat < 1));
  for (let i = 0; i < 20; i++) for (const f of pull.foes) falls(f, 1 / 60);
  assert.ok(pull.foes.every((f) => f.flat === 1 && f.y === 0));
  // (More than one to a blow, or it is a long evening.)
  assert.ok(all.filter((e) => e.what === "slam").length < MANY * 1.4);
});

test("a touch does for a man, and not for a Basilisk; twice does", () => {
  const { pull } = play({ hold: 0.12, rest: 1.4 });
  assert.equal(pull.you.down, MANY);
  const one = createPull([[["tank", 0, -20, 0, -20]]]);
  const go = (n, held) => { let e = []; for (let i = 0; i < n; i++) e = e.concat(one.step(1 / 60, { eye: EYE, ray: ray([0, 0, -20]), held, him })); return e; };
  go(30, false);
  go(8, true);
  assert.equal(go(1, false)[0].what, "slam");
  assert.equal(one.you.down, 0);
  go(40, false);
  go(60, true);
  assert.ok(one.foes[0].up > 0.6, "it is off the ground");
  assert.ok(go(1, false).some((e) => e.what === "done"));
  go(20, false);
  assert.ok(one.foes[0].flat === 1 && one.foes[0].y === 0);
});

test("one after another without a breath, and he slips; then he is back", () => {
  const { all, pull } = play({ rest: 0.31 });
  const slips = all.filter((e) => e.what === "slips").length;
  assert.ok(slips > 0, "it costs him something");
  assert.ok(all.filter((e) => e.what === "back").length >= slips - 1);
  assert.equal(pull.you.down, MANY);
});

test("nobody is left where it cannot reach, whatever is not done", () => {
  const pull = createPull(WAVES);
  for (let i = 0; i < 60 * 90; i++) pull.step(1 / 60, { eye: EYE, ray: ray([30, 0, 20]), held: false, him });
  assert.equal(pull.you.wave, WAVES.length - 1, "they do not wait for ever for each other");
  for (const f of pull.foes) {
    assert.notEqual(f.state, "waits");
    assert.ok(Math.hypot(f.x, f.z) < 40 && Math.abs(f.x) < FIELD.x + 4 && f.z > FIELD.z0, `${f.kind} at ${f.x}, ${f.z}`);
  }
  assert.ok(wide(1) > wide(0) && wide(0) > 2);
});

test("nobody is introduced to somebody who has died", async () => {
  const { rollcallOf } = await import("../src/braindance/roam/rollcall.js");
  const { stopOf } = await import("../src/braindance/roam/people.js");
  const all = rollcallOf(stopOf("crew")).cuts;
  const left = rollcallOf(stopOf("crew"), ["pilar", "maine", "dorio", "kiwi"]).cuts;
  assert.ok(all.some((c) => c.who === "maine") && left.length > 0);
  assert.ok(left.every((c) => !["pilar", "maine", "dorio", "kiwi"].includes(c.who)) && left[0].from === 0);
});
