// src/braindance/roam/shouts.js: the sound words.
//
// In katakana cut here from straight-sided slabs, as if with a knife: DON
// and GAN for a hit, KIII and GOO for two wheels off the road, BUON and
// GOGOGO for two bikes coming up behind, FU and FUN for the last of them.
// Each stroke is a slab that narrows along its length, with a wider near-black
// one behind all of them. A word is stuck to the world where the thing
// happened, tilted, facing the lens, for six drawings: it lands too big,
// settles, shivers, and is gone. One at a time, never the one before, never
// in front of the S4, and never cut off by the edge of the picture. Drawn in
// the picture's own scene (picture.js).
import * as THREE from "three";
import { INK } from "./marks.js";
import { COVERED } from "./picture.js";

const TWOS = 1 / 12;
const LASTS = 6; // drawings: half a second
const EDGE = 0.075;

// A letter's strokes in a box a unit high, each from one end to the other
// (x, y, half its width), y up. `at` and `size` set the small ones.
const TO_ = [[0.34, 1.04, 0.13, 0.3, -0.04, 0.1], [0.36, 0.66, 0.12, 0.88, 0.36, 0.07]];
const KA = [[0.02, 0.68, 0.1, 0.9, 0.76, 0.1], [0.82, 0.8, 0.11, 0.7, 0.02, 0.09], [0.76, 0.06, 0.1, 0.48, 0.16, 0.05], [0.42, 1.04, 0.11, 0.34, 0.5, 0.1], [0.36, 0.56, 0.1, 0.02, -0.02, 0.05]];
const KO = [[0.06, 0.86, 0.11, 0.92, 0.9, 0.1], [0.84, 0.94, 0.11, 0.8, 0.02, 0.1], [0.0, 0.1, 0.11, 0.92, 0.08, 0.1]];
const MARKS = [[0.8, 1.16, 0.065, 0.9, 0.9, 0.045], [1.02, 1.22, 0.065, 1.12, 0.96, 0.045]];
const FU = [[0.04, 0.9, 0.11, 0.92, 0.94, 0.1], [0.84, 0.98, 0.12, 0.3, -0.04, 0.05]];
const LETTERS = {
  フ: { wide: 1, strokes: FU },
  ブ: { wide: 1.14, strokes: [...FU, ...MARKS] },
  ド: { wide: 1.02, strokes: [...TO_, ...MARKS.map(([a, b, c, d, e, f]) => [a - 0.2, b, c, d - 0.2, e, f])] },
  ン: { wide: 1, strokes: [[0.06, 0.92, 0.12, 0.38, 0.7, 0.08], [0.04, 0.02, 0.13, 0.6, 0.28, 0.11], [0.54, 0.22, 0.12, 0.98, 0.94, 0.05]] },
  ガ: { wide: 1.14, strokes: [...KA, ...MARKS] },
  ゴ: { wide: 1.14, strokes: [...KO, ...MARKS] },
  キ: { wide: 0.98, strokes: [[0.08, 0.68, 0.1, 0.9, 0.84, 0.08], [0.0, 0.34, 0.11, 0.98, 0.52, 0.08], [0.36, 1.08, 0.12, 0.62, -0.06, 0.08]] },
  ィ: { wide: 0.62, small: 0.66, strokes: [[0.86, 1.02, 0.12, 0.04, 0.44, 0.06], [0.52, 0.74, 0.12, 0.5, -0.04, 0.09]] },
  ッ: { wide: 0.66, small: 0.66, strokes: [[0.06, 0.9, 0.12, 0.2, 0.56, 0.06], [0.42, 0.98, 0.12, 0.54, 0.64, 0.06], [0.98, 0.96, 0.12, 0.76, 0.36, 0.11], [0.8, 0.42, 0.11, 0.26, -0.04, 0.05]] },
  ォ: { wide: 0.7, small: 0.68, strokes: [[0.0, 0.66, 0.11, 1.0, 0.74, 0.1], [0.62, 1.06, 0.12, 0.62, 0.0, 0.1], [0.64, 0.06, 0.1, 0.42, 0.12, 0.05], [0.58, 0.68, 0.1, 0.04, 0.12, 0.05]] },
};
export const WORDS = { ドン: "#fcee0a", ガン: "#ff3a2a", キキィッ: "#fcee0a", ゴォ: "#ff3a2a", ブォン: "#ff9a4a", ゴゴゴ: "#2ee6c8", フッ: "#eef4e6", フン: "#eef4e6" };
export const HITS = ["ドン", "ガン"];
export const LIFTS = ["キキィッ", "ゴォ"];
export const COMING = ["ブォン", "ゴゴゴ"];
export const LOST = ["フッ", "フン"];

/** A word as one piece, middle at the origin: all the ink, then all the
 *  colour over it (`tone` 0 and 1), in the order they are to be drawn. */
export function wordShape(word) {
  const position = [];
  const tone = [];
  const index = [];
  const quads = [];
  let x = 0;
  [...word].forEach((letter, n) => {
    const { wide, small = 1, strokes } = LETTERS[letter];
    // Bigger toward the end of the word, up and down by turns.
    const size = small * (1 + n * 0.05);
    const lift = n % 2 ? 0.06 : -0.03;
    for (const [ax, ay, aw, bx, by, bw] of strokes) quads.push([x + ax * size, ay * size + lift, aw * size, x + bx * size, by * size + lift, bw * size]);
    x += (small < 1 ? wide : wide * size) + 0.12;
  });
  const slab = ([ax, ay, aw, bx, by, bw], grow, t) => {
    const long = Math.hypot(bx - ax, by - ay);
    const ux = (bx - ax) / long;
    const uy = (by - ay) / long;
    const first = position.length / 3;
    // (Its ends cut at a slant, as a blade leaves them.)
    for (const [px, py, w, end] of [[ax, ay, aw, -1], [bx, by, bw, 1]]) {
      for (const s of [1, -1]) {
        const w2 = w + grow;
        const out = end * (grow + (s * end > 0 ? 0.05 : 0));
        position.push(px - uy * w2 * s + ux * out, py + ux * w2 * s + uy * out, 0);
        tone.push(t);
      }
    }
    index.push(first, first + 1, first + 2, first + 2, first + 1, first + 3);
  };
  for (const q of quads) slab(q, EDGE, 0);
  for (const q of quads) slab(q, 0, 1);
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("tone", new THREE.Float32BufferAttribute(tone, 1));
  g.setIndex(index);
  g.translate(-x / 2, -0.5, 0);
  return g;
}

// The six drawings: how big, how far turned, how far shaken aside.
const DRAWINGS = [[1.45, -0.09, 0], [0.92, 0.04, 0.05], [1.05, -0.02, -0.03], [1, 0.02, 0.02], [1.02, -0.02, -0.02], [0.96, 0.03, 0.02]];

// The part of the picture a word stays inside, -1 to 1 each way: clear of the
// drive's bar, of what is up along the top, and of the map and the clues'
// count on the right.
export const ROOM = { left: 0.94, right: 0.7, top: 0.72, foot: 0.68 };
const NEAREST = 2.6; // metres from the lens
const LEAST = 0.2; // the least height over the S4 that is worth a word
const fx = new THREE.Vector3();
const rx = new THREE.Vector3();
const ux = new THREE.Vector3();
const q = new THREE.Vector3();
const UP = new THREE.Vector3(0, 1, 0);

/** Moves `p` so that a word reaching `w` metres to each side of it and `h` up
 *  and down is whole in the picture `pose` (vertical `fov`, degrees) gives,
 *  and over `foot`, how low it may come (-1 to 1). Returns how high half the
 *  picture is there, metres. */
export function keepIn(p, pose, aspect, w, h, foot = -ROOM.foot) {
  fx.subVectors(pose.target, pose.position).normalize();
  rx.crossVectors(fx, UP).normalize();
  ux.crossVectors(rx, fx);
  p.sub(pose.position);
  const tan = Math.tan((pose.fov * Math.PI) / 360);
  const far = Math.max(p.dot(fx), NEAREST, (2 * w) / ((ROOM.left + ROOM.right) * tan * aspect), (2 * h) / ((ROOM.top - foot) * tan));
  const wide = tan * aspect * far;
  const x = THREE.MathUtils.clamp(p.dot(rx), w - ROOM.left * wide, ROOM.right * wide - w);
  const y = THREE.MathUtils.clamp(p.dot(ux), h + foot * tan * far, ROOM.top * tan * far - h);
  p.copy(pose.position).addScaledVector(fx, far).addScaledVector(rx, x).addScaledVector(ux, y);
  return tan * far;
}

const CABIN = [0.6, 0.6, -1.3, 1.42]; // half its width, its front and back, its roof
/** The S4's cabin in that picture: its left, right and top, -1 to 1. Null if
 *  the lens is not looking at it. */
export function cabinIn(pose, aspect, car) {
  const s = Math.sin(car.heading);
  const c = Math.cos(car.heading);
  const tan = Math.tan((pose.fov * Math.PI) / 360);
  fx.subVectors(pose.target, pose.position).normalize();
  rx.crossVectors(fx, UP).normalize();
  ux.crossVectors(rx, fx);
  const box = { left: Infinity, right: -Infinity, top: -Infinity };
  for (const across of [-CABIN[0], CABIN[0]]) for (const along of [CABIN[1], CABIN[2]]) {
    q.set(car.x + c * across + s * along, car.y + CABIN[3], car.z - s * across + c * along).sub(pose.position);
    const far = q.dot(fx) * tan;
    if (far < 0.3) return null;
    const x = q.dot(rx) / far / aspect;
    box.left = Math.min(box.left, x);
    box.right = Math.max(box.right, x);
    box.top = Math.max(box.top, q.dot(ux) / far);
  }
  return box;
}

export function createShouts(picture) {
  const fills = Object.fromEntries(Object.entries(WORDS).map(([word, colour]) => [word, new THREE.Color(colour)]));
  const fill = { value: fills.ドン };
  const material = new THREE.ShaderMaterial({
    name: "sound_words",
    side: THREE.DoubleSide,
    blending: THREE.NoBlending,
    depthTest: false,
    depthWrite: false,
    uniforms: { ...picture.shared, uInk: { value: new THREE.Color(INK) }, uFill: fill },
    vertexShader: /* glsl */ `
      attribute float tone;
      varying float vTone;
      varying float vZ;
      void main() {
        vTone = tone;
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        vZ = -mv.z;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      ${COVERED}
      uniform vec3 uInk;
      uniform vec3 uFill;
      varying float vTone;
      varying float vZ;
      void main() {
        // (What it was struck off does not hide it: only the S4 and what is
        // well in front of it.)
        if (onS4() || covered(vZ - 2.5)) discard;
        gl_FragColor = vec4(vTone > 0.5 ? uFill : uInk, 1.0);
      }`,
  });
  const words = Object.fromEntries(Object.keys(WORDS).map((word) => {
    const mesh = new THREE.Mesh(wordShape(word), material);
    mesh.geometry.computeBoundingBox();
    mesh.name = `shout_${word}`;
    mesh.frustumCulled = false;
    mesh.visible = false;
    picture.over.add(mesh);
    return [word, mesh];
  }));
  const at = new THREE.Vector3();
  const aside = new THREE.Vector3();
  let now = null;
  let last = "";
  let clock = 0;
  let lean = 1;
  let size = 1;
  let raised = false; // over the S4's roof, once it would have been behind it
  return {
    get shown() {
      return now !== null;
    },
    /** The word up or last up. */
    get word() {
      return last;
    },
    /** One of `from` (HITS, LIFTS, COMING or LOST) at (x, y, z), leaning `side` (1 left,
     *  -1 right), unless one is up. */
    say(from, x, y, z, { side = 1, big = 1 } = {}) {
      if (now) return false;
      const fresh = from.filter((word) => word !== last);
      last = fresh[Math.floor(Math.random() * fresh.length)];
      now = words[last];
      fill.value = fills[last];
      at.set(x, y, z);
      clock = 0;
      lean = side;
      size = big;
      raised = false;
      return true;
    },
    /** One frame, facing `pose`'s camera, in a picture `aspect` wide to its
     *  height. It stays where it was said, or as near as is in the picture
     *  and not behind `car`, the S4; only its drawing changes, on twos. */
    frame(dt, pose, aspect = 1.6, car = null) {
      if (!now) return;
      clock += dt;
      const n = Math.floor(clock / TWOS + 1e-6);
      if (n >= LASTS) {
        now.visible = false;
        now = null;
        return;
      }
      const [scale, turn, shake] = DRAWINGS[n];
      aside.subVectors(pose.target, pose.position).setY(0).normalize();
      now.position.set(at.x - aside.z * shake, at.y + shake, at.z + aside.x * shake);
      // (The same size in the picture from four metres as from nine.)
      const far = Math.min(1.25, Math.max(0.55, now.position.distanceTo(pose.position) / 8));
      let s = 1.05 * far * size;
      // (Kept in by its settled size: it is not pushed about as it shivers.)
      const { min, max } = now.geometry.boundingBox;
      const w = Math.max(-min.x, max.x) + max.y * 0.25;
      const h = Math.max(-min.y, max.y) + max.x * 0.25;
      const half = keepIn(now.position, pose, aspect, w * s, h * s);
      const cabin = car && cabinIn(pose, aspect, car);
      if (cabin && cabin.top < ROOM.top - LEAST) {
        q.subVectors(now.position, pose.position);
        const x = q.dot(rx) / half / aspect;
        const out = (w * s) / half / aspect;
        raised ||= x + out > cabin.left && x - out < cabin.right && (q.dot(ux) - h * s) / half < cabin.top;
        if (raised) {
          // As big as there is room for up there.
          s *= Math.min(1, ((ROOM.top - cabin.top) * half) / (2 * h * s));
          keepIn(now.position, pose, aspect, w * s, h * s, cabin.top);
        }
      }
      // (Flat to the picture, as lettering is: turned to the lens it would be
      // drawn out toward the edges of a wide shot.)
      now.lookAt(aside.subVectors(pose.position, pose.target).add(now.position));
      now.rotateZ(turn + lean * 0.16);
      now.scale.setScalar(s * scale);
      now.updateMatrixWorld();
      now.visible = true;
    },
    clear() {
      if (now) now.visible = false;
      now = null;
    },
    dispose() {
      material.dispose();
      for (const mesh of Object.values(words)) {
        mesh.removeFromParent();
        mesh.geometry.dispose();
      }
    },
  };
}
