import assert from "node:assert/strict";
import { test } from "node:test";
import { Group, MathUtils, PerspectiveCamera, Vector3 } from "three";
import { matchProfile, rushFrame, tallRush } from "../src/components/intro/registration.js";
import { DROP, IGNITION, KICK, LIVE_S4, SONG_START } from "../src/lib/cues.js";
import { frameFor } from "../src/lib/intro-clock.js";
import { poseAt } from "../src/three/drift/path.js";
import { createInkMarks, introCamera, runUp } from "../src/world/intro-camera.js";

// CSS viewport sizes, including the letterbox, rather than the dimensions
// of the exported film. Keep the extremes and both sides of the art switch.
const layouts = [
  [360, 780],
  [390, 844],
  [414, 896],
  [810, 1725],
  [768, 1024],
  [820, 1180],
  [924, 924],
  [1024, 960],
  [844, 390],
  [1280, 800],
  [1536, 1028],
  [1920, 1080],
  [1920, 810],
];

function lens(w, height) {
  const aspect = w / height;
  const view = { position: new Vector3(), target: new Vector3() };
  const camera = new PerspectiveCamera(45, aspect, 0.1, 2400);
  const bleed = Math.round(
    height <= 540 && aspect >= 1 ? 44 : aspect <= 0.75 ? Math.max(50, height * 0.0825) : Math.max(57, height * 0.08),
  );
  const h = height - 2 * bleed;
  const setTime = (s) => {
    const roll = introCamera(s, aspect, view);
    camera.fov = view.fov;
    camera.position.copy(view.position);
    camera.lookAt(view.target);
    camera.rotateZ(roll);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  };
  return { camera, setTime, w, h, bleed, project: (v) => [(1 + v.x) / 2, 0.5 - (v.y * height) / (2 * h)] };
}

// The road GLB's axle centres in metres. Its steering pivots turn about
// Y, independent of tyre spin. The RGB effects share these projections.
function carRig() {
  const car = new Group();
  const wheels = [1.39512, -1.41623].flatMap((z) =>
    [0.787, -0.787].map((x) => {
      const wheel = new Group();
      wheel.position.set(x, 0.34325, z);
      car.add(wheel);
      return wheel;
    }),
  );
  const rig = { wheels, radius: 0.34325, rears: wheels.slice(2) };
  const project = createInkMarks(
    car,
    {
      lampL: new Vector3(0.66, 0.62, 2.13),
      lampR: new Vector3(-0.66, 0.62, 2.13),
      tailL: new Vector3(0.68, 0.815, -2.37),
      tailR: new Vector3(-0.68, 0.815, -2.37),
    },
    rig,
  );
  return (film, s) => {
    const d = s - DROP;
    film.setTime(s);
    const { x, z, heading, slip } = poseAt(d, MathUtils.clamp(film.camera.aspect / 1.6, 0.4, 1));
    const k = Math.min(1, Math.abs(slip) / MathUtils.degToRad(47));
    car.position.set(x, 0, z);
    car.rotation.set(0.012 * k, heading + slip, -0.07 * k, "YXZ");
    wheels[0].rotation.y = wheels[1].rotation.y = MathUtils.clamp(-0.85 * slip, -0.62, 0.62);
    car.updateMatrixWorld();
    return project(film.camera, d);
  };
}

test("the two S4 exposures register at frames 1428 and 1429 for every aperture", () => {
  const sample = carRig();
  const from = SONG_START + 1428.05 / 48,
    to = from + 1 / 48;
  for (const short of [false, true]) {
    assert.equal(frameFor(from, { short }), "rush");
    assert.equal(frameFor(to, { short }), "world");
    assert.equal(frameFor(to, { short: false, illustrated: true }), "drift");
  }
  for (const [w, height] of layouts) {
    const film = lens(w, height);
    const tall = tallRush(film.w, film.h);
    const photo = tall ? { naturalWidth: 852, naturalHeight: 1846 } : { naturalWidth: 1672, naturalHeight: 941 };
    film.marks = sample(film, from);
    const cel = rushFrame(film, photo, tall, (from - DROP) / (LIVE_S4 - DROP));
    assert.ok(cel.left <= 0 && cel.left + cel.width >= w - 1e-6);
    assert.ok(cel.top <= 0 && cel.top + cel.height >= film.h - 1e-6);
    const marks = sample(film, to);
    assert.ok(marks.eye.x > 0 && marks.eye.z > 0, "Camera must be on the same front quarter as the drawing");
    const lamp = film.project(marks.lights[0]);
    const wheel = film.project(marks.front.hub);
    const errors = [
      lamp[0] - cel.x / w,
      lamp[1] - cel.y / film.h,
      wheel[0] - (cel.left + cel.width * (tall ? 0.581 : 0.523)) / w,
      wheel[1] - (cel.top + cel.height * (tall ? 0.595 : 0.685)) / film.h,
    ];
    assert.ok(
      errors.every((e) => Math.abs(e) < 0.05),
      w + "×" + height + " lamp and hub offsets " + errors,
    );
  }
});

test("the illustrated S4 pan keeps the LED and wheel together, then settles onto the road", () => {
  for (const [w, height] of layouts) {
    const film = lens(w, height);
    const tall = tallRush(w, film.h);
    const photo = tall ? { naturalWidth: 852, naturalHeight: 1846 } : { naturalWidth: 1672, naturalHeight: 941 };
    const shot = rushFrame(film, photo, tall, 1);
    const end = [w * 0.12, film.h * 0.29, w * 0.00074];
    const match = (t) => matchProfile(film, photo, tall, t, ...end);
    const { x, y, roll, scale } = match(0);
    const a = scale * Math.cos(roll),
      b = scale * Math.sin(roll);
    const dx = x + a * 180 - b * 97 - (shot.left + (tall ? 0.581 : 0.523) * shot.width);
    const dy = y + b * 180 + a * 97 - (shot.top + (tall ? 0.595 : 0.685) * shot.height);
    assert.equal(x, shot.x);
    assert.equal(y, shot.y);
    assert.ok(Math.abs(dx / w) < 0.05 && Math.abs(dy / film.h) < 0.05, [w, height, dx, dy].join(" "));
    const arrival = match(0.62);
    assert.equal(arrival.roll, 0);
    assert.equal(arrival.x, end[0] + 200 * end[2]);
    assert.equal(arrival.y, end[1] + 246 * end[2]);
    assert.equal(arrival.scale, end[2]);
  }
});

test("the CHOOM plate stays inside the aperture as the starter catches", () => {
  for (const [w, h] of layouts) {
    const film = lens(w, h);
    for (let n = 0; n < 87; n++) {
      const s = IGNITION + n / 48;
      const pose = runUp(s);
      film.setTime(s);
      for (const dx of [-0.152, 0.152]) {
        const [x, y] = film.project(new Vector3(pose.x + dx, 0.672, pose.z + 2.373).project(film.camera));
        assert.ok(x > 0.39 && x < 0.96 && y > 0.29 && y < 0.83, [w, h, s, x, y].join(" "));
      }
    }
  }
});

test("the kick preserves camera continuity and the ink wake starts at the tyre", () => {
  const sample = carRig();
  for (const layout of layouts) {
    const film = lens(...layout);
    const before = sample(film, KICK - 0.0001).front.hub.clone();
    const { front, rear, wake } = sample(film, KICK + 0.0001);
    assert.ok(before.distanceTo(front.hub) < 0.003);
    assert.ok(wake[0].distanceTo(rear.contact) < 1e-8);
    assert.ok(wake.every((p) => [p.x, p.y, p.z].every(Number.isFinite)));
    assert.equal(sample(film, DROP + 2.57).wake, null);
  }
});
