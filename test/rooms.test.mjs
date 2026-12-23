// Every room there is to go into (world/inside/plans.js): somebody can stand
// where they come in, reach everything there is to take hold of and the way out,
// and be seen when they talk; its door is somewhere in the city; and what it
// says is short enough to be read.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { PLANS, isThere } from "../src/world/inside/plans.js";
import { createPlan } from "../src/braindance/roam/plan.js";
import { CHAPTERS, VOICES } from "../src/braindance/roam/story-script.js";
import { CAST, stopOf } from "../src/braindance/roam/people.js";

const known = (who) => who in VOICES || CAST.some((c) => c.id === who);

for (const [id, room] of Object.entries(PLANS)) {
  const plan = createPlan(room);
  const fits = (x, z, y) => plan.fits(x, z, 0.21, y, 0, 0.42);

  test(`${id}: come in, reach everything, and go out`, () => {
    assert.equal(room.id, id);
    const [sx, sy, sz] = room.spawn.at;
    assert.ok(fits(sx, sz, sy), "there is room to stand where one comes in");
    // A flood over its floor in steps of 15 cm, as high as each step leads.
    const at = new Map([["0,0", sy]]);
    const next = [[0, 0]];
    while (next.length) {
      const [i, j] = next.pop();
      const y = at.get(`${i},${j}`);
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const key = `${i + a},${j + b}`;
        const [x, z] = [sx + (i + a) * 0.15, sz + (j + b) * 0.15];
        if (at.has(key) || !fits(x, z, y)) continue;
        at.set(key, plan.floor(x, z, y, 0, 0.42));
        next.push([i + a, j + b]);
      }
    }
    assert.ok(at.size > 150, `room to walk about in: ${(at.size * 0.0225).toFixed(1)} square metres`);
    assert.ok(at.size < (room.heavy ? 400_000 : 60_000), "and walls round it");
    const near = (x, z, r, y = null) => [...at].some(([k, h]) => { const [i, j] = k.split(",").map(Number); return Math.hypot(sx + i * 0.15 - x, sz + j * 0.15 - z) < r && (y === null || Math.abs(y - h - 1) < 1.6); });
    for (const u of room.uses) assert.ok(near(u.at[0], u.at[2], (u.r ?? 1.7) - 0.05, u.at[1]), `${u.id} can be reached`);
    if (room.exit) assert.ok(near(room.exit.at[0], room.exit.at[1], (room.exit.r ?? 1.5) - 0.05), "the way out can be reached");
    else assert.ok(CHAPTERS.some((c) => c.steps.some((s, i) => s.room === id && s.do === "enter" && s.auto && c.steps.slice(i).some((q) => q.do === "black" && q.to))), "the story puts one there, and takes one away");
  });

  test(`${id}: its door, what it says and how it is seen`, () => {
    if (room.from) assert.ok(PLANS[room.from].uses.some((u) => u.enter === id), "it is gone into from another room");
    else if (room.door) {
      assert.ok(stopOf(room.door.stop), "its door is at a stop");
      const { at } = stopOf(room.door.stop);
      assert.ok(Math.hypot(room.door.at[0] - at[0], room.door.at[1] - at[1]) < 60 && room.door.out.length === 3);
    }
    assert.equal(new Set(room.uses.map((u) => u.id)).size, room.uses.length);
    // (Or something in front of it: what is worn there has its own hands.)
    assert.ok(room.uses.length >= 5 || room.heavy || room.passing, "there is something in it");
    for (const u of room.uses) for (const [who, text] of u.says ?? []) assert.ok(known(who) && text.length <= 110, `${id} ${u.id}: ${text}`);
    assert.ok(room.shots.some((s) => s.who === null) && room.shots.every((s) => [...s.at, ...s.to, s.fov].every(Number.isFinite)));
    // Far off from the city, and from each other.
    assert.ok(Math.hypot(room.at[0], room.at[2]) > 1000);
    for (const [other, r] of Object.entries(PLANS)) if (other !== id) assert.ok(Math.hypot(r.at[0] - room.at[0], r.at[2] - room.at[2]) >= 200, other);
  });

  test(`${id}: something makes it`, () => {
    assert.match(readFileSync(new URL("../src/world/inside/index.js", import.meta.url), "utf8"), new RegExp(`\\b${id}: create`));
  });
}

test("a room's own ground: walls stop, doors do not, a stair is walked up", () => {
  const plan = createPlan({ floors: [{ x0: 0, x1: 4, z0: 0, z1: 4, y: 0 }, { x0: 0, x1: 4, z0: 4, z1: 7, y: 0, rise: { z: 1.8 } }, { x0: 0, x1: 4, z0: 7, z1: 9, y: 1.8 }], solids: [{ min: [-0.5, 0, 0], max: [0, 3, 9] }, { min: [1.5, 0, 1.5], max: [2.5, 1, 2.5] }] });
  const p = { x: 0.1, z: 1, nx: 0, nz: 0 };
  assert.equal(plan.resolve(p, 0.3, 0, 0, 0.42), 1);
  assert.ok(p.x > 0.299 && p.nx === 1);
  const q = { x: 2, z: 2 };
  assert.equal(plan.resolve(q, 0.3, 0, 0, 0.42), 1);
  assert.ok(plan.fits(q.x, q.z, 0.29, 0, 0, 0.42));
  assert.ok(Math.abs(plan.floor(1, 5.5, 0.8, 0, 0.42) - 0.9) < 1e-9);
  assert.equal(plan.floor(1, 8, 1.8, 0, 0.42), 1.8);
  assert.ok(Number.isNaN(plan.floor(9, 9, 0, 0, 0.42)));
});

test("whoever the story has speak in a room, or be gone up to there, is there in that chapter", () => {
  let held = 0;
  CHAPTERS.forEach((c, chapter) => {
    for (const s of c.steps) {
      if (!s.room || s.do === "enter" || s.do === "leave") continue;
      for (const who of [...(s.lines ?? []).map(([w]) => w), s.use]) {
        if (!PLANS[s.room].when?.[who]) continue;
        held++;
        assert.ok(isThere(s.room, who, { on: true, chapter }), `${who} is not in ${s.room} in "${c.title}"`);
      }
    }
  });
  assert.ok(held > 8, `${held} of them`);
  assert.ok(isThere("ncart", "lucy", { on: false }) && !isThere("ncart", "lucy", { on: true, chapter: 5 }));
});
