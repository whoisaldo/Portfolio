import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { FACE, JOINT, KINDS, P, PARTS, smasherModel } from "../src/world/smasher-model.js";
import { FALL, HIGH, RISE, WAKES, arrivalAt, createSmasher, poseOf } from "../src/world/smasher.js";
import { BERTH, SMASHER, SMASHER_SOLIDS, clearOfHim } from "../src/world/smasher-places.js";
import { ARRIVAL, ENDS, LEAD, shakeAt, theArrival } from "../src/braindance/roam/smasher-cuts.js";
import { createRooftop } from "../src/braindance/roam/rooftop.js";
import { NCPD_SOLIDS } from "../src/world/ncpd-places.js";
import { BOARD } from "../src/world/arasaka.js";

const fresh = () => PARTS.map(() => new THREE.Matrix4());
const shared = (x, y, z, t = 0) => ({ uCam: { value: new THREE.Vector3(x, y, z) }, uTime: { value: t } });

test("Adam Smasher is whole, three metres tall, wider at the shoulder than any two of a crowd, and on his feet", () => {
  const { position, normal, aOut, aKind, aPart } = smasherModel().attributes;
  for (const v of [...position.array, ...normal.array, ...aOut.array]) assert.ok(Number.isFinite(v));
  for (const k of aKind.array) assert.ok(k >= 0 && k < KINDS.length);
  for (const p of aPart.array) assert.ok(p >= 0 && p < PARTS.length);
  assert.equal(new Set(aPart.array).size, PARTS.length, "every part has something in it");
  const box = new THREE.Box3().setFromBufferAttribute(position);
  assert.ok(Math.abs(box.min.y) < 0.01 && box.max.y > 2.8 && box.max.y < 3.3, `${box.min.y} to ${box.max.y}`);
  assert.ok(box.max.x - box.min.x > 2.2);
  assert.ok(position.count / 3 < 14000);
});

test("his bones keep their length and his feet the ground, however he is posed", () => {
  const parts = fresh();
  const at = (joint, part) => new THREE.Vector3(...JOINT[joint]).applyMatrix4(parts[P[part]]);
  for (const t of [FALL, FALL + 0.05, 1.2, RISE[0], 2.9, 3.3, RISE[1], 8]) {
    for (const aim of [0, 0.5, 1]) {
      poseOf(parts, { ...arrivalAt(t), aim, mark: new THREE.Vector3(0.5, 1.6, 6), yaw: 0.4, nod: 0.1, breath: 1 });
      for (const m of parts) for (const v of m.elements) assert.ok(Number.isFinite(v), `at ${t}`);
      for (const s of ["R", "L"]) {
        assert.ok(at(`knee${s}`, `thigh${s}`).distanceTo(at(`knee${s}`, `shin${s}`)) < 0.02, `knee ${s} at ${t}`);
        assert.ok(at(`ankle${s}`, `shin${s}`).distanceTo(at(`ankle${s}`, `foot${s}`)) < 0.03, `ankle ${s} at ${t}`);
        assert.ok(at(`elbow${s}`, `upper${s}`).distanceTo(at(`elbow${s}`, `fore${s}`)) < 0.02, `elbow ${s} at ${t}`);
        const toe = new THREE.Vector3(JOINT[`ankle${s}`][0], 0.02, 0.3).applyMatrix4(parts[P[`foot${s}`]]);
        assert.ok(toe.y > -0.1 && toe.y < 0.2, `toe ${s} at ${toe.y} at ${t}`);
      }
    }
  }
});

test("he comes down, hits once, gets up and looks, without a jump but the hit", () => {
  assert.equal(arrivalAt(0).high, HIGH);
  let before = arrivalAt(0);
  for (let t = 1 / 60; t < 12; t += 1 / 60) {
    const now = arrivalAt(t);
    assert.ok(now.high <= before.high && now.high >= 0);
    if (t > FALL + 0.1) {
      assert.equal(now.high, 0);
      assert.ok(Math.abs(now.knee - before.knee) < 0.09, `knee at ${t}`);
      assert.ok(now.knee <= 1.12);
    }
    before = now;
  }
  assert.ok(arrivalAt(WAKES - 0.1).eyes === 0 && arrivalAt(WAKES + 0.05).eyes > 2);
  assert.ok(Math.abs(arrivalAt(20).eyes - 1) < 0.01 && arrivalAt(20).knee === 0 && arrivalAt(20).rack === 1);
});

test("on a drive he is not there until he is called, and is called once; on the page he always was", () => {
  const s = shared(10, 2, -490);
  const him = createSmasher(new THREE.Scene(), s, { waits: true });
  him.update(true);
  assert.equal(him.group.visible, false);
  assert.ok(him.ready && !him.here);
  him.arrive(LEAD);
  for (let i = 0; i < 90; i++) { s.uTime.value += 1 / 60; him.update(true); }
  assert.ok(him.group.visible && him.since > FALL);
  const then = him.since;
  him.arrive(LEAD);
  assert.equal(him.since, then);
  him.update(false);
  assert.equal(him.group.visible, false, "nor before his court is");
  const stood = createSmasher(new THREE.Scene(), shared(10, 2, -490), {});
  stood.update(true);
  assert.ok(stood.here && stood.group.visible);
  const calm = createSmasher(new THREE.Scene(), shared(10, 2, -490), { waits: true, reduced: true });
  calm.arrive();
  assert.ok(calm.since > WAKES, "no fall for who asked for no motion");
});

test("he stands on the court's runner before the doors, clear of the police, and nobody under him", () => {
  const [{ min, max }] = SMASHER_SOLIDS;
  const [x, , z] = SMASHER.at;
  assert.ok(x > min[0] && x < max[0] && z > min[2] && z < max[2]);
  assert.ok(x > 22 && x < 42 && Math.abs(z + 490) < 1.7 && x < BOARD[0] - 6);
  for (const s of NCPD_SOLIDS) assert.ok(s.max[0] < min[0] - 2.5);
  const list = [x + 1, 0.75, z, 0, 1, x + BERTH + 1, 0.75, z, 0, 2];
  assert.deepEqual(clearOfHim(list), list.slice(5));
});

test("his arrival is cut in order, holds on him each time, and gives the picture back", () => {
  assert.equal(ARRIVAL[0].from, -LEAD);
  ARRIVAL.slice(1).forEach((c, i) => assert.ok(c.from - ARRIVAL[i].from > 0.9, c.name));
  assert.ok(ENDS - ARRIVAL.at(-1).from > 2);
  assert.equal(shakeAt(FALL - 0.01), 0);
  assert.ok(shakeAt(FALL) > 0.1 && shakeAt(4) < 0.001);
  const roof = createRooftop();
  roof.go(theArrival);
  assert.equal(roof.theirs, false);
  const pose = { position: new THREE.Vector3(), target: new THREE.Vector3() };
  const seen = [];
  for (let t = -LEAD; t < ENDS; t += 1 / 60) {
    if (roof.frame(1 / 60, t, pose) || !seen.length) seen.push(roof.shot);
    assert.ok(pose.position.y > 0.9 + (pose.position.x > 19 ? 0.4 : 0), "over the ground");
    // Down the lens is where he is.
    const him = new THREE.Vector3(SMASHER.at[0], pose.target.y, SMASHER.at[2]);
    assert.ok(him.sub(pose.position).setY(0).normalize().dot(pose.target.clone().sub(pose.position).setY(0).normalize()) > 0.97, roof.shot);
  }
  assert.deepEqual(seen, ["tower", "low", "mask", "whole"]);
  roof.go();
  assert.equal(roof.theirs, true);
  assert.ok(FACE[1] > 2.3);
});
