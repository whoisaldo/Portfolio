// src/world/inside/falco.js: Falco, who drives for Maine's crew: brown hair
// parted in the middle and out over his ears, a moustache that turns up at its
// ends, a bit of steel under the lip; a white shirt to the neck, a waistcoat in
// two browns with straps over it, a belt of rounds, and one arm of metal, the
// right, with its sleeve rolled.
//
// At the origin, facing +z, the left hand at +x, in metres. `say`: `turn` and
// `nod` his head.
import { arm, crease, legs } from "../crew-model.js";
import { ball, box, fingers, head, limb, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { TINTED, blinks } from "./figure.js";

const CHIN = [0, 1.535, 0.045];
const ROUND = 22;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 0.95, knee: 0.52, out: 0.115, r: 0.094, cloth: K.TROUSER, boot: K.SHOE, sole: K.BLACK, high: 0.26 });
  limb(m, K.TROUSER, still, [[0, 0.88, 0, 0.158, 0.118], [0, 1.0, 0, 0.152, 0.114]], 20);
  // Rounds round his hips, and what they are for.
  limb(m, K.BLACK, still, [[0, 0.975, 0, 0.162, 0.124], [0, 1.02, 0, 0.16, 0.122]], 20);
  for (let i = 0; i < 16; i++) { const a = -1.5 + i * 0.2; box(m, K.ROUND, still, [Math.sin(a) * 0.168 - 0.008, 0.965, Math.cos(a) * 0.13 - 0.008], [Math.sin(a) * 0.168 + 0.008, 1.03, Math.cos(a) * 0.13 + 0.008]); }
  limb(m, K.STRAP, still, [[-0.185, 0.98, 0.0, 0.03, 0.05], [-0.2, 0.76, 0.01, 0.026, 0.045]], 8);
  yield;
  limb(m, K.SHIRT, torso, [[0, 1.0, 0, 0.142, 0.106], [0, 1.18, 0.004, 0.152, 0.114], [0, 1.34, 0.012, 0.178, 0.124], [0, 1.44, 0.0, 0.16, 0.1], [0, 1.5, 0, 0.082, 0.072]], 24);
  // The shirt's collar, up; the waistcoat, open on three pairs of buttons; two
  // straps, darker, over the shoulders and down.
  limb(m, K.SHIRT, torso, [[0, 1.47, 0.0, 0.074, 0.07], [0, 1.555, 0.012, 0.067, 0.066]], 18);
  wrap(m, K.VEST, torso, [0, 0], [[0.94, 0.16, 0.124], [1.16, 0.162, 0.123], [1.34, 0.187, 0.134], [1.43, 0.172, 0.113], [1.475, 0.12, 0.09]], 0.36, 0.014, (f) => 0.02 * Math.max(-f, 0));
  for (const s of [1, -1]) {
    limb(m, K.STRAP, torso, [[s * 0.1, 0.96, 0.125, 0.026, 0.01], [s * 0.112, 1.2, 0.128, 0.026, 0.01], [s * 0.112, 1.38, 0.124, 0.026, 0.01], [s * 0.118, 1.462, 0.05, 0.026, 0.012], [s * 0.11, 1.45, -0.06, 0.026, 0.012], [s * 0.07, 1.3, -0.128, 0.026, 0.01], [s * 0.05, 1.0, -0.12, 0.026, 0.01]], 8, true);
    box(m, K.CHROME, torso, [s * 0.112 - 0.017, 1.27, 0.128], [s * 0.112 + 0.017, 1.3, 0.146]);
  }
  yield;
  // The left in its sleeve, its thumb in his belt; the right in metal from the
  // elbow down, and that on the strap over his hip.
  arm(m, left, K.SHIRT, [[0.19, 1.42, -0.004], [0.34, 1.21, -0.06], [0.205, 1.045, 0.1]], [0.076, 0.064, 0.05]);
  limb(m, K.SKIN, left, [[0.21, 1.05, 0.095, 0.034], [0.165, 1.01, 0.135, 0.042, 0.026], [0.135, 0.985, 0.15, 0.036, 0.02]], 10, true);
  fingers(m, K.SKIN, left, 0.0118, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.4, 0.8, 1.1].map((t) => [0.142 + f * 0.018 - 0.012 * t, 0.985 - 0.055 * t + f * 0.006, 0.158 - 0.006 * t])));
  limb(m, K.SHIRT, right, [[-0.19, 1.42, -0.004, 0.074], [-0.25, 1.3, -0.024, 0.076], [-0.292, 1.19, -0.042, 0.068]], 16, true, [crease(0.9, [0.4, 0.2, 1], 0.05, 0.3)]);
  limb(m, K.SHIRT, right, [[-0.276, 1.235, -0.034, 0.076], [-0.296, 1.175, -0.044, 0.076]], 14);
  const [e, w] = [[-0.302, 1.155, -0.046], [-0.232, 1.035, 0.12]];
  const on = (t) => e.map((v, i) => v + (w[i] - v) * t);
  limb(m, K.BLACK, right, [[...e, 0.044], [...on(0.12), 0.05]], 10);
  limb(m, K.CHROME, right, [[...on(0.1), 0.052], [...on(0.4), 0.055], [...on(0.85), 0.04]], 8);
  for (const t of [0.24, 0.5, 0.72]) limb(m, K.BLACK, right, [[...on(t), 0.0565 - t * 0.012], [...on(t + 0.05), 0.0555 - t * 0.012]], 8);
  limb(m, K.CHROME, right, [[...on(0.88), 0.034, 0.03], [...on(1.12), 0.042, 0.026], [...on(1.3), 0.04, 0.022]], 8, true);
  fingers(m, K.CHROME, right, 0.0115, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.4, 0.8, 1.1].map((t) => [w[0] + f * 0.021, w[1] - 0.045 - 0.036 * t - 0.03 * t * t, w[2] + 0.06 + 0.05 * t - 0.03 * t * t])));
  yield;
  limb(m, K.SKIN, torso, [[0, 1.46, 0.006, 0.05], [0, 1.6, 0.02, 0.048]], 14);
  const [, y, z] = CHIN;
  head(m, K.FACE, top, [0, y, z], [[0, 0, 0, 0], [0.003, 0.034, 0.082, 0.01], [0.02, 0.05, 0.092, 0.036], [0.054, 0.066, 0.096, 0.072], [0.095, 0.075, 0.097, 0.094], [0.145, 0.078, 0.095, 0.104], [0.195, 0.074, 0.085, 0.1], [0.23, 0.045, 0.053, 0.06], [0.24, 0, 0, 0]], [0.062, 0.077, 0.122, 0.03, 0.014], 40, 4);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.079, y + 0.094, z - 0.012], [0.011, 0.028, 0.019], 8);
  // The moustache, thick, and up at its ends; steel under the lip.
  for (const s of [1, -1]) limb(m, K.HAIR, top, [[0, y + 0.0585, z + 0.108, 0.01, 0.009], [s * 0.016, y + 0.0575, z + 0.109, 0.013, 0.011], [s * 0.034, y + 0.0475, z + 0.098, 0.0125, 0.01], [s * 0.05, y + 0.0455, z + 0.081, 0.008, 0.007], [s * 0.06, y + 0.056, z + 0.071, 0.0022, 0.002]], 9, true);
  limb(m, K.CHROME, top, [[0, y + 0.029, z + 0.096, 0.004, 0.004], [0, y + 0.012, z + 0.09, 0.004, 0.004]], 6);
  limb(m, K.CHROME, top, [[-0.013, y + 0.03, z + 0.095, 0.0035], [0.013, y + 0.03, z + 0.095, 0.0035]], 6);
  yield;
  // Parted down the middle; out over the ears, and turned up there.
  ball(m, K.HAIR, top, [0, y + 0.146, z - 0.022], [0.09, 0.112, 0.114], 24, 0.5, 1);
  ball(m, K.HAIR, top, [0, y + 0.1, z - 0.054], [0.092, 0.112, 0.082], 18, 0.12, 0.8);
  for (const s of [1, -1]) {
    limb(m, K.HAIR, top, [[s * 0.006, y + 0.245, z + 0.036, 0.022, 0.018], [s * 0.034, y + 0.222, z + 0.085, 0.032, 0.018], [s * 0.066, y + 0.178, z + 0.082, 0.028, 0.02], [s * 0.088, y + 0.12, z + 0.05, 0.019, 0.028], [s * 0.1, y + 0.076, z + 0.026, 0.005, 0.01]], 10, true);
    limb(m, K.HAIR, top, [[s * 0.03, y + 0.232, z + 0.06, 0.022, 0.014], [s * 0.052, y + 0.184, z + 0.104, 0.02, 0.01], [s * 0.066, y + 0.146, z + 0.098, 0.004, 0.004]], 8, true);
    for (const [a, b, c, d] of [[0.092, 0.13, -0.03, 0.03], [0.086, 0.08, -0.06, 0.034], [0.06, 0.04, -0.09, 0.034]]) limb(m, K.HAIR, top, [[s * a * 0.8, y + b + 0.06, z + c, d], [s * a * 1.08, y + b, z + c, d], [s * a * 1.18, y + b - 0.05, z + c - 0.006, d * 0.72], [s * a * 1.5, y + b - 0.07, z + c - 0.012, 0.004]], 9, true);
    // Side-whiskers.
    limb(m, K.HAIR, top, [[s * 0.076, y + 0.12, z + 0.022, 0.008, 0.017], [s * 0.074, y + 0.07, z + 0.03, 0.008, 0.017], [s * 0.066, y + 0.05, z + 0.044, 0.003, 0.006]], 8, true);
  }
}

export const falcoOf = (rim, { key = [-0.45, 0.5, 0.74], name = "falco", edge = 0.2, tint = null } = {}) => ({
  name,
  kinds: ["SKIN", "FACE", "HAIR", "SHIRT", "VEST", "STRAP", "TROUSER", "SHOE", "CHROME", "BLACK", "ROUND"],
  paint: {
    SKIN: ["#dca684", "#7c4a48"], FACE: ["#dca684", "#7c4a48"], HAIR: ["#4a3230", "#1c1218"], SHIRT: ["#efe9e2", "#948aa4"], VEST: ["#8a4a36", "#3a1c22"], STRAP: ["#4c2c2c", "#1c1016"], TROUSER: ["#4e3834", "#1e1418"], SHOE: ["#a8744c", "#4a2c26"], CHROME: ["#c4ccd8", "#565c74"], BLACK: ["#2a2228", "#100c12"], ROUND: ["#f0c040", "#8a5c1c"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.56, 0.005], right: [-0.19, 1.42, 0], left: [0.19, 1.42, 0] },
  chin: CHIN,
  mouth: [0, 0.0385, 0.0165],
  key,
  edge,
  rim,
  sees: 6,
  close: 2.2,
  model,
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN} && vPart == ${P.torso}) { lit *= 1.0 - in_(-0.03 + 0.3 * vHead.x - vHead.y); col = mix(shade, LIT[k], lit); }
    if (k == ${K.VEST} && vBody.z > 0.0) {
      col = mix(col, mix(${ink("#4a2430")}, ${ink("#b0684a")}, lit), in_(abs(vBody.x) - 0.075 - 0.02 * step(1.3, vBody.y)) * step(vBody.y, 1.42));
      col = line_(col, abs(abs(vBody.x) - 0.078) - 0.0012);
      for (int i = 0; i < 3; i++) col = mix(col, ${ink("#241418")}, in_(max(abs(abs(vBody.x) - 0.06) - 0.008, abs(vBody.y - 1.08 - 0.09 * float(i)) - 0.012)));
    } else if (k == ${K.SHIRT} && vPart == ${P.torso} && vBody.z > 0.0) col = line_(col, abs(vBody.x) - 0.0014);
    else if (k == ${K.CHROME}) col = mix(col, ${ink("#ffffff")}, in_(0.84 - dot(n, normalize(vec3(0.2, 0.7, 0.6)))) * lit);
    else if (k == ${K.HAIR} && vHead.y > 0.09) col = mix(col, ${ink("#8a6048")}, in_(abs(vHead.y - 0.2 + 1.2 * vHead.x * vHead.x) - 0.007) * lit * step(0.02, abs(vHead.x)));
    if (k == ${K.FACE} && vHead.z > 0.0) {
      col = mix(col, shade, in_(max(m.x - 0.0185, max(vHead.y - 0.074 + 0.35 * m.x, 0.058 - vHead.y))));
      col = mix(col, shade, in_(fringed(vHead.x, 0.166, 0.02, 14.0) - vHead.y));
      col = mix(col, shade, in_(max(stroke(m, vec2(0.066, 0.08), vec2(0.044, 0.028), 0.011), 0.026 - m.x)) * 0.7);
      col = eye(col, vec2(m.x - 0.0335, vHead.y - 0.1005), vec2(0.0158, 0.0072), 0.04, (1.0 - uShut) * 0.86, 0.0024, ${ink("#5a3a2c")}, ${ink("#f4efe8")}, ${ink("#b8a8b4")});
      col = line_(col, stroke(m, vec2(0.013, 0.118), vec2(0.034, 0.1245), 0.0046));
      col = line_(col, stroke(m, vec2(0.034, 0.1245), vec2(0.056, 0.1195), 0.0032));
      col = line_(col, stroke(vHead.xy, vec2(-0.018, 0.0385), vec2(0.018, 0.0385), 0.0012));
      col = line_(col, stroke(m, vec2(0.02, 0.07), vec2(0.036, 0.056), 0.0009));
      for (int i = 0; i < 2; i++) col = mix(col, shade, in_(stroke(m, vec2(0.052, 0.088 - 0.008 * float(i)), vec2(0.064, 0.09 - 0.012 * float(i)), 0.0008)));
    }
    ${TINTED}${tint ? `if (glow < 0.65) col = mix(col, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.28) * vec3(${tint.map((c) => c.toFixed(3)).join(", ")});` : ""}
  `,
  pose(clock, { look, near, turn = 0, nod = 0 }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (f, off = 0) => Math.sin(((t / ROUND) * f + off) * Math.PI * 2);
    return {
      torso: [0.02 + 0.01 * w(6), 0.14 * look, 0.012 * w(3)],
      head: [0.06 + nod + 0.012 * w(6, 0.2), look * 0.75 + turn + 0.16 * w(2) * (1 - near), 0.02 * w(3, 0.4)],
      right: [0.05 + 0.03 * w(4), 0, -0.03],
      left: [0.02 * w(5, 0.3), 0, 0.03],
      shut: blinks(t, [2.7, 7.9, 12.2, 17.5, 20.1]),
    };
  },
});
