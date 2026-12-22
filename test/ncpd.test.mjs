import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { BADGE, KINDS, glowModel, postModel } from "../src/world/ncpd-model.js";
import { BARRIER, CRUISERS, NCPD_KERB, NCPD_SOLIDS, OFFICERS, SIGN } from "../src/world/ncpd-places.js";
import { beatAt } from "../src/world/ncpd.js";
import { POLICE, policeModel } from "../src/world/crew-model.js";
import { ROUND, policeAt } from "../src/world/crew.js";
import { BOARD, FACE, KINDS as FRONT, SEAM, arasakaModel } from "../src/world/arasaka.js";
import { createNetwork } from "../src/world/traffic-net.js";
import { createStanding } from "../src/world/traffic-park.js";

const inside = (x, z, { min, max }, by = 0) => x > min[0] - by && x < max[0] + by && z > min[2] - by && z < max[2] + by;

test("the NCPD's cars, badge and barrier are whole, stand on the ground, and are inside what walkers and wheels go round", () => {
  const { position, normal, aKind } = postModel().attributes;
  for (const v of [...position.array, ...normal.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
  let low = Infinity;
  for (let i = 0; i < position.count; i++) {
    const [x, y, z] = [position.getX(i), position.getY(i), position.getZ(i)];
    low = Math.min(low, y);
    if (y < 1.7) assert.ok(NCPD_SOLIDS.some((s) => inside(x, z, s, 0.12)), `${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)}`);
  }
  assert.ok(Math.abs(low) < 0.02, `the wheels are at ${low}`);
  for (const v of glowModel().attributes.position.array) assert.ok(Number.isFinite(v));
});

test("they leave the avenue's lanes and a way into the court open, and nobody parks at their kerb", () => {
  for (const { min } of NCPD_SOLIDS) assert.ok(min[0] > 6.2, `something stands out to ${min[0]}`);
  const ends = BARRIER.lines.flat().filter(([x]) => x < 14.5).map(([, z]) => z).sort((a, b) => b - a);
  assert.ok(ends[1] - ends[2] > 4, "the way in");
  const net = createNetwork({ perPlatoon: 5, keep: [] });
  const [x0, x1, z0, z1] = NCPD_KERB;
  for (const c of createStanding({ rows: net.rows, full: true, steam: [] })) assert.ok(!(c.x > x0 && c.x < x1 && c.z > z0 && c.z < z1), `a car at ${c.x}, ${c.z}`);
  for (const { at } of CRUISERS.slice(0, 2)) assert.ok(inside(at[0], at[2], { min: [x0, 0, z0], max: [x1, 0, z1] }));
});

test("the badge is read from the avenue, by whoever drives up it", () => {
  const face = [Math.sin(SIGN.yaw), Math.cos(SIGN.yaw)];
  for (const [x, z] of [[3, -430], [3, -460], [-8, -480]]) {
    const [dx, dz] = [x - SIGN.at[0], z - SIGN.at[2]];
    assert.ok((dx * face[0] + dz * face[1]) / Math.hypot(dx, dz) > 0.6, `from ${x}, ${z}`);
  }
  // Counter-clockwise, or its face would be turned away.
  const area = BADGE.reduce((s, [x, y], i) => s + x * BADGE[(i + 1) % BADGE.length][1] - BADGE[(i + 1) % BADGE.length][0] * y, 0);
  assert.ok(area > 0);
});

test("the bars turn over no faster than the eye is safe with", () => {
  for (const unit of [0, 1, 2]) {
    let turns = 0;
    for (let t = 0; t < 10; t += 1 / 120) turns += beatAt(t, unit) !== beatAt(t + 1 / 120, unit);
    assert.ok(turns / 10 < 3, `${turns / 10} a second`);
  }
});

test("the five officers are whole, on their feet, apart, and move without a jump", () => {
  const { position, normal, aPart } = policeModel().attributes;
  for (const v of [...position.array, ...normal.array]) assert.ok(Number.isFinite(v));
  let [low, high] = [Infinity, -Infinity];
  for (let i = 0; i < position.count; i++) {
    low = Math.min(low, position.getY(i));
    if (aPart.getX(i) % 5 === 2) high = Math.max(high, position.getY(i));
  }
  assert.ok(Math.abs(low) < 0.03 && high > 1.75 && high < 1.95, `${low} to ${high}`);
  assert.deepEqual(Object.keys(OFFICERS), POLICE);
  const at = Object.values(OFFICERS);
  at.forEach(([x, , z], i) => {
    at.slice(i + 1).forEach(([a, , b]) => assert.ok(Math.hypot(a - x, b - z) > 0.9));
    for (const s of NCPD_SOLIDS.slice(0, CRUISERS.length + 1)) assert.ok(!inside(x, z, s), `one stands in a car at ${x}, ${z}`);
  });
  let before = policeAt(0).turns;
  for (let t = 1 / 60; t < ROUND * 2; t += 1 / 60) {
    const now = policeAt(t).turns;
    for (const [name, turn] of Object.entries(now)) turn.forEach((v, i) => assert.ok(Math.abs(v - before[name][i]) < 0.06, `${name} at ${t.toFixed(2)}`));
    before = now;
  }
});

test("Arasaka's front stands before the kit's own wall and under where the page's first picture sees the tower", () => {
  const { position, aKind } = arasakaModel().attributes;
  for (let i = 0; i < position.count; i++) {
    assert.ok(Number.isFinite(position.getX(i)) && aKind.getX(i) < FRONT.length);
    assert.ok(position.getY(i) < 110 && position.getX(i) > 40);
  }
  // (canyon_court.py: the shoulders' west faces, each to its own height.)
  const west = (y) => (y <= 62 ? 43.4 : y <= 88 ? 45 : 46.4);
  for (let y = 21.5; y < 107; y += 0.5) {
    const i = FACE.findIndex((f, j) => FACE[j + 1] && y <= FACE[j + 1][0]);
    const [a, b] = [FACE[i], FACE[i + 1]];
    assert.ok(a[1] + ((b[1] - a[1]) * (y - a[0])) / (b[0] - a[0]) < west(y) - 0.02, `the slab is in the wall at ${y}`);
  }
  assert.ok(SEAM[0] > 45 && BOARD[0] < 41.6, "the board covers the court's old hologram");
  assert.ok(new THREE.Box3().setFromBufferAttribute(position).max.y > 100);
});
