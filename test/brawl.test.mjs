// test/brawl.test.mjs: a fist fight's rules (src/braindance/roam/brawl-rules.js),
// on an open floor.
import test from "node:test";
import assert from "node:assert/strict";
import { BLOW, GUARDED, HEALTH, JUST, LYING, PUNCHES, SLOWED, WIND, createFight } from "../src/braindance/roam/brawl-rules.js";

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
  run(g, 6, () => void g.slow(true));
  assert.ok(g.you.charge < 0.2);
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
  assert.equal(seen.filter((e) => e.what === "fall").length, 3);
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
  const brawl = createBrawl({ nav: nowhere, feet: () => walker, picture, shouts: { say() {} } });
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
    brawl.frame(1 / 60, pose);
  }
  assert.deepEqual([brawl.on, brawl.result], [false, "won"]);
  assert.ok(picture.over.children.every((m) => !m.visible), "nothing of it is left up");
  brawl.start({ who: "roadworks", count: 1, at: [0, 2], y: -2, ground: room });
  brawl.stop();
  assert.equal(brawl.on, false);
  assert.deepEqual(heard, ["begin roadworks", "won roadworks", "begin roadworks"]);
  off();
  brawl.dispose();
  assert.equal(picture.over.children.length, 0);
});
