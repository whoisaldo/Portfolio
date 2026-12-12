import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, Group, MathUtils, Matrix4, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import {
  CITY_IN, DAVID, DROP, HANDOFF, HERO_IN, IGNITION, KICK, LUCY, LUNAR,
  REVEAL, SHORT_START, SONG_START, TILES_IN, TILES_OUT, WIPE_START, startOfCut,
} from "../src/lib/cues.js";
import { createIntroClock, frameFor, impactAt, moonEdge } from "../src/lib/intro-clock.js";
import { introCamera, moonTime, runUp } from "../src/world/intro-camera.js";
import { createAfterimages } from "../src/world/sandevistan.js";
import { poseAt } from "../src/three/drift/path.js";

const full = { illustrated: false, hasMoon: true, short: false };
const encore = { ...full, short: true };
const illustrated = { ...encore, illustrated: true, hasMoon: false };
const aspects = [390 / 844, 9 / 16, 3 / 4, 1, 5 / 4, 1.6, 16 / 9, 21 / 9];

function sequence(cut) {
  const shots = [];
  for (let s = startOfCut(cut.short ? "short" : "full"); s < REVEAL; s += 1 / 60) {
    const shot = frameFor(s, cut);
    if (shots.at(-1) !== shot) shots.push(shot);
  }
  return shots;
}

test("the full film and the encore reach the same portfolio handoff", () => {
  assert.equal(Math.round(REVEAL - startOfCut("full")), 19);
  assert.equal(Math.round(REVEAL - startOfCut("short")), 7);
  assert.deepEqual(sequence(full), ["roof", "lucy", "moon", "tiles", "world", "david", "rush", "world"]);
  assert.deepEqual(sequence(encore), ["world", "david", "rush", "world"]);
  assert.ok(HANDOFF < HERO_IN && HERO_IN < REVEAL);
  for (const [s, shot] of [[SONG_START, "roof"], [LUCY, "lucy"], [LUNAR, "moon"], [TILES_IN, "tiles"],
    [TILES_OUT, "world"], [CITY_IN, "world"], [DAVID, "david"], [DROP, "rush"], [KICK, "world"]]) {
    assert.equal(frameFor(s, full), shot);
  }
});

test("a missing moon leaves the painting in place until the city is visible", () => {
  const city = { ...full, hasMoon: false };
  assert.equal(frameFor(TILES_IN, city), "moon");
  assert.equal(frameFor(CITY_IN - 1 / 60, city), "moon");
  assert.equal(frameFor(CITY_IN, city), "world");
});

test("the illustrated fallback tells the story without asking for a 3D frame", () => {
  assert.deepEqual(sequence(illustrated), ["roof", "lucy", "moon", "david", "rush"]);
  assert.equal(frameFor(SHORT_START, illustrated), "roof");
  assert.equal(frameFor(DROP, illustrated), "moon");
  assert.equal(frameFor(WIPE_START, illustrated), "david");
});

test("the silent clock advances at the same speed on 24, 60 and 120 Hz screens", () => {
  for (const fps of [24, 60, 120]) {
    const now = createIntroClock(SONG_START, 400);
    for (let i = 0; i < fps * 19; i++) {
      assert.ok(Math.abs(now(400 + 1000 * i / fps) - (SONG_START + i / fps)) < 1e-9);
    }
  }
});

test("late audio catches up, a stalled context cannot freeze the film, and time never runs backwards", () => {
  const now = createIntroClock(SONG_START, 0);
  assert.equal(now(1000), SONG_START + 1);
  assert.equal(now(1010, 19.25), 19.25);
  const corrected = now(1020, 19.29);
  assert.ok(corrected > 19.26 && corrected < 19.29);
  assert.ok(now(2010, 19.29) > 20);
  const previous = now(2020);
  assert.equal(now(1980, 10), previous);
  assert.ok(now(2040) > previous);
  assert.equal(now(3000, DROP), DROP);
});

test("every tile reveals the moon once, at the same place on replay", () => {
  for (const aspect of aspects) {
    let previous = [];
    for (let step = 0; step <= 24; step++) {
      const s = MathUtils.lerp(TILES_IN, TILES_OUT, step / 24);
      const edge = moonEdge(s, aspect);
      assert.equal(edge, moonEdge(s, aspect));
      const heights = [...edge.matchAll(/% (\d+\.\d+)%/g)].map((match) => Number(match[1]));
      assert.ok(heights.length > 20);
      assert.ok(heights.every((height, i) => height >= (previous[i] ?? 0) && height <= 100));
      if (!step) assert.ok(heights.every((height) => height === 0));
      if (step === 24) assert.ok(heights.every((height) => height === 100));
      previous = heights;
    }
  }
  assert.equal(moonTime(LUNAR), 16.75);
  assert.equal(moonTime(CITY_IN), 30.45);
  assert.equal(moonTime(REVEAL), moonTime(CITY_IN));
});

test("the impact is short and bounded, and disappears before the car leaves", () => {
  assert.equal(impactAt(KICK - 0.001), null);
  assert.equal(impactAt(KICK).y, 9);
  assert.ok(Math.abs(impactAt(KICK + 0.4).y) < 0.25);
  assert.equal(impactAt(WIPE_START), null);
});

test("the starter holds the car, then the wheel speed follows the actual displacement", () => {
  assert.equal(runUp(IGNITION).speed, 0);
  assert.equal(runUp(IGNITION + 0.65).z, runUp(IGNITION).z);
  for (let s = IGNITION + 0.75; s < DROP; s += 1 / 60) {
    const velocity = (runUp(s - 0.001).z - runUp(s + 0.001).z) / 0.002;
    assert.ok(Math.abs(velocity - runUp(s).speed) < 1e-6);
  }
});

test("the moving camera clears the car and keeps it in frame across phone, tablet and monitor cuts", () => {
  const view = { position: new Vector3(), target: new Vector3() };
  const center = new Vector3();
  for (const aspect of aspects) {
    const camera = new PerspectiveCamera(45, aspect, 0.01, 2000);
    for (let s = CITY_IN; s < HANDOFF; s += 1 / 60) {
      const roll = introCamera(s, aspect, view);
      assert.ok(view.fov > 25 && view.fov < 70 && Math.abs(roll) < 0.1);
      assert.ok(view.position.y > 0.2 && view.position.distanceTo(view.target) > 1);
      if (s < IGNITION) continue;
      const car = s < DROP ? runUp(s) : poseAt(s - DROP, MathUtils.clamp(aspect / 1.6, 0.4, 1));
      center.set(car.x, 0.73, car.z);
      assert.ok(view.position.distanceTo(center) > 3);
      camera.position.copy(view.position);
      camera.lookAt(view.target);
      camera.rotateZ(roll);
      camera.fov = view.fov;
      camera.updateProjectionMatrix();
      camera.updateMatrixWorld();
      center.project(camera);
      assert.ok(Math.abs(center.x) < 1 && Math.abs(center.y) < 0.75 && Math.abs(center.z) < 1,
        "S4 outside the visible picture at " + s + "s, aspect " + aspect);
    }
  }
});

test("the six exposures sample the live drift path, disappear on skip and release the mesh on exit", async () => {
  const scene = new Scene();
  const car = new Group();
  const shell = new Mesh(new BoxGeometry(1.8, 1.4, 4.7, 48, 36, 48));
  car.add(shell);
  scene.add(car);
  car.position.set(6, 0, -8);
  car.rotation.y = 0.2;
  const trail = createAfterimages(scene, car, [shell], true);
  const ghosts = await trail.ready;
  assert.equal(ghosts.count, 6);
  assert.equal(ghosts.visible, false);
  assert.ok(ghosts.geometry.index.count < shell.geometry.index.count);
  trail.update(0.5, 1);
  assert.equal(ghosts.visible, true);
  const matrix = new Matrix4();
  const mark = new Vector3();
  for (let i = 0; i < ghosts.count; i++) {
    ghosts.getMatrixAt(i, matrix);
    mark.setFromMatrixPosition(matrix);
    const { x, z } = poseAt(0.5 - (6 - i) * 0.13, 1);
    assert.ok(mark.distanceTo(new Vector3(x, 0, z)) < 1e-5);
  }
  trail.hide();
  assert.equal(ghosts.visible, false);
  trail.update(1.6, 0.4);
  assert.equal(ghosts.visible, true);
  trail.update(3, 0.4);
  assert.equal(ghosts.visible, false);
  let released = 0;
  for (const resource of [ghosts.geometry, ghosts.material, ghosts]) {
    resource.addEventListener("dispose", () => released++);
  }
  trail.dispose();
  assert.equal(released, 3);
  assert.deepEqual(scene.children, [car]);
  shell.geometry.dispose();
  shell.material.dispose();
});
