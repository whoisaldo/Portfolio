import assert from "node:assert/strict";
import { test } from "node:test";
import { BoxGeometry, Group, MathUtils, Matrix4, Mesh, PerspectiveCamera, Scene, Vector3 } from "three";
import {
  ALIGN, CHROME, CITY_IN, DAVID, DIVE, DROP, EXTEND, GLANCE, HANDOFF, HERO_IN, IGNITION, KICK, LINK, LUCY, LUNGE,
  PLANT, PURSUIT, RAIL, REACH, RELAYS, REVEAL, SHARD, SHORT_START, SMILE, SONG_START, SPRINT, TOSS, TRAIL, WIPE_START, startOfCut,
} from "../src/lib/cues.js";
import { CREW, createIntroClock, frameFor, illustratedTime, impactAt } from "../src/lib/intro-clock.js";
import { flightAt } from "../src/components/intro/fall.js";
import { BEATS, CYCLE, strideAt, TRAVEL } from "../src/lib/intro-stride.js";
import { createInkMarks, introCamera, runUp } from "../src/world/intro-camera.js";
import { createAfterimages } from "../src/world/sandevistan.js";
import { poseAt } from "../src/three/drift/path.js";

const full = { illustrated: false, short: false };
const encore = { ...full, short: true };
const illustrated = { ...encore, illustrated: true };
const aspects = [390 / 844, 9 / 16, 3 / 4, 1, 5 / 4, 1.6, 16 / 9, 21 / 9];

function sequence(cut) {
  const shots = [];
  for (let s = startOfCut(cut.short ? "short" : "full"); s < REVEAL; s += 1 / 60) {
    const shot = frameFor(s, cut);
    if (shots.at(-1) !== shot) shots.push(shot);
  }
  return shots;
}

const storyboard = [
  [SONG_START, "roof"], [RAIL, "rail"], [GLANCE, "glance"], [SMILE, "smile"], [TOSS, "toss"],
  [SHARD, "shard"], [DIVE, "dive"], [PURSUIT, "pursuit"], [REACH, "reach"], [LINK, "link"],
  [ALIGN, "align"], [LUCY, "lucy"], [PLANT, "plant"], [CHROME, "chrome"], [SPRINT, "sprint"],
  [EXTEND, "extend"], [LUNGE, "lunge"], [CREW, "crew"], [CITY_IN, "world"], [DAVID, "david"], [DROP, "world"],
  [KICK, "title"], [WIPE_START, "world"],
];

test("the ink follows the four lamps and the near rear tyre through a change of camera side", () => {
  const car = new Group();
  car.position.set(3, 0, -2);
  car.rotation.y = 0.6;
  const lamps = { lampL: new Vector3(1, 1, 2), lampR: new Vector3(-1, 1, 2),
    tailL: new Vector3(1, 1, -2), tailR: new Vector3(-1, 1, -2) };
  const rig = { radius: 0.35, rears: [new Group(), new Group()] };
  const camera = new PerspectiveCamera(50, 16 / 9, 0.1, 200);
  for (const [i, hub] of rig.rears.entries()) {
    hub.position.set(i ? 1 : -1, rig.radius, -1.5);
    car.add(hub);
  }
  const project = createInkMarks(car, lamps, rig);
  for (const side of [-1, 1]) {
    const local = new Vector3(side * 6, 2, 3);
    camera.position.copy(car.localToWorld(local.clone()));
    camera.lookAt(car.position);
    camera.rotateZ(side * 0.11);
    camera.updateMatrixWorld();
    const { lights, eye, tyre } = project(camera);
    assert.ok(eye.distanceTo(local) < 1e-6);
    const expected = car.localToWorld(new Vector3(side, 0, -1.5)).project(camera);
    assert.ok(tyre.distanceTo(expected) < 1e-6);
    Object.values(lamps).forEach((lamp, i) => {
      assert.ok(lights[i].distanceTo(car.localToWorld(lamp.clone()).project(camera)) < 1e-6);
    });
  }
  rig.rears.length = 0;
  assert.equal(project(camera).tyre, null);
});

test("the full film and the encore reach the same portfolio handoff", () => {
  assert.ok(Math.abs(REVEAL - startOfCut("full") - 34.91) < 1e-9);
  assert.ok(Math.abs(REVEAL - startOfCut("short") - 7.2) < 1e-9);
  assert.deepEqual(sequence(full), storyboard.map(([, shot]) => shot));
  assert.deepEqual(sequence(encore), ["world", "david", "world", "title", "world"]);
  assert.ok(HANDOFF < HERO_IN && HERO_IN < REVEAL);
  for (const [s, shot] of storyboard) assert.equal(frameFor(s, full), shot);
});

test("without WebGL the full cut keeps the opening and draws the drive on the music cues", () => {
  const cut = { illustrated: true, short: false };
  const shots = storyboard.map(([, shot]) => shot);
  shots.splice(-5, 5, "avenue", "david", "rush", "title", "drift");
  assert.deepEqual(sequence(cut), shots);
  for (const t of [CITY_IN, IGNITION, SHORT_START]) assert.equal(frameFor(t, cut), "avenue");
  assert.equal(frameFor(DROP, cut), "rush");
  assert.equal(frameFor(KICK, cut), "title");
  assert.equal(frameFor(WIPE_START, cut), "drift");
});

test("both dives use all four drawings in order as the phone camera turns", () => {
  for (const aspect of aspects) {
    for (const david of [true, false]) {
      const keys = new Set();
      for (let i = 0; i <= 120; i++) {
        const { x, y, key, scale, angle } = flightAt(david, i / 120, aspect);
        keys.add(key);
        assert.ok(x > 0 && x < 1 && y > 0 && y < 1);
        assert.ok(scale > 0 && Number.isFinite(angle));
      }
      assert.deepEqual([...keys], [0, 1, 2, 3]);
    }
  }
});

test("the six relays fire in order before the first stride", () => {
  assert.equal(RELAYS.length, 6);
  let previous = CHROME - 0.001;
  for (const cue of RELAYS) {
    assert.ok(cue > previous && cue < SPRINT);
    assert.equal(frameFor(cue, full), "chrome");
    previous = cue;
  }
  assert.equal(TRAIL.length, 6);
  assert.equal(new Set(TRAIL).size, TRAIL.length);
});

test("the illustrated encore keeps the whole run without a 3D frame", () => {
  assert.deepEqual(sequence(illustrated), ["roof", "lucy", "plant", "chrome", "sprint", "extend", "lunge", "david", "rush"]);
  assert.equal(frameFor(SHORT_START, illustrated), "roof");
  assert.equal(frameFor(DROP, illustrated), "chrome");
  assert.equal(frameFor(KICK, illustrated), "sprint");
  assert.equal(frameFor(34.1, illustrated), "rush");
  for (let s = SHORT_START; s < REVEAL; s += 1 / 144) {
    const t = illustratedTime(s);
    assert.ok(Math.abs(illustratedTime(t, true) - s) < 1e-9, "sound and picture land on the same cel");
    assert.ok(!(t >= CITY_IN && t < DAVID));
    assert.ok(t < illustratedTime(s + 1 / 160));
  }
});

test("the silent clock advances at the same speed on 24, 60 and 120 Hz screens", () => {
  for (const fps of [24, 60, 120]) {
    const now = createIntroClock(SONG_START, 400);
    for (let i = 0; i < fps * (REVEAL - SONG_START); i++) {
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

test("the sprint loops without breaking a joint or changing limb length", () => {
  for (let i = 0; i < CYCLE; i++) {
    const pose = strideAt(i);
    assert.deepEqual(strideAt(i - CYCLE), pose);
    assert.deepEqual(strideAt(i + BEATS).near, pose.far);
    for (const side of [pose.near, pose.far]) {
      const { knee, elbow } = side;
      const lengths = [
        [Math.hypot(knee.x, knee.y - pose.hip), 197],
        [Math.hypot(side.x - knee.x, side.y - knee.y), 197],
        [Math.hypot(elbow.x - pose.shoulder.x, elbow.y - pose.shoulder.y), 146],
      ];
      for (const [actual, expected] of lengths) assert.ok(Math.abs(actual - expected) < 1e-8);
    }
  }
});

test("the planted foot travels with the surface, then clears it on take-off", () => {
  const first = strideAt(0).near;
  const second = strideAt(1).near;
  assert.equal(first.y, second.y);
  assert.equal(first.pitch, 0);
  assert.equal(second.pitch, 0);
  assert.equal(first.x - second.x, TRAVEL);
  for (let i = 0; i < CYCLE; i++) {
    const { near: foot } = strideAt(i);
    const toe = foot.y + 68 * Math.sin(foot.pitch) + 44 * Math.cos(foot.pitch);
    assert.ok(i < 2 ? toe === 0 : toe < 0);
  }
});

test("the impact is short and bounded, and disappears before the car leaves", () => {
  assert.equal(impactAt(WIPE_START - 0.001), null);
  assert.equal(impactAt(WIPE_START).y, 9);
  assert.ok(Math.abs(impactAt(WIPE_START + 0.4).y) < 0.25);
  assert.equal(impactAt(HANDOFF), null);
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
