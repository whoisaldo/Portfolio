// src/world/inside/tanaka.js: Tanaka, who sits on the board of Arasaka Academy, and
// is Katsuo's father; and buys what Jimmy Kurosaki makes. As wide as a door, in a
// dark coat with a high collar lined crimson and lapels cut like blades; hair
// parted at the side, black glasses no higher than a finger, metal let into his
// temples and his cheeks; and in the palm of each hand a rack of needles.
//
// At the origin, facing +z, the left hand at +x, in metres. `say`: `palms`, how far
// both hands are held out (0 to 1), `turn` his head.
import { arm, crease, legs } from "../crew-model.js";
import { ball, fingers, head, limb, spike, wrap } from "../heroes-model.js";
import { ink } from "./kit.js";
import { blinks } from "./figure.js";

const CHIN = [0, 1.605, 0.06];
const ROUND = 24;

function* model(m, K, P) {
  const { still, torso, head: top, right, left } = P;
  legs(m, still, { hip: 0.98, knee: 0.53, out: 0.13, r: 0.102, cloth: K.COAT, boot: K.SHOE, sole: K.SHOE, high: 0.12 });
  limb(m, K.COAT, still, [[0, 0.9, 0, 0.18, 0.135], [0, 1.03, 0, 0.176, 0.132]], 20);
  yield;
  limb(m, K.COAT, torso, [[0, 0.98, 0.004, 0.17, 0.128], [0, 1.22, 0.012, 0.2, 0.15]], 20);
  limb(m, K.SHIRT, torso, [[0, 1.2, 0.012, 0.18, 0.135], [0, 1.26, 0.012, 0.19, 0.142], [0, 1.42, 0.014, 0.21, 0.14], [0, 1.52, 0, 0.13, 0.094]], 24);
  // The coat, shut below the breast; the tie; the lining, that shows at the edges.
  wrap(m, K.COAT, torso, [0, 0], [[0.78, 0.225, 0.178], [1.04, 0.2, 0.152], [1.27, 0.226, 0.166]], 0.002, 0.016, null, (u, y) => [0.14 * Math.max(0, 1 - Math.abs(y - 1.02) / 0.1), y / 0.05 + u]);
  wrap(m, K.COAT, torso, [0, 0], [[1.24, 0.225, 0.165], [1.4, 0.258, 0.168], [1.5, 0.256, 0.142], [1.56, 0.14, 0.108]], 0.3, 0.018);
  limb(m, K.TIE, torso, [[0, 1.2, 0.166, 0.008, 0.006], [0, 1.3, 0.166, 0.034, 0.008], [0, 1.44, 0.142, 0.026, 0.009], [0, 1.52, 0.108, 0.02, 0.012], [0, 1.545, 0.096, 0.026, 0.016]], 6);
  for (const s of [1, -1]) {
    // A lapel in two blades, one crimson under it.
    limb(m, K.TIE, torso, [[s * 0.03, 1.24, 0.17, 0.006, 0.006], [s * 0.1, 1.34, 0.176, 0.05, 0.006], [s * 0.118, 1.42, 0.158, 0.05, 0.006], [s * 0.09, 1.5, 0.12, 0.02, 0.008]], 4);
    limb(m, K.LAPEL, torso, [[s * 0.05, 1.3, 0.182, 0.008, 0.007], [s * 0.112, 1.39, 0.178, 0.052, 0.007], [s * 0.116, 1.47, 0.15, 0.044, 0.008], [s * 0.09, 1.54, 0.09, 0.02, 0.01]], 4);
    spike(m, K.LAPEL, torso, [s * 0.13, 1.42, 0.17], [s, -0.42, -0.1], 0.1, 0.024, 0);
    spike(m, K.TIE, torso, [s * 0.12, 1.375, 0.172], [s, -0.55, -0.1], 0.085, 0.02, 0);
  }
  yield;
  // The collar: up to the jaw, open at the throat.
  wrap(m, K.LAPEL, torso, [0, -0.006], [[1.52, 0.125, 0.108], [1.6, 0.128, 0.12], [1.655, 0.142, 0.136]], 0.62, 0.012, (f) => 0.03 * Math.max(-f, 0) - 0.03 * Math.max(f, 0));
  wrap(m, K.TIE, torso, [0, -0.002], [[1.53, 0.112, 0.096], [1.6, 0.115, 0.108], [1.66, 0.13, 0.124]], 0.58, 0.01, (f) => 0.03 * Math.max(-f, 0) - 0.03 * Math.max(f, 0));
  limb(m, K.SHIRT, torso, [[0, 1.5, 0.004, 0.078, 0.074], [0, 1.575, 0.012, 0.074, 0.074]], 18);
  limb(m, K.SKIN, torso, [[0, 1.52, 0.004, 0.068, 0.064], [0, 1.68, 0.018, 0.066, 0.064]], 16);
  // The arms, straight down, and out when he is asked for his hands: a palm with
  // its rack in it, the fingers spread.
  for (const [s, p] of [[1, left], [-1, right]]) {
    const [e, w] = [[s * 0.318, 1.2, -0.02], [s * 0.325, 0.93, 0.02]];
    ball(m, K.COAT, p, [s * 0.262, 1.462, -0.004], [0.094, 0.09, 0.098], 16);
    arm(m, p, K.COAT, [[s * 0.268, 1.45, -0.002], e, w], [0.09, 0.076, 0.062]);
    limb(m, K.COAT, p, [[...w, 0.066], [w[0], w[1] - 0.03, w[2] + 0.004, 0.068]], 14, false, [crease(0.5, [0, 0, 1], 0.05, 0.2)]);
    limb(m, K.TIE, p, [[w[0], w[1] - 0.02, w[2] + 0.004, 0.058], [w[0], w[1] - 0.042, w[2] + 0.006, 0.057]], 14);
    limb(m, K.SKIN, p, [[w[0], w[1] - 0.03, w[2] + 0.006, 0.036, 0.03], [w[0], w[1] - 0.085, w[2] + 0.012, 0.028, 0.05], [w[0], w[1] - 0.14, w[2] + 0.014, 0.024, 0.052]], 12, true);
    fingers(m, K.SKIN, p, 0.0125, [-1.5, -0.5, 0.5, 1.5].map((f) => [0, 0.4, 0.75, 1].map((t) => [w[0] - s * 0.012 * t * t, w[1] - 0.14 - 0.092 * t + 0.006 * Math.abs(f), w[2] + 0.014 + f * (0.024 + 0.012 * t)])));
    fingers(m, K.SKIN, p, 0.0135, [[[w[0] - s * 0.012, w[1] - 0.07, w[2] + 0.05], [w[0] - s * 0.028, w[1] - 0.1, w[2] + 0.082], [w[0] - s * 0.034, w[1] - 0.135, w[2] + 0.094]]]);
    for (let i = 0; i < 6; i++) limb(m, K.NEEDLE, p, [[w[0] - s * 0.016, w[1] - 0.088 - (i % 3) * 0.02, w[2] + (i < 3 ? 0 : 0.026), 0.0045], [w[0] - s * 0.05, w[1] - 0.088 - (i % 3) * 0.02, w[2] + (i < 3 ? 0 : 0.026), 0.0012]], 5);
  }
  yield;
  const [, y, z] = CHIN;
  // A jaw like a drawer.
  head(m, K.FACE, top, [0, y, z], [[0, 0, 0, 0], [0.003, 0.05, 0.084, 0.012], [0.022, 0.072, 0.096, 0.044], [0.056, 0.082, 0.1, 0.082], [0.1, 0.084, 0.1, 0.106], [0.155, 0.085, 0.098, 0.114], [0.205, 0.079, 0.087, 0.107], [0.24, 0.048, 0.055, 0.065], [0.25, 0, 0, 0]], [0.066, 0.082, 0.128, 0.027, 0.0165], 40, 4);
  for (const s of [1, -1]) ball(m, K.SKIN, top, [s * 0.087, y + 0.098, z - 0.012], [0.013, 0.031, 0.021], 9);
  // Glasses: one bar of black across, and thin arms.
  limb(m, K.GLASS, top, [[-0.079, y + 0.113, z + 0.075, 0.004, 0.0145], [-0.045, y + 0.113, z + 0.111, 0.004, 0.0155], [-0.012, y + 0.114, z + 0.124, 0.004, 0.011], [0.012, y + 0.114, z + 0.124, 0.004, 0.011], [0.045, y + 0.113, z + 0.111, 0.004, 0.0155], [0.079, y + 0.113, z + 0.075, 0.004, 0.0145]], 4);
  for (const s of [1, -1]) limb(m, K.GLASS, top, [[s * 0.08, y + 0.119, z + 0.074, 0.0035], [s * 0.09, y + 0.119, z - 0.01, 0.0035]], 5);
  yield;
  // Hair, black, parted high on his left; the rest of it over to the right.
  ball(m, K.HAIR, top, [0, y + 0.166, z - 0.016], [0.089, 0.106, 0.118], 26, 0.53, 1);
  ball(m, K.HAIR, top, [0, y + 0.13, z - 0.052], [0.09, 0.1, 0.082], 18, 0.2, 0.8);
  for (let i = 0; i < 6; i++) {
    const b = 0.07 - i * 0.03;
    limb(m, K.HAIR, top, [[0.036, y + 0.247 - 0.002 * i, z + b, 0.012, 0.018], [0.0, y + 0.268 - 0.004 * i, z + b + 0.018, 0.02, 0.02], [-0.044, y + 0.248 - 0.004 * i, z + b + 0.022, 0.02, 0.02], [-0.082, y + 0.198, z + b + 0.006, 0.013, 0.018], [-0.094, y + 0.158, z + b - 0.01, 0.003, 0.006]], 9, true);
  }
  limb(m, K.HAIR, top, [[0.04, y + 0.245, z + 0.07, 0.012, 0.014], [0.062, y + 0.222, z + 0.052, 0.016, 0.018], [0.08, y + 0.184, z + 0.026, 0.011, 0.022], [0.086, y + 0.146, z + 0.01, 0.004, 0.01]], 9, true);
}

export const tanakaOf = (rim, { key = [-0.45, 0.5, 0.74] } = {}) => ({
  name: "tanaka",
  kinds: ["SKIN", "FACE", "HAIR", "COAT", "LAPEL", "TIE", "SHIRT", "SHOE", "GLASS", "NEEDLE"],
  paint: {
    SKIN: ["#e8c8b8", "#7a5a78"], FACE: ["#e8c8b8", "#7a5a78"], HAIR: ["#3a3454", "#141024"], COAT: ["#3a3450", "#141022"], LAPEL: ["#54507c", "#221e3a"], TIE: ["#b02a4c", "#4e1230"], SHIRT: ["#f0ecf4", "#8f88a8"], SHOE: ["#241f34", "#0c0a14"], GLASS: ["#15131f", "#0a0910"], NEEDLE: ["#ffffff", "#c8d0e8"],
  },
  limbs: ["still", "torso", "head", "right", "left"],
  from: { torso: "still", head: "torso", right: "torso", left: "torso" },
  joints: { torso: [0, 1.02, 0], head: [0, 1.62, 0.005], right: [-0.262, 1.46, 0], left: [0.262, 1.46, 0] },
  chin: CHIN,
  mouth: [0, 0.0395, 0.0195],
  key,
  edge: 0.2,
  rim,
  sees: 0,
  model,
  glsl: (K, P) => /* glsl */ `
    vec2 m = vec2(abs(vHead.x), vHead.y);
    if (k == ${K.SKIN} && vPart == ${P.torso}) { lit *= 1.0 - in_(-0.03 + 0.3 * vHead.x - vHead.y); col = mix(shade, LIT[k], lit); }
    if (k == ${K.COAT} && vPart == ${P.torso} && vBody.z > 0.0) {
      col = line_(col, max(abs(vBody.x) - 0.0014, vBody.y - 1.24));
      for (int i = 0; i < 2; i++) col = line_(col, length(vec2(vBody.x - 0.02, vBody.y - 1.0 - 0.14 * float(i))) - 0.009);
    } else if (k == ${K.COAT} && (vPart == ${P.left} || vPart == ${P.right})) {
      // A line of crimson down the outside of each sleeve.
      float s_ = max(abs(vBody.z + 0.004) - 0.005, max(vBody.y - 1.42, 1.0 - vBody.y));
      col = mix(col, mix(${ink("#4e1230")}, ${ink("#d83a62")}, lit), in_(s_) * step(0.27, abs(vBody.x)));
    } else if (k == ${K.HAIR}) {
      col = line_(col, max(abs(fract((vHead.z + 0.3 * vHead.x) * 38.0) - 0.5) / 38.0 - 0.0006, 0.19 - vHead.y));
      col = mix(col, ${ink("#8f88c0")}, in_(abs(vHead.y - 0.238 + 1.4 * vHead.x * vHead.x) - 0.006) * lit);
    } else if (k == ${K.GLASS}) {
      glow = 0.5;
      col = mix(col, ${ink("#7a76a8")}, in_(abs(vHead.x * 0.7 + vHead.y - 0.13 - 0.05 * sign(vHead.x)) - 0.0035));
    } else if (k == ${K.NEEDLE}) glow = 0.7;
    if (k == ${K.FACE}) {
      // What is let into him: a stud at the temple, a slot on the brow, one on the
      // jaw, and seams from each to the next.
      if (abs(vHead.x) > 0.04 && vHead.z > -0.05) {
        vec2 q = vHead.zy;
        float d = max(abs(q.x - 0.03) * 1.6 + abs(q.y - 0.156) - 0.019, 0.0) + min(max(abs(q.x - 0.03) * 1.6, abs(q.y - 0.156)) - 0.0, 0.0);
        col = mix(col, mix(${ink("#3a1830")}, ${ink("#a83a5a")}, lit), in_(d - 0.0008));
        col = line_(col, abs(d - 0.0008) - 0.0007);
        col = line_(col, max(abs(q.x - 0.03) - 0.0006, max(q.y - 0.142, 0.118 - q.y)));
      }
      if (vHead.z > 0.0) {
        col = mix(col, shade, in_(max(m.x - 0.0205, max(vHead.y - 0.08 + 0.35 * m.x, 0.062 - vHead.y))));
        col = mix(col, shade, in_(fringed(vHead.x + 0.01, 0.182 + 0.3 * vHead.x, 0.01, 18.0) - vHead.y));
        // Eyes behind the glass, narrow; brows down to it.
        col = eye(col, vec2(m.x - 0.036, vHead.y - 0.108), vec2(0.0165, 0.006), 0.02, (1.0 - uShut) * 0.8, 0.003, ${ink("#4a3a5a")}, ${ink("#e8e4f0")}, ${ink("#a8a0bc")});
        col = line_(col, stroke(m, vec2(0.012, 0.127), vec2(0.04, 0.1365), 0.0052));
        col = line_(col, stroke(m, vec2(0.04, 0.1365), vec2(0.064, 0.133), 0.0036));
        col = line_(col, stroke(m, vec2(0.0055, 0.133), vec2(0.0065, 0.152), 0.001));
        // The mouth: turned down, for good; the folds that go with it.
        col = line_(col, stroke(m, vec2(0.0, 0.0405), vec2(0.022, 0.0395), 0.0017));
        col = line_(col, stroke(m, vec2(0.022, 0.0395), vec2(0.03, 0.032), 0.0014));
        col = line_(col, stroke(m, vec2(0.021, 0.07), vec2(0.039, 0.044), 0.0012));
        col = line_(col, stroke(m, vec2(0.012, 0.026), vec2(0.0, 0.0275), 0.0011));
        col = line_(col, stroke(m, vec2(0.05, 0.084), vec2(0.062, 0.066), 0.0009));
        for (int i = 0; i < 2; i++) {
          vec2 a = i == 0 ? vec2(0.036, 0.166) : vec2(0.063, 0.052);
          float d = max(abs(m.x - a.x + (i == 0 ? 0.3 : -0.4) * (vHead.y - a.y)) - 0.0028, abs(vHead.y - a.y) - 0.0062);
          col = line_(col, d - 0.001);
          col = mix(col, ${ink("#7a2a48")}, in_(d));
        }
      }
    }
  `,
  pose(clock, { palms = 0, turn = 0 }) {
    const t = ((clock % ROUND) + ROUND) % ROUND;
    const w = (f, off = 0) => Math.sin(((t / ROUND) * f + off) * Math.PI * 2);
    return {
      torso: [0.01 + 0.008 * w(5), 0, 0],
      head: [0.02 + 0.008 * w(5, 0.2), turn + 0.03 * w(2), 0],
      right: [-1.26 * palms + 0.01 * w(4), 0.12 * palms, -0.03 - 0.06 * palms],
      left: [-1.26 * palms + 0.01 * w(4, 0.4), -0.12 * palms, 0.03 + 0.06 * palms],
      shut: blinks(t, [6.8, 17.2]),
    };
  },
});
