// src/world/students-model.js: five of Arasaka Academy's students, in the
// uniform David Martinez wears there (season 1): a charcoal blazer with a
// dark red collar that stands, dark red down its flanks and at its seams, a
// black shirt, and a cream shield on the left breast; and two of Arasaka's
// guards, black plate and one red visor.
//
// Built as the crew is (crew-model.js): each on their own spot at the origin,
// facing +z, the left hand at +x, in metres.
import { skull } from "./crew-model.js";
import { ball, box, head, limb, sheet, spike, wrap } from "./heroes-model.js";

export const WHO = ["bag", "tablet", "talker", "folded", "wreath", "guard", "post"];
export const STUDENTS = WHO.slice(0, 5);
export const LIMBS = ["still", "torso", "head", "right", "left"];
const P = Object.fromEntries(WHO.flatMap((who, i) => LIMBS.map((l, j) => [`${who}_${l}`, i * 5 + j])));
export const KINDS = [
  "FACE_A", "FACE_B", "FACE_C", "SKIN_A", "SKIN_B", "SKIN_C", "HAIR_INK", "HAIR_BROWN", "HAIR_FAIR", "HAIR_ASH", "HAIR_RUST",
  "BLAZER", "SLEEVE", "COLLAR", "SHIRT", "SLACKS", "SKIRT", "TIGHTS", "SHOE", "SOLE", "BAG", "TABLET", "WREATH", "LENS",
  "PLATE", "CLOTH", "STRAP", "VISOR", "RIFLE",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

/** A limb through its points, its ends drawn in: lighter by far than a soft one
 *  (heroes-model.js), and there are seven of them to draw. */
function tube(m, k, p, path, n = 10) {
  const past = ([x, y, z, w, d = w], from) => {
    const way = [x - from[0], y - from[1], z - from[2]];
    const by = (0.5 * Math.min(w, d)) / Math.hypot(...way);
    return [x + way[0] * by, y + way[1] * by, z + way[2] * by, w * 0.62, d * 0.62];
  };
  limb(m, k, p, [past(path[0], path[1]), ...path, past(path.at(-1), path.at(-2))], n);
}
function legs(m, p, { hip, knee, out, r, cloth, boot, high = 0.12 }) {
  for (const s of [1, -1]) {
    const [hx, kx, fx] = [s * out * 0.62, s * out * 0.9, s * out * 1.08];
    limb(m, cloth, p, [[hx, hip, 0, r * 1.12], [kx * 0.95, (hip + knee) / 2, 0.02, r], [kx, knee + 0.05, 0.035, r * 0.86], [kx, knee - 0.06, 0.02, r * 0.84], [fx, (knee + 0.1) / 2, 0, r * 0.84], [fx, high * 0.62, -0.02, r * 0.76]], 11);
    if (high > 0.2) limb(m, boot, p, [[fx, high, -0.02, r * 0.86], [fx, high * 0.4, -0.02, r * 0.72], [fx, 0.05, -0.02, r * 0.7]], 10);
    tube(m, boot, p, [[fx, 0.07, -0.06, r * 0.66, 0.062], [fx + s * 0.02, 0.078, 0.07, r * 0.7, 0.064], [fx + s * 0.04, 0.05, 0.18, r * 0.56, 0.042]]);
    limb(m, K.SOLE, p, [[fx, 0.014, -0.1, r * 0.64, 0.014], [fx + s * 0.02, 0.014, 0.07, r * 0.76, 0.014], [fx + s * 0.04, 0.014, 0.21, r * 0.52, 0.014]], 8);
  }
}
function arm(m, p, k, [a, b, c], [ra, rb, rc]) {
  const mid = (u, v, t, r) => [...u.map((x, i) => x + (v[i] - x) * t), r];
  tube(m, k, p, [[...a, ra], mid(a, b, 0.5, ra), mid(a, b, 0.92, rb), mid(b, c, 0.12, rb * 1.02), mid(b, c, 0.5, rb), [...c, rc]], 10);
}
/** A shut hand, its knuckles in one block, a thumb over them. */
function fist(m, p, k, [x, y, z], r, side) {
  tube(m, k, p, [[x - side * r * 0.4, y, z, r * 0.66, r * 0.95], [x + side * r * 0.4, y, z + r * 0.1, r * 0.7, r]], 8);
  tube(m, k, p, [[x, y + r * 0.6, z + r * 0.75, r * 0.32, r * 0.42], [x - side * r * 0.1, y - r * 0.75, z + r * 0.72, r * 0.3, r * 0.4]], 6);
  tube(m, k, p, [[x + side * r * 0.4, y + r * 0.55, z + r * 0.3, r * 0.3], [x + side * r * 0.1, y + r * 0.85, z + r * 0.95, r * 0.24]], 5);
}

const CHIN = 1.47;
/** The chin of each, and the joints their parts turn about. */
export const HEADS = Object.fromEntries(WHO.map((who) => [who, [0, { tablet: 1.4, talker: 1.42, guard: 1.6, post: 1.6 }[who] ?? CHIN, 0.035]]));
export const JOINTS = Object.fromEntries(WHO.map((who) => {
  const y = HEADS[who][1];
  return [who, { torso: [0, y - 0.55, 0], head: [0, y, 0], right: [-0.18, y - 0.13, 0], left: [0.18, y - 0.13, 0] }];
}));

const LOOKS = {
  // Hands in his pockets, a bag at his hip.
  bag: { skin: "A", hair: "INK", right: [[-0.33, 1.1, -0.07], [-0.19, 0.9, 0.09]], left: [[0.33, 1.1, -0.07], [0.19, 0.9, 0.09]], pockets: true },
  // Reading, both hands to it.
  tablet: { skin: "B", hair: "FAIR", girl: true, right: [[-0.24, 1.06, 0.02], [-0.1, 1.08, 0.24]], left: [[0.24, 1.06, 0.02], [0.1, 1.08, 0.24]] },
  // In the middle of saying something, one hand out, the other on her hip.
  talker: { skin: "C", hair: "RUST", girl: true, right: [[-0.27, 1.08, 0.05], [-0.24, 1.2, 0.27]], left: [[0.34, 1.12, -0.09], [0.17, 0.96, 0.03]] },
  // His arms folded, listening.
  folded: { skin: "A", hair: "ASH", right: [[-0.25, 1.1, 0.08], [0.12, 1.13, 0.165]], left: [[0.25, 1.1, 0.08], [-0.13, 1.18, 0.185]] },
  // Sitting up on the block with a wreath on, gone.
  wreath: { skin: "C", hair: "BROWN", sits: true, right: [[-0.28, 1.12, -0.02], [-0.16, 0.985, 0.27]], left: [[0.28, 1.12, -0.02], [0.16, 0.985, 0.27]] },
};

function hairOf(m, p, k, look, [, y, z]) {
  const cap = (rx, ry, rz, up = 0.14, from = 0.5) => ball(m, k, p, [0, y + up + 0.002, z - 0.012], [rx, ry + 0.013, rz], 14, from, 1);
  const lock = (at, way, long, wide, bend) => spike(m, k, p, [at[0], y + at[1], z + at[2]], way, long, wide, bend);
  if (look === "INK") {
    // Combed over, neat, short at the sides.
    cap(0.092, 0.098, 0.108);
    for (const [a, dx, long] of [[-0.05, 0.5, 0.09], [-0.02, 0.7, 0.1], [0.015, 0.9, 0.09], [0.045, 1, 0.07]]) lock([a, 0.215, 0.062], [dx, -0.55, 0.75], long, 0.028);
    for (const s of [1, -1]) lock([s * 0.08, 0.165, 0.02], [0.05 * s, -1, 0.05], 0.075, 0.022);
    lock([0, 0.16, -0.095], [0, -1, -0.1], 0.1, 0.055);
  } else if (look === "FAIR") {
    // A straight bob to the jaw, cut level over the eyes.
    cap(0.1, 0.105, 0.115);
    wrap(m, k, p, [0, z - 0.012], [[y - 0.012, 0.108, 0.112], [y + 0.07, 0.106, 0.116], [y + 0.16, 0.1, 0.113]], 0.72, 0.03);
    tube(m, k, p, [[-0.07, y + 0.158, z + 0.07, 0.03, 0.026], [0, y + 0.153, z + 0.094, 0.034, 0.026], [0.07, y + 0.158, z + 0.07, 0.03, 0.026]], 8);
  } else if (look === "RUST") {
    // Drawn back and up into a tail.
    cap(0.093, 0.1, 0.11, 0.142, 0.42);
    ball(m, k, p, [0, y + 0.225, z - 0.105], [0.034, 0.034, 0.034], 8);
    tube(m, k, p, [[0, y + 0.225, z - 0.11, 0.028], [0, y + 0.2, z - 0.19, 0.046, 0.04], [0.01, y + 0.06, z - 0.2, 0.044, 0.036], [0.02, y - 0.12, z - 0.17, 0.004]], 8);
    for (const s of [1, -1]) {
      lock([s * 0.03, 0.212, 0.082], [s * 0.42, -1, 0.3], 0.085, 0.026);
      lock([s * 0.078, 0.185, 0.045], [s * 0.1, -1, 0.1], 0.15, 0.018);
    }
  } else if (look === "ASH") {
    // Short, pushed up off the brow in points, darker roots left at the sides.
    cap(0.09, 0.094, 0.106, 0.14, 0.5);
    for (const [a, dx, long] of [[-0.066, -0.75, 0.07], [-0.036, -0.35, 0.095], [0, 0.1, 0.105], [0.036, 0.5, 0.095], [0.066, 0.95, 0.07]]) lock([a, 0.195, 0.07 - Math.abs(a) * 0.5], [dx, 0.85, 0.55], long, 0.034, -0.4);
    for (const [a, b] of [[-0.045, 0.01], [0, 0.0], [0.045, 0.01], [-0.03, -0.05], [0.03, -0.05]]) lock([a, 0.21, b], [a * 6, 0.8, -0.55], 0.08, 0.036, 0);
    for (const [a, dx] of [[-0.05, 0.5], [-0.015, 0.45], [0.024, 0.5], [0.056, 0.4]]) lock([a, 0.2, 0.076 - Math.abs(a) * 0.4], [dx, -1, 0.35], 0.062, 0.021);
    for (const s of [1, -1]) lock([s * 0.082, 0.165, 0.012], [0.05 * s, -1, 0.05], 0.07, 0.02);
  } else {
    // Untidy, over the wreath.
    cap(0.095, 0.102, 0.112, 0.142);
    for (const [a, dx, dz, long] of [[-0.07, -0.5, 0.5, 0.09], [-0.035, -0.2, 0.8, 0.1], [0.005, 0.15, 0.85, 0.105], [0.04, 0.3, 0.75, 0.1], [0.075, 0.6, 0.45, 0.09]]) lock([a, 0.225, 0.05], [dx, -0.75, dz], long, 0.027);
    for (const [a, b] of [[-0.07, -0.05], [0.07, -0.05], [0, -0.09], [-0.03, 0.0], [0.035, -0.01]]) lock([a, 0.2, b], [a * 6, 0.7, b * 4 - 0.1], 0.085, 0.032);
  }
}

function student(m, who) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`${who}_${l}`]);
  const { skin, hair, girl, sits, pockets, ...arms } = LOOKS[who];
  const [FACE, SKIN] = [K[`FACE_${skin}`], K[`SKIN_${skin}`]];
  const [, hy, hz] = HEADS[who];
  const dy = hy - CHIN; // everything over the hips, by how tall they are
  const s_ = girl ? 0.88 : 1;
  if (sits) {
    // Knees over the edge, one foot back against the stone.
    for (const s of [1, -1]) {
      const [kx, fz] = [s * 0.12, s > 0 ? 0.4 : 0.5];
      tube(m, K.SLACKS, still, [[s * 0.085, 0.93, 0.0, 0.088], [kx, 0.945, 0.24, 0.082], [kx, 0.94, 0.4, 0.074], [kx, 0.905, 0.462, 0.072], [kx, 0.84, 0.475, 0.068], [kx, 0.7, fz + 0.02, 0.066], [kx, 0.5, fz - 0.03, 0.056]], 10);
      tube(m, K.SHOE, still, [[kx, 0.47, fz - 0.05, 0.046, 0.05], [kx + s * 0.01, 0.455, fz + 0.07, 0.048, 0.044], [kx + s * 0.02, 0.44, fz + 0.18, 0.04, 0.03]], 8);
      tube(m, K.SOLE, still, [[kx, 0.415, fz - 0.08, 0.044, 0.016], [kx + s * 0.02, 0.41, fz + 0.2, 0.044, 0.016]], 8);
    }
    limb(m, K.SLACKS, still, [[0, 0.87, -0.02, 0.165, 0.12], [0, 0.99, 0, 0.16, 0.115]], 20);
  } else if (girl) {
    legs(m, still, { hip: 0.9 + dy, knee: 0.47, out: 0.115, r: 0.064, cloth: K.TIGHTS, boot: K.SHOE, high: 0.12 });
    // A pleated skirt.
    const N = 28;
    m.grid([[1.0, 0.11, 0.09], [0.84, 0.145, 0.112], [0.8, 0.158, 0.13], [0.6, 0.2, 0.17], [0.6, 0.17, 0.14]].map(([y, w, d], r) => Array.from({ length: N }, (_, i) => {
      const u = (i / N) * Math.PI * 2;
      const pleat = r ? 1 + 0.05 * (i % 2 ? 1 : -1) : 1;
      return [Math.cos(u) * w * pleat, y + dy, Math.sin(u) * d * pleat];
    })), K.SKIRT, still);
  } else {
    legs(m, still, { hip: 0.93, knee: 0.49, out: 0.145, r: 0.08, cloth: K.SLACKS, boot: K.SHOE, high: 0.12 });
    limb(m, K.SLACKS, still, [[0, 0.84, 0, 0.155, 0.112], [0, 0.98, 0, 0.158, 0.114]], 20);
  }
  // The blazer: square in the shoulder, in at the waist, cut to the hip.
  const y = (v) => v + dy;
  limb(m, K.BLAZER, torso, [
    [0, y(0.815), 0.004, 0.204 * s_, 0.154], [0, y(0.9), 0.003, 0.194 * s_, 0.144], [0, y(1.05), 0.002, (girl ? 0.158 : 0.17) * s_, 0.124], [0, y(1.2), 0.008, 0.184 * s_, girl ? 0.145 : 0.137],
    [0, y(1.32), 0.004, 0.198 * s_, 0.13], [0, y(1.385), -0.002, 0.182 * s_, 0.108], [0, y(1.42), -0.006, 0.12 * s_, 0.085],
  ], 20);
  // The collar stands from the lapels up round the neck.
  wrap(m, K.COLLAR, torso, [0, -0.004], [[y(1.375), 0.118 * s_, 0.1], [y(1.43), 0.092, 0.09], [y(1.485), 0.086, 0.088]], 0.62, 0.014, (q) => -0.03 * Math.max(q, 0));
  limb(m, K.SHIRT, torso, [[0, y(1.38), 0.004, 0.082, 0.074], [0, y(1.43), 0.006, 0.062, 0.062]], 16);
  limb(m, SKIN, torso, [[0, y(1.38), 0.0, 0.05 * s_], [0, y(1.52), 0.012, 0.048 * s_]], 14);
  for (const [s, p, [e, w]] of [[-1, right, arms.right], [1, left, arms.left]]) {
    ball(m, K.SLEEVE, p, [s * 0.187 * s_, y(1.335), 0], [0.07 * s_, 0.066, 0.072], 10);
    const [a, b, c] = [[s * 0.196 * s_, y(1.32), 0], [e[0] * s_, y(e[1]), e[2]], [w[0], y(w[1]), w[2]]];
    arm(m, p, K.SLEEVE, [a, b, c], [0.064 * s_, 0.053 * s_, 0.042]);
    if (!pockets) {
      const past = [0, 1, 2].map((i) => c[i] + (c[i] - b[i]) * 0.13);
      fist(m, p, SKIN, past, 0.036, -s);
    }
  }
  if (who === "bag") {
    tube(m, K.STRAP, torso, [[0.13, 1.41, 0.02, 0.018, 0.008], [0.06, 1.3, 0.135, 0.018, 0.006], [-0.1, 1.05, 0.13, 0.018, 0.006], [-0.21, 0.86, 0.02, 0.018, 0.008]], 6);
    tube(m, K.STRAP, torso, [[0.13, 1.41, 0.0, 0.018, 0.008], [0.04, 1.28, -0.138, 0.018, 0.006], [-0.12, 1.03, -0.13, 0.018, 0.006], [-0.21, 0.86, -0.02, 0.018, 0.008]], 6);
    box(m, K.BAG, torso, [-0.31, 0.58, -0.19], [-0.205, 0.86, 0.17]);
    box(m, K.STRAP, torso, [-0.322, 0.7, -0.195], [-0.2, 0.735, 0.175]);
  }
  if (who === "tablet") {
    const plate = [[-0.13, 1.02, 0.22], [0.13, 1.02, 0.22], [0.13, 1.17, 0.36], [-0.13, 1.17, 0.36]].map(([a, b, c]) => [a, b + dy + 0.03, c]);
    m.flat(plate.map(([a, b, c]) => [a, b, c]), K.TABLET, torso);
    m.flat([...plate].reverse().map(([a, b, c]) => [a, b - 0.012, c + 0.01]), K.STRAP, torso);
  }
  head(m, FACE, top, [0, hy, hz], skull(girl ? 0.074 : 0.079, 0.093, 0.98), girl ? [0.06, 0.071, 0.112, 0.016, 0.0088] : [0.062, 0.075, 0.12, 0.02, 0.0112], 20, 2);
  for (const s of [1, -1]) ball(m, SKIN, top, [s * (girl ? 0.075 : 0.08), hy + 0.092, hz - 0.012], [0.011, 0.025, 0.017], 6);
  hairOf(m, top, K[`HAIR_${hair}`], hair, [0, hy, hz]);
  if (who === "wreath") {
    // The braindance wreath: a band round the brow, a pod at each temple.
    limb(m, K.WREATH, top, [[0, hy + 0.118, hz + 0.002, 0.099, 0.112], [0, hy + 0.146, hz + 0.0, 0.102, 0.116]], 24);
    for (const s of [1, -1]) {
      tube(m, K.WREATH, top, [[s * 0.098, hy + 0.15, hz - 0.01, 0.018, 0.034], [s * 0.112, hy + 0.12, hz - 0.012, 0.02, 0.036], [s * 0.096, hy + 0.06, hz - 0.004, 0.012, 0.022]], 8);
      ball(m, K.LENS, top, [s * 0.126, hy + 0.122, hz - 0.01], [0.008, 0.014, 0.014], 8);
    }
    tube(m, K.LENS, top, [[-0.05, hy + 0.133, hz + 0.108, 0.007, 0.01], [0, hy + 0.133, hz + 0.119, 0.007, 0.01], [0.05, hy + 0.133, hz + 0.108, 0.007, 0.01]], 6);
  }
}

/** One of Arasaka's own: plate over black cloth, a closed helmet, a visor. */
function guard(m, who) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`${who}_${l}`]);
  legs(m, still, { hip: 1.0, knee: 0.53, out: 0.18, r: 0.098, cloth: K.CLOTH, boot: K.PLATE, high: 0.36 });
  for (const s of [1, -1]) {
    tube(m, K.PLATE, still, [[s * 0.166, 0.63, 0.08, 0.06, 0.04], [s * 0.168, 0.55, 0.095, 0.07, 0.046], [s * 0.172, 0.44, 0.072, 0.052, 0.036]], 8);
    limb(m, K.PLATE, still, [[s * 0.16, 0.9, 0.06, 0.078, 0.06], [s * 0.165, 0.7, 0.07, 0.068, 0.05]], 8);
  }
  limb(m, K.CLOTH, torso, [[0, 0.95, 0, 0.18, 0.13], [0, 1.18, 0, 0.178, 0.13], [0, 1.4, 0, 0.21, 0.13], [0, 1.52, -0.005, 0.11, 0.085]], 14);
  limb(m, K.STRAP, torso, [[0, 1.02, 0, 0.192, 0.142], [0, 1.09, 0, 0.19, 0.142]], 14);
  limb(m, K.PLATE, torso, [[0, 1.17, 0.006, 0.18, 0.148], [0, 1.24, 0.012, 0.202, 0.168], [0, 1.38, 0.012, 0.222, 0.178], [0, 1.48, 0.004, 0.196, 0.15], [0, 1.52, 0, 0.13, 0.115]], 12);
  for (const x of [-0.12, 0, 0.12]) box(m, K.STRAP, torso, [x - 0.045, 1.0, 0.12], [x + 0.045, 1.11, 0.185 - Math.abs(x) * 0.25]);
  limb(m, K.PLATE, torso, [[0, 1.5, 0, 0.105, 0.105], [0, 1.6, 0.0, 0.092, 0.094]], 14);
  const at = { right: [[-0.31, 1.2, 0.06], [-0.13, 1.17, 0.28]], left: [[0.35, 1.18, 0.02], [0.18, 1.0, 0.26]] };
  for (const [s, p, [e, w]] of [[-1, right, at.right], [1, left, at.left]]) {
    tube(m, K.PLATE, p, [[s * 0.235, 1.525, 0, 0.07, 0.085], [s * 0.292, 1.45, 0, 0.1, 0.11], [s * 0.315, 1.35, 0, 0.082, 0.094]], 8);
    arm(m, p, K.CLOTH, [[s * 0.255, 1.42, 0], e, w], [0.082, 0.068, 0.05]);
    limb(m, K.PLATE, p, [[...e.map((v, i) => v + (w[i] - v) * 0.14), 0.076], [...e.map((v, i) => v + (w[i] - v) * 0.8), 0.06]], 8);
    fist(m, p, K.STRAP, [0, 1, 2].map((i) => w[i] + (w[i] - e[i]) * 0.14), 0.045, -s);
  }
  // The rifle across him, its muzzle to the ground on his left.
  const line = (t, up = 0) => [-0.2 + t * 0.62, 1.27 - t * 0.42 + up, 0.235 + t * 0.13];
  const bar = (a, b, up, r, deep, k) => limb(m, k, torso, [[...line(a, up), r, deep], [...line(b, up), r, deep]], 8);
  bar(0.0, 0.25, -0.02, 0.055, 0.022, K.RIFLE);
  bar(0.22, 0.72, 0, 0.05, 0.03, K.PLATE);
  bar(0.7, 1.08, 0.008, 0.017, 0.017, K.RIFLE);
  bar(0.32, 0.56, 0.064, 0.022, 0.02, K.RIFLE);
  limb(m, K.RIFLE, torso, [[...line(0.44, -0.03), 0.028, 0.02], [...line(0.38, -0.2), 0.03, 0.02]], 8);
  // The helmet: faceted, a wedge of a jaw, the visor right across.
  const [, y, z] = HEADS[who];
  limb(m, K.PLATE, top, [[0, y - 0.02, z + 0.02, 0.05, 0.07], [0, y + 0.03, z + 0.012, 0.086, 0.108], [0, y + 0.1, z, 0.106, 0.13], [0, y + 0.19, z - 0.012, 0.104, 0.128], [0, y + 0.255, z - 0.02, 0.066, 0.09], [0, y + 0.272, z - 0.024, 0.02, 0.03]], 12);
  tube(m, K.VISOR, top, [[-0.094, y + 0.128, z + 0.052, 0.013, 0.02], [-0.05, y + 0.12, z + 0.112, 0.013, 0.02], [0, y + 0.117, z + 0.129, 0.013, 0.02], [0.05, y + 0.12, z + 0.112, 0.013, 0.02], [0.094, y + 0.128, z + 0.052, 0.013, 0.02]], 8);
  for (const s of [1, -1]) box(m, K.STRAP, top, [s * 0.11 - 0.014, y + 0.07, z - 0.05], [s * 0.11 + 0.014, y + 0.15, z + 0.02]);
}

/** All seven in one geometry, one of them a step (academy.js). */
export function* studentsModel() {
  const m = sheet();
  for (const who of WHO) {
    (LOOKS[who] ? student : guard)(m, who);
    yield;
  }
  return m.done();
}
