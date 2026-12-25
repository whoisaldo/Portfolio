// src/world/held.js: what somebody on foot has in their hand: a can, a cup, a
// skewer or a bowl, and the hand round it, near the eye. Drawn as the fists
// are (brawlers.js), in free roam's own scene over the city.
import * as THREE from "three";
import { HANDS, K, PART, handOn, painted, sheet } from "./brawlers.js";

const ITEM = PART.head; // (the joint the thing itself hangs on)
// Metres, y up through the middle of it, the grip at nothing.
const THINGS = {
  can: {
    colours: { HEAD: ["#19e6ff", "#1478a8"], MARK: ["#f4f6ff", "#9fb0cb"], BOOT: ["#c4ccda", "#6c7690"] },
    draw(m) {
      m.piece([[0, -0.062, 0, 0.028], [0, -0.054, 0, 0.034], [0, 0.05, 0, 0.034], [0, 0.062, 0, 0.027]], K.HEAD, ITEM, 12);
      m.piece([[0, -0.018, 0, 0.0348], [0, 0.026, 0, 0.0348]], K.MARK, ITEM, 12);
      m.piece([[0, 0.06, 0, 0.0275], [0, 0.066, 0, 0.026]], K.BOOT, ITEM, 12);
    },
  },
  coffee: {
    colours: { HEAD: ["#f4ead2", "#a8917c"], MARK: ["#e0452f", "#7c2030"], BOOT: ["#2a2c44", "#15162a"] },
    draw(m) {
      m.piece([[0, -0.075, 0, 0.028], [0, 0.055, 0, 0.041]], K.HEAD, ITEM, 12);
      m.piece([[0, -0.03, 0, 0.0335], [0, 0.025, 0, 0.0395]], K.MARK, ITEM, 12);
      m.piece([[0, 0.054, 0, 0.044], [0, 0.066, 0, 0.044], [0, 0.074, 0, 0.034]], K.BOOT, ITEM, 12);
    },
  },
  skewer: {
    colours: { HEAD: ["#c8662a", "#6e2c22"], MARK: ["#7dbb4a", "#3a6436"], BOOT: ["#e8cf9a", "#9a7a58"] },
    draw(m) {
      m.piece([[0, -0.09, 0, 0.0035], [0, 0.17, 0, 0.0025]], K.BOOT, ITEM, 5);
      for (const [y, k] of [[0.03, K.HEAD], [0.068, K.MARK], [0.1, K.HEAD], [0.138, K.HEAD]]) m.piece([[0, y - 0.017, 0, 0.018, 0.016], [0.002, y, 0, 0.024, 0.021], [0, y + 0.017, 0, 0.017, 0.016]], k, ITEM, 6);
    },
  },
  slice: {
    colours: { HEAD: ["#ffc64a", "#c97a2c"], MARK: ["#e0322a", "#8a1c26"], BOOT: ["#d88a4a", "#8a4c30"], LEGS: ["#5fae3a", "#2f5c30"] },
    draw(m) {
      // Its crust in the hand, its point up.
      m.piece([[0, -0.028, 0, 0.058, 0.014], [0, -0.006, 0, 0.06, 0.016]], K.BOOT, ITEM, 8);
      m.piece([[0, -0.01, 0, 0.056, 0.008], [0, 0.07, 0, 0.034, 0.007], [0, 0.15, -0.006, 0.003, 0.004]], K.HEAD, ITEM, 4, 0);
      for (const [x, y, k] of [[-0.02, 0.02, K.MARK], [0.022, 0.038, K.MARK], [-0.004, 0.082, K.MARK], [0.004, 0.006, K.LEGS]]) m.piece([[x, y - 0.01, 0, 0.008, 0.012], [x, y, 0, 0.013, 0.013], [x, y + 0.01, 0, 0.008, 0.012]], k, ITEM, 7);
    },
  },
  capsule: {
    colours: { HEAD: ["#ff3f8e", "#8c2258"], MARK: ["#dfeaf4", "#8fa3bd"], BOOT: ["#fcee0a", "#b08a1a"] },
    draw(m) {
      m.piece([[0, -0.036, 0, 0.012], [0, -0.026, 0, 0.029], [0, 0, 0, 0.038]], K.HEAD, ITEM, 12);
      m.piece([[0, -0.003, 0, 0.0395], [0, 0.004, 0, 0.0395]], K.BOOT, ITEM, 12);
      m.piece([[0, 0.002, 0, 0.038], [0, 0.028, 0, 0.029], [0, 0.037, 0, 0.012]], K.MARK, ITEM, 12);
    },
  },
  bowl: {
    colours: { HEAD: ["#e0262f", "#7a1428"], MARK: ["#ffe2a0", "#c99a52"], BOOT: ["#20213a", "#0e0f20"], LEGS: ["#7dbb4a", "#3a6436"] },
    draw(m) {
      m.piece([[0, -0.045, 0, 0.034], [0, -0.034, 0, 0.034], [0, -0.006, 0, 0.066], [0, 0.03, 0, 0.082]], K.HEAD, ITEM, 14);
      m.piece([[0, 0.024, 0, 0.077], [0, 0.031, 0, 0.077]], K.BOOT, ITEM, 14);
      for (const [x, z, r] of [[-0.02, 0.01, 0.04], [0.026, -0.016, 0.034], [0.012, 0.034, 0.028]]) m.piece([[x, 0.026, z, r, r * 0.8], [x, 0.04, z, r * 0.6, r * 0.5]], K.MARK, ITEM, 8);
      m.piece([[-0.03, 0.034, -0.03, 0.014], [-0.03, 0.043, -0.03, 0.01]], K.LEGS, ITEM, 6);
      for (const x of [0.03, 0.043]) m.piece([[x, 0.03, 0.0, 0.0035], [x + 0.045, 0.15, -0.05, 0.004]], K.BOOT, ITEM, 4);
    },
  },
};
export const HELD = Object.keys(THINGS);

// Where the thing is before the eye (to the left, up, ahead) and how far it is
// tipped toward the mouth, at each part of having it.
const AWAY = [-0.24, -0.62, 0.36, 0];
const READY = [-0.12, -0.2, 0.42, 0];
const MOUTH = [-0.015, -0.135, 0.25, 0.95];
/** Of `long` seconds, `t` of them gone: up, twice to the mouth, and away. */
export function heldAt(t, long, flat = false, look = false) {
  // (A thing that is not eaten is turned over before the eye, and kept.)
  if (look) {
    const u = Math.min(1, Math.max(0, t / long));
    const k = u < 0.15 ? u / 0.15 : u > 0.85 ? (1 - u) / 0.15 : 1;
    const e = k * k * (3 - 2 * k);
    return [...AWAY.slice(0, 3).map((v, n) => v + ([-0.07, -0.12, 0.36][n] - v) * e), 1.1 * Math.sin(u * 9)];
  }
  const marks = [[0, AWAY], [0.13, READY], [0.3, READY], [0.4, MOUTH], [0.52, MOUTH], [0.6, READY], [0.67, READY], [0.75, MOUTH], [0.86, MOUTH], [1, AWAY]];
  const u = Math.min(1, Math.max(0, t / long));
  let i = 0;
  while (i < marks.length - 2 && marks[i + 1][0] <= u) i++;
  const [[a, from], [b, to]] = [marks[i], marks[i + 1]];
  const k = (u - a) / (b - a);
  const e = k * k * (3 - 2 * k);
  const at = from.map((v, n) => v + (to[n] - v) * e);
  // (A bowl is not tipped over.)
  if (flat) at[3] *= 0.3;
  return at;
}

export function createHeld(picture) {
  const all = Object.fromEntries(HELD.map((what) => {
    const m = sheet();
    handOn(m, -1, PART.foreR);
    THINGS[what].draw(m);
    const drawn = painted(m.done(), { ...HANDS, ...THINGS[what].colours }, picture, { near: true, order: 6, ink: 2.8 });
    picture.over.add(...drawn.meshes);
    drawn.show(false);
    return [what, drawn];
  }));
  let now = null;
  const eye = new THREE.Matrix4();
  const flip = new THREE.Matrix4().makeRotationY(Math.PI);
  const up = new THREE.Vector3(0, 1, 0);
  const [along, across, over] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    show(what) {
      if (now === what) return;
      if (now) all[now].show(false);
      now = what && all[what] ? what : null;
      if (now) all[now].show(true);
    },
    frame(t, long, lens) {
      if (!now) return;
      const [x, y, z, tip] = heldAt(t, long, now === "bowl", now === "capsule");
      const { parts } = all[now];
      parts[ITEM].makeRotationX(-tip).setPosition(x, y, z);
      // The hand round it from its right side, or under a bowl.
      const low = now === "bowl" ? 0.06 : 0;
      const [hx, hy, hz] = [x - (low ? 0.055 : 0.05), y - low + 0.01, z - 0.02];
      along.set(hx + 0.42, hy + 0.55, hz - 0.12).normalize();
      over.set(low ? -0.2 : -1, low ? -1 : 0.25, -0.35);
      over.addScaledVector(along, -over.dot(along)).normalize();
      across.crossVectors(along, over);
      parts[PART.foreR].makeBasis(across, along, over).setPosition(hx, hy, hz);
      eye.lookAt(lens.position, lens.target, up).setPosition(lens.position).multiply(flip);
      all[now].place(eye);
    },
    dispose() {
      for (const drawn of Object.values(all)) drawn.dispose();
    },
  };
}
