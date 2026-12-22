import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { CUTS, LEAST, createRooftop, cutAt } from "../src/braindance/roam/rooftop.js";
import { PERCH, ROUND, createHeroes, poseAt } from "../src/world/heroes.js";
import { P } from "../src/world/heroes-model.js";

const pose = () => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 });

test("the cut to their faces comes as she turns to him, and he is looking back before it goes", () => {
  assert.equal(cutAt(0).name, "wide");
  const faces = CUTS.findIndex((c) => c.name === "faces");
  const [from, to] = [CUTS[faces].from, CUTS[faces + 1].from];
  assert.ok(from < 6 && to > 12.5, "her whole look is in it");
  assert.ok(poseAt((from + to) / 2).turns.headL[1] < -0.7 && poseAt((from + to) / 2).turns.headD[1] > 0.6);
  assert.equal(cutAt(17).name, "along", "he drinks, seen from beside her");
  assert.equal(cutAt(ROUND - 0.1).name, cutAt(ROUND).name, "and it goes round without a cut");
});

test("whenever the key is pressed the first picture is the wide one, and is held", () => {
  const roof = createRooftop();
  const p = pose();
  for (const clock of [0, 7, 14, 22]) {
    roof.go();
    let t = 0;
    for (; t < LEAST - 0.1; t += 1 / 60) {
      roof.frame(1 / 60, clock + t, p);
      assert.equal(roof.shot, "wide", `at ${clock}`);
    }
    for (; t < LEAST + 0.2; t += 1 / 60) roof.frame(1 / 60, clock + t, p);
    assert.equal(roof.shot, cutAt(clock + t).name);
    roof.stop();
  }
});

test("every set-up is near them, over the roof or the street, and looks their way", () => {
  const them = new THREE.Vector3(PERCH[0], PERCH[1] + 0.6, PERCH[2]);
  const roof = createRooftop();
  const p = pose();
  roof.go();
  const seen = new Set();
  for (let t = 0; t < ROUND; t += 0.05) {
    roof.frame(0.05, t, p);
    seen.add(roof.shot);
    assert.ok(p.position.distanceTo(them) < 7 && p.position.y > 24.4, roof.shot);
    const to = them.clone().sub(p.position).normalize();
    assert.ok(to.dot(p.target.clone().sub(p.position).normalize()) > 0.9, `${roof.shot} looks elsewhere at ${t.toFixed(1)}`);
  }
  assert.deepEqual([...seen].sort(), ["along", "faces", "wide"]);
});

test("reduced motion: the picture holds still, and a held moment never cuts", () => {
  const roof = createRooftop({ reduced: true });
  const [a, b] = [pose(), pose()];
  roof.go();
  roof.frame(0, 1, a);
  for (let i = 0; i < 90; i++) roof.frame(1 / 60, 1 + i / 60, b);
  assert.ok(a.position.distanceTo(b.position) < 1e-9);
  for (let i = 0; i < 400; i++) roof.frame(0, 8, b);
  assert.equal(roof.shot, "wide");
});

test("there is one David and one Lucy: on the roof, on the garage's at the page's end, or in the car", () => {
  const shared = { uCam: { value: new THREE.Vector3(0, 1, 24) }, uTime: { value: 3 } };
  const size = (h, part) => h.group.children[0].material.uniforms.uParts.value[P[part]].getMaxScaleOnAxis();
  const page = createHeroes(new THREE.Scene(), shared, { page: true });
  page.update();
  assert.deepEqual(page.group.position.toArray(), PERCH);
  assert.ok(size(page, "terrace") > 0.9 && size(page, "house") === 0);
  shared.uCam.value.set(454, 10.4, -208);
  page.update();
  assert.ok(page.group.position.x > 450 && page.group.visible);
  assert.ok(size(page, "house") > 0.9 && size(page, "terrace") === 0 && size(page, "torsoD") > 0.9);
  const drive = createHeroes(new THREE.Scene(), shared, {});
  shared.uCam.value.set(0, 1, -60);
  drive.away(true);
  drive.update();
  assert.ok(size(drive, "torsoD") === 0 && size(drive, "headL") === 0 && size(drive, "ledge") > 0.9, "at the wheel their place is empty");
  drive.away(false);
  drive.update();
  assert.ok(size(drive, "torsoD") > 0.9);
});
