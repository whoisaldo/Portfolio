// test/teardown.test.mjs: the homepage's car as it is put together
// (src/three/teardown/, src/three/car/), from the model the site ships.
import { before, test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { sample } from "../src/three/teardown/panel.js";
import { takeApart } from "../src/three/teardown/pieces.js";

const drain = (steps) => {
  for (;;) {
    const step = steps.next();
    if (step.done) return step.value;
  }
};

let pieces;
before(async () => {
  globalThis.self ??= globalThis;
  globalThis.createImageBitmap ??= async () => ({ width: 1, height: 1, close() {} });
  const file = readFileSync(new URL("../public/models/ali-s4.glb", import.meta.url));
  const gltf = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parseAsync(file.buffer.slice(file.byteOffset, file.byteOffset + file.byteLength), "");
  const car = gltf.scene;
  for (const child of [...car.children]) if (!child.getObjectByName("body")) child.removeFromParent();
  pieces = drain(takeApart(car)).pieces;
});

// Three's own raycaster, ray by ray: what `sample` did before it cut the
// panel a row at a time.
function byRays(piece, from, right) {
  const COLS = 32;
  const ROWS = 20;
  const meshes = [];
  piece.node.traverse((o) => o.isMesh && meshes.push(o));
  piece.node.updateMatrixWorld(true);
  const look = from.clone().normalize();
  const up = new THREE.Vector3(1, 0, 0).cross(look).normalize();
  if (up.y < 0 || (Math.abs(up.y) < 0.2 && up.z > 0)) up.negate();
  const v = new THREE.Vector3();
  let low = Infinity;
  let high = -Infinity;
  let wide = 0;
  for (const m of meshes) {
    m.material.side = THREE.DoubleSide;
    const pos = m.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
      low = Math.min(low, v.dot(up));
      high = Math.max(high, v.dot(up));
      wide = Math.max(wide, Math.abs(v.x));
    }
  }
  const ray = new THREE.Raycaster();
  const start = new THREE.Vector3();
  const base = piece.home.clone().addScaledVector(up, -piece.home.dot(up));
  const hit = (x, h) => {
    start.copy(base).addScaledVector(up, h).setX(x).addScaledVector(look, -3);
    ray.set(start, look);
    return ray.intersectObjects(meshes, false)[0]?.point ?? null;
  };
  const points = [];
  let last = null;
  for (let r = 0; r <= ROWS; r++) {
    const h = THREE.MathUtils.lerp(low, high, 0.03 + 0.94 * (r / ROWS));
    let a = 0;
    let b = wide;
    for (let i = 0; i < 9; i++) {
      const mid = (a + b) / 2;
      if (hit(mid, h)) a = mid;
      else b = mid;
    }
    const half = a * 0.996;
    for (let c = 0; c <= COLS; c++) {
      const x = right * THREE.MathUtils.lerp(-half, half, c / COLS);
      const p = hit(x, h) ?? last ?? start.clone().addScaledVector(look, 3);
      last = p;
      points.push(...p.toArray());
    }
  }
  return points;
}

test("the panels' grids are where rays cast at the model land", () => {
  // The three in scene.js, and the way each is looked at.
  for (const [name, from, right] of [["windscreen", [0, -0.55, -1], 1], ["hood", [0, -1, -0.32], 1], ["backlight", [0, -0.8, 1], -1]]) {
    const at = new THREE.Vector3(...from);
    const now = sample(pieces[name], at, right);
    const then = byRays(pieces[name], at, right);
    assert.equal(now.length, then.length);
    let worst = 0;
    for (let i = 0; i < now.length; i++) worst = Math.max(worst, Math.abs(now[i] - then[i]));
    assert.ok(worst < 0.0005, `${name}: ${(worst * 1000).toFixed(3)} mm out`);
  }
});
