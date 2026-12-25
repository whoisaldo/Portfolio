// src/world/inside/douglas.js: Douglas, of Arasaka's counter-intelligence, who
// bought Lucy from Faraday and will not say thank you: a dark suit with a collar to
// his jaw and one white square of shirt, white plate from the lip down, a wide red
// visor in a white frame, and over that a band of yellow blocks round his skull.
//
// At the origin, facing +z, the left hand at +x, in metres.
import { arm, fist, legs, skull } from "../crew-model.js";
import { TINTED } from "./figure.js";
import { ball, box, fingers, head, limb, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";

const CHIN = [0, 1.63, 0.045];

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 1.0, knee: 0.54, out: 0.105, r: 0.088, cloth: K.SUIT, boot: K.BLACK, sole: K.BLACK, high: 0.14 });
  limb(m, K.SUIT, still, [[0, 0.93, 0, 0.155, 0.116], [0, 1.05, 0, 0.15, 0.112]], 18);
  yield;
  limb(m, K.SHIRT, torso, [[0, 1.05, 0, 0.14, 0.104], [0, 1.26, 0.008, 0.16, 0.12], [0, 1.42, 0.012, 0.18, 0.12], [0, 1.52, 0, 0.12, 0.085]], 22);
  wrap(m, K.SUIT, torso, [0, 0], [[0.86, 0.185, 0.146], [1.1, 0.166, 0.128], [1.36, 0.202, 0.142], [1.49, 0.2, 0.122], [1.555, 0.11, 0.088]], 0.015, 0.016);
  // The collar, high and shut but at the front.
  wrap(m, K.BLACK, torso, [0, 0.0], [[1.53, 0.086, 0.078], [1.62, 0.082, 0.078], [1.66, 0.092, 0.09]], 0.3, 0.012);
  for (const [s, p] of [[1, left], [-1, right]]) {
    // (One arm down; the other hand up before him, weighing what he is told.)
    const [e, w] = s > 0 ? [[0.3, 1.24, -0.03], [0.285, 1.0, 0.07]] : [[-0.325, 1.255, -0.045], [-0.2, 1.17, 0.2]];
    arm(m, p, K.SUIT, [[s * 0.21, 1.47, 0], e, w], [0.078, 0.064, 0.054]);
    if (s > 0) fist(m, p, K.WHITE, [w[0], w[1] - 0.05, w[2] + 0.02], 0.036, s);
    else {
      limb(m, K.WHITE, p, [[...w, 0.034, 0.028], [w[0] + 0.03, w[1] + 0.006, w[2] + 0.05, 0.044, 0.02], [w[0] + 0.042, w[1] + 0.008, w[2] + 0.082, 0.042, 0.017]], 9, true);
      fingers(m, K.WHITE, p, 0.0115, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.4, 0.8, 1.1].map((t) => [w[0] + 0.044 + f * 0.021 + 0.012 * t, w[1] + 0.01 + 0.022 * t, w[2] + 0.085 + 0.058 * t])));
    }
  }
  yield;
  limb(m, K.SKIN, torso, [[0, 1.5, 0.004, 0.054], [0, 1.68, 0.016, 0.052]], 14);
  const [, y, z] = CHIN;
  head(m, K.FACE, top, [0, y, z], skull(0.079, 0.096, 1.02), [0.062, 0.077, 0.122, 0.024, 0.013], 34, 3);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.081, y + 0.094, z - 0.012], [0.011, 0.028, 0.019], 8);
  // The visor: a frame, and what looks out of it; the plate on his chin.
  limb(m, K.WHITE, top, [[-0.088, y + 0.112, z + 0.018, 0.012, 0.03], [-0.062, y + 0.112, z + 0.082, 0.012, 0.03], [0, y + 0.112, z + 0.114, 0.012, 0.03], [0.062, y + 0.112, z + 0.082, 0.012, 0.03], [0.088, y + 0.112, z + 0.018, 0.012, 0.03]], 8, true);
  limb(m, K.RED, top, [[-0.07, y + 0.112, z + 0.078, 0.009, 0.017], [-0.036, y + 0.112, z + 0.112, 0.009, 0.019], [0, y + 0.112, z + 0.126, 0.009, 0.02], [0.036, y + 0.112, z + 0.112, 0.009, 0.019], [0.07, y + 0.112, z + 0.078, 0.009, 0.017]], 8, true);
  for (let i = 0; i < 7; i++) {
    const a = -1.65 + i * 0.55;
    box(m, i % 2 ? K.GOLD : K.GOLD2, top, [Math.sin(a) * 0.086 - 0.02, y + 0.19, z - 0.012 + Math.cos(a) * 0.1 - 0.02], [Math.sin(a) * 0.086 + 0.02, y + 0.236, z - 0.012 + Math.cos(a) * 0.1 + 0.02]);
  }
}

export const douglasOf = (rim, { key = [-0.45, 0.5, 0.74], tint = null } = {}) => ({
  name: "douglas",
  kinds: ["SKIN", "FACE", "SUIT", "SHIRT", "BLACK", "WHITE", "RED", "GOLD", "GOLD2"],
  paint: { SKIN: ["#7a5444", "#2c1e28"], FACE: ["#7a5444", "#2c1e28"], SUIT: ["#4a4858", "#17161f"], SHIRT: ["#f4f4f8", "#9aa0b4"], BLACK: ["#26262f", "#0c0c12"], WHITE: ["#eef0f4", "#8a92a8"], RED: ["#ff3a30", "#ff3a30"], GOLD: ["#e8d23a", "#8a7a1c"], GOLD2: ["#b8a42a", "#6a5a18"] },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.05, 0], head: [0, 1.65, 0.005], right: [-0.21, 1.47, 0], left: [0.21, 1.47, 0] },
  chin: CHIN,
  mouth: [0, 0.0445, 0.019],
  key,
  edge: 0.2,
  rim,
  sees: 9,
  model,
  glsl: (K, P) => /* glsl */ `
    if (k == ${K.RED}) { glow = 1.0; col = mix(col, ${ink("#ffd0b8")}, in_(abs(vHead.y - 0.112) - 0.004)); }
    else if (k == ${K.SUIT} && vPart == ${P.torso} && vBody.z > 0.0) {
      // One white square of him, on its corner.
      float d = abs(vBody.x) * 0.9 + abs(vBody.y - 1.455) * 0.72 - 0.058;
      col = mix(col, mix(${ink("#9aa0b4")}, ${ink("#f4f4f8")}, lit), in_(d));
      col = line_(col, abs(d) - 0.0014);
      col = line_(col, max(abs(vBody.x) - 0.0014, vBody.y - 1.37));
      for (int i = 0; i < 2; i++) col = line_(col, length(vec2(vBody.x, vBody.y - 1.12 - 0.12 * float(i))) - 0.008);
    } else if (k == ${K.FACE} && vHead.z > 0.0) {
      vec2 m = vec2(abs(vHead.x), vHead.y);
      float pl = max(vHead.y - 0.034 - 0.1 * m.x, m.x - 0.05);
      col = mix(col, mix(${ink("#8a92a8")}, ${ink("#eef0f4")}, lit), in_(pl));
      col = line_(col, abs(pl) - 0.0012);
      col = line_(col, stroke(m, vec2(0.0, 0.0455), vec2(0.024, 0.0425), 0.0014));
      col = line_(col, stroke(m, vec2(0.024, 0.074), vec2(0.04, 0.046), 0.0011));
      for (int i = 0; i < 2; i++) col = line_(col, abs(m.x - 0.012 - 0.016 * float(i)) + max(abs(vHead.y - 0.016) - 0.007, 0.0) - 0.0013);
    }
    ${TINTED}${tint ? `if (glow < 0.65) col = mix(col, vec3(dot(col, vec3(0.35, 0.5, 0.15))), 0.25) * vec3(${tint.map((c) => c.toFixed(3)).join(", ")});` : ""}
  `,
  pose(clock, { look = 0, turn = 0 }) {
    const w = (f, off = 0) => Math.sin(clock * f + off);
    return { torso: [0.008 * w(1.1), 0, 0], head: [0.05 + 0.01 * w(0.8), turn + 0.5 * look + 0.04 * w(0.4), 0], right: [0.03 * w(0.9), 0, -0.02], left: [0.01 * w(0.9, 2), 0, 0.02], shut: 0 };
  },
});
