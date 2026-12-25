// test/brawl.test.mjs: a fist fight's rules (src/braindance/roam/brawl-rules.js),
// on an open floor.
import test from "node:test";
import assert from "node:assert/strict";
import { BLOW, GUARDED, HEALTH, JUST, LYING, PUNCHES, SLOWED, STRIDE, WIND, createFight, purse } from "../src/braindance/roam/brawl-rules.js";
import { STEPS, paint, tone } from "../src/braindance/roam/tones.js";

const dice = (seed = 7) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const fight = (count, more = {}) => createFight({ spots: Array.from({ length: count }, (_, n) => [Math.sin(n * 1.6) * 2.2, 0, Math.cos(n * 1.6) * 2.2]), random: dice(), ...more });
const at = (f, x = 0, z = 0) => ({ x, z, yaw: Math.atan2(f.x - x, f.z - z) });
/** Runs it for `seconds`, `each` before every frame; what happened. */
const run = (g, seconds, each = () => {}, fps = 60) => {
  const seen = [];
  for (let n = 0; n < seconds * fps && !g.done; n++) {
    const p = each(n / fps) ?? { x: 0, z: 0, yaw: 0 };
    for (const e of g.step(1 / fps, p)) seen.push({ ...e, at: n / fps });
  }
  return seen;
};

test("three clicks in a row are a left, a right and a heavy one", () => {
  const g = fight(1);
  const seen = run(g, 1.6, () => void g.punch());
  assert.deepEqual(seen.filter((e) => e.what === "swing").slice(0, 4).map((e) => e.punch), [0, 1, 2, 0]);
  const late = fight(1);
  late.punch();
  run(late, 1.2);
  late.punch();
  assert.equal(run(late, 0.1).find((e) => e.what === "swing").punch, 0, "after a wait it begins again");
});

test("a punch lands on whoever is in front and near, and on nobody behind", () => {
  const g = fight(1);
  Object.assign(g.foes[0], { x: 0, z: 1.3 });
  g.punch();
  assert.ok(run(g, 0.2, () => ({ x: 0, z: 0, yaw: Math.PI })).some((e) => e.what === "miss"));
  Object.assign(g.foes[0], { x: 0, z: 1.3 });
  g.punch();
  assert.ok(run(g, 0.6).some((e) => e.what === "hit" && e.foe === g.foes[0]));
});

test("they come one at a time, and always show it first", () => {
  const g = fight(4);
  let most = 0;
  let wound = null;
  let blows = 0;
  run(g, 25, () => {
    g.you.hp = HEALTH;
    const busy = g.foes.filter((f) => f.state === "wind" || f.state === "swing");
    most = Math.max(most, busy.length);
    for (const f of busy) {
      if (f.state === "wind") wound = Math.max(f.t, wound ?? 0);
      else if (wound !== null) {
        blows++;
        assert.ok(wound > WIND * 0.9, `only ${wound} s of warning`);
        wound = null;
      }
    }
  });
  assert.equal(most, 1);
  assert.ok(blows >= 8, `${blows} blows in 25 s`);
});

test("a guard takes most of it, and one put up just in time stuns", () => {
  const taken = (guard) => {
    const g = fight(1);
    let hurt = null;
    run(g, 8, () => {
      const f = g.foes[0];
      guard(g, f);
      if (g.you.hp < HEALTH) hurt ??= HEALTH - g.you.hp;
      return at(f);
    });
    return { hurt, g };
  };
  assert.equal(taken(() => {}).hurt, BLOW);
  assert.equal(taken((g) => g.guard(true)).hurt, GUARDED);
  let stunned = false;
  taken((g, f) => {
    g.guard(f.state === "swing" || (f.state === "wind" && f.t > WIND - JUST / 3));
    stunned ||= f.state === "stunned";
  });
  assert.ok(stunned);
});

test("a step to the side is enough", () => {
  const g = fight(1);
  let x = 0;
  const seen = run(g, 9, () => {
    const f = g.foes[0];
    if (f.state === "wind" && f.t > WIND * 0.7) x += 4.2 / 60;
    if (f.state === "swing" && f.t < 0.1) x += 4.2 / 60 + 0.12;
    return at(f, x);
  });
  assert.ok(seen.some((e) => e.what === "dodged"), "nothing was dodged");
});

test("Shift slows them and not the player, and runs out", () => {
  const g = fight(1);
  g.slow(true);
  g.punch();
  const seen = run(g, 0.3);
  assert.ok(seen.some((e) => ["hit", "miss"].includes(e.what) && Math.abs(e.at - PUNCHES[0].lands) < 0.04), "his own hands are as quick");
  const far = (slow) => {
    const o = fight(1);
    Object.assign(o.foes[0], { x: 0, z: 9 });
    o.slow(slow);
    run(o, 0.5);
    return 9 - o.foes[0].z;
  };
  assert.ok(Math.abs(far(true) / far(false) - SLOWED) < 0.05);
  let on = 0;
  run(g, 9, () => {
    g.slow(true);
    on += g.you.slow ? 1 / 60 : 0;
  });
  assert.ok(on > 2.5 && on < 3.3, `${on} s of it, and not again while it is held`);
  g.slow(false);
  g.slow(true);
  assert.ok(g.you.slow, "let go, it starts again");
});

test("however fast Shift is tapped, the picture does not go with it three times a second", () => {
  const g = fight(1);
  let turns = 0;
  let was = false;
  run(g, 4, (t) => {
    g.slow(Math.floor(t * 20) % 2 === 0);
    if (g.you.slow !== was) turns++;
    was = g.you.slow;
  });
  assert.ok(turns >= 4 && turns <= 10, `${turns} times on or off in 4 s`);
});

test("nobody swings from behind him while there is a way round", () => {
  const g = fight(4);
  let from = 0;
  run(g, 25, () => {
    g.you.hp = HEALTH;
    for (const f of g.foes) if (f.state === "wind" && f.t < 0.02) from = Math.max(from, Math.abs(Math.atan2(f.x, f.z)));
  });
  assert.ok(from > 0 && from < 1.1, `${from} radians off where he looks`);
});

test("his feet go as far as the ground does", async () => {
  const { poseOf } = await import("../src/world/brawlers.js");
  for (const [pace, stride] of [[2.5, STRIDE.walk], [0.8, STRIDE.shuffle]]) {
    const leg = (step) => poseOf({ state: "come", n: 0, moving: pace, toward: 0, step }).turns.legL[0];
    // On the ground, a leg of 0.94 m going back.
    const back = (leg(0.9) - leg(0.6)) * 0.94;
    assert.ok(Math.abs(back - 0.3 * stride) < 0.01, `${back} of ${0.3 * stride} m`);
  }
});

test("a fight pays as a chain on the road does, and half for each time he was down", () => {
  assert.deepEqual([purse(50, 1), purse(50, 3), purse(50, 4), purse(50, 3, 1), purse(50, 3, 2), purse(0, 4)], [50, 300, 500, 150, 80, 0]);
});

test("put down, the player gets up and all of them are back on their feet", () => {
  const g = fight(3);
  g.foes[1].hp = 1;
  let fell = null;
  const seen = run(g, 40, () => at(g.foes[0]));
  fell = seen.find((e) => e.what === "floored");
  const lost = seen.find((e) => e.what === "lost");
  assert.ok(fell && lost && lost.at - fell.at > LYING - 0.1 && lost.at - fell.at < LYING + 0.3);
  assert.equal(g.done, false, "and it goes on");
  assert.ok(g.foes.every((f) => f.hp === 5 && f.state !== "down"));
});

test("they are put down one after another, stay down, and then it is won", () => {
  const g = fight(3);
  const seen = run(g, 60, () => {
    const up = g.foes.filter((f) => f.state !== "down").sort((a, b) => a.t - b.t)[0];
    if (!up) return undefined;
    g.you.hp = HEALTH;
    g.punch();
    return at(up, up.x * 0.45, up.z * 0.45);
  });
  assert.deepEqual(seen.filter((e) => e.what === "fall").map((e) => e.last), [false, false, true]);
  assert.equal(seen.at(-1).what, "won");
  assert.ok(g.done && g.foes.every((f) => f.state === "down"));
});

test("nobody stands where there is no floor, inside another, or in the player", () => {
  // A room four metres across.
  const inside = (x, z) => (Math.abs(x) < 2 && Math.abs(z) < 2 ? 0 : NaN);
  const g = createFight({ spots: [[1.5, 0, 1.5], [-1.5, 0, 1.5], [1.5, 0, -1.5], [-1.5, 0, -1.5]], ground: inside, random: dice(3) });
  run(g, 20, (t) => {
    g.you.hp = HEALTH;
    if (t % 0.5 < 0.02) g.punch();
    for (const f of g.foes) {
      for (const o of g.foes) if (o !== f && o.state !== "down" && f.state !== "down") assert.ok(Math.hypot(f.x - o.x, f.z - o.z) > 0.4, "in another");
      assert.ok(!Number.isNaN(inside(f.x, f.z)), `out at ${f.x}, ${f.z}`);
      assert.ok(Math.hypot(f.x, f.z) > 0.4, "in the player");
    }
    return { x: 0, z: 0, yaw: t };
  });
});

test("the same fight at 30 and 120 frames a second", () => {
  const first = (fps) => run(fight(2), 12, () => undefined, fps).find((e) => e.what === "hurt")?.at;
  assert.ok(Math.abs(first(30) - first(120)) < 0.35, `${first(30)} and ${first(120)}`);
});

test("what the story asks of it: start, on, result, stop, and word of each", async () => {
  const THREE = await import("three");
  const { createBrawl } = await import("../src/braindance/roam/brawl.js");
  const { on } = await import("../src/braindance/store.js");
  globalThis.window ??= { addEventListener() {}, removeEventListener() {} };
  globalThis.document ??= {};
  const u = (value) => ({ value });
  const picture = { over: new THREE.Scene(), shared: { uSize: u(new THREE.Vector2(1440, 900)), uDepth: u(null), uUnproject: u(new THREE.Matrix4()), uToCar: u(new THREE.Matrix4()) } };
  // A room of its own, two metres down, and no city under it.
  const room = { fits: (x, z) => Math.abs(x) < 4 && Math.abs(z) < 4, floor: () => -2 };
  const nowhere = { fits: () => false, floor: () => NaN };
  const walker = { w: { x: 0, y: -2, z: 0, yaw: 0, walked: 0 } };
  const due = [];
  const tints = [];
  const brawl = createBrawl({ nav: nowhere, feet: () => walker, picture, shouts: { say() {} }, won: (it) => due.push(it), tint: (k, name) => k && tints.push(name) });
  const heard = [];
  const off = on("brawl", (e) => heard.push(`${e.state} ${e.who}`));
  assert.equal(brawl.start({ who: "nobody cast", count: 1 }), false);
  assert.equal(brawl.start({ who: "roadworks", count: 2 }), false, "there is no floor in the city there");
  assert.deepEqual([brawl.on, brawl.result], [false, null]);
  assert.equal(brawl.start({ who: "roadworks", count: 3, at: [0, 2], y: -2, ground: room }), true);
  assert.ok(brawl.on && brawl.fight.foes.length === 3 && brawl.fight.foes.every((f) => f.y === -2));
  const pose = { position: new THREE.Vector3(0, -0.35, 0), target: new THREE.Vector3(0, -0.4, 1) };
  for (const f of brawl.fight.foes) f.hp = 1;
  for (let i = 0; i < 60 * 30 && brawl.on; i++) {
    const up = brawl.fight.foes.filter((f) => f.state !== "down");
    if (up[0]) Object.assign(walker.w, { x: up[0].x * 0.4, z: up[0].z * 0.4, yaw: Math.atan2(up[0].x, up[0].z) });
    brawl.fight.you.hp = 100;
    brawl.fight.punch();
    brawl.frame(brawl.pace(1 / 60, { x: walker.w.x, z: walker.w.z, heading: walker.w.yaw }) / 60, pose);
  }
  assert.deepEqual([brawl.on, brawl.result], [false, "won"]);
  assert.deepEqual([due.length, due[0].pay, due[0].count], [1, 300, 3], "it pays, once");
  assert.ok(tints.includes("last"), "the last blow is seen to be the last");
  // They lie there with the player by, and are gone once he has left them.
  const up = () => picture.over.children.some((m) => m.visible);
  for (let i = 0; i < 60; i++) {
    brawl.pace(1 / 60, { x: 0, z: 0, heading: 0 });
    brawl.frame(1 / 60, pose);
  }
  assert.ok(up() && brawl.shown, "they are still there");
  brawl.stop();
  assert.ok(up(), "and stop() is not to put them away");
  brawl.pace(1 / 60, { x: 0, z: 30, heading: 0 });
  assert.ok(!up() && !brawl.shown, "nothing of it is left up");
  brawl.start({ who: "roadworks", count: 1, at: [0, 2], y: -2, ground: room });
  brawl.stop();
  assert.equal(brawl.on, false);
  assert.deepEqual(heard, ["begin roadworks", "won roadworks", "begin roadworks"]);
  off();
  brawl.dispose();
  assert.equal(picture.over.children.length, 0);
});

test("the two tones of a last blow are the light's own, and Shift's greens are always the same", () => {
  paint("last", "night");
  const night = tone.uSteps.value[1];
  paint("last", "day");
  assert.ok(tone.uSteps.value[1] > night + 0.3, "a day street is not one sheet of red");
  assert.ok(tone.uSteps.value[1] < 0.98, "and whoever is in it still is");
  assert.equal(tone.uAll.value, 1);
  paint("slow", "day");
  assert.deepEqual([tone.uSteps.value, tone.uAll.value], [STEPS, 0]);
});
