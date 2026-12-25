// The intro's cut on the song's beats, and what the lens and the S4 do in it.
import assert from "node:assert/strict";
import test from "node:test";
import * as THREE from "three";
import { BEAT, CUT, beat } from "../src/lib/intro-cut.js";
import { samplesOf, vehicles } from "../src/lib/intro-engine.js";
import { driveBikes, driveCar, driveLens, driveShot, driveWorld, fallCast, fallLens, falling, roofLens } from "../src/world/intro-drive.js";

const each = (from, to, fn) => { for (let s = from; s < to; s += 1 / 60) fn(s); };
const pose = () => ({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 0, shift: 0 });

test("the cuts are on the beat, or on the song's own accent beside it", () => {
  const on = (s, parts = 2, by = 0.09) => assert.ok(Math.abs((s - beat(0)) / BEAT - Math.round(((s - beat(0)) / BEAT) * parts) / parts) * BEAT < by, `${s} is off the beat`);
  for (const [name, s] of Object.entries(CUT)) {
    if (["open", "rail", "dive", "reach", "link", "drop"].includes(name)) continue; // (accents, measured)
    if (name === "crew") for (const v of Object.values(s)) on(v, 4, 0.002); // (the last four go across the beat)
    else for (const v of typeof s === "number" ? [s] : s) on(v);
  }
  // The name of the place is on the first kick, which is at 30.76.
  assert.ok(Math.abs(CUT.title - 30.76) < 0.01);
  const order = [CUT.open, CUT.rail, CUT.pass, CUT.david, CUT.lucy, CUT.toss, CUT.shard, CUT.dive, CUT.pursuit, CUT.reach, CUT.link, CUT.align, CUT.eye, CUT.plant, CUT.spine, CUT.run, CUT.stretch, CUT.lunge, ...Object.values(CUT.crew), CUT.city, CUT.flyer, CUT.under, CUT.roll, CUT.beside, CUT.chased, CUT.stop, CUT.drop, CUT.title, CUT.slide, CUT.screens, CUT.roof, CUT.words, CUT.end];
  for (let i = 1; i < order.length; i++) assert.ok(order[i] > order[i - 1], `cut ${i}`);
});

test("no more than three flashes in any second: the title is one, and nobody's card is shorter than three quarters of a beat", () => {
  const cards = [...Object.values(CUT.crew), CUT.city];
  for (let i = 1; i < cards.length; i++) assert.ok(cards[i] - cards[i - 1] > 0.35);
  // (A flash is there and back: two cuts.)
  each(CUT.open, CUT.end, (s) => assert.ok(cards.filter((c) => c >= s && c < s + 1).length <= 4));
});

test("the S4 goes one way up the avenue, on the road, and the lens is never in it", () => {
  for (const portrait of [0, 1]) {
    let last = null;
    each(CUT.roll, CUT.stop, (s) => {
      const shot = driveShot(s);
      const car = driveCar(s);
      if (last?.shot === shot) assert.ok(car.z < last.z, "it only goes north");
      last = { shot, z: car.z };
      assert.ok(Math.abs(car.x) < 3 && Math.abs(car.y) < 0.02);
      const at = pose();
      const roll = driveLens(s, portrait, at);
      assert.ok([...at.position, ...at.target, at.fov, roll].every(Number.isFinite));
      assert.ok(at.position.y > 0.2 && at.fov > 20 && at.fov < 90 && Math.abs(roll) < 0.25);
      // Its body is 0.95 m to a side and 2.4 to an end.
      const [dx, dz] = [Math.abs(at.position.x - car.x), Math.abs(at.position.z - car.z)];
      assert.ok(dx > 1.05 || dz > 2.6, `the lens is in the car at ${s}`);
      for (const b of driveBikes(s)) assert.ok(Math.abs(b.x - car.x) > 1.2 || Math.abs(b.z - car.z) > 3, "a bike is in the car");
    });
  }
  assert.equal(driveShot(CUT.stop), null);
  assert.deepEqual(driveBikes(CUT.beside), []);
});

test("the way down goes by the flyer and under the train, and through neither", () => {
  let [near, last] = [Infinity, Infinity];
  each(CUT.city, CUT.roll, (s) => {
    assert.ok(falling(s));
    const at = pose();
    fallLens(s, 0, at);
    const { flyer } = fallCast(s);
    near = Math.min(near, Math.hypot(at.position.x - flyer.x, at.position.y - flyer.y, at.position.z - flyer.z));
    assert.ok(at.position.z < last);
    last = at.position.z;
    assert.ok(Math.abs(at.position.x) < 11, "over the street, not a house");
    // The deck's rail is at 9.3, the train's belly at 14.9, between z -85 and -75.
    if (at.position.z < -75 && at.position.z > -85) assert.ok(at.position.y > 10 && at.position.y < 14, `${at.position.y} at the deck`);
  });
  assert.ok(near > 4.5 && near < 12, `the flyer goes by at ${near}`);
  assert.equal(falling(CUT.roll), false);
});

test("the way out starts on the two of them and ends on the page's own first picture", () => {
  const hero = { position: new THREE.Vector3(0.6, 1.2, 24), target: new THREE.Vector3(-3.6, 1.2, 12.7), fov: 48, shift: 0.1 };
  const at = pose();
  roofLens(CUT.roof, 0, at, hero);
  assert.ok(at.position.distanceTo(new THREE.Vector3(-14.3, 24.5, -63)) < 3.5);
  const roll = roofLens(CUT.end, 0, at, hero);
  assert.ok(at.position.distanceTo(hero.position) < 1e-6);
  const look = (p) => p.target.clone().sub(p.position).normalize();
  assert.ok(look(at).distanceTo(look(hero)) < 1e-6);
  assert.ok(Math.abs(at.fov - hero.fov) < 1e-9 && Math.abs(at.shift - hero.shift) < 1e-9 && Math.abs(roll) < 1e-9);
  let before = null;
  each(CUT.roof, CUT.end, (s) => {
    roofLens(s, 0, at, hero);
    if (before) assert.ok(at.position.distanceTo(before) < 5.5, "no jump");
    before = at.position.clone();
    assert.ok(at.position.y > 1.1);
  });
});

test("the world is green and next to still from the drop to the name of the place", () => {
  assert.equal(driveWorld(CUT.drop - 0.01).green, -1);
  assert.ok(driveWorld(CUT.title - 0.05).green > 400 && driveWorld(CUT.title - 0.05).flow < 0.1);
  assert.deepEqual(driveWorld(CUT.slide), { flow: 1, green: -1 });
});

test("everything on wheels can be drawn, is not silent, and is never over the top", () => {
  for (const [name, spec] of Object.entries(vehicles(CUT))) {
    const samples = samplesOf(8000, spec);
    let [most, sum] = [0, 0];
    for (const v of samples) {
      assert.ok(Number.isFinite(v), name);
      most = Math.max(most, Math.abs(v));
      sum += v * v;
    }
    assert.ok(most <= 1.01 && Math.sqrt(sum / samples.length) > 0.01, `${name}: ${most}`);
  }
});
