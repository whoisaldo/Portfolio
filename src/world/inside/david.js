// src/world/inside/david.js: David Martinez, on his feet: his mother's yellow
// jacket, two sizes too big, its collar up to his jaw; loose dark trousers with a
// panel on each thigh, high shoes on a white sole. His head, his face and the
// jacket are the ones he has on the roof (heroes-model.js davidHead, heroes.js
// DAVID). At home, a brown jumper; at school, a blazer like Katsuo's, in his seat.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { crease } from "../crew-model.js";
import { DAVID } from "../heroes.js";
import { davidHead, limb, wrap } from "../heroes-model.js";
import { NECK, sitter } from "./class-folk.js";
import { TINTED, blinks } from "./figure.js";
import { ink } from "./kit.js";

const UP = 0.89; // the seat of his trousers, which the jacket is told from
const CHIN = [0, 0.65 + UP, 0.03];
const ROUND = 21;
const TOLD = "if (glow < 0.65) col = mix(col, mix(col * 0.9, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.6) * uTint.rgb, uTint.w);";

function* model(m, K, P, home) {
  const { still, torso, head: top, right, left } = P;
  for (const s of [1, -1]) {
    const [h, k, a] = [[s * 0.082, 0.96, -0.02], [s * 0.115, 0.52, 0.025], [s * 0.125, 0.12, -0.01]];
    const on = (u, v, t) => u.map((c, i) => c + (v[i] - c) * t);
    limb(m, K.TROUSER, still, [[...h, 0.102], [...on(h, k, 0.5), 0.092], [...k, 0.076]], 20, true, [crease(0.05, [-s, 0.4, 0.6], 0.06, 0.3), crease(0.97, [0, 0.2, -1], 0.05, 0.3)]);
    limb(m, K.PANEL, still, [[...on(h, k, 0.3), 0.1], [...on(h, k, 0.72), 0.089]], 22);
    limb(m, K.TROUSER, still, [[...k, 0.076], [...on(k, a, 0.4), 0.08], [...on(k, a, 0.84), 0.086], [...a, 0.074]], 20, true, [crease(0.1, [0, 0.1, -1], 0.05, 0.3), crease(0.93, [0, 0, 1], 0.045, 0.34)]);
    limb(m, K.BAND, still, [[...on(k, a, 0.42), 0.086], [...on(k, a, 0.56), 0.0895]], 22);
    limb(m, K.BOOT, still, [[a[0], 0.13, a[2], 0.056], [a[0], 0.06, a[2], 0.054]], 14);
    limb(m, K.BOOT, still, [[a[0], 0.07, a[2] - 0.05, 0.047, 0.045], [a[0] + s * 0.006, 0.075, a[2] + 0.03, 0.051, 0.05], [a[0] + s * 0.014, 0.058, a[2] + 0.11, 0.05, 0.036], [a[0] + s * 0.02, 0.05, a[2] + 0.17, 0.042, 0.025]], 16, true);
    limb(m, K.BAND, still, [[a[0], 0.02, a[2] - 0.055, 0.05, 0.02], [a[0] + s * 0.008, 0.02, a[2] + 0.05, 0.057, 0.02], [a[0] + s * 0.02, 0.022, a[2] + 0.18, 0.046, 0.02]], 16, true);
  }
  limb(m, K.TROUSER, still, [[0, 0.9, -0.02, 0.158, 0.118], [0, 1.02, -0.02, 0.15, 0.112]], 22);
  yield;
  const y = UP;
  if (home) {
    limb(m, K.YELLOW, torso, [[0, -0.03 + y, -0.026, 0.172, 0.126], [0, 0.03 + y, -0.026, 0.184, 0.138], [0, 0.26 + y, -0.024, 0.18, 0.128], [0, 0.44 + y, -0.018, 0.196, 0.124], [0, 0.53 + y, -0.014, 0.18, 0.108], [0, 0.585 + y, -0.004, 0.094, 0.082]], 26, true, [crease(0.12, [0.5, 0.2, 1], 0.05, 0.3), crease(0.3, [-0.6, 0.2, 1], 0.05, 0.3)]);
    limb(m, K.LINING, torso, [[0, 0.576 + y, -0.002, 0.099, 0.087], [0, 0.592 + y, 0, 0.09, 0.08], [0, 0.594 + y, 0.002, 0.07, 0.064]], 22);
  } else {
    limb(m, K.SHIRT, torso, [[0, 0.1 + y, -0.03, 0.14, 0.1], [0, 0.32 + y, -0.02, 0.145, 0.105], [0, 0.5 + y, -0.01, 0.16, 0.09], [0, 0.58 + y, 0, 0.1, 0.07]], 22);
    wrap(m, K.YELLOW, torso, [0, -0.026], [[-0.02 + y, 0.196, 0.15], [0.1 + y, 0.203, 0.155], [0.26 + y, 0.2, 0.146], [0.44 + y, 0.216, 0.138], [0.53 + y, 0.2, 0.12], [0.585 + y, 0.13, 0.1]], 0.3, 0.014);
    wrap(m, K.BAND, torso, [0, -0.026], [[0.205 + y, 0.212, 0.159], [0.265 + y, 0.211, 0.157]], 0.31, 0.012);
    wrap(m, K.YELLOW, torso, [0, -0.012], [[0.545 + y, 0.118, 0.104], [0.6 + y, 0.108, 0.106], [0.67 + y, 0.122, 0.124]], 0.42, 0.018, (f) => 0.03 - 0.035 * Math.max(f, 0));
    wrap(m, K.LINING, torso, [0, -0.012], [[0.56 + y, 0.099, 0.086], [0.66 + y, 0.103, 0.105]], 0.44, 0.006, (f) => 0.028 - 0.035 * Math.max(f, 0));
  }
  yield;
  // His arms down, the hands half shut.
  for (const [s, p] of [[1, left], [-1, right]]) {
    const [a, e, w] = [[s * 0.165, 0.528 + y, -0.01], [s * 0.27, 0.27 + y, -0.03], [s * 0.262, 0.03 + y, 0.06]];
    const on = (u, v, t) => u.map((c, i) => c + (v[i] - c) * t);
    limb(m, K.YELLOW, p, [[...a, 0.07], [s * 0.222, 0.46 + y, -0.012, 0.078], [...on(a, e, 0.7), 0.079], [...e, 0.068]], 18, true, [crease(0.96, [-s, 0.1, 0.6], 0.055, 0.32)]);
    if (!home) limb(m, K.BAND, p, [[...on(a, e, 0.42), 0.0865], [...on(a, e, 0.62), 0.086]], 20);
    limb(m, K.YELLOW, p, [[...e, 0.068], [...on(e, w, 0.4), 0.072], [...on(e, w, 0.8), 0.062], [...on(e, w, 0.9), 0.05]], 18, true, [crease(0.06, [-s, 0.1, 0.6], 0.055, 0.32), crease(0.86, [s, 0, 0.6], 0.045, 0.3)]);
    limb(m, home ? K.YELLOW : K.PANEL, p, [[...on(e, w, 0.88), 0.049], [...on(e, w, 0.98), 0.046]], 16);
    limb(m, K.SKIN_D, p, [[...on(e, w, 0.94), 0.029, 0.026], [...on(e, w, 1.12), 0.034, 0.028], [...on(e, w, 1.28), 0.036, 0.03], [w[0] - s * 0.012, w[1] - 0.12, w[2] + 0.02, 0.026, 0.026]], 11, true);
  }
  limb(m, K.SKIN_D, torso, [[0, 0.57 + y, 0.004, 0.056, 0.05], [0, 0.63 + y, 0.012, 0.05, 0.048], [0, 0.71 + y, 0.014, 0.052, 0.05]], 18);
  yield;
  davidHead(m, K, top, CHIN);
}

/** `rim`, `key`: as figure.js has them; `name`, if there are two of him; `tint`:
 *  the light of a room, if it is not white, or a uniform of it, and how much
 *  (himself.js); `home`: in what he wears there. */
export const davidOf = (rim, { key = [-0.45, 0.5, 0.74], name = "david", edge = 0.14, down = 0, tint = null, uTint = null, home = false } = {}) => ({
  name,
  kinds: ["SKIN_D", "FACE_D", "EAR_D", "HAIR_D", "YELLOW", "BAND", "PANEL", "TROUSER", "SHIRT", "BOOT", "LINING"],
  paint: {
    SKIN_D: ["#d39c84", "#5e3c50"], FACE_D: ["#d39c84", "#5e3c50"], EAR_D: ["#d39c84", "#5e3c50"], HAIR_D: ["#4a3038", "#1b121e"], YELLOW: ["#f4e30d", "#94640f"], BAND: ["#dfe9ea", "#7c8a9c"], PANEL: ["#67898e", "#30425a"],
    TROUSER: ["#46304a", "#1f142a"], SHIRT: ["#2b2637", "#131020"], BOOT: ["#453d50", "#1a1522"], LINING: ["#5fe6ff", "#2f8fd8"],
    ...(home ? { YELLOW: ["#6b4636", "#2c1820"], LINING: ["#ffe24a", "#a8701c"] } : {}),
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 0.98, -0.02], head: [0, 0.67 + UP, 0.015], right: [-0.19, 0.53 + UP, -0.01], left: [0.19, 0.53 + UP, -0.01] },
  chin: CHIN,
  mouth: [0.001, 0.0425, 0.0135],
  key,
  edge,
  rim,
  sees: 0,
  model: (m, K, P) => model(m, K, P, home),
  uniforms: uTint ? { uTint } : {},
  helpers: (K) => `${uTint ? "uniform vec4 uTint;" : ""}${DAVID(K, "(1.0 - uShut)")}`,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.FACE_D}) {
      if (vHead.z > 0.0) col = davidFace(col, vHead.xy, lit);
      if (abs(vHead.x) > 0.035 || vHead.z < 0.0) col = davidSide(col, vHead.zy, lit);
    } else if (${!home} && k == ${K.YELLOW} && vPart == ${P.torso} && vBody.y < ${(UP + 0.6).toFixed(2)}) col = jacket(col, vBody - vec3(0.0, ${UP}, 0.0), lit);
    else if (k == ${K.LINING}) glow = ${home ? "0.3" : "0.7"};
    ${TINTED}${uTint ? TOLD : ""}${tint ? `if (glow < 0.65) col = mix(col, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.28) * vec3(${tint.map((v) => v.toFixed(3)).join(", ")});` : ""}
  `,
  pose(clock) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    return { torso: [0.03 + 0.012 * w(6), 0.02 * w(2), 0], head: [0.05 + down + 0.012 * w(6, 0.2), 0.05 * w(3), 0], right: [0.02 * w(5), 0, -0.02], left: [0.02 * w(5, 0.4), 0, 0.02], shut: blinks(t, [3.1, 8.2, 12.9, 18.4]) };
  },
});

const SAT = [0, NECK[1] + 0.06, NECK[2] + 0.05]; // his chin, in his seat
function* seated(m, K, P) {
  sitter(m, K, P.still, 1.2);
  yield;
  davidHead(m, K, P.head, SAT);
  // The cheap wreath, up on his brow: a green box with a window in it.
  const [x, y, z] = SAT;
  limb(m, K.WREATH, P.head, [[x, y + 0.156, z - 0.004, 0.094, 0.118], [x, y + 0.2, z - 0.006, 0.093, 0.116]], 24);
  limb(m, K.WREATH, P.head, [[x - 0.07, y + 0.182, z + 0.086, 0.026, 0.03], [x - 0.03, y + 0.184, z + 0.116, 0.034, 0.036], [x + 0.03, y + 0.184, z + 0.116, 0.034, 0.036], [x + 0.07, y + 0.182, z + 0.086, 0.026, 0.03]], 8, true);
  for (const s of [1, -1]) limb(m, K.LAMP, P.head, [[x + s * 0.034, y + 0.184, z + 0.14, 0.018, 0.018], [x + s * 0.034, y + 0.184, z + 0.156, 0.016, 0.016]], 4);
}

/** In class, his row's light on him: everything there is teal. */
export const davidAtSchool = (rim, { key }) => ({
  name: "david_school",
  id: "david",
  kinds: ["SKIN", "SKIN_D", "FACE_D", "EAR_D", "HAIR_D", "BLAZER", "RED", "SHIRT", "LEGS", "SHOE", "WREATH", "LAMP"],
  paint: {
    SKIN: ["#4fc8bc", "#17525c"], SKIN_D: ["#4fc8bc", "#17525c"], FACE_D: ["#4fc8bc", "#17525c"], EAR_D: ["#4fc8bc", "#17525c"], HAIR_D: ["#1d3f4c", "#0a1a26"], BLAZER: ["#1b4244", "#08191e"], RED: ["#b83246", "#3f1020"], SHIRT: ["#b8f0ea", "#3f8890"], LEGS: ["#1a3c3c", "#08181b"], SHOE: ["#12282a", "#060f12"],
    WREATH: ["#2fd486", "#0c5a44"], LAMP: ["#0c2a2c", "#06161a"],
  },
  limbs: ["still", "head"],
  from: { head: "still" },
  joints: { head: NECK },
  chin: SAT,
  mouth: [0.001, 0.0425, 0.0135],
  key,
  edge: 0.16,
  rim,
  sees: 0,
  model: seated,
  helpers: (K) => DAVID(K, "(1.0 - uShut)"),
  glsl: (K) => /* glsl */ `
    if (k == ${K.FACE_D}) {
      if (vHead.z > 0.0) col = davidFace(col, vHead.xy, lit);
      if (abs(vHead.x) > 0.035 || vHead.z < 0.0) col = davidSide(col, vHead.zy, lit);
    }
    if (k == ${K.WREATH}) col = mix(col, ${ink("#a8ffd0")}, in_(abs(vHead.y - 0.206) - 0.0025) * lit);
    ${TINTED}if (k <= ${K.HAIR_D}) col = mix(col, vec3(dot(col, vec3(0.3, 0.5, 0.2))) * vec3(0.42, 1.28, 1.2), 0.55);
  `,
  pose(clock) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    return { head: [-0.02 + 0.012 * w(6), -0.16 + 0.06 * w(2), 0.02], shut: 0.3 + 0.7 * blinks(t, [3.1, 8.2, 12.9, 18.4]) };
  },
});
