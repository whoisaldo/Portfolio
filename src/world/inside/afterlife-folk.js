// src/world/inside/afterlife-folk.js: the mercs who drink in Afterlife: the big
// one with the bottle, a green crest with something to say to the curls beside
// it, one asleep on the bar, one in a harness, and the booths. One draw and its
// line (afterlife-places.js FOLK has who is where).
//
// Each is four parts: what stays put, the head, and the arms; made at the seat
// they are on, facing +z, so that the bar is before them.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { skull } from "../crew-model.js";
import { STROKES } from "../heroes.js";
import { ball, head, limb as round, sheet, spike, wrap } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { ink } from "./kit.js";
import { FOLK } from "./afterlife-places.js";

const KINDS = ["SKIN", "FACE", "HAIR", "TOP", "OVER", "LEGS", "BOOT", "BLACK", "CHROME", "GLOW", "BOTTLE"];
const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));
const N = FOLK.length;
// (Fewer sides than somebody with a name has: there are ten of them.)
const limb = (m, k, p, path, n, shut) => round(m, k, p, path, Math.max(5, Math.round(n * 0.7)), shut);
// skin, hair, what is worn next to it, what is over that, legs
const LOOKS = {
  big: { ink: ["#a9efc4", "#22443c", "#b3b6d6", "#8f93bd", "#22383e"], wide: 1.62, hair: "none", over: "vest" },
  crest: { ink: ["#a4e8c0", "#2fd06a", "#1d3a34", "#4a4f5e", "#203a36"], hair: "crest", over: "jacket" },
  curls: { ink: ["#8fd8b0", "#2c4844", "#4f9ad0", "#4f9ad0", "#7fc0a4"], hair: "curls", over: "none" },
  tired: { ink: ["#a4e8c0", "#c8e0b0", "#6a4a50", "#5c3f48", "#2f9a78"], wide: 1.12, hair: "short", over: "jacket" },
  straps: { ink: ["#a9efc4", "#1a302c", "#d4f4e2", "#3a7048", "#22302e"], hair: "bob", over: "straps" },
  hood: { ink: ["#7fc4a0", "#142824", "#1c3430", "#1c3430", "#16292a"], hair: "hood", over: "jacket" },
  long: { ink: ["#b8f4cc", "#c4f0e4", "#17302c", "#24403e", "#1a2e30"], hair: "long", over: "jacket" },
  visor: { ink: ["#6fb490", "#1a302c", "#7a3a34", "#2a4038", "#26403c"], wide: 1.1, hair: "none", over: "vest", visor: true },
  hat: { ink: ["#94dcb0", "#2c4a40", "#c8c878", "#4a5638", "#2a4240"], hair: "hat", over: "jacket" },
  curls2: { ink: ["#7cc49c", "#6a3f56", "#b84f72", "#2a3f4c", "#1f3a44"], hair: "curls", over: "none" },
};
// Where the neck is, how the head is held, and the elbow and wrist of each arm
// (the right one first), by what they do.
const POSES = {
  leans: { neck: [0, 0.62, 0.17], nod: 0.16, arms: [[[-0.29, 0.37, 0.4], [-0.07, 0.4, 0.62]], [[0.29, 0.37, 0.4], [0.09, 0.4, 0.58]]] },
  drinks: { neck: [0, 0.68, 0.06], nod: -0.28, arms: [[[-0.4, 0.6, 0.32], [-0.13, 0.82, 0.32]], [[0.34, 0.36, 0.34], [0.2, 0.4, 0.62]]] },
  sleeps: { neck: [0, 0.5, 0.4], nod: 1.1, arms: [[[-0.36, 0.37, 0.5], [0.04, 0.38, 0.66]], [[0.38, 0.38, 0.5], [0.0, 0.41, 0.74]]] },
  talks: { neck: [0, 0.66, 0.03], nod: 0.0, arms: [[[-0.3, 0.38, 0.12], [-0.17, 0.2, 0.36]], [[0.3, 0.42, 0.1], [0.32, 0.4, 0.38]]] },
  sits: { neck: [0, 0.62, -0.06], nod: 0.05, arms: [[[-0.33, 0.36, 0.0], [-0.16, 0.16, 0.24]], [[0.35, 0.38, 0.02], [0.17, 0.3, 0.3]]] },
};

function guest(m, i, { how, look }) {
  const p = (part) => i * 4 + part;
  const { wide: b = 1, hair, over, visor } = LOOKS[look];
  const { neck: [, ny, nz], arms } = POSES[how];
  const at = (t) => [0, 0.06 + (ny - 0.06) * t, nz * t ** 1.4];
  const thick = b > 1.4 ? 1.3 : b;
  // Legs: over the edge of the seat, the feet on the ring or the floor.
  for (const s of [1, -1]) {
    const [kx, fx] = [s * (how === "sits" ? 0.2 : 0.15) * (0.7 + 0.3 * b), s * (how === "sits" ? 0.17 : 0.12) * (0.7 + 0.3 * b)];
    limb(m, K.LEGS, p(0), [[s * 0.085 * b, 0.08, 0.0, 0.102 * thick, 0.09 * thick], [kx * 0.9, 0.085, 0.22, 0.088 * thick], [kx, 0.05, 0.4, 0.07 * thick], [kx, -0.04, 0.43, 0.064 * thick], [fx, -0.3, 0.36, 0.056 * thick]], 12, true);
    limb(m, K.BOOT, p(0), [[fx, -0.2, 0.375, 0.063 * thick], [fx, -0.38, 0.355, 0.052 * thick], [fx, -0.41, 0.35, 0.05]], 11);
    limb(m, K.BOOT, p(0), [[fx, -0.415, 0.3, 0.046, 0.045], [fx + s * 0.01, -0.415, 0.42, 0.05, 0.045], [fx + s * 0.02, -0.43, 0.54, 0.034, 0.026]], 10, true);
  }
  limb(m, K.LEGS, p(0), [[0, 0.02, 0, 0.15 * b, 0.12 * thick], [0, 0.14, 0, 0.145 * b, 0.115 * thick]], 16);
  // The body, along its lean.
  const body = (k, out, from = 0.08, to = 1) => {
    const rows = [[0.08, 0.142, 0.108], [0.34, 0.14, 0.108], [0.62, 0.172, 0.12], [0.84, 0.175, 0.105], [0.94, 0.12, 0.08], [1, 0.062, 0.06]].filter(([t]) => t >= from && t <= to);
    limb(m, k, p(0), rows.map(([t, w, d]) => { const [x, y, z] = at(t); return [x, y, z, (w + out) * b, (d + out) * thick]; }), 20);
  };
  body(K.TOP, 0);
  if (over === "jacket") {
    const [, y0] = at(0.1);
    wrap(m, K.OVER, p(0), [0, at(0.6)[2]], [[y0 - 0.05, 0.176 * b, 0.15 * thick], [at(0.4)[1], 0.172 * b, 0.14 * thick], [at(0.72)[1], 0.2 * b, 0.146 * thick], [at(0.9)[1], 0.17 * b, 0.12 * thick], [at(1.0)[1] + 0.02, 0.085, 0.082]], how === "leans" || how === "sleeps" ? 0.1 : 0.42, 0.018);
  } else if (over === "vest") {
    wrap(m, K.OVER, p(0), [0, at(0.5)[2]], [[at(0.12)[1], 0.168 * b, 0.134 * thick], [at(0.5)[1], 0.168 * b, 0.134 * thick], [at(0.8)[1], 0.19 * b, 0.136 * thick], [at(0.93)[1], 0.13 * b, 0.1 * thick]], 0.3, 0.018);
    limb(m, K.BLACK, p(0), [[0, 0.12, 0, 0.158 * b, 0.13 * thick], [0, 0.18, 0, 0.156 * b, 0.128 * thick]], 18);
  } else if (over === "straps") {
    body(K.OVER, 0.012, 0.3, 0.86);
    for (const s of [1, -1]) limb(m, K.BLACK, p(0), [[s * 0.15, at(0.3)[1], at(0.3)[2] - 0.1, 0.016], [s * 0.04, at(0.6)[1], at(0.6)[2] - 0.142, 0.016], [-s * 0.1, at(0.86)[1], at(0.86)[2] - 0.12, 0.016]], 6, true);
    limb(m, K.BLACK, p(0), [[0, 0.1, 0, 0.156, 0.122], [0, 0.15, 0, 0.154, 0.12]], 16);
  }
  const N_ = [0, ny + 0.03, nz + 0.01];
  limb(m, K.SKIN, p(0), [[...at(0.94), 0.056 * (b > 1.4 ? 1.7 : 1)], [N_[0], N_[1] + 0.06, N_[2] + 0.012, 0.05 * (b > 1.4 ? 1.5 : 1)]], 12);
  // Arms: a sleeve, or none.
  arms.forEach(([e, w], a) => {
    const s = a ? 1 : -1;
    const [, sy, sz] = at(0.86);
    const from = [s * 0.178 * b, sy, sz];
    const el = [e[0] * (0.55 + 0.45 * b), e[1], e[2]];
    const wr = [w[0] * (b > 1.4 ? 1.25 : 1), w[1], w[2]];
    const on = (t) => el.map((v, q) => v + (wr[q] - v) * t);
    const bare = over === "none" || over === "vest" || over === "straps";
    const [k1, k2] = over === "jacket" ? [K.OVER, K.OVER] : over === "straps" ? [K.TOP, K.TOP] : [K.SKIN, K.SKIN];
    const r = (bare ? 0.05 : 0.062) * (b > 1.4 ? 1.75 : 1);
    limb(m, k1, p(2 + a), [[...from, r * 1.15], [(from[0] + el[0]) / 2 + s * 0.015, (from[1] + el[1]) / 2, (from[2] + el[2]) / 2, r * 1.08], [...el, r * 0.86]], 12, true);
    limb(m, k2, p(2 + a), [[...el, r * 0.86], [...on(0.35), r * 0.92], [...on(0.85), r * 0.66], [...wr, r * 0.6]], 12, true);
    if (over === "none") limb(m, K.TOP, p(2 + a), [[from[0] - s * 0.02, from[1] + 0.02, from[2], r * 1.24], [from[0] + s * 0.01, from[1] - 0.02, from[2], r * 1.26]], 11);
    const h = b > 1.4 ? 1.35 : 1;
    limb(m, K.SKIN, p(2 + a), [[...on(0.96), 0.03 * h, 0.026 * h], [...on(1.16), 0.042 * h, 0.028 * h], [...on(1.34), 0.03 * h, 0.018 * h]], 9, true);
    if (how === "drinks" && !a) limb(m, K.BOTTLE, p(2), [[-0.1, 0.8, 0.4, 0.036], [-0.07, 0.9, 0.34, 0.036], [-0.055, 0.95, 0.31, 0.014], [-0.035, 0.985, 0.27, 0.013]], 10, true);
  });
  // The head, on that neck, turned about it by the shader (uHeads).
  const [hy, hz] = [N_[1] + 0.055, N_[2] + 0.045];
  const big = b > 1.4 ? 1.12 : 1;
  head(m, K.FACE, p(1), [0, hy, hz], skull(0.075 * big, 0.093 * big, big), [0.061, 0.074, 0.121, 0.022, 0.012].map((v) => v * big), 26, 2);
  for (const s of [1, -1]) ball(m, K.SKIN, p(1), [s * 0.077 * big, hy + 0.09, hz - 0.01], [0.011, 0.026, 0.017], 7);
  const cap = (k, r = 1, from = 0.5) => ball(m, k, p(1), [0, hy + 0.146, hz - 0.006], [0.088 * r, 0.112 * r, 0.112 * r], 18, from, 1);
  const back = (k, low, w = 0.085) => limb(m, k, p(1), [[0, hy + 0.18, hz - 0.045, w, 0.074], [0, hy + 0.09, hz - 0.058, w * 0.98, 0.056], [0, hy + low, hz - 0.052, w * 0.8, 0.036]], 13);
  if (hair === "short") { cap(K.HAIR); back(K.HAIR, 0.03); } else if (hair === "bob") { cap(K.HAIR, 1.03); back(K.HAIR, -0.02, 0.096); for (const s of [1, -1]) limb(m, K.HAIR, p(1), [[s * 0.05, hy + 0.23, hz + 0.05, 0.034], [s * 0.088, hy + 0.15, hz + 0.045, 0.026], [s * 0.09, hy + 0.06, hz + 0.03, 0.022], [s * 0.076, hy + 0.0, hz + 0.024, 0.006]], 9, true); } else if (hair === "long") {
    cap(K.HAIR, 1.02);
    back(K.HAIR, -0.02, 0.09);
    for (const s of [1, -1]) limb(m, K.HAIR, p(1), [[s * 0.04, hy + 0.24, hz + 0.05, 0.036], [s * 0.088, hy + 0.14, hz + 0.05, 0.026, 0.034], [s * 0.1, hy - 0.02, hz + 0.03, 0.03, 0.036], [s * 0.1, hy - 0.2, hz + 0.05, 0.022, 0.026], [s * 0.085, hy - 0.3, hz + 0.05, 0.004]], 10, true);
  } else if (hair === "curls") {
    for (const [x, y, z, r] of [[0, 0.21, 0, 0.082], [0.055, 0.2, 0.04, 0.055], [-0.055, 0.2, 0.045, 0.056], [0, 0.215, 0.07, 0.052], [0.075, 0.16, -0.01, 0.052], [-0.075, 0.155, -0.01, 0.053], [0.05, 0.13, -0.07, 0.062], [-0.05, 0.13, -0.07, 0.062], [0, 0.07, -0.075, 0.06], [0.03, 0.25, -0.02, 0.05], [-0.035, 0.25, 0.01, 0.05]]) ball(m, K.HAIR, p(1), [x, hy + y, hz + z], [r, r * 0.92, r], 10);
  } else if (hair === "crest") {
    cap(K.BLACK, 0.99, 0.56);
    for (let q = 0; q < 6; q++) { const a = -0.55 + q * 0.42; spike(m, K.HAIR, p(1), [0, hy + 0.15 + 0.105 * Math.cos(a), hz - 0.006 - 0.105 * Math.sin(a)], [q % 2 ? 0.12 : -0.12, Math.cos(a), -Math.sin(a) + 0.12], 0.15 - 0.009 * q, 0.036, 0.05); }
  } else if (hair === "hood") {
    cap(K.OVER, 1.22, 0.36);
    limb(m, K.OVER, p(1), [[0, hy + 0.17, hz - 0.05, 0.108, 0.094], [0, hy + 0.04, hz - 0.055, 0.112, 0.082], [0, hy - 0.05, hz - 0.03, 0.12, 0.09]], 14);
    limb(m, K.GLOW, p(1), Array.from({ length: 9 }, (_, q) => { const a = ((q / 8) - 0.5) * 3.5; return [0.103 * Math.sin(a), hy + 0.12 + 0.128 * Math.cos(a), hz + 0.068, 0.006]; }), 5, true);
  } else if (hair === "hat") {
    back(K.HAIR, 0.0);
    limb(m, K.OVER, p(1), [[0, hy + 0.155, hz + 0.005, 0.178, 0.2], [0, hy + 0.168, hz + 0.003, 0.176, 0.198]], 20);
    limb(m, K.OVER, p(1), [[0, hy + 0.16, hz, 0.094, 0.112], [0, hy + 0.25, hz - 0.004, 0.082, 0.1], [0, hy + 0.275, hz - 0.004, 0.05, 0.07]], 16);
    limb(m, K.BLACK, p(1), [[0, hy + 0.17, hz, 0.0965, 0.1145], [0, hy + 0.195, hz, 0.093, 0.111]], 16);
  }
  if (visor) limb(m, K.GLOW, p(1), [[-0.078, hy + 0.108, hz + 0.02, 0.014], [-0.05, hy + 0.107, hz + 0.082, 0.015], [0, hy + 0.106, hz + 0.104, 0.015], [0.05, hy + 0.107, hz + 0.082, 0.015], [0.078, hy + 0.108, hz + 0.02, 0.014]], 7, true);
  if (look === "crest") limb(m, K.CHROME, p(0), Array.from({ length: 9 }, (_, q) => { const a = (q / 8 - 0.5) * 2.6; const [, cy, cz] = at(0.9); return [0.085 * Math.sin(a), cy - 0.075 * Math.cos(a) + 0.02, cz + 0.115 * Math.cos(a) + 0.01, 0.006]; }), 5, true);
}

const f3 = (v) => `vec3(${v.map((q) => q.toFixed(4)).join(", ")})`;
const dark = (hex, k = 0.36) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * k + [2, 18, 16][(i - 1) / 2]).toString(16).padStart(2, "0")).join("")}`;
const inks = (n, of = (h) => h) => `vec3[](${FOLK.map(({ look }) => ink(of(LOOKS[look].ink[n]))).join(", ")})`;
const INK = ink("#04100e");
const PLACE = /* glsl */ `
  attribute float aKind;
  attribute float aPart;
  uniform float uClock;
  uniform vec4 uSpots[${N}];
  const vec3 NECKS[${N}] = vec3[](${FOLK.map(({ how }) => f3([0, POSES[how].neck[1] + 0.05, POSES[how].neck[2]])).join(", ")});
  const float NODS[${N}] = float[](${FOLK.map(({ how }) => POSES[how].nod.toFixed(3)).join(", ")});
  const float DOES[${N}] = float[](${FOLK.map(({ how }) => `${Object.keys(POSES).indexOf(how)}.0`).join(", ")});
  mat2 turned(float a) { float s = sin(a), c = cos(a); return mat2(c, -s, s, c); }
  void posed(inout vec3 p, inout vec3 n) {
    int who = int(aPart + 0.5) / 4;
    int part = int(aPart + 0.5) - who * 4;
    float w = float(who);
    float does = DOES[who];
    float t = uClock + w * 5.3;
    // A drink, once in nine seconds: up, held, and down again.
    float u = mod(t, 9.0);
    float up = does == 1.0 ? smoothstep(0.0, 0.7, u) * (1.0 - smoothstep(2.6, 3.4, u)) : 0.0;
    if (part == 1) {
      float nod = NODS[who] * (does == 1.0 ? up : 1.0) + (does == 1.0 ? 0.14 * (1.0 - up) : 0.0) + 0.035 * sin(t * 0.9);
      float turn_ = does == 2.0 ? 0.5 : does == 3.0 ? 0.35 * sin(t * 0.7) : 0.28 * sin(t * 0.37) * smoothstep(0.2, 0.6, sin(t * 0.21));
      if (does == 3.0) nod += 0.08 * sin(t * 2.9) * step(0.0, sin(t * 0.8));
      vec3 c = NECKS[who];
      p -= c;
      p.yz = turned(-nod) * p.yz;
      n.yz = turned(-nod) * n.yz;
      p.xz = turned(turn_) * p.xz;
      n.xz = turned(turn_) * n.xz;
      p += c;
    } else if (part == 2 && does == 1.0) {
      vec3 c = vec3(-0.29, 0.58, 0.05);
      float a = 0.95 * (1.0 - up);
      p -= c;
      p.yz = turned(-a) * p.yz;
      n.yz = turned(-a) * n.yz;
      p += c;
    } else if (part == 3 && does == 3.0) {
      vec3 c = vec3(0.178, 0.55, 0.03);
      float a = 0.16 * sin(t * 2.3) * step(0.0, sin(t * 0.8));
      p -= c;
      p.yz = turned(a) * p.yz;
      n.yz = turned(a) * n.yz;
      p += c;
    }
    // Breath; the one asleep has more of it.
    p.y += (does == 2.0 ? 0.011 : 0.004) * sin(t * (does == 2.0 ? 1.1 : 1.7)) * smoothstep(0.15, 0.6, p.y);
    vec4 at = uSpots[who];
    p.xz = turned(at.w) * p.xz;
    n.xz = turned(at.w) * n.xz;
    p += at.xyz;
  }
`;
const VERTEX = /* glsl */ `
  ${PLACE}
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vWho;
  void main() {
    vKind = aKind;
    vBody = position;
    vWho = int(aPart + 0.5) / 4;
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
  varying float vKind;
  varying vec3 vBody;
  varying vec3 vWorld;
  varying vec3 vN;
  flat varying int vWho;
  ${heatTable(KINDS)}
  const vec3 SKINS[${N}] = ${inks(0)};
  const vec3 SKIND[${N}] = ${inks(0, (h) => dark(h, 0.42))};
  const vec3 HAIRS[${N}] = ${inks(1)};
  const vec3 HAIRD[${N}] = ${inks(1, dark)};
  const vec3 TOPS[${N}] = ${inks(2)};
  const vec3 TOPD[${N}] = ${inks(2, dark)};
  const vec3 OVERS[${N}] = ${inks(3)};
  const vec3 OVERD[${N}] = ${inks(3, dark)};
  const vec3 LEGSS[${N}] = ${inks(4)};
  const vec3 LEGSD[${N}] = ${inks(4, dark)};
  const vec2 HEADS[${N}] = vec2[](${FOLK.map(({ how }) => `vec2(${(POSES[how].neck[1] + 0.085).toFixed(4)}, ${(POSES[how].neck[2] + 0.055).toFixed(4)})`).join(", ")});
  const float SHUTS[${N}] = float[](${FOLK.map(({ how }) => (how === "sleeps" ? "1.0" : "0.0")).join(", ")});
  ${STROKES}
  void main() {
    int k = int(floor(vKind + 0.5));
    vec3 n = normalize(vN);
    vec3 o = vWorld - vec3(${at.map((v) => v.toFixed(1)).join(", ")});
    // The lit glass is over the edge of the bar; in the booths, a lamp.
    vec3 key = o.z > 3.0 ? normalize(vec3(0.1, 0.9, -0.5)) : normalize(vec3(0.3, 0.86, 0.42));
    float lit = in_(0.3 - dot(n, key));
    vec3 light;
    vec3 shade;
    if (k == ${K.SKIN} || k == ${K.FACE}) { light = SKINS[vWho]; shade = SKIND[vWho]; }
    else if (k == ${K.HAIR}) { light = HAIRS[vWho]; shade = HAIRD[vWho]; }
    else if (k == ${K.TOP}) { light = TOPS[vWho]; shade = TOPD[vWho]; }
    else if (k == ${K.OVER}) { light = OVERS[vWho]; shade = OVERD[vWho]; }
    else if (k == ${K.LEGS}) { light = LEGSS[vWho]; shade = LEGSD[vWho]; }
    else if (k == ${K.CHROME}) { light = ${ink("#c8f0dc")}; shade = ${ink("#3f7f70")}; }
    else if (k == ${K.BOTTLE}) { light = ${ink("#3f8a4c")}; shade = ${ink("#123420")}; }
    else { light = ${ink("#1f3a34")}; shade = ${ink("#0a1614")}; }
    vec3 SHADE[1] = vec3[](shade);
    vec2 h = vec2(vBody.x, vBody.y - HEADS[vWho].x);
    vec3 col = mix(shade, light, lit);
    float glow = 0.3;
    if (k == ${K.FACE} && vBody.z > HEADS[vWho].y) {
      vec2 m = vec2(abs(h.x), h.y);
      float open = 1.0 - SHUTS[vWho];
      col = mix(col, shade, in_(max(max(h.x - 0.008, -h.x - 0.005), max(h.y - 0.075 + 0.35 * m.x, 0.067 - h.y))));
      col = mix(col, shade, in_(max(h.y - 0.125, 0.108 - h.y)) * 0.6);
      col = eye(col, vec2(m.x - 0.034, h.y - 0.1035), vec2(0.0168, 0.0084), 0.1, open * 0.9, 0.0028, ${ink("#2f6a58")}, ${ink("#e6ffee")}, ${ink("#9fd4bc")});
      col = mix(col, ${INK}, in_(stroke(m, vec2(0.014, 0.1195), vec2(0.054, 0.126), 0.0028)));
      col = mix(col, ${INK}, in_(stroke(h, vec2(-0.018, 0.0405), vec2(0.018, 0.0405), 0.0013)));
      col = mix(col, ${INK}, in_(stroke(m, vec2(0.026, 0.062), vec2(0.033, 0.046), 0.0008)));
    } else if (k == ${K.GLOW}) { glow = 1.0; col = h.y > 0.13 || abs(h.x) > 0.082 ? ${ink("#c2ff5a")} : ${ink("#ff4a38")}; }
    else if (k == ${K.LEGS}) col = mix(col, ${INK}, in_(max(abs(abs(vBody.x) - 0.12) - 0.0014, abs(vBody.z - 0.2) - 0.15)) * step(0.05, vBody.y) * 0.7);
    else if (k == ${K.OVER} || k == ${K.TOP}) {
      col = mix(col, ${INK}, in_(abs(abs(vBody.x) - 0.1 - 0.16 * abs(vBody.y - 0.4)) - 0.0014) * step(vBody.y, 0.62) * 0.7);
      if (k == ${K.OVER} && vWho == 0) col = mix(col, ${ink("#2a3a4a")}, in_(abs(vBody.y - 0.54) - 0.03) * step(vBody.z, 0.0));
    } else if (k == ${K.HAIR}) col = mix(col, mix(light, ${ink("#f0fff0")}, 0.5), in_(abs(h.y - 0.2 + 1.4 * h.x * h.x) - 0.005 - 0.004 * sin(h.x * 190.0)) * step(0.45, fract(h.x * 8.0)) * 0.6);
    if (glow < 0.65) {
      // The tubes behind the bar, cold, along whatever is turned to them.
      vec3 v = normalize(uCam - vWorld);
      float d = 0.56 + dot(n, v) - max(dot(n, normalize(vec3(0.1, 0.35, -1.0))), 0.0);
      col = mix(col, ${ink("#8ffff0")}, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))) * 0.85);
      // And the green line, from under.
      col = mix(col, ${ink("#4fb84a")}, in_(0.62 - dot(n, normalize(vec3(0.0, -0.6, -0.8)))) * step(vBody.y, 0.1) * step(o.z, 3.0) * 0.6);
    }
    col = cityFog(col, vWorld, glow);
    gl_FragColor = vec4(col, ${HEATED.replaceAll("SHADE[k]", "SHADE[0]")});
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
    float px = uScreen.y / 900.0 * mix(1.6, 0.6, smoothstep(5.0, 30.0, gl_Position.w));
    vec2 way = n.xy * uScreen;
    gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
  }
`;

export function* folkModel() {
  const m = sheet();
  for (const [i, who] of FOLK.entries()) {
    guest(m, i, who);
    yield;
  }
  return m.done();
}

export function createFolk(scene, uniforms, { at }) {
  const own = {
    ...uniforms,
    uSpots: { value: FOLK.map(({ at: [x, y, z], yaw }) => new THREE.Vector4(at[0] + x, at[1] + y, at[2] + z, yaw)) },
    uScreen: { value: new THREE.Vector2(1440, 900) },
  };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({ name: "afterlife_folk", uniforms: own, vertexShader: VERTEX, fragmentShader: FRAGMENT(at) }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    name: "afterlife_folk_line",
    uniforms: own,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: HULL,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${INK}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(own.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  const making = folkModel();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, drawn, line);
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
      }
      drawn.geometry.dispose();
    },
  };
}
