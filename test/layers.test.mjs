// test/layers.test.mjs: when the braindance's layers may be drawn by their
// lighter stand-in (src/braindance/layers.js, post.js): only while there is
// nothing on the city but its clues.
import test from "node:test";
import assert from "node:assert/strict";
import * as THREE from "three";
import { createLayers } from "../src/braindance/layers.js";

const at = new THREE.Vector3();
const settle = (layers, over) => { for (let i = 0; i < 400; i++) layers.update(1 / 30, over); };

test("each thing the layers draw needs the whole of them, until it is gone again", () => {
  const layers = createLayers();
  const { effect } = layers;
  layers.update(1 / 60);
  assert.equal(effect.idle, true);
  const during = (name, on, off) => {
    on();
    assert.equal(effect.idle, false, name);
    off();
    assert.equal(effect.idle, true, `${name}, after`);
  };
  during("heat", () => layers.setLayer("thermal", at), () => { layers.setLayer("visual", at); settle(layers); });
  during("sound, at once", () => layers.setLayer("audio", at, true), () => layers.setLayer("visual", at, true));
  during("the way back to the picture", () => { layers.setLayer("thermal", at, true); layers.setLayer("visual", at); }, () => settle(layers));
  during("the reconstruction", () => layers.setWave(at, 10, 1), () => layers.setWave(null, 0, 0));
  during("a filter", () => layers.setFilter("noir"), () => layers.setFilter("off"));
  during("held", () => layers.update(1 / 60, { paused: 1 }), () => settle(layers));
  during("rewinding", () => layers.update(1 / 60, { rewind: 1 }), () => settle(layers));
  during("overdrive", () => layers.setOverdrive(true), () => { for (let i = 0; i < 400; i++) layers.setOverdrive(false); });
});

test("the stand-in reads the same clues, and looks for them only where one is in the picture", () => {
  const layers = createLayers();
  const { effect } = layers;
  const camera = new THREE.PerspectiveCamera(50, 1.6, 0.1, 500); // looks down -z
  layers.setCamera(camera);
  for (const name of ["uDepth", "uProjInv", "uClueK"]) assert.equal(effect.light.uniforms.get(name), effect.uniforms.get(name));
  const clue = (z, k = 1) => [{ min: new THREE.Vector3(-1, -1, z - 1), max: new THREE.Vector3(1, 1, z + 1), k, hover: 0, color: new THREE.Color() }];
  const plain = (list) => {
    layers.setClues(list);
    effect.light.update();
    return effect.light.uniforms.get("uPlain").value;
  };
  assert.equal(plain([]), true);
  assert.equal(plain(clue(-20)), false);
  assert.equal(plain(clue(20)), true);
  assert.equal(plain(clue(-20, 0)), true);
});
