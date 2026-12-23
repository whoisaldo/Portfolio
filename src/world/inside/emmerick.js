// src/world/inside/emmerick.js: Emmerick Bronson, who minds the door of
// Afterlife: two metres of him in a long dark coat, its collar up and lined pale,
// two bricks of yellow armour on each shoulder; cropped hair, a plate at each
// side of the jaw and a wedge of blue metal between the eyes. A flat hand comes
// up when anybody walks at him.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { arm, legs } from "../crew-model.js";
import { ball, box, head, limb, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.77, 0.055];
const ROUND = 21;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 1.0, knee: 0.54, out: 0.17, r: 0.112, cloth: K.TROUSER, boot: K.BOOT, sole: K.BLACK, high: 0.3 });
  limb(m, K.TROUSER, still, [[0, 0.94, 0, 0.19, 0.14], [0, 1.08, 0, 0.185, 0.14]], 20);
  limb(m, K.BLACK, still, [[0, 1.06, 0, 0.192, 0.146], [0, 1.12, 0, 0.19, 0.144]], 20);
  box(m, K.PLATE, still, [-0.045, 1.055, 0.135], [0.045, 1.125, 0.158]);
  yield;
  limb(m, K.VEST, torso, [[0, 1.1, 0, 0.185, 0.14], [0, 1.28, 0.012, 0.215, 0.158], [0, 1.44, 0.024, 0.25, 0.178], [0, 1.56, 0.004, 0.235, 0.148]], 24);
  limb(m, K.SKIN, torso, [[0, 1.5, 0.018, 0.17, 0.158], [0, 1.6, -0.004, 0.17, 0.118], [0, 1.66, -0.008, 0.1, 0.09], [0, 1.72, 0.01, 0.088, 0.086], [0, 1.82, 0.026, 0.082, 0.084]], 22);
  // The coat, open down the front, to the knee.
  wrap(m, K.COAT, torso, [0, 0], [[0.52, 0.29, 0.24], [0.86, 0.26, 0.205], [1.14, 0.248, 0.19], [1.4, 0.292, 0.208], [1.56, 0.284, 0.176], [1.65, 0.19, 0.13]], 0.62, 0.022, (f) => 0.04 * Math.max(-f, 0));
  wrap(m, K.LINING, torso, [0, 0], [[1.1, 0.238, 0.186], [1.4, 0.268, 0.206], [1.55, 0.236, 0.18]], 0.7, 0.012);
  yield;
  wrap(m, K.COAT, torso, [0, -0.012], [[1.6, 0.19, 0.132], [1.7, 0.186, 0.145], [1.83, 0.212, 0.182]], 0.8, 0.018, (f) => 0.07 * Math.max(-f, 0) - 0.05 * Math.max(f, 0));
  wrap(m, K.LINING, torso, [0, -0.006], [[1.62, 0.176, 0.122], [1.71, 0.172, 0.132], [1.82, 0.196, 0.168]], 0.84, 0.012, (f) => 0.07 * Math.max(-f, 0) - 0.05 * Math.max(f, 0));
  // One arm down; the other's hand up, and flat.
  arm(m, left, K.COAT, [[0.29, 1.53, -0.01], [0.37, 1.24, 0.0], [0.36, 0.98, 0.1]].map((q) => q), [0.108, 0.09, 0.078]);
  limb(m, K.SKIN, left, [[0.36, 0.99, 0.095, 0.05], [0.358, 0.93, 0.115, 0.058, 0.045], [0.35, 0.86, 0.13, 0.06, 0.042], [0.342, 0.81, 0.13, 0.045, 0.03]], 12, true);
  arm(m, right, K.COAT, [[-0.29, 1.53, -0.01], [-0.38, 1.26, 0.08], [-0.34, 1.32, 0.36]], [0.108, 0.09, 0.078]);
  limb(m, K.COAT, right, [[-0.342, 1.316, 0.34, 0.084], [-0.34, 1.33, 0.4, 0.082]], 14);
  limb(m, K.SKIN, right, [[-0.34, 1.33, 0.39, 0.048], [-0.34, 1.36, 0.43, 0.056, 0.036], [-0.34, 1.43, 0.45, 0.062, 0.028], [-0.34, 1.48, 0.45, 0.056, 0.022]], 13, true);
  for (let i = 0; i < 4; i++) limb(m, K.SKIN, right, [[-0.385 + i * 0.03, 1.475, 0.45, 0.0165], [-0.392 + i * 0.034, 1.535, 0.452, 0.016], [-0.396 + i * 0.037, 1.585 - 0.012 * Math.abs(i - 1.5), 0.446, 0.013]], 8, true);
  limb(m, K.SKIN, right, [[-0.29, 1.395, 0.45, 0.02], [-0.25, 1.43, 0.462, 0.018], [-0.232, 1.47, 0.462, 0.014]], 8, true);
  yield;
  for (const [s, p] of [[1, left], [-1, right]]) {
    ball(m, K.COAT, p, [s * 0.285, 1.545, -0.005], [0.118, 0.105, 0.118], 14);
    for (const [y, out] of [[1.5, 0.335], [1.37, 0.366]]) {
      const [a, b] = [s * (out - 0.04), s * (out + 0.105)];
      box(m, K.LIME, p, [Math.min(a, b), y - 0.05, -0.088], [Math.max(a, b), y + 0.052, 0.1]);
    }
  }
  yield;
  const [, y, z] = CHIN;
  head(m, K.FACE, top, [0, y, z], [[0, 0, 0, 0], [0.003, 0.046, 0.086, 0.012], [0.024, 0.068, 0.098, 0.044], [0.062, 0.08, 0.102, 0.086], [0.112, 0.082, 0.1, 0.11], [0.17, 0.083, 0.098, 0.116], [0.215, 0.076, 0.086, 0.108], [0.248, 0.046, 0.054, 0.066], [0.258, 0, 0, 0]], [0.062, 0.078, 0.125, 0.026, 0.0155], 38, 4);
  for (const s of [1, -1]) {
    ball(m, K.SKIN, top, [s * 0.086, y + 0.095, z - 0.012], [0.012, 0.03, 0.02], 8);
    limb(m, K.PLATE, top, [[s * 0.086, y + 0.066, z - 0.0, 0.017, 0.028], [s * 0.081, y + 0.03, z + 0.024, 0.018, 0.028], [s * 0.066, y + 0.004, z + 0.05, 0.015, 0.022]], 4, true);
  }
  limb(m, K.BLUE, top, [[0, y + 0.128, z + 0.103, 0.017, 0.007], [0, y + 0.112, z + 0.112, 0.013, 0.008], [0, y + 0.09, z + 0.121, 0.006, 0.006]], 4, true);
  // Cropped, flat on top.
  ball(m, K.CROP, top, [0, y + 0.158, z - 0.012], [0.09, 0.106, 0.118], 22, 0.52, 1);
  limb(m, K.CROP, top, [[0, y + 0.22, z - 0.008, 0.08, 0.1], [0, y + 0.262, z - 0.004, 0.07, 0.088], [0, y + 0.276, z - 0.004, 0.05, 0.066]], 16);
  limb(m, K.CROP, top, [[0, y + 0.19, z - 0.05, 0.086, 0.076], [0, y + 0.1, z - 0.06, 0.08, 0.058]], 14);
}

export const emmerickOf = (rim) => ({
  name: "emmerick",
  kinds: ["SKIN", "FACE", "CROP", "COAT", "LINING", "VEST", "TROUSER", "BOOT", "BLACK", "PLATE", "BLUE", "LIME"],
  paint: {
    SKIN: ["#94e8a4", "#36805f"], FACE: ["#94e8a4", "#36805f"], CROP: ["#3c6a62", "#142a28"], COAT: ["#29453e", "#0a1614"], LINING: ["#8a9a84", "#36483e"], VEST: ["#2a4c4a", "#0e1f1f"], TROUSER: ["#203832", "#0a1513"], BOOT: ["#1c302c", "#0a1412"], BLACK: ["#14231f", "#080f0e"],
    PLATE: ["#7fb8b0", "#2c5654"], BLUE: ["#4fc8f0", "#1f5a80"], LIME: ["#c2ec3a", "#55861a"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.08, 0], head: [0, 1.78, 0.0], right: [-0.28, 1.53, 0], left: [0.28, 1.53, 0] },
  chin: CHIN,
  mouth: [0, 0.0385, 0.021],
  key: [-0.74, 0.52, 0.42],
  edge: 0.22,
  rim,
  sees: 7,
  close: 2.3,
  model,
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN} && vPart == ${P.torso}) { lit *= 1.0 - in_(-0.04 + 0.4 * vHead.x - vHead.y); col = mix(shade, LIT[k], lit); }
    if (k == ${K.SKIN} && vPart == ${P.torso} && vBody.z > 0.05) col = line_(col, max(abs(vBody.x) - 0.0014, abs(vBody.y - 1.5) - 0.05));
    if (k == ${K.VEST} && vBody.z > 0.05) { col = mix(col, LIT[${K.SKIN}] * 0.8, in_(abs(vBody.y - 1.462 - 1.7 * vBody.x * vBody.x) - 0.006)); col = mix(col, ${ink("#0c1b1b")}, in_(vBody.y - 1.27 - 0.35 * abs(vBody.x) + 0.12 * step(0.07, abs(vBody.x)))); }
    if (k == ${K.FACE} && vHead.z > 0.0) {
      col = mix(col, shade, in_(max(m.x - 0.018, max(vHead.y - 0.08 + 0.35 * m.x, 0.066 - vHead.y))));
      col = mix(col, shade, in_(max(vHead.y - 0.122, max(0.103 - vHead.y, m.x - 0.055))) * 0.85);
      col = eye(col, vec2(m.x - 0.0345, vHead.y - 0.1055), vec2(0.0155, 0.007), 0.06, (1.0 - uShut) * 0.8, 0.0034, ${ink("#2c5a4a")}, ${ink("#e2ffe8")}, ${ink("#9ad0b8")});
      col = line_(col, stroke(m, vec2(0.016, 0.1165), vec2(0.055, 0.124), 0.0042));
      col = line_(col, stroke(vHead.xy, vec2(-0.024, 0.0385), vec2(0.024, 0.0385), 0.0014));
      col = line_(col, stroke(m, vec2(0.024, 0.0385), vec2(0.029, 0.033), 0.0011));
      col = line_(col, stroke(m, vec2(0.012, 0.0265), vec2(0.0, 0.0275), 0.001));
      col = line_(col, stroke(m, vec2(0.026, 0.066), vec2(0.037, 0.045), 0.0011));
      col = line_(col, stroke(m, vec2(0.004, 0.148), vec2(0.036, 0.151), 0.0008));
    } else if (k == ${K.LIME}) {
      col = mix(col, ${ink("#f2ffb0")}, in_(abs(dot(n, normalize(vec3(0.0, 1.0, 0.35))) - 0.9) - 0.05) * lit);
    } else if (k == ${K.COAT}) {
      col = mix(col, ${ink("#6fae96")}, in_(abs(dot(n, normalize(vec3(0.7, 0.5, 0.4))) - 0.965) - 0.012) * lit * 0.8);
      if (vPart == ${P.torso} && vBody.y < 1.6) col = line_(col, max(rect_(vec2(abs(vBody.x) - 0.2, vBody.y - 1.34), vec2(0.045, 0.06)), 0.0) + max(-rect_(vec2(abs(vBody.x) - 0.2, vBody.y - 1.34), vec2(0.045, 0.06)) - 0.0024, 0.0));
    } else if (k == ${K.PLATE}) col = line_(col, abs(fract(vHead.y * 30.0) - 0.5) / 30.0 - 0.0008);
  `,
  helpers: () => "float rect_(vec2 p, vec2 r) { vec2 q = abs(p) - r; return max(q.x, q.y); }",
  pose(clock, { look, near }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (turns, off = 0) => Math.sin(((t / ROUND) * turns + off) * Math.PI * 2);
    return {
      torso: [0.01 * w(5), 0.18 * look, 0],
      head: [0.1 + 0.03 * near + 0.01 * w(5, 0.2), look * 0.7 + 0.25 * w(2) * (1 - near), 0],
      right: [0.92 * (1 - near) + 0.02 * w(5, 0.1), 0, 0],
      left: [0.02 * w(4), 0, 0.02 * w(4, 0.3)],
      shut: blinks(t, [3.3, 8.9, 14.2, 18.8]),
    };
  },
});
