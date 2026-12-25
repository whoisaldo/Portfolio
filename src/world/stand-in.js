// src/world/stand-in.js: what a piece that is built later has until it is.
//
// The graphics card sets a material up when it first draws with it, for the
// numbers a corner of it carries: a tenth of a second for a building, half of
// one for a whole street's worth, and a player's first drive past it stood
// still for that. Behind the title every material is drawn once
// (world-scene.js firstDraws); but a piece built a step at a time has nothing
// to draw then. So it starts with one triangle of no size that carries the same
// numbers.
import * as THREE from "three";

/** For what sheet() of trauma.js makes: buildings. */
export const FACES = { position: 3, normal: 3, aKind: 1, aAt: 2, aInk: 1 };
/** And of heroes-model.js: people. */
export const BODIES = { position: 3, normal: 3, aKind: 1, aPart: 1, aFold: 2 };

export function standIn(sizes) {
  const g = new THREE.BufferGeometry();
  for (const [name, size] of Object.entries(sizes)) g.setAttribute(name, new THREE.Float32BufferAttribute(new Float32Array(size * 3), size));
  g.setIndex([0, 1, 2]);
  return g;
}

/** The real one in its place, on every mesh that has it. */
export function arrived(geometry, ...meshes) {
  for (const mesh of meshes) {
    if (mesh.geometry !== geometry) mesh.geometry.dispose();
    mesh.geometry = geometry;
  }
}
