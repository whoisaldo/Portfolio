// test/touch.test.mjs: what somebody on foot can put a hand to
// (src/braindance/roam/touch.js), over the city's own map and props.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import * as THREE from "three";
import { LONG, REACH, createTouch, reachOf, spotsOf } from "../src/braindance/roam/touch.js";
import { TOUCH } from "../src/braindance/roam/touch-words.js";
import { bd } from "../src/braindance/store.js";
import { WALK, createNav } from "../src/braindance/roam/nav.js";
import { unpackNav } from "../src/braindance/roam/nav-pack.js";
import { navUrl } from "../src/data/nav-asset.js";
import { HELD, heldAt } from "../src/world/held.js";

const nav = createNav(unpackNav(Uint8Array.from(gunzipSync(readFileSync(new URL(`../public${navUrl.split("?")[0]}`, import.meta.url)))).buffer));
nav.open(~0);
const u = (value) => ({ value });
const picture = () => ({ over: new THREE.Scene(), shared: { uSize: u(new THREE.Vector2(1440, 900)), uDepth: u(null), uUnproject: u(new THREE.Matrix4()), uToCar: u(new THREE.Matrix4()) } });
const can = { what: "can", x: 0, y: 0, z: 1, yaw: Math.PI, deep: 0.4 };
const bench = { what: "bench", x: 10, y: 0, z: 0, yaw: 0, deep: 0.3 };
const pose = () => ({ position: new THREE.Vector3(0, 1.65, 0), target: new THREE.Vector3(0, 1.65, 1) });

test("a thing is in reach from in front of it, looking at it, and from nowhere else", () => {
  const reach = reachOf(spotsOf([can], []));
  assert.equal(reach({ x: 0, y: 0, z: 0, yaw: 0 })?.what, "can");
  assert.equal(reach({ x: 0, y: 0, z: 0, yaw: Math.PI }), null, "with their back to it");
  assert.equal(reach({ x: 0, y: 0, z: 3.2, yaw: Math.PI }), null, "behind it");
  assert.equal(reach({ x: 0, y: 5, z: 0, yaw: 0 }), null, "a floor up");
});

test("every stall in the market that hands something over can be walked up to", () => {
  const spots = spotsOf([]);
  assert.ok(spots.length >= 14, `${spots.length}`);
  for (const s of spots) {
    let stood = false;
    for (let a = -1.2; a <= 1.2 && !stood; a += 0.2) for (let o = 0; o < 0.8 && !stood; o += 0.2) stood = nav.fits(s.fx - Math.sign(s.x) * o, s.fz + a, 0.21, s.y, WALK, 0.42, true) && Math.hypot(o, a) < REACH;
    assert.ok(stood, `${s.what} at ${s.x}, ${s.z}`);
  }
});

test("E: it is had for a few seconds and then gone, and the next can be taken", () => {
  const walker = { w: { x: 0, y: 0, z: 0, yaw: 0 } };
  const p = picture();
  const touch = createTouch({ things: () => [can, bench], feet: () => walker, picture: p });
  const run = (s) => {
    for (let i = 0; i < s * 60; i++) touch.frame(1 / 60, pose());
  };
  run(0.3);
  assert.equal(bd.touch, "can");
  touch.yes();
  assert.deepEqual([bd.touch, touch.holding], [null, "can"]);
  touch.yes();
  run(LONG.can - 0.5);
  assert.equal(touch.holding, "can");
  run(1);
  assert.equal(touch.holding, null);
  assert.ok(p.over.children.every((m) => !m.visible));
  assert.equal(bd.touch, "can", "and there is another where that came from");
  touch.dispose();
  assert.equal(p.over.children.length, 0);
});

test("a bench is sat on, and got up from by walking", () => {
  const walker = { w: { x: 10, y: 0, z: 0.9, yaw: Math.PI, pitch: 0 } };
  const touch = createTouch({ things: () => [bench], feet: () => walker, picture: picture() });
  for (let i = 0; i < 20; i++) touch.frame(1 / 60, pose());
  touch.yes();
  assert.ok(touch.sitting && walker.w.yaw === bench.yaw, "looking out from it");
  let lens;
  for (let i = 0; i < 90; i++) touch.frame(1 / 60, (lens = pose()));
  assert.ok(lens.position.y < 1.2 && Math.abs(lens.position.x - 10) < 0.05);
  touch.steer({ ahead: 0, side: 0 });
  assert.ok(touch.sitting);
  touch.steer({ ahead: 1, side: 0 });
  assert.equal(touch.sitting, false);
  touch.dispose();
});

test("the story's E comes first, then a gig's, and nothing is offered or held in a fight", () => {
  const walker = { w: { x: 0, y: 0, z: 0, yaw: 0 } };
  const touch = createTouch({ things: () => [can], feet: () => walker, picture: picture() });
  bd.use = { what: "ticket" };
  for (let i = 0; i < 30; i++) touch.frame(1 / 60, pose());
  assert.equal(bd.touch, null);
  bd.use = null;
  bd.gig = { state: "offer" };
  for (let i = 0; i < 30; i++) touch.frame(1 / 60, pose());
  assert.equal(bd.touch, null, "nor over a gig's");
  bd.gig = null;
  for (let i = 0; i < 30; i++) touch.frame(1 / 60, pose());
  touch.yes();
  const heard = new Set();
  for (let i = 0; i < 60 * 25; i++) {
    touch.frame(1 / 60, pose(), { fight: [0, 0] });
    if (bd.heard) heard.add(bd.heard);
  }
  assert.deepEqual([touch.holding, bd.touch], [null, null]);
  assert.ok(heard.size >= 3, "and people have something to say about it");
  touch.dispose();
  assert.equal(bd.heard, null);
});

test("everything has a word, a length and a drawing, and comes to the mouth twice", () => {
  for (const what of HELD) assert.ok(TOUCH.does[what] && LONG[what] >= 3, what);
  assert.ok(TOUCH.does.bench);
  let times = 0;
  let was = false;
  for (let t = 0; t <= 4; t += 0.02) {
    const is = heldAt(t, 4)[2] < 0.27;
    if (is && !was) times++;
    was = is;
  }
  assert.equal(times, 2);
});
