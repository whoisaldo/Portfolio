// src/world/inside/psycho.js: whoever he was: a man who sleeps on a container in
// Watson: long, grey, starved; what is left of a crest; a coat to his boots with
// nothing under it but his own chest, and that is open, and lit from inside. In
// "Lucky You" nobody ever asks his name. When Pilar is funny at him the right
// arm comes up, and it is not an arm.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { arm, legs, skull } from "../crew-model.js";
import { ball, head, limb, spike, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.6, 0.1];

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 0.98, knee: 0.52, out: 0.13, r: 0.07, cloth: K.RAG, boot: K.BOOT, sole: K.BOOT, high: 0.3 });
  limb(m, K.RAG, still, [[0, 0.88, 0, 0.13, 0.1], [0, 1.02, 0, 0.12, 0.09]], 16);
  yield;
  // Ribs one could count; the hole between them.
  limb(m, K.SKIN, torso, [[0, 0.98, 0, 0.105, 0.078], [0, 1.12, 0.004, 0.1, 0.074], [0, 1.3, 0.02, 0.135, 0.1], [0, 1.44, 0.014, 0.15, 0.092], [0, 1.52, 0, 0.09, 0.066]], 24);
  for (let i = 0; i < 5; i++) for (const s of [1, -1]) limb(m, K.SKIN, torso, [[s * 0.128, 1.19 + i * 0.047, 0.03, 0.009], [s * 0.1, 1.175 + i * 0.047, 0.09, 0.009], [s * 0.052, 1.17 + i * 0.047, 0.114, 0.008]], 5, true);
  limb(m, K.HOLE, torso, [[0, 1.16, 0.074, 0.016, 0.02], [0, 1.27, 0.09, 0.034, 0.026], [0, 1.38, 0.088, 0.026, 0.024], [0, 1.43, 0.08, 0.008, 0.012]], 12);
  for (let i = 0; i < 4; i++) for (const s of [1, -1]) ball(m, K.CORE, torso, [s * 0.013, 1.21 + i * 0.05, 0.112 - 0.004 * Math.abs(i - 1.5)], [0.011, 0.015, 0.01], 8);
  wrap(m, K.COAT, torso, [0, -0.01], [[0.36, 0.25, 0.2], [0.7, 0.21, 0.165], [1.0, 0.18, 0.14], [1.28, 0.196, 0.142], [1.46, 0.2, 0.125], [1.54, 0.12, 0.09]], 0.7, 0.018, (f) => 0.05 * Math.max(-f, 0));
  wrap(m, K.COAT, torso, [0, -0.02], [[1.5, 0.125, 0.09], [1.6, 0.12, 0.1], [1.67, 0.145, 0.125]], 0.85, 0.014, (f) => 0.05 * Math.max(-f, 0));
  yield;
  arm(m, left, K.COAT, [[0.2, 1.46, 0], [0.27, 1.19, -0.02], [0.24, 0.93, 0.07]], [0.066, 0.055, 0.05]);
  limb(m, K.SKIN, left, [[0.24, 0.94, 0.065, 0.026], [0.238, 0.88, 0.08, 0.034, 0.02], [0.232, 0.8, 0.095, 0.026, 0.014]], 9, true);
  // The other: sleeve torn to the elbow, and from there on a barrel that opens.
  arm(m, right, K.COAT, [[-0.2, 1.46, 0], [-0.24, 1.38, 0.22], [-0.22, 1.42, 0.36]], [0.066, 0.058, 0.06]);
  limb(m, K.STEEL, right, [[-0.22, 1.42, 0.34, 0.05], [-0.215, 1.43, 0.46, 0.066], [-0.21, 1.44, 0.6, 0.058], [-0.206, 1.445, 0.72, 0.07]], 14);
  limb(m, K.HOLE, right, [[-0.206, 1.445, 0.715, 0.05], [-0.205, 1.446, 0.73, 0.05]], 14);
  limb(m, K.CORE, right, [[-0.206, 1.445, 0.728, 0.03], [-0.205, 1.446, 0.734, 0.026]], 12);
  for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.4; const [c, s] = [Math.cos(a), Math.sin(a)]; limb(m, K.STEEL, right, [[-0.215 + c * 0.05, 1.43 + s * 0.05, 0.44, 0.014], [-0.21 + c * 0.12, 1.44 + s * 0.12, 0.56, 0.018], [-0.206 + c * 0.125, 1.445 + s * 0.125, 0.7, 0.007]], 5, true); }
  yield;
  const [, y, z] = CHIN;
  limb(m, K.SKIN, torso, [[0, 1.48, 0.01, 0.042], [0, 1.6, 0.055, 0.04]], 12);
  head(m, K.FACE, top, [0, y, z], skull(0.071, 0.094, 1.06), [0.064, 0.08, 0.132, 0.03, 0.0115], 32, 3);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.075, y + 0.094, z - 0.012], [0.013, 0.034, 0.02], 8);
  for (let i = 0; i < 5; i++) { const a = -0.5 + i * 0.42; spike(m, K.HAIR, top, [0.004 * (i % 2 ? 1 : -1), y + 0.16 + 0.1 * Math.cos(a), z - 0.01 - 0.1 * Math.sin(a)], [i % 2 ? 0.25 : -0.2, Math.cos(a), -Math.sin(a)], 0.055 + 0.02 * (i % 3), 0.02, 0.1); }
  for (const s of [1, -1]) limb(m, K.HAIR, top, [[s * 0.066, y + 0.16, z - 0.06, 0.014, 0.03], [s * 0.074, y + 0.02, z - 0.07, 0.016, 0.026], [s * 0.066, y - 0.12, z - 0.05, 0.004]], 7, true);
}

export const psychoOf = (rim) => ({
  name: "psycho",
  kinds: ["SKIN", "FACE", "HAIR", "COAT", "RAG", "BOOT", "STEEL", "HOLE", "CORE"],
  paint: {
    SKIN: ["#c8b8a0", "#4a4450"], FACE: ["#c8b8a0", "#4a4450"], HAIR: ["#9a9488", "#3a3640"], COAT: ["#5a5340", "#1f1c22"], RAG: ["#4a4438", "#1a181e"], BOOT: ["#33302c", "#121116"],
    STEEL: ["#a8b0b0", "#3c4450"], HOLE: ["#0a120e", "#040806"], CORE: ["#8affb0", "#8affb0"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.0, 0], head: [0, 1.58, 0.05], right: [-0.2, 1.46, 0], left: [0.2, 1.46, 0] },
  chin: CHIN,
  mouth: null, // (his own, below)
  key: [-0.72, 0.5, 0.45],
  edge: 0.24,
  rim,
  sees: 0,
  close: 9,
  model,
  helpers: () => "uniform float uBlaze; uniform float uUp;",
  glsl: (K) => /* glsl */ `
    if (k == ${K.FACE} && vHead.z > 0.0) {
      vec2 m = vec2(abs(vHead.x), vHead.y);
      // Sunk: under the brow, under the cheek, all of the mouth.
      col = mix(col, shade, in_(oval(m - vec2(0.034, 0.106), vec2(0.026, 0.02))));
      col = mix(col, shade, in_(max(stroke(m, vec2(0.03, 0.07), vec2(0.052, 0.04), 0.009), -1.0)));
      col = eye(col, vec2(m.x - 0.033, vHead.y - 0.1045), vec2(0.0145, 0.0084), 0.0, (1.0 - uShut), 0.0026, ${ink("#1c1a18")}, ${ink("#f0ecd8")}, ${ink("#b8b4a0")});
      col = line_(col, stroke(m, vec2(0.012, 0.118), vec2(0.05, 0.13), 0.0028));
      float gape = oval(vHead.xy - vec2(0.0, 0.032), vec2(0.02, 0.006 + 0.01 * uUp));
      col = mix(col, ${ink("#1a0c10")}, in_(gape));
      col = mix(col, ${ink("#d8d0b0")}, in_(max(gape + 0.001, abs(vHead.y - 0.037 - 0.006 * uUp) - 0.0022)) * step(0.3, fract(vHead.x * 160.0)));
      col = line_(col, abs(gape) - 0.0009);
      for (int i = 0; i < 3; i++) col = line_(col, stroke(m, vec2(0.008, 0.146 + 0.012 * float(i)), vec2(0.044, 0.149 + 0.012 * float(i)), 0.0007));
    } else if (k == ${K.CORE}) glow = 1.0;
    else if (k == ${K.STEEL}) col = line_(col, abs(fract(vBody.z * 16.0) - 0.5) / 16.0 - 0.0012);
    if (k == ${K.CORE}) col = mix(${ink("#2f9a5c")}, ${ink("#e0ffe8")}, max(uUp, 0.5 + 0.5 * sin(vBody.y * 60.0)));
    col = mix(col, ${ink("#d8ffe0")} * (0.35 + 0.65 * lit), uBlaze * 0.8);
  `,
  pose(clock, { up = 0 }) {
    const t = clock;
    // Swaying, muttering; and then not at all.
    const w = 1 - up;
    return { torso: [0.12 - 0.1 * up + 0.03 * w * Math.sin(t * 0.8), 0.1 * w * Math.sin(t * 0.5), 0.03 * w * Math.sin(t * 0.6)], head: [0.24 - 0.14 * up + 0.04 * w * Math.sin(t * 1.9), 0.4 * w * Math.sin(t * 0.7), 0.12 * w], right: [1.35 * w - 0.34 * up, 0.16 * up, 0], left: [0.04 * Math.sin(t), 0, 0], shut: w * blinks(t % 11, [2, 5.5, 9]) };
  },
});
