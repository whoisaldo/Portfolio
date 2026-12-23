// src/world/inside/totentanz-crowd.js: who is in the Totentanz: seventeen of
// Maelstrom's on the floor in a ring, whoever is at the bar and behind it, up on
// the gallery, and on the benches.
//
// Twenty-six in one draw and the line round them in another. None has a matrix:
// where each stands and how they dance is a list the shader has, and it does the
// dancing: knees, hips, a head thrown down on the beat, arms from the shoulder
// and the elbow, held on drawings six to a beat. More chrome than skin, and red
// where the eyes were.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { STROKES } from "../heroes.js";
import { sheet } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { ink } from "./kit.js";
import { BEATS, DANCERS, OTHERS } from "./totentanz-places.js";

const KINDS = ["SKIN", "HAIR", "TOP", "LEGS", "BOOT", "CHROME", "PLATE", "OPTIC", "CABLE", "RED"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const PAINT = {
  SKIN: ["#c07468", "#3e1020"], HAIR: ["#d81e26", "#4a0816"], TOP: ["#2e1620", "#0d060a"], LEGS: ["#26121b", "#0b0508"], BOOT: ["#24111a", "#090407"],
  CHROME: ["#c09aa0", "#3a121d"], PLATE: ["#583440", "#160910"], OPTIC: ["#ff3a26", "#ff3a26"], CABLE: ["#4a0e18", "#14050a"], RED: ["#d81e26", "#4a0816"],
};
const PARTS = 7; // what stands, the chest, the head, two arms, two forearms
const FOLK = [
  ...DANCERS.map(([x, z, yaw, style]) => ({ at: [x, 0.035, z], yaw, how: "dances", style, arms: [0, 0, 0, 0] })),
  ...OTHERS.map((p) => ({ style: -1, ...p })),
];
const N = FOLK.length;
const roll = (i, q) => { const v = Math.sin(i * 127.1 + q * 311.7) * 43758.5453; return v - Math.floor(v); };

/** A piece of somebody: rings along `path` ([x, y, z, across, deep]), open at
 *  its ends, which are inside the next piece; `shut` closes them. With this many
 *  people a limb (heroes-model.js) of its own ends costs twice what is seen. */
export function rod(m, k, p, path, n = 7, shut = false) {
  const at = path.map((q) => new THREE.Vector3(q[0], q[1], q[2]));
  const way = at.map((_, i) => at[Math.min(i + 1, at.length - 1)].clone().sub(at[Math.max(i - 1, 0)]).normalize());
  const across = new THREE.Vector3(1, 0, 0);
  if (Math.abs(way[0].x) > 0.8) across.set(0, 0, 1);
  const rings = path.map(([, , , w, d = w], i) => {
    across.addScaledVector(way[i], -across.dot(way[i])).normalize();
    const deep = new THREE.Vector3().crossVectors(way[i], across);
    return Array.from({ length: n }, (_, j) => { const u = ((j + 0.5) / n) * Math.PI * 2; return at[i].clone().addScaledVector(across, Math.cos(u) * w).addScaledVector(deep, Math.sin(u) * d).toArray(); });
  });
  if (shut) { rings.unshift(rings[0].map(() => at[0].toArray())); rings.push(rings[1].map(() => at.at(-1).toArray())); }
  m.grid(rings, k, p);
}
const thorn = (m, k, p, [x, y, z], [dx, dy, dz], long, wide) => { const l = long / Math.hypot(dx, dy, dz); rod(m, k, p, [[x, y, z, wide, wide * 0.7], [x + dx * l, y + dy * l, z + dz * l, 0.0015]], 4); };

/** One of them, `i`, standing straight with the arms down, facing +z, the left
 *  hand at +x: 0.97 to the hip, 1.4 to the shoulder, 1.5 to the chin. */
function person(m, i, { how }) {
  const p = (part) => i * PARTS + part;
  const big = 0.96 + 0.2 * roll(i, 1);
  const she = roll(i, 2) > 0.62;
  const w = (she ? 0.17 : 0.212) * big; // half as wide as the shoulders
  const metal = Math.floor(roll(i, 3) * 4); // how the legs are
  // ---- legs
  for (const s of [1, -1]) {
    if (how === "sits") {
      rod(m, K.LEGS, p(0), [[s * 0.08, 0.97, -0.04, 0.1], [s * 0.12, 0.98, 0.22, 0.09], [s * 0.14, 0.96, 0.42, 0.07], [s * 0.14, 0.86, 0.44, 0.066], [s * 0.14, 0.62, 0.38, 0.056]], 6);
      rod(m, K.BOOT, p(0), [[s * 0.14, 0.7, 0.39, 0.068], [s * 0.14, 0.51, 0.36, 0.058]], 6);
      rod(m, K.BOOT, p(0), [[s * 0.14, 0.51, 0.27, 0.02], [s * 0.14, 0.505, 0.31, 0.052, 0.045], [s * 0.15, 0.5, 0.48, 0.05, 0.036], [s * 0.15, 0.495, 0.53, 0.02, 0.01]], 6);
      continue;
    }
    const x = (h) => s * (0.085 + 0.095 * (1 - h / 0.97));
    rod(m, metal === 0 ? K.PLATE : K.LEGS, p(0), [[x(0.97), 1.0, 0, 0.1 * big], [x(0.76), 0.78, 0.026, 0.098 * big], [x(0.5), 0.5, 0.032, 0.068]], 6);
    // Chrome from the knee, a cap and a shin; or cloth down into the boot.
    if (metal < 2) rod(m, K.CHROME, p(0), [[x(0.56), 0.58, 0.036, 0.05], [x(0.5), 0.52, 0.046, 0.08], [x(0.44), 0.45, 0.02, 0.046, 0.054], [x(0.3), 0.32, 0.0, 0.054, 0.07], [x(0.1), 0.08, -0.012, 0.034, 0.04]], 6);
    else rod(m, K.LEGS, p(0), [[x(0.5), 0.52, 0.032, 0.068], [x(0.32), 0.33, -0.005, 0.072], [x(0.15), 0.2, -0.015, 0.058]], 6);
    if (metal !== 1) rod(m, K.BOOT, p(0), [[x(0.3), metal ? 0.33 : 0.16, -0.01, 0.078], [x(0.2), metal ? 0.18 : 0.1, -0.012, 0.064], [x(0.06), 0.05, -0.01, 0.058]], 6);
    rod(m, K.BOOT, p(0), [[x(0.05), 0.045, -0.105, 0.02], [x(0.05), 0.05, -0.07, 0.054, 0.05], [x(0.05) * 1.04, 0.055, 0.08, 0.062, 0.055], [x(0.05) * 1.1, 0.03, 0.2, 0.03, 0.02]], 6);
  }
  rod(m, K.LEGS, p(0), [[0, 0.84, 0, 0.09], [0, 0.9, 0, 0.142 * big, 0.11], [0, 1.02, 0, 0.142 * big, 0.105]], 9);
  // ---- the chest: bare, a vest, or plate; and straps across it
  const wear = Math.floor(roll(i, 4) * 3);
  const waist = she ? 0.115 : 0.138;
  rod(m, [K.SKIN, K.TOP, K.PLATE][wear], p(1), [[0, 0.96, 0, 0.14 * big, 0.1], [0, 1.1, 0.004, waist * big, 0.094], [0, 1.27, 0.016, w * 0.9, 0.126], [0, 1.39, 0.004, w * 0.97, 0.1], [0, 1.47, -0.004, 0.06, 0.055]], 10);
  if (wear === 0) rod(m, K.CHROME, p(1), [[0, 1.13, 0.1, 0.01, 0.006], [0, 1.2, 0.11, w * 0.42, 0.024], [0, 1.3, 0.12, w * 0.64, 0.028], [0, 1.39, 0.086, w * 0.55, 0.02]], 6);
  if (wear === 1 && how !== "lies") for (const s of [1, -1]) rod(m, K.PLATE, p(1), [[s * w * 0.6, 1.47, 0.0, 0.03, 0.06], [s * w * 0.95, 1.45, 0.0, 0.055, 0.095], [s * w * 1.3, 1.37, 0.0, 0.03, 0.08]], 6);
  if (roll(i, 5) > 0.55) rod(m, K.RED, p(1), [[-w * 0.8, 1.42, 0.08, 0.024, 0.01], [0, 1.2, 0.142, 0.024, 0.01], [w * 0.62, 1.02, 0.096, 0.024, 0.01]], 4);
  if (how === "dances" && roll(i, 6) > 0.45) for (const y of [1.38, 1.27, 1.16, 1.05]) thorn(m, K.CHROME, p(1), [0, y, -0.07], [0, 0.5, -1], 0.15, 0.03);
  // ---- the arms: chrome, both or one, or a blade for a hand
  const flesh = Math.floor(roll(i, 7) * 3);
  for (const s of [1, -1]) {
    const [up, fore] = [s > 0 ? 3 : 4, s > 0 ? 5 : 6];
    const k = flesh === 0 && s > 0 ? K.SKIN : flesh === 1 && s < 0 ? K.PLATE : K.CHROME;
    const x = s * (w + 0.012);
    rod(m, k, p(up), [[x - s * 0.06, 1.44, 0, 0.03], [x - s * 0.01, 1.41, 0, 0.078 * big], [x + s * 0.02, 1.28, 0, 0.066 * big], [x + s * 0.025, 1.13, 0, 0.046 * big]], 6);
    rod(m, k, p(fore), [[x + s * 0.024, 1.17, 0, 0.03], [x + s * 0.025, 1.13, 0, 0.056], [x + s * 0.027, 1.02, 0, 0.066 * big], [x + s * 0.028, 0.88, 0.006, 0.036]], 6);
    if (how === "dances" && roll(i, 8 + s) > 0.8) rod(m, K.CHROME, p(fore), [[x + s * 0.028, 0.92, 0.0, 0.02, 0.036], [x + s * 0.03, 0.72, 0.02, 0.009, 0.056], [x + s * 0.03, 0.42, 0.0, 0.002, 0.004]], 4);
    else {
      rod(m, k, p(fore), [[x + s * 0.028, 0.89, 0.004, 0.03, 0.036], [x + s * 0.026, 0.815, 0.012, 0.034, 0.056], [x + s * 0.02, 0.775, 0.018, 0.026, 0.05]], 6);
      for (const [a, z, y] of [[0.01, 0.045, 0.7], [0.004, 0.0, 0.69]]) rod(m, k, p(fore), [[x + s * 0.022, 0.785, z, 0.016, 0.022], [x + s * (0.02 - a), y, z * 1.25 + 0.01, 0.008]], 4);
    }
  }
  // ---- the neck and the head
  rod(m, roll(i, 11) > 0.5 ? K.CABLE : K.SKIN, p(1), [[0, 1.42, -0.004, 0.06], [0, 1.54, 0.008, 0.052]], 7);
  const [hy, hz] = [1.5, 0.028];
  const face = i % 5;
  if (face === 3) rod(m, K.CHROME, p(2), [[0, hy - 0.02, hz + 0.08, 0.006], [0, hy - 0.01, hz + 0.07, 0.024, 0.034], [0, hy + 0.05, hz + 0.045, 0.058, 0.082], [0, hy + 0.13, hz, 0.078, 0.106], [0, hy + 0.21, hz - 0.03, 0.054, 0.08], [0, hy + 0.255, hz - 0.045, 0.004]], 6);
  else rod(m, face === 1 ? K.PLATE : K.SKIN, p(2), [[0, hy - 0.002, hz + 0.028, 0.03, 0.036], [0, hy + 0.035, hz + 0.016, 0.062, 0.08], [0, hy + 0.1, hz + 0.004, 0.08, 0.099], [0, hy + 0.165, hz, 0.079, 0.099], [0, hy + 0.215, hz - 0.006, 0.054, 0.07], [0, hy + 0.24, hz - 0.01, 0.003]], 9);
  const lens = (x, y, r, z = 0.1) => {
    const out = z - Math.abs(x) * 0.5;
    rod(m, K.PLATE, p(2), [[x, hy + y, hz + out - 0.02, r * 1.6], [x, hy + y, hz + out + 0.006, r * 1.4]], 7);
    rod(m, K.OPTIC, p(2), [[x, hy + y, hz + out + 0.004, r * 1.1], [x, hy + y, hz + out + 0.018, 0.001]], 7);
  };
  if (face !== 3) rod(m, K.CHROME, p(2), [[0, hy - 0.025, hz + 0.045, 0.004], [0, hy - 0.014, hz + 0.045, 0.036, 0.044], [0, hy + 0.022, hz + 0.038, 0.066, 0.07], [0, hy + 0.055, hz + 0.028, 0.073, 0.076]], 7); // a jaw
  if (face === 0) { lens(-0.034, 0.11, 0.021); lens(0.034, 0.114, 0.018); lens(0.0, 0.154, 0.012); }
  else if (face === 1) { lens(0.0, 0.112, 0.033); lens(-0.046, 0.152, 0.012); }
  else if (face === 2 || face === 3) rod(m, K.OPTIC, p(2), [[-0.066, hy + 0.114, hz + 0.066, 0.01, 0.014], [0, hy + 0.106, hz + 0.108, 0.013, 0.015], [0.066, hy + 0.114, hz + 0.066, 0.01, 0.014]], 5);
  else { lens(-0.034, 0.106, 0.026); lens(0.034, 0.106, 0.026); }
  // And what grows on it: a crest, leads, points, a mane.
  const top = Math.floor(roll(i, 12) * 4);
  if (top === 0) for (const [z, long] of [[0.055, 0.12], [0.01, 0.18], [-0.04, 0.2], [-0.085, 0.15]]) thorn(m, K.HAIR, p(2), [0, hy + 0.2 - Math.max(0, -z) * 0.5, hz + z], [0, 1, z * 5], long, 0.034);
  else if (top === 1) for (let q = 0; q < 7; q++) { const a = (q / 6 - 0.5) * 3.8; rod(m, q % 2 ? K.CABLE : K.RED, p(2), [[Math.sin(a) * 0.05, hy + 0.21, hz - 0.03 - Math.cos(a) * 0.04, 0.016], [Math.sin(a) * 0.105, hy + 0.12, hz - 0.03 - Math.cos(a) * 0.105, 0.017], [Math.sin(a) * 0.125, hy - 0.08 - 0.05 * (q % 3), hz - 0.03 - Math.cos(a) * 0.12, 0.01]], 4); }
  else if (top === 2) for (const s of [1, -1]) for (const [y, long] of [[0.17, 0.16], [0.11, 0.1]]) thorn(m, K.CHROME, p(2), [s * 0.066, hy + y, hz - 0.01], [s * 0.8, 1, -0.4], long, 0.022);
  else rod(m, K.HAIR, p(2), [[0, hy + 0.255, hz - 0.03, 0.01], [0, hy + 0.22, hz - 0.03, 0.074, 0.08], [0, hy + 0.12, hz - 0.054, 0.09, 0.07], [0, hy + 0.0, hz - 0.064, 0.096, 0.045], [0, hy - (she ? 0.12 : 0.03), hz - 0.06, 0.07, 0.014]], 8);
}

const list = (name, of) => `const vec4 ${name}[${N}] = vec4[](${FOLK.map((p, i) => `vec4(${of(p, i).map((v) => v.toFixed(4)).join(", ")})`).join(", ")});`;
const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform float uClock;
  uniform vec3 uMid;
  ${list("SPOT", (p) => [...p.at, p.yaw])}
  ${list("ARMS", (p) => p.arms)}
  // (How they dance, -1 not at all; on their back or not; how tall; when.)
  ${list("HOW", (p, i) => [p.style, p.how === "lies" ? 1 : 0, 0.95 + 0.13 * roll(i, 13), Math.floor(roll(i, 14) * 3) / 6])}
  mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void hinge(inout vec2 p, inout vec2 n, vec2 at, float a) { mat2 t = turned(-a); p = t * (p - at) + at; n = t * n; }
  void posed(inout vec3 p, inout vec3 n) {
    int who = int(aPart + 0.5) / ${PARTS};
    int part = int(aPart + 0.5) - who * ${PARTS};
    vec4 how = HOW[who];
    int style = int(floor(how.x + 0.5));
    float beat = floor(uClock * ${(BEATS / 60).toFixed(5)} * 6.0) / 6.0 + how.w;
    float f = fract(beat);
    float hit = (1.0 - f) * (1.0 - f); // hard down on it, and up again
    float sway = sin(beat * 3.14159);
    float odd = mod(floor(beat), 2.0);
    float side = part == 3 || part == 5 ? 1.0 : -1.0;
    vec4 a = ARMS[who];
    float up = side > 0.0 ? a.x : a.z; // the arm, forward and up
    float fold = side > 0.0 ? a.y : a.w; // the elbow
    float out_ = 0.12;
    float lean = 0.02, nod = 0.1 * hit, twist = 0.0, roll_ = 0.0, bob = 0.0, step_ = 0.0;
    if (style >= 0) {
      float mine = side > 0.0 ? odd : 1.0 - odd; // this arm's beat
      bob = 0.085 * hit;
      step_ = 0.055 * sway;
      roll_ = -0.07 * sway;
      if (style == 0) { lean = 0.12 + 0.2 * hit; nod = 0.25 + 0.55 * hit; twist = 0.2 * sway; up = 0.7 + 0.5 * hit; fold = 1.5; out_ = 0.35; }
      else if (style == 1) { lean = 0.02 + 0.08 * hit; nod = 0.3 * hit - 0.2; twist = 0.28 * sway; up = mix(1.1, 2.75 + 0.25 * hit, mine); fold = mix(1.7, 0.35 + 0.6 * (1.0 - hit), mine); out_ = 0.25; }
      else if (style == 2) { lean = -0.06; nod = 0.12 * sway - 0.12; twist = 0.4 * sway; up = 2.6 + 0.2 * sway * side; fold = 0.75 + 0.3 * hit; out_ = 0.42 + 0.16 * sway * side; }
      else { lean = 0.34 + 0.26 * hit; nod = 0.5 * hit; twist = 0.42 * (odd * 2.0 - 1.0) * hit; up = mix(0.25, 1.35, mine * hit) ; fold = mix(1.5, 0.35, mine * hit); out_ = 0.3; }
    }
    if (part >= 5) hinge(p.zy, n.zy, vec2(0.0, 1.13), fold);
    if (part >= 3) {
      hinge(p.zy, n.zy, vec2(0.0, 1.4), up);
      hinge(p.xy, n.xy, vec2(side * 0.19, 1.4), side * out_ * cos(up));
    }
    if (part == 2) hinge(p.zy, n.zy, vec2(0.0, 1.48), -nod);
    if (part > 0) {
      hinge(p.zy, n.zy, vec2(0.0, 0.98), -lean);
      hinge(p.xz, n.xz, vec2(0.0), twist);
      hinge(p.xy, n.xy, vec2(0.0, 0.98), roll_);
      p += vec3(step_, -bob, -0.4 * lean * step(0.0, how.x));
    } else {
      float h = clamp(p.y / 0.98, 0.0, 1.0);
      p += vec3(step_ * h, -bob * h, bob * 1.7 * sin(3.14159 * h) - 0.4 * lean * h * step(0.0, how.x));
    }
    p *= how.z;
    if (how.y > 0.5) { p = vec3(p.x, p.z, -p.y); n = vec3(n.x, n.z, -n.y); } // on their back
    vec4 at = SPOT[who];
    mat2 t = turned(at.w);
    p.xz = t * p.xz;
    n.xz = t * n.xz;
    p += at.xyz + uMid;
  }
`;
const VERTEX = /* glsl */ `
  ${PLACE}
  attribute vec2 aFold;
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vPart;
  flat varying float vSeed;
  void main() {
    vKind = aKind;
    vBody = position;
    int who = int(aPart + 0.5) / ${PARTS};
    vPart = int(aPart + 0.5) - who * ${PARTS};
    vSeed = fract(sin(float(who) * 12.9898) * 43758.5453);
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    vWorld = p;
    vN = n;
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
  }
`;
const FRAGMENT = (at) => /* glsl */ `
  ${COMMON}
  uniform float uClock;
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vPart;
  flat varying float vSeed;
  ${heatTable(KINDS)}
  const vec3 LIT[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][0])).join(", ")});
  const vec3 SHADE[${KINDS.length}] = vec3[](${KINDS.map((k) => ink(PAINT[k][1])).join(", ")});
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    vec3 here = vWorld - vec3(${at.map((v) => v.toFixed(1)).join(", ")});
    // The lamps on the truss, from the front and over.
    float lit = in_(0.3 - dot(n, normalize(vec3(here.x < 0.0 ? 1.4 : -1.4, 3.6, 3.4) - vec3(here.x * 0.3, 1.2, here.z * 0.3))));
    vec3 light = LIT[k];
    vec3 shade = SHADE[k];
    if (k == ${K.SKIN}) { light = mix(light, ${ink("#a85c58")}, step(0.55, vSeed)); shade = mix(shade, ${ink("#3e1022")}, step(0.55, vSeed)); }
    if (k == ${K.HAIR} && vSeed > 0.6) { light = ${ink("#d8bcb8")}; shade = ${ink("#4e1624")}; }
    float glow = 0.35;
    vec3 b = vBody;
    float x = abs(b.x);
    vec3 col = mix(shade, light, lit);
    float cut = 1.0;
    if (k == ${K.CHROME}) {
      // Chrome has a hard dark in it, and a hot edge under that.
      float s = dot(n, normalize(uCam - vWorld));
      col = mix(col, shade * 0.55, in_(abs(s - 0.52) - 0.1) * lit);
      col = mix(col, ${ink("#fff6f2")}, in_(abs(s - 0.9) - 0.035) * lit);
      if (vPart > 2 || vPart == 0) cut = abs(fract(b.y * 11.0 + 0.2) - 0.5) / 11.0 - 0.0022;
    } else if (k == ${K.SKIN} && vPart == 1) {
      cut = min(max(abs(fract(b.y * 21.0 - x * 2.4) - 0.5) / 21.0 - 0.0016, max(abs(b.y - 1.12) - 0.06, x - 0.1)), max(x - 0.0018, b.y - 1.2));
    } else if (k == ${K.TOP}) {
      cut = max(x - 0.0024, -b.z);
      float pin = length(vec2(abs(x - 0.07), fract(b.y * 14.0) / 14.0 - 0.035)) - 0.007;
      col = mix(col, ${ink("#e8ccc8")}, in_(max(pin, -b.z)));
    } else if (k == ${K.PLATE} && vPart < 2) cut = min(abs(fract(b.y * 9.0 + x * 1.5) - 0.5) / 9.0 - 0.0022, x - 0.0016);
    else if (k == ${K.LEGS}) {
      cut = abs(b.y - 0.72 + x * 0.4) - 0.0018;
      col = mix(col, ${ink("#c01a24")}, in_(max(abs(b.x * sign(vSeed - 0.5) - 0.14) - 0.012, abs(b.y - 0.8) - 0.16)));
    } else if (k == ${K.BOOT}) cut = abs(b.y - 0.022) - 0.003;
    else if (k == ${K.OPTIC}) { glow = 1.0; col = mix(${ink("#ff3a26")}, ${ink("#ffd8c4")}, in_(0.88 - dot(n, normalize(uCam - vWorld)))); }
    if (vPart == 1 && k != ${K.CHROME} && b.z > 0.0 && vSeed > 0.3) {
      // What runs in them: a red line that goes with the beat.
      float vein = min(stroke(vec2(x, b.y), vec2(0.03, 1.14), vec2(0.075, 1.05), 0.0035), stroke(vec2(x, b.y), vec2(0.075, 1.05), vec2(0.07, 0.98), 0.0035));
      col = mix(col, ${ink("#ff3a26")}, in_(vein));
    }
    col = mix(col, ${ink("#10060c")}, in_(cut));
    if (k != ${K.OPTIC}) {
      vec3 v = normalize(uCam - vWorld);
      // From under: the floor, on whatever of them looks down at it; and from
      // behind, the sign.
      float low = in_(0.42 + dot(n, vec3(0.0, 1.0, 0.0)) + 0.35 * smoothstep(1.0, 2.0, here.y));
      float d = 0.5 + dot(n, v) - max(dot(n, normalize(vec3(0.0, 2.6, -5.4) - here)), 0.0) * 0.8;
      col = mix(col, ${ink("#a80c18")}, low * 0.8);
      col = mix(col, ${ink("#ff3426")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED});
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;
const HULL = /* glsl */ `
  ${PLACE}
  uniform vec2 uScreen;
  void main() {
    vec3 p = position;
    vec3 n = normal;
    posed(p, n);
    gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
    n = mat3(projectionMatrix) * mat3(viewMatrix) * n;
    float px = uScreen.y / 900.0 * mix(1.5, 0.45, smoothstep(10.0, 50.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

function* crowdModel() {
  const m = sheet();
  for (const [i, p] of FOLK.entries()) {
    person(m, i, p);
    if (i % 3 === 2) yield;
  }
  yield;
  return m.done();
}

export function createCrowd(scene, shared, uClock, at) {
  const uniforms = { ...shared, uClock, uMid: { value: new THREE.Vector3(...at) }, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ name: "totentanz_crowd", uniforms, vertexShader: VERTEX, fragmentShader: FRAGMENT(at) }));
  const line = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({
    name: "totentanz_crowd_line",
    uniforms,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: HULL,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${ink("#0a0408")}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const making = crowdModel();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) {
        // (No line round what is no bigger than one: lenses, leads.)
        const all = step.value;
        const kind = all.attributes.aKind;
        const bare = new THREE.BufferGeometry();
        for (const name of Object.keys(all.attributes)) bare.setAttribute(name, all.attributes[name]);
        bare.setIndex([...all.index.array].filter((v, q, list) => ![K.OPTIC, K.CABLE].includes(kind.getX(list[q - (q % 3)]))));
        arrived(all, drawn);
        arrived(bare, line);
      }
      made = Boolean(step.done);
      return made;
    },
    update(seen) {
      drawn.visible = line.visible = made && seen;
    },
    dispose() {
      for (const mesh of [drawn, line]) {
        scene.remove(mesh);
        mesh.material.dispose();
        mesh.geometry.dispose();
      }
    },
  };
}
