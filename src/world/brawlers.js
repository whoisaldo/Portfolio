// src/world/brawlers.js: whoever is fought on foot, and the player's own fists.
//
// Four of Roadworks, the crew whose two riders come after the S4 (bikers.js):
// they wear what they have pulled up off the street. Cone has a traffic cone
// for a hood, Barrel a striped drum for a vest, Lamp a road lamp on his
// shoulders and a long coat, Plate a square of steel with a slot in it. No
// faces, and an outline each that is nobody else's.
//
// Metres, y up from the road, facing +z, the left hand at +x. Tapered pieces,
// flat-sided: one colour in the light and one out of it, a hard edge between,
// and a dark shell a line's width larger round every one. Every piece belongs
// to a joint, and a pose is an angle for each (POSES, poseOf).
//
// They are drawn in free roam's own scene over the city (picture.js), which
// has its colours as they are given and tests itself against the city's depth.
import * as THREE from "three";
import { COVERED } from "../braindance/roam/picture.js";
import { TONED, tone } from "../braindance/roam/tones.js";
import { SLOWED, STRIDE } from "../braindance/roam/brawl-rules.js";

const INK = "#0b0d24";
/** Joint: where it turns, and what it hangs from. */
export const JOINTS = {
  hips: [[0, 0.96, 0], null],
  chest: [[0, 1.04, 0], "hips"],
  head: [[0, 1.5, 0.01], "chest"],
  armL: [[0.21, 1.43, 0], "chest"],
  foreL: [[0.24, 1.14, 0], "armL"],
  armR: [[-0.21, 1.43, 0], "chest"],
  foreR: [[-0.24, 1.14, 0], "armR"],
  legL: [[0.1, 0.94, 0], "hips"],
  shinL: [[0.115, 0.5, 0.01], "legL"],
  legR: [[-0.1, 0.94, 0], "hips"],
  shinR: [[-0.115, 0.5, 0.01], "legR"],
};
const NAMES = Object.keys(JOINTS);
export const PART = Object.fromEntries(NAMES.map((n, i) => [n, i]));
const KINDS = ["COAT", "TRIM", "LEGS", "BOOT", "GLOVE", "HEAD", "MARK", "DARK", "HAIR", "CLOTH"];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

// In the light, and out of it.
const CREW = [
  { name: "Cone", tall: 1, wide: 1, COAT: ["#4d5a86", "#262c50"], TRIM: ["#eef4e6", "#8f9fb4"], LEGS: ["#33384f", "#191b30"], BOOT: ["#8a5a34", "#46291f"], GLOVE: ["#f0c23a", "#a8702a"], HEAD: ["#ff7a2c", "#b03c30"], MARK: ["#eef4e6", "#9fb0bb"] },
  { name: "Barrel", tall: 0.94, wide: 1.34, COAT: ["#ff7a2c", "#b03c30"], TRIM: ["#eef4e6", "#9fb0bb"], LEGS: ["#3b5a4c", "#1c3030"], BOOT: ["#2a2c44", "#15162a"], GLOVE: ["#8d95a6", "#434a60"], HEAD: ["#2f66d8", "#1b357f"], MARK: ["#eef4e6", "#9fb0bb"] },
  { name: "Lamp", tall: 1.07, wide: 0.9, COAT: ["#1f8a8c", "#12435a"], TRIM: ["#f6d532", "#bf8a2c"], LEGS: ["#2a2c44", "#15162a"], BOOT: ["#5b6076", "#2a2c44"], GLOVE: ["#e8dcc4", "#94878e"], HEAD: ["#20213a", "#0e0f20"], MARK: ["#ffc94a", "#ffa52e"] },
  { name: "Plate", tall: 1.01, wide: 1.08, COAT: ["#f2cf3a", "#a8702a"], TRIM: ["#2a2c44", "#15162a"], LEGS: ["#5a4668", "#2c2140"], BOOT: ["#33384f", "#191b30"], GLOVE: ["#c8503c", "#6e2430"], HEAD: ["#9aa3b4", "#4c546c"], MARK: ["#20213a", "#0e0f20"] },
];
const DARK = ["#20213a", "#0e0f20"];

export function sheet() {
  const position = [];
  const normal = [];
  const out = [];
  const part = [];
  const kind = [];
  const n = new THREE.Vector3();
  const u = new THREE.Vector3();
  const v = new THREE.Vector3();
  return {
    /** A piece from ring to ring: each [x, y, z, across, deep]; `sides` round. */
    piece(rings, k, p, sides = 6, turn = 0.5) {
      const pts = rings.map(([x, y, z, a, b = a]) => Array.from({ length: sides }, (_, i) => {
        const t = ((i + turn) / sides) * Math.PI * 2;
        return { at: [x + Math.cos(t) * a, y, z + Math.sin(t) * b], away: [Math.cos(t), 0, Math.sin(t)] };
      }));
      const mid = rings.reduce((s, r) => s.map((c, i) => c + r[i] / rings.length), [0, 0, 0]);
      const face = (...c) => {
        u.fromArray(c[1].at).sub(v.fromArray(c[0].at));
        n.fromArray(c[2].at).sub(v).cross(u).negate();
        if (n.lengthSq() < 1e-12) return;
        n.normalize();
        const m = c.reduce((s, q) => s.map((w, i) => w + q.at[i] / c.length), [0, 0, 0]);
        const flip = n.x * (m[0] - mid[0]) + n.y * (m[1] - mid[1]) + n.z * (m[2] - mid[2]) < 0;
        if (flip) n.negate();
        for (let i = 1; i + 1 < c.length; i++) {
          for (const q of flip ? [c[0], c[i + 1], c[i]] : [c[0], c[i], c[i + 1]]) {
            position.push(...q.at);
            normal.push(n.x, n.y, n.z);
            out.push(...q.away);
            part.push(p);
            kind.push(k);
          }
        }
      };
      for (let r = 0; r + 1 < pts.length; r++) {
        for (let i = 0; i < sides; i++) {
          const j = (i + 1) % sides;
          face(pts[r][i], pts[r][j], pts[r + 1][j], pts[r + 1][i]);
        }
      }
      const lid = (ring, up) => face(...ring.map((q) => ({ at: q.at, away: [q.away[0] * 0.7, up, q.away[2] * 0.7] })));
      lid(pts[0], rings[0][1] > rings.at(-1)[1] ? 0.7 : -0.7);
      lid(pts.at(-1), rings[0][1] > rings.at(-1)[1] ? -0.7 : 0.7);
    },
    done() {
      const g = new THREE.BufferGeometry();
      for (const [name, list, size] of [["position", position, 3], ["normal", normal, 3], ["aOut", out, 3], ["aPart", part, 1], ["aKind", kind, 1]]) g.setAttribute(name, new THREE.Float32BufferAttribute(list, size));
      return g;
    },
  };
}

function fighterModel(who) {
  const m = sheet();
  const { wide: w } = CREW[who];
  const long = who === 2;
  // Hips, chest, and what is worn over it.
  m.piece([[0, 0.86, 0, 0.15 * w, 0.12], [0, 1.02, 0, 0.16 * w, 0.125]], K.LEGS, PART.hips);
  m.piece([[0, 1.0, 0, 0.165 * w, 0.13 * w], [0, 1.26, 0.01, 0.2 * w, 0.15 * w], [0, 1.44, 0, 0.215 * w, 0.13], [0, 1.52, 0, 0.09, 0.08]], K.COAT, PART.chest, 8);
  if (who === 1) for (const y of [1.08, 1.27]) m.piece([[0, y, 0.005, 0.2 * w, 0.17 * w], [0, y + 0.085, 0.008, 0.212 * w, 0.18 * w]], K.TRIM, PART.chest, 10);
  else m.piece([[0, 1.16, 0.005, 0.196 * w, 0.152 * w], [0, 1.215, 0.007, 0.202 * w, 0.157 * w]], K.TRIM, PART.chest, 8);
  if (long) m.piece([[0, 0.5, -0.03, 0.25, 0.19], [0, 1.03, 0, 0.17, 0.14]], K.COAT, PART.hips, 8);
  // Heads.
  if (who === 0) {
    m.piece([[0, 1.5, 0.01, 0.15, 0.15], [0, 1.545, 0.01, 0.15, 0.15]], K.HEAD, PART.head, 4);
    m.piece([[0, 1.545, 0.01, 0.125, 0.13], [0, 1.68, 0, 0.09, 0.095]], K.HEAD, PART.head, 10);
    m.piece([[0, 1.68, 0, 0.092, 0.097], [0, 1.77, -0.012, 0.067, 0.07]], K.MARK, PART.head, 10);
    m.piece([[0, 1.77, -0.012, 0.066, 0.069], [0, 1.96, -0.05, 0.022, 0.022]], K.HEAD, PART.head, 10);
    m.piece([[0, 1.585, 0.09, 0.075, 0.05], [0, 1.635, 0.085, 0.07, 0.045]], K.DARK, PART.head, 6);
  } else if (who === 1) {
    m.piece([[0, 1.5, 0.01, 0.08, 0.08], [0, 1.6, 0.012, 0.13, 0.135], [0, 1.7, 0, 0.125, 0.13], [0, 1.77, -0.01, 0.06, 0.065]], K.HEAD, PART.head, 10);
    m.piece([[0, 1.6, 0.075, 0.1, 0.08], [0, 1.655, 0.07, 0.098, 0.078]], K.DARK, PART.head, 8);
    m.piece([[0, 1.68, 0.05, 0.12, 0.12], [0, 1.7, 0.06, 0.12, 0.14]], K.MARK, PART.head, 10);
  } else if (who === 2) {
    m.piece([[0, 1.48, 0, 0.05], [0, 1.56, 0, 0.05]], K.DARK, PART.head);
    m.piece([[0, 1.55, 0.01, 0.17, 0.15], [0, 1.585, 0.01, 0.17, 0.15]], K.HEAD, PART.head, 4);
    m.piece([[0, 1.585, 0.01, 0.145, 0.125], [0, 1.77, 0.01, 0.145, 0.125]], K.MARK, PART.head, 4);
    m.piece([[0, 1.77, 0.01, 0.17, 0.15], [0, 1.81, 0.01, 0.12, 0.1]], K.HEAD, PART.head, 4);
  } else {
    m.piece([[0, 1.5, -0.01, 0.08, 0.085], [0, 1.6, -0.01, 0.105, 0.11], [0, 1.72, -0.02, 0.09, 0.1]], K.DARK, PART.head, 8);
    m.piece([[0, 1.5, 0.095, 0.135, 0.035], [0, 1.77, 0.075, 0.15, 0.035]], K.HEAD, PART.head, 4);
    m.piece([[0, 1.635, 0.112, 0.1, 0.03], [0, 1.67, 0.11, 0.1, 0.03]], K.MARK, PART.head, 4);
  }
  for (const [s, arm, fore, leg, shin] of [[1, PART.armL, PART.foreL, PART.legL, PART.shinL], [-1, PART.armR, PART.foreR, PART.legR, PART.shinR]]) {
    const x = s * (0.21 + 0.05 * (w - 1));
    m.piece([[x * 0.95, 1.475, 0, 0.075 * w, 0.075], [x + s * 0.02, 1.4, 0, 0.08 * w, 0.078], [x + s * 0.03, 1.12, 0, 0.055 * w, 0.056]], K.COAT, arm);
    m.piece([[x + s * 0.03, 1.16, 0, 0.056 * w, 0.057], [x + s * 0.03, 0.93, 0, 0.05 * w, 0.05]], K.COAT, fore);
    m.piece([[x + s * 0.03, 0.95, 0, 0.06 * w, 0.058], [x + s * 0.03, 0.91, 0, 0.06 * w, 0.058]], K.TRIM, fore);
    m.piece([[x + s * 0.03, 0.915, 0.005, 0.062, 0.066], [x + s * 0.03, 0.79, 0.01, 0.056, 0.064]], K.GLOVE, fore);
    m.piece([[s * 0.1, 0.96, 0, 0.09 * w, 0.095], [s * 0.115, 0.48, 0.01, 0.062, 0.066]], K.LEGS, leg);
    m.piece([[s * 0.115, 0.52, 0.01, 0.063, 0.067], [s * 0.12, 0.16, -0.005, 0.05, 0.054]], K.LEGS, shin);
    m.piece([[s * 0.12, 0.2, -0.005, 0.064, 0.066], [s * 0.12, 0.06, 0.03, 0.066, 0.1], [s * 0.12, 0, 0.045, 0.068, 0.125]], K.BOOT, shin);
  }
  return m.done();
}

// ---- how they stand --------------------------------------------------------
// An angle a joint, [x, y, z] radians. An arm or a thigh comes forward with x
// below nothing, and a knee bends with it above.
const GUARDS = { chest: [0.14, -0.4, 0], head: [0.02, 0.36, 0], armL: [-1.0, 0, 0.12], foreL: [-1.55, 0.2, 0], armR: [-0.62, 0, -0.22], foreR: [-2.0, -0.2, 0], legL: [-0.42, 0, 0.06], shinL: [0.42, 0, 0], legR: [0.22, 0, -0.08], shinR: [0.32, 0, 0] };
export const POSES = {
  guard: GUARDS,
  wind: { ...GUARDS, chest: [-0.06, -0.95, 0], head: [0.05, 0.85, 0], armR: [0.75, 0, -0.75], foreR: [-1.75, 0, 0], armL: [-1.15, 0, 0.3], legR: [0.42, 0, -0.1], shinR: [0.5, 0, 0] },
  // (His knuckles where the eye of whoever he hits is.)
  swing: { ...GUARDS, chest: [0.32, 0.6, 0], head: [-0.05, -0.45, 0], armR: [-2.05, 0.3, -0.2], foreR: [-0.08, 0, 0], armL: [-0.5, 0, 0.35], legL: [-0.75, 0, 0.05], shinL: [0.7, 0, 0], legR: [0.55, 0, 0], shinR: [0.15, 0, 0] },
  // (And the same for one who stands too near for a straight arm.)
  hook: { chest: [0.2, 0.6, 0], armR: [-0.8, 0.6, -1.2], foreR: [-1.9, 0, 0] },
  stagger: { chest: [-0.42, 0.35, 0.12], head: [-0.5, 0.3, 0.1], armL: [-0.55, 0, 0.9], foreL: [-0.6, 0, 0], armR: [-0.35, 0, -0.95], foreR: [-0.7, 0, 0], legL: [-0.55, 0, 0.1], shinL: [0.35, 0, 0], legR: [0.35, 0, -0.1], shinR: [0.6, 0, 0] },
  stunned: { chest: [0.42, 0, 0], head: [0.45, 0, 0.25], armL: [-0.25, 0, 0.12], foreL: [-0.25, 0, 0], armR: [-0.3, 0, -0.12], foreR: [-0.2, 0, 0], legL: [-0.35, 0, 0.1], shinL: [0.65, 0, 0], legR: [-0.1, 0, -0.1], shinR: [0.5, 0, 0] },
  down: { chest: [0.06, 0.25, 0.1], head: [0.25, 0.7, 0], armL: [-0.35, 0, 1.45], foreL: [-0.5, 0, 0], armR: [-2.4, 0, -0.7], foreR: [-0.7, 0, 0], legL: [-0.75, 0, 0.2], shinL: [1.25, 0, 0], legR: [-0.06, 0, -0.22], shinR: [0.12, 0, 0] },
};

/** How far a leg is ahead, -1..1, at a part of two steps: back at one pace, as
 *  the ground goes, and so his feet do not slide; and forward. */
const swung = (t) => 1 - Math.abs(((t % 1) + 1) % 1 - 0.5) * 4;
/** How a fighter (brawl-rules.js) stands now: his angles, how far he has gone
 *  over on his back (0..1), and how low he is. */
export function poseOf(f, clock = 0) {
  if (f.state === "down") return { turns: POSES.down, over: Math.min(1, f.t / 0.42) ** 1.6, sink: 0 };
  if (f.state === "rise") return { turns: f.t < 0.3 ? POSES.stunned : POSES.guard, over: 0.8 * (1 - Math.min(1, f.t / 0.5)) ** 1.4, sink: 0.07 };
  const turns = Object.fromEntries(Object.entries(POSES[f.state] ?? POSES.guard).map(([k, v]) => [k, [...v]]));
  if (f.state === "swing") {
    // (Drawn back again once it has been.)
    if (f.t > 0.4) return { turns: POSES.guard, over: 0, sink: 0.045 };
    for (const [k, to] of Object.entries(POSES.hook)) turns[k] = turns[k].map((v, i) => v + (to[i] - v) * (f.near ?? 0));
  } else if (f.state === "stunned") {
    turns.chest[2] += 0.16 * Math.sin(clock * 5);
    turns.head[2] += 0.3 * Math.sin(clock * 5 + 0.9);
  } else if (f.moving > 0) {
    // (A leg is 0.94 m: this far over is a quarter of the ground two steps
    // cover. The way he goes, which need not be the way he faces.)
    const a = (f.moving > 1.5 ? STRIDE.walk : STRIDE.shuffle) / 4 / 0.94;
    const [ahead, aside] = [Math.cos(f.toward) * a, Math.sin(f.toward) * a];
    for (const [leg, shin, t] of [["legL", "shinL", f.step], ["legR", "shinR", f.step + 0.5]]) {
      const u = swung(t);
      turns[leg][0] -= ahead * u;
      turns[leg][2] += aside * u;
      // (The one on its way forward is off the ground.)
      if (((t % 1) + 1) % 1 < 0.5) turns[shin][0] += 0.5 * (1 - u * u);
    }
  } else if (!POSES[f.state] || f.state === "guard") turns.chest[0] += 0.03 * Math.sin(clock * (3.4 + 0.5 * f.n) + f.n * 1.7);
  if (f.state === "stagger" && f.side < 0) for (const k of ["chest", "head"]) [turns[k][1], turns[k][2]] = [-turns[k][1], -turns[k][2]];
  return { turns, over: 0, sink: f.state === "stunned" ? 0.07 : 0.045 };
}

// ---- drawing them ------------------------------------------------------------
const VERT = /* glsl */ `
  attribute vec3 aOut;
  attribute float aPart;
  attribute float aKind;
  uniform mat4 uParts[${NAMES.length}];
  uniform vec2 uSize;
  uniform float uInk;
  varying vec3 vN;
  varying float vKind;
  varying float vZ;
  void main() {
    mat4 m = modelMatrix * uParts[int(aPart + 0.5)];
    vec4 view = viewMatrix * m * vec4(position, 1.0);
    vN = mat3(m) * normal;
    vKind = aKind;
    vZ = -view.z;
    gl_Position = projectionMatrix * view;
    if (uInk > 0.0) {
      vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * normalize(aOut + normal * 0.6);
      vec2 way = n.xy * uSize;
      gl_Position.xy += way / max(length(way), 1e-4) * uInk * uSize.y / 900.0 * 2.0 / uSize * gl_Position.w;
    }
  }`;
const FRAG = /* glsl */ `
  ${COVERED}
  ${TONED}
  uniform float uAll;
  uniform vec3 uLit[${KINDS.length}];
  uniform vec3 uShade[${KINDS.length}];
  uniform vec3 uLine;
  uniform float uInk;
  uniform float uNear;
  uniform float uHit; // 1 all lit, 2 white, 3 ink
  uniform vec3 uAir[2]; // what the light round them does to a colour in it, and out of it
  uniform vec3 uUnder; // and what comes up off the floor
  varying vec3 vN;
  varying float vKind;
  varying float vZ;
  void main() {
    if (uNear < 0.5 && covered(vZ)) discard;
    vec3 col = uLine;
    if (uInk <= 0.0) {
      int k = int(vKind + 0.5);
      float lit = step(0.05, dot(normalize(vN), normalize(vec3(-0.45, 0.75, 0.4))));
      lit = max(lit, step(0.5, uHit));
      col = mix(uShade[k], uLit[k], lit);
      if (k != ${K.MARK}) col = max(col * mix(uAir[1], uAir[0], lit), uUnder * step(0.42, dot(normalize(vN), normalize(vec3(0.5, -0.75, 0.3)))));
      if (uHit > 2.5) col = uLine;
      else if (uHit > 1.5) col = vec3(1.0);
    } else if (uHit > 2.5) col = vec3(1.0);
    // The Sandevistan's green has them as it has the street, a value up and
    // nearer blue, so that they stand clear of it. The hands before the eye
    // keep their own.
    if (uReach > 0.0 && uHit < 1.5 && (uNear < 0.5 || uAll > 0.5) && within(gl_FragCoord.xy / uSize, uSize) > 0.0) {
      vec3 to = uInk > 0.0 ? uGreens[0] : toned(uAll > 0.5 ? 1.0 : bright(col) * 0.8 + 0.24);
      if (uAll < 0.5) to.b = max(to.b, to.g * 0.78);
      col = mix(col, to, uFade);
    }
    gl_FragColor = vec4(col, 1.0);
  }`;

// The street's light is in their colours already. The Totentanz (its rooms.js
// name) is red, and lit from under the floor.
const STREET = { air: ["#ffffff", "#ffffff"], under: "#000000" };
const LIGHTS = { totentanz: { air: ["#ff9c8c", "#d0404c"], under: "#9c0d18" } };
const air = { value: STREET.air.map((c) => new THREE.Color(c)) };
const under = { value: new THREE.Color(STREET.under) };
let litAs = null;
/** The light of the room they are in (its id), or the street's. */
export function lightOf(room) {
  const is = LIGHTS[room] ?? STREET;
  if (is === litAs) return;
  litAs = is;
  is.air.forEach((c, i) => air.value[i].set(c));
  under.value.set(is.under);
}

export function painted(geometry, colours, picture, { near = false, order = 3, ink = 2.4 } = {}) {
  const parts = NAMES.map(() => new THREE.Matrix4());
  const both = {
    uSize: picture.shared.uSize, uDepth: picture.shared.uDepth, uUnproject: picture.shared.uUnproject, uToCar: picture.shared.uToCar,
    uParts: { value: parts },
    uLit: { value: KINDS.map((k) => new THREE.Color((colours[k] ?? DARK)[0])) },
    uShade: { value: KINDS.map((k) => new THREE.Color((colours[k] ?? DARK)[1])) },
    uLine: { value: new THREE.Color(INK) },
    uNear: { value: near ? 1 : 0 },
    uHit: { value: 0 },
    uAir: air,
    uUnder: under,
    ...tone,
  };
  const make = (line) => {
    const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({ name: line ? "brawl_line" : "brawl", uniforms: { ...both, uInk: { value: line ? ink : 0 } }, vertexShader: VERT, fragmentShader: FRAG, blending: THREE.NoBlending, side: line ? THREE.BackSide : THREE.FrontSide }));
    mesh.frustumCulled = false;
    mesh.renderOrder = order;
    mesh.matrixAutoUpdate = false;
    return mesh;
  };
  const meshes = [make(false), make(true)];
  return {
    meshes, parts, hit: both.uHit,
    show(shown) {
      for (const m of meshes) m.visible = shown;
    },
    place(matrix) {
      for (const m of meshes) {
        m.matrix.copy(matrix);
        m.matrixWorld.copy(matrix);
      }
    },
    dispose() {
      for (const m of meshes) {
        m.removeFromParent();
        m.material.dispose();
      }
      geometry.dispose();
    },
  };
}

const turn = new THREE.Matrix4();
const euler = new THREE.Euler();
const LEGS = new Set(["legL", "shinL", "legR", "shinR"]);
/** Every joint's matrix for `turns`, eased from the ones before by `k`; the
 *  legs of somebody `walking` are where the ground has them. */
function pose(parts, now, turns, k, walking = false) {
  NAMES.forEach((name, i) => {
    const [[x, y, z], from] = JOINTS[name];
    const to = turns[name] ?? [0, 0, 0];
    const at = (now[name] ??= [...to]);
    const e = walking && LEGS.has(name) ? 1 : k;
    for (let a = 0; a < 3; a++) at[a] += (to[a] - at[a]) * e;
    parts[i].makeTranslation(x, y, z).multiply(turn.makeRotationFromEuler(euler.set(...at))).multiply(turn.makeTranslation(-x, -y, -z));
    if (from) parts[i].premultiply(parts[PART[from]]);
  });
}

/** Up to four of them. What a cast's `make` gives brawl.js: `show(n)` how many
 *  there are, `pose(f, clock, snap, slow)` one of them on a new drawing (`slow`:
 *  the player is out of his time), `place(f)` every frame, `hide()`,
 *  `dispose()`. */
export const createRoadworks = (picture, options) => createTroupe(picture, CREW, fighterModel, options);

/** Anybody else's (world/brawlers-cast.js): `crew` is each of them in turn, a
 *  name, how tall, and a colour in the light and out of it for each KIND;
 *  `model(i)` is what the i-th is made of. */
export function createTroupe(picture, crew, model, { reduced = false } = {}) {
  const all = crew.map((c, i) => {
    const drawn = painted(model(i), c, picture);
    picture.over.add(...drawn.meshes);
    drawn.show(false);
    return { drawn, now: {}, over: 0, sink: 0, tall: c.tall, flash: 0 };
  });
  const at = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const e = new THREE.Euler(0, 0, 0, "YXZ");
  const size = new THREE.Vector3();
  const m = new THREE.Matrix4();
  return {
    names: crew.map((c) => c.name),
    show(n) {
      all.forEach((a, i) => {
        a.drawn.show(i < n);
        a.now = {};
      });
    },
    pose(f, clock, snap = false, slow = false) {
      const a = all[f.n % all.length];
      const { turns, over, sink } = poseOf(f, clock);
      // (A blow and a fall are there on the drawing they begin on.)
      const k = snap || ["swing", "stagger", "down"].includes(f.state) ? 0.85 : 0.5;
      pose(a.drawn.parts, a.now, turns, slow ? 1 - (1 - k) ** SLOWED : k, f.moving > 0);
      a.over = over;
      a.sink = sink;
      // Struck, he is lit through for a drawing; by the heavy one he is white
      // for one and ink for the next. (He is, and not the picture: nothing in
      // free roam lights the whole of it up.)
      const struck = (f.state === "stagger" || f.state === "down") && f.lit < 0.17;
      a.drawn.hit.value = !struck || reduced ? 0 : f.heavy ? (f.lit < 0.08 ? 2 : 3) : f.lit < 0.08 ? 1 : 0;
    },
    place(f) {
      const a = all[f.n % all.length];
      // Over on his back, about his heels.
      e.set(-a.over * 1.5, f.yaw, 0);
      at.set(f.x, f.y - a.sink * a.tall + a.over * 0.16, f.z);
      m.compose(at, q.setFromEuler(e), size.setScalar(a.tall));
      a.drawn.place(m);
    },
    hide() {
      for (const a of all) a.drawn.show(false);
    },
    dispose() {
      for (const a of all) a.drawn.dispose();
    },
  };
}

// ---- the player's own hands ----------------------------------------------------
// Each lies along +y from the elbow, the knuckles at its end and the back of
// the hand toward +z. The sleeve goes on well past the elbow, out of the
// picture, so nobody looks into the end of it.
/** One hand and its sleeve onto a sheet: `s` 1 the left, -1 the right. */
export function handOn(m, s, part) {
  m.piece([[0, -0.85, -0.02, 0.1, 0.095], [0, -0.3, 0, 0.066, 0.06], [0, -0.1, 0, 0.049, 0.043]], K.COAT, part, 8);
  m.piece([[0, -0.13, 0, 0.056, 0.05], [0, -0.095, 0, 0.056, 0.05]], K.TRIM, part, 8);
  m.piece([[0, -0.1, 0, 0.034, 0.028], [0, -0.04, 0.002, 0.045, 0.032], [0, 0.03, 0.004, 0.054, 0.034]], K.GLOVE, part, 8);
  // Four fingers, folded, each a little lower than the one before.
  for (let f = 0; f < 4; f++) {
    const x = s * (0.037 - f * 0.0245);
    m.piece([[x, 0.012, 0.003 - f * 0.002, 0.0155, 0.037], [x, 0.058 - f * 0.004, 0.001 - f * 0.002, 0.0165, 0.036], [x, 0.074 - f * 0.005, -0.004 - f * 0.002, 0.012, 0.025]], K.GLOVE, part, 6);
  }
  m.piece([[s * 0.052, -0.03, -0.012, 0.018, 0.018], [s * 0.034, 0.036, -0.04, 0.017, 0.016], [s * 0.012, 0.05, -0.044, 0.012, 0.012]], K.GLOVE, part, 6);
}
function fistModel() {
  const m = sheet();
  handOn(m, 1, PART.foreL);
  handOn(m, -1, PART.foreR);
  return m.done();
}
export const HANDS = { COAT: ["#e9e4f4", "#8d88b8"], TRIM: ["#ff4d5e", "#8c2440"], GLOVE: ["#d29a7c", "#7a4a58"] };
// Each hand as the eye has it: the knuckles, and the elbow they come from; to
// the left, up and ahead, metres.
const HOLDS = {
  away: [[0.26, -0.75, 0.36, 0.4, -1.1, 0.1], [-0.27, -0.75, 0.34, -0.41, -1.1, 0.1]],
  rest: [[0.19, -0.19, 0.5, 0.36, -0.52, 0.22], [-0.2, -0.21, 0.47, -0.37, -0.52, 0.2]],
  guard: [[0.1, -0.07, 0.42, 0.24, -0.46, 0.33], [-0.11, -0.09, 0.4, -0.25, -0.47, 0.31]],
  left: [[0.0, -0.055, 0.92, 0.23, -0.34, 0.58], [-0.2, -0.17, 0.42, -0.34, -0.5, 0.22]],
  right: [[0.19, -0.16, 0.42, 0.33, -0.5, 0.22], [-0.0, -0.055, 0.92, -0.23, -0.34, 0.58]],
  cocked: [[0.13, -0.13, 0.5, 0.3, -0.48, 0.28], [-0.34, -0.13, 0.33, -0.5, -0.4, 0.02]],
  heavy: [[0.2, -0.2, 0.4, 0.34, -0.52, 0.2], [0.05, -0.03, 1.0, -0.26, -0.27, 0.66]],
};

// What a hand leaves behind it while the rest of them stand still: itself, in
// the colours the S4 leaves (fan.js), the oldest first.
const COPIES = [["#9dff2e", "#4d9a1c"], ["#2dffa0", "#149a72"], ["#23e6ee", "#1287a8"], ["#2b9bff", "#1a55b8"], ["#5a5cf0", "#3230a0"]];
const LEAVES = 0.05; // seconds between two
const thrown = (hold) => hold[2] > 0.9; // the hand of the two that is
export function createFists(picture, { reduced = false } = {}) {
  const model = fistModel();
  const drawn = painted(model, HANDS, picture, { near: true, order: 6, ink: 2.8 });
  const copies = reduced ? [] : COPIES.map((c) => painted(model, { COAT: c, TRIM: c, GLOVE: c }, picture, { near: true, order: 5, ink: 1.6 }));
  picture.over.add(...drawn.meshes, ...copies.flatMap((c) => c.meshes));
  for (const d of [drawn, ...copies]) d.show(false);
  // (They are nearer than anything there is, and never behind their copies.)
  drawn.meshes[0].onBeforeRender = (renderer) => left && renderer.clearDepth();
  let left = 0; // how many of them there are
  let laid = 0; // seconds since the last
  const now = HOLDS.rest.map((h) => [...h]);
  const eye = new THREE.Matrix4();
  const up = new THREE.Vector3(0, 1, 0);
  const flip = new THREE.Matrix4().makeRotationY(Math.PI);
  let back = 0; // metres they have been knocked in, and down
  const [along, across, over, at] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  return {
    show(shown) {
      drawn.show(shown);
      for (const c of copies) c.show(false);
      left = 0;
    },
    /** Something landed on them. */
    knock(k) {
      back = k;
    },
    /** `you` of the rules, and the eye. Eased at the frame's own rate: they
     *  are too near to jump. */
    /** (`you` null: it is over, and they come down out of the picture.) */
    frame(dt, you, lens, { sway = 0, blows }) {
      let hold = !you ? HOLDS.away : you.guard ? HOLDS.guard : HOLDS.rest;
      let rate = you ? 16 : 9;
      if (you?.punch >= 0) {
        const { name, lands, long } = blows[you.punch];
        if (name === "heavy" && you.t < lands * 0.55) hold = HOLDS.cocked;
        else if (you.t < lands + (long - lands) * 0.35) {
          hold = HOLDS[name];
          rate = 42;
        }
      }
      if (you?.down >= 0) hold = HOLDS.guard;
      const k = 1 - Math.exp(-dt * rate);
      // (As far out as whoever it is for, so that it is him it lands on.)
      const out = rate === 42 && you?.far ? Math.min(0.5, Math.max(-0.1, you.far - 1.12)) : 0;
      back *= Math.exp(-dt * 12);
      hold.forEach((h, i) => h.forEach((v, a) => (now[i][a] += (v + (a % 3 === 2 && thrown(h) ? out : 0) - now[i][a]) * k)));
      now.forEach(([x, y, z, ex, ey, ez], i) => {
        const bob = 0.01 * Math.sin(sway * 3.4 + i * Math.PI);
        at.set(x, y + bob - back * 0.5, z - back);
        along.set(x - ex, y - ey, z - ez).normalize();
        // The back of the hand up, and turned a little outward.
        over.set(i ? -0.35 : 0.35, 1, -0.25).addScaledVector(along, -over.dot(along)).normalize();
        across.crossVectors(along, over);
        drawn.parts[i ? PART.foreR : PART.foreL].makeBasis(across, along, over).setPosition(at);
      });
      eye.lookAt(lens.position, lens.target, up).setPosition(lens.position).multiply(flip);
      drawn.place(eye);
      if (!copies.length) return;
      // One more behind it, each handed down to the next; and, the hands at
      // rest or everybody in his own time again, one less.
      laid += dt;
      if (laid < LEAVES) return;
      laid = 0;
      const lays = Boolean(you?.slow) && you.punch >= 0;
      if (!lays && !left) return;
      left = Math.max(0, Math.min(copies.length, left + (lays ? 1 : -1)));
      copies.forEach((c, i) => {
        const next = copies[i + 1] ?? drawn;
        for (const p of [PART.foreL, PART.foreR]) c.parts[p].copy(next.parts[p]);
        c.place(eye);
        c.show(i >= copies.length - left);
      });
    },
    dispose() {
      for (const d of [drawn, ...copies]) d.dispose();
    },
  };
}

// ---- a blow that lands -----------------------------------------------------------
/** A hard star where it landed, two drawings of it, and never larger than a
 *  head and shoulders: a hit is seen and does not light the picture up. */
const STAR = ["#ff8a1e", "#fff6d8"];
export function createStar(picture) {
  const POINTS = 11;
  const geometry = new THREE.BufferGeometry();
  const at = new THREE.BufferAttribute(new Float32Array(POINTS * 9 * 2), 3).setUsage(THREE.DynamicDrawUsage);
  geometry.setAttribute("position", at);
  const tone = new Float32Array(POINTS * 6);
  tone.fill(1, POINTS * 3);
  geometry.setAttribute("tone", new THREE.BufferAttribute(tone, 1));
  const mesh = new THREE.Mesh(geometry, new THREE.ShaderMaterial({
    name: "brawl_star", side: THREE.DoubleSide, depthTest: false, blending: THREE.NoBlending,
    uniforms: { uEdge: { value: new THREE.Color(STAR[0]) }, uCore: { value: new THREE.Color(STAR[1]) } },
    vertexShader: "attribute float tone; varying float vTone; void main() { vTone = tone; gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }",
    fragmentShader: "uniform vec3 uEdge; uniform vec3 uCore; varying float vTone; void main() { gl_FragColor = vec4(vTone > 0.5 ? uCore : uEdge, 1.0); }",
  }));
  mesh.name = "brawl_star";
  mesh.frustumCulled = false;
  mesh.matrixAutoUpdate = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  picture.over.add(mesh);
  let left = 0;
  let clock = 0;
  let big = 1;
  const draw = () => {
    const seed = Math.random() * 6.28;
    for (let layer = 0; layer < 2; layer++) {
      for (let i = 0; i < POINTS; i++) {
        const a = seed + (i / POINTS) * Math.PI * 2 + 0.2 * Math.random();
        const far = (i % 2 ? 0.17 : 0.34) * big * (0.8 + 0.4 * Math.random()) * (layer ? 0.55 : 1);
        const w = 0.2;
        const near = 0.05 * big * (layer ? 0.7 : 1);
        const o = (layer * POINTS + i) * 3;
        at.setXYZ(o, Math.cos(a - w) * near, Math.sin(a - w) * near, 0);
        at.setXYZ(o + 1, Math.cos(a + w) * near, Math.sin(a + w) * near, 0);
        at.setXYZ(o + 2, Math.cos(a) * far, Math.sin(a) * far, 0);
      }
    }
    at.needsUpdate = true;
  };
  const up = new THREE.Vector3(0, 1, 0);
  const where = new THREE.Vector3();
  return {
    /** `colours`: its edge, and its middle. */
    burst(x, y, z, size = 1, [edge, core] = STAR) {
      mesh.material.uniforms.uEdge.value.set(edge);
      mesh.material.uniforms.uCore.value.set(core);
      where.set(x, y, z);
      big = size;
      left = 2;
      clock = 0;
      draw();
      mesh.visible = true;
    },
    frame(dt, lens) {
      if (!left) return;
      clock += dt;
      if (clock > 1 / 12) {
        clock = 0;
        left--;
        if (left) draw();
        else mesh.visible = false;
      }
      mesh.matrixWorld.lookAt(lens.position, where, up).setPosition(where);
    },
    clear() {
      left = 0;
      mesh.visible = false;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      mesh.material.dispose();
    },
  };
}
