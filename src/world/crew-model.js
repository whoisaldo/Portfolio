// src/world/crew-model.js: Maine, Dorio, Rebecca, Kiwi and Pilar.
//
// Each stands on their own spot at the origin, facing +z, the left hand at
// +x, in metres, built with the tools David and Lucy are (heroes-model.js).
// Told apart by outline alone: Maine as wide as a door under a flat top;
// Dorio near as tall in a long coat, a thumb up; Kiwi thin, arms folded, a
// straight bob over a mask; Pilar all arms and red crest, with gold hands
// too big for them; Rebecca up on a crate to be half their height, two long
// tails of hair and a pink pistol nearly her own size.
import { ball, box, fingers, head, limb, sheet, spike, wrap } from "./heroes-model.js";

export const WHO = ["maine", "dorio", "rebecca", "kiwi", "pilar"];
export const LIMBS = ["still", "torso", "head", "right", "left"];
/** The police at their post on the avenue (ncpd.js). */
export const POLICE = ["waver", "rifle", "talker", "radio", "watcher"];
/** Talia Yang and three of Maelstrom, before the Totentanz (maelstrom.js). */
export const MAELSTROM = ["talia", "optics", "brute", "blades"];
/** And those who are not of the crew: Faraday with his car, the police, D, of
 *  2078, at the crossing (crossing.js), and Maelstrom. */
export const ALL = [...WHO, "faraday", ...POLICE, "d", ...MAELSTROM];
export const PARTS = ALL.flatMap((who) => LIMBS.map((l) => `${who}_${l}`));
export const P = Object.fromEntries(PARTS.map((p, i) => [p, i]));
export const KINDS = [
  "FACE_M", "FACE_O", "FACE_R", "FACE_K", "FACE_P", "SKIN_M", "SKIN_O", "SKIN_R", "SKIN_P",
  "BLOND", "WHITE_HAIR", "MINT", "CREAM", "RUST", "VISOR_M", "VISOR_P", "MASK",
  "VEST", "AMBER", "SCARF", "CHROME", "TROUSER", "PAD", "BOOT", "BUCKLE",
  "COAT", "QUILT", "PINK", "CYAN", "GLOVE", "ROUGE", "MAROON", "LEGGING", "GOLD", "PATTERN", "OLIVE",
  "BLACK", "LIME", "GUN", "CRATE",
  "FACE_F", "SKIN_F", "GREY_HAIR", "RED_COAT", "LAPEL", "SHIRT", "CAR", "GLASS", "DOOR", "TAIL", "TYRE", "RING", "DRUM", "POOL",
  "FACE_1", "FACE_2", "FACE_3", "SKIN_1", "SKIN_2", "SKIN_3", "HELMET", "ARMOUR", "SLEEVE", "SLACKS", "KIT", "RIFLE", "WAND",
  "FACE_D", "SKIN_D", "HAIR_D", "DENIM", "COLLAR", "SUIT", "SEAM", "JAW",
  "FACE_T", "SKIN_T", "HAIR_T", "PALE_T", "MASK_T", "PLATE_T", "JACKET_T", "SLEEVE_T", "VIOLET_T", "RED_T", "TAG_T", "LEATHER", "SKIN_X", "SKIN_Y", "OPTIC", "CABLE", "BLADE",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

/** The chin of each, and the joints its parts turn about. */
export const HEADS = { maine: [0, 1.8, 0.05], dorio: [0, 1.73, 0.03], rebecca: [0, 1.52, 0.03], kiwi: [0, 1.5, 0.03], pilar: [0, 1.76, 0.05], faraday: [0, 1.62, 0.04], d: [0, 1.6, 0.045], talia: [0, 1.5, 0.035], optics: [0, 1.76, 0.04], brute: [0, 1.93, 0.07], blades: [0, 1.52, 0.12], ...Object.fromEntries(POLICE.map((who) => [who, [0, 1.56, 0.035]])) };
export const JOINTS = {
  maine: { torso: [0, 1.08, 0], head: [0, 1.8, 0], right: [-0.33, 1.62, 0], left: [0.33, 1.62, 0] },
  dorio: { torso: [0, 1.02, 0], head: [0, 1.72, 0], right: [-0.26, 1.54, 0], left: [0.26, 1.54, 0] },
  rebecca: { torso: [0, 1.02, 0], head: [0, 1.5, 0], right: [-0.13, 1.4, 0], left: [0.13, 1.4, 0] },
  kiwi: { torso: [0, 0.94, 0], head: [0, 1.5, 0], right: [-0.15, 1.38, 0], left: [0.15, 1.38, 0] },
  pilar: { torso: [0, 1.02, 0], head: [0, 1.75, 0], right: [-0.2, 1.58, 0], left: [0.2, 1.58, 0] },
  faraday: { torso: [0, 1.0, 0], head: [0, 1.62, 0], right: [-0.2, 1.48, 0], left: [0.2, 1.48, 0] },
  d: { torso: [0, 1.0, 0], head: [0, 1.6, 0.01], right: [-0.19, 1.47, 0], left: [0.19, 1.47, 0] },
  talia: { torso: [0, 0.98, 0], head: [0, 1.5, 0], right: [-0.165, 1.38, 0], left: [0.165, 1.38, 0] },
  optics: { torso: [0, 1.02, 0], head: [0, 1.76, 0], right: [-0.25, 1.5, 0], left: [0.25, 1.5, 0] },
  brute: { torso: [0, 1.08, 0], head: [0, 1.92, 0.02], right: [-0.44, 1.66, 0], left: [0.44, 1.66, 0] },
  blades: { torso: [0, 0.98, 0], head: [0, 1.5, 0.08], right: [-0.18, 1.42, 0.05], left: [0.18, 1.42, 0.05] },
  ...Object.fromEntries(POLICE.map((who) => [who, { torso: [0, 0.98, 0], head: [0, 1.56, 0], right: [-0.2, 1.42, 0], left: [0.2, 1.42, 0] }])),
};

export const crease = (at, dir, every = 0.06, wide = 0.3) => ({ at, in: dir, reach: 0.15, every, wide, round: -0.5, tilt: 0.8 });
/** A pair of legs: hips, knees and feet, `out` how far apart, `r` how thick. */
export function legs(m, p, { hip, knee, out, r, cloth, boot, sole, high = 0.3, base = 0, lean = 0.02 }) {
  for (const s of [1, -1]) {
    const [hx, kx, fx] = [s * out * 0.62, s * out * 0.9, s * out * 1.08];
    limb(m, cloth, p, [[hx, hip, 0, r * 1.12], [kx, (hip + knee) / 2, 0.02, r], [kx, knee, 0.035, r * 0.8], [fx, (knee + base) / 2 + 0.04, 0.0, r * 0.82], [fx, base + high * 0.7, -0.02, r * 0.68]], 13, true, [crease(0.06, [-s, 0.2, 0.6]), crease(0.52, [0, 0, -1], 0.055), crease(0.95, [s * 0.4, 0, 1], 0.05)]);
    limb(m, boot, p, [[fx, base + high, -0.02, r * 0.8], [fx, base + high * 0.4, -0.02, r * 0.68], [fx, base + 0.07, -0.01, r * 0.66]], 12);
    limb(m, boot, p, [[fx, base + 0.075, -0.05, r * 0.62, 0.065], [fx + s * lean, base + 0.085, 0.07, r * 0.68, 0.072], [fx + s * lean * 2, base + 0.06, 0.18, r * 0.58, 0.05]], 10, true);
    limb(m, sole, p, [[fx, base + 0.022, -0.09, r * 0.64, 0.022], [fx + s * lean, base + 0.022, 0.07, r * 0.76, 0.022], [fx + s * lean * 2, base + 0.022, 0.21, r * 0.6, 0.02]], 10, true);
  }
}
/** An arm through its shoulder, elbow and wrist. */
export function arm(m, p, k, [a, b, c], [ra, rb, rc], fold = true) {
  const mid = (u, v, t, r) => [...u.map((x, i) => x + (v[i] - x) * t), r];
  const back = [a[0] + c[0] - 2 * b[0], a[1] + c[1] - 2 * b[1], a[2] + c[2] - 2 * b[2]];
  limb(m, k, p, [[...a, ra], mid(a, b, 0.45, ra * 1.02), [...b, rb]], 13, true, fold ? [crease(0.97, back, 0.055)] : null);
  limb(m, k, p, [[...b, rb], mid(b, c, 0.35, rb * 1.1), [...c, rc]], 13, true, fold ? [crease(0.04, back, 0.055), crease(0.92, [0, 1, 0.3], 0.045, 0.26)] : null);
}
/** A shut hand at `at`, `r` big, its knuckles toward `to`; `thumb` up. */
export function fist(m, p, k, [x, y, z], r, side, thumb = false) {
  limb(m, k, p, [[x - side * r * 0.5, y, z, r * 0.62, r * 0.9], [x + side * r * 0.5, y, z + r * 0.1, r * 0.66, r * 0.95]], 14, true);
  for (let i = 0; i < 4; i++) limb(m, k, p, [[x + side * r * 0.35, y + r * (0.62 - i * 0.42), z + r * 0.5, r * 0.25], [x - side * r * 0.35, y + r * (0.6 - i * 0.42), z + r * 0.85, r * 0.25], [x - side * r * 0.8, y + r * (0.58 - i * 0.42), z + r * 0.35, r * 0.22]], 6, true);
  if (thumb) limb(m, k, p, [[x + side * r * 0.2, y + r * 0.6, z + r * 0.25, r * 0.34], [x + side * r * 0.24, y + r * 1.5, z + r * 0.2, r * 0.3], [x + side * r * 0.42, y + r * 2.25, z + r * 0.1, r * 0.24]], 10, true);
}
export const skull = (w, d, tall = 1) => [[0, 0, 0, 0], [0.002, w * 0.4, d * 0.86, 0.012], [0.022, w * 0.66, d * 0.96, 0.04], [0.06, w * 0.88, d, 0.078], [0.11 * tall, w, d, 0.1], [0.165 * tall, w * 1.03, d * 0.98, 0.108], [0.21 * tall, w * 0.9, d * 0.84, 0.098], [0.24 * tall, w * 0.5, d * 0.5, 0.055], [0.25 * tall, 0, 0, 0]];

function maine(m) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`maine_${l}`]);
  legs(m, still, { hip: 1.06, knee: 0.56, out: 0.25, r: 0.142, cloth: K.TROUSER, boot: K.BOOT, sole: K.BLACK, high: 0.36 });
  limb(m, K.TROUSER, still, [[0, 0.95, 0, 0.22, 0.16], [0, 1.12, 0, 0.235, 0.165]], 24);
  for (const s of [1, -1]) {
    limb(m, K.PAD, still, [[s * 0.225, 0.68, 0.075, 0.1, 0.075], [s * 0.228, 0.55, 0.095, 0.108, 0.075], [s * 0.232, 0.43, 0.075, 0.088, 0.066]], 14, true);
    limb(m, K.SCARF, still, [[s * 0.236, 0.45, 0.13, 0.062, 0.022], [s * 0.238, 0.38, 0.1, 0.03, 0.02]], 8, true);
  }
  // A belt as broad as a corset, three buckles down it.
  limb(m, K.BLACK, torso, [[0, 1.06, 0, 0.24, 0.17], [0, 1.18, 0.005, 0.225, 0.165], [0, 1.31, 0.01, 0.24, 0.17]], 26);
  for (const y of [1.11, 1.19, 1.27]) box(m, K.BUCKLE, torso, [-0.045, y - 0.026, 0.165], [0.045, y + 0.026, 0.2]);
  limb(m, K.SKIN_M, torso, [[0, 1.28, 0.01, 0.235, 0.165], [0, 1.42, 0.02, 0.275, 0.185], [0, 1.56, 0.025, 0.315, 0.195], [0, 1.67, 0.005, 0.29, 0.16], [0, 1.75, -0.01, 0.16, 0.12]], 30);
  wrap(m, K.VEST, torso, [0, 0.005], [[1.0, 0.262, 0.196], [1.2, 0.262, 0.196], [1.42, 0.3, 0.208], [1.58, 0.335, 0.215], [1.71, 0.29, 0.175], [1.76, 0.2, 0.145]], 0.52, 0.02);
  // Its collar stands out like a ruff, padded in orange inside.
  wrap(m, K.VEST, torso, [0, -0.03], [[1.7, 0.2, 0.155], [1.8, 0.235, 0.19], [1.93, 0.285, 0.23]], 0.66, 0.02, (f) => 0.05 * Math.max(-f, 0) - 0.03 * Math.max(f, 0));
  wrap(m, K.AMBER, torso, [0, -0.03], [[1.71, 0.178, 0.133], [1.8, 0.212, 0.168], [1.925, 0.262, 0.208]], 0.68, 0.016, (f) => 0.05 * Math.max(-f, 0) - 0.03 * Math.max(f, 0));
  limb(m, K.SCARF, torso, [[0, 1.6, 0.05, 0.1, 0.13], [0, 1.655, 0.04, 0.165, 0.17], [0, 1.725, 0.02, 0.135, 0.13]], 18, true, [{ at: 0.5, in: [0.3, 0, 1], reach: 0.12, every: 0.036, wide: 0.34, round: -1, tilt: 0.5 }]);
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.SKIN_M, p, [s * 0.36, 1.6, 0], [0.135, 0.13, 0.13], 18);
    const [e, w] = s < 0 ? [[-0.52, 1.3, 0.1], [-0.17, 1.42, 0.31]] : [[0.56, 1.29, -0.02], [0.36, 1.06, 0.16]];
    arm(m, p, K.SKIN_M, [[s * 0.4, 1.56, 0], e, w], [0.125, 0.095, 0.068], false);
    limb(m, K.CHROME, p, [[e[0], e[1] + 0.02, e[2], 0.103], [e[0] + (w[0] - e[0]) * 0.16, e[1] + (w[1] - e[1]) * 0.16, e[2] + (w[2] - e[2]) * 0.16, 0.108]], 16);
    fist(m, p, K.CHROME, [w[0] - s * 0.03, w[1] + 0.02, w[2] + 0.03], 0.092, -s);
  }
  const [hx, hy, hz] = HEADS.maine;
  limb(m, K.SKIN_M, torso, [[0, 1.7, 0.01, 0.1], [0, 1.86, 0.02, 0.095]], 18);
  head(m, K.FACE_M, top, [hx, hy, hz], skull(0.097, 0.108), [0.062, 0.074, 0.12, 0.024, 0.017], 30, 3);
  limb(m, K.BLOND, top, [[0, hy + 0.016, hz + 0.106, 0.022, 0.014], [0, hy - 0.012, hz + 0.1, 0.017, 0.013], [0, hy - 0.04, hz + 0.092, 0.004, 0.004]], 8, true);
  limb(m, K.BLOND, top, [[0, hy + 0.158, hz - 0.006, 0.106, 0.116], [0, hy + 0.21, hz - 0.002, 0.112, 0.124], [0, hy + 0.29, hz + 0.008, 0.12, 0.136]], 8, false);
  limb(m, K.VISOR_M, top, [[0, hy + 0.092, hz + 0.004, 0.11, 0.124], [0, hy + 0.122, hz + 0.006, 0.113, 0.13], [0, hy + 0.15, hz + 0.002, 0.109, 0.122]], 26);
}

function dorio(m, thumb = true) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`dorio_${l}`]);
  legs(m, still, { hip: 1.02, knee: 0.55, out: 0.19, r: 0.11, cloth: K.BLACK, boot: K.BOOT, sole: K.BLACK, high: 0.34 });
  limb(m, K.BLACK, torso, [[0, 0.96, 0, 0.19, 0.13], [0, 1.2, 0, 0.175, 0.125], [0, 1.34, 0.01, 0.2, 0.14]], 24);
  limb(m, K.SKIN_O, torso, [[0, 1.3, 0.012, 0.195, 0.138], [0, 1.46, 0.02, 0.22, 0.145], [0, 1.58, 0, 0.2, 0.12], [0, 1.65, -0.01, 0.1, 0.085]], 24);
  // The coat, to below the knee, broad at the shoulder.
  wrap(m, K.COAT, still, [0, -0.01], [[0.42, 0.275, 0.225], [0.7, 0.262, 0.205], [1.0, 0.238, 0.178]], 0.4, 0.018, null, (u, y) => [0.2 * Math.max(0, 1 - Math.abs(y - 0.6) / 0.3), u * 3.2]);
  wrap(m, K.COAT, torso, [0, -0.005], [[0.98, 0.238, 0.178], [1.2, 0.226, 0.172], [1.42, 0.27, 0.19], [1.56, 0.275, 0.18], [1.65, 0.17, 0.13]], 0.42, 0.02);
  for (const s of [1, -1]) {
    // Its lapels, wide and pink, one stud on each.
    limb(m, K.PINK, torso, [[s * 0.1, 1.72, 0.06, 0.03, 0.012], [s * 0.15, 1.6, 0.165, 0.085, 0.014], [s * 0.125, 1.42, 0.205, 0.075, 0.014], [s * 0.065, 1.2, 0.185, 0.02, 0.012]], 8, false);
    ball(m, K.BUCKLE, torso, [s * 0.17, 1.53, 0.2], [0.014, 0.014, 0.01], 8);
    wrap(m, K.PINK, torso, [s * 0.0, -0.02], [[1.62, 0.135, 0.105], [1.7, 0.15, 0.12], [1.78, 0.165, 0.13]], 0.75, 0.016);
    for (const y of [0.5, 0.59, 0.68]) {
      limb(m, K.QUILT, still, [[s * 0.17, y, 0.185, 0.085, 0.03], [s * 0.19, y + 0.062, 0.178, 0.085, 0.03]], 8, false);
      box(m, K.CYAN, still, [s * 0.185 - 0.035, y + 0.024, 0.2], [s * 0.185 + 0.035, y + 0.038, 0.22]);
    }
  }
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.QUILT, p, [s * 0.275, 1.53, 0], [0.108, 0.1, 0.11], 18);
    const [e, w] = s < 0 ? [[-0.4, 1.26, 0.06], [-0.25, 1.33, 0.35]] : [[0.4, 1.24, -0.03], [0.36, 0.98, 0.07]];
    arm(m, p, K.COAT, [[s * 0.3, 1.5, 0], e, w], [0.1, 0.086, 0.07]);
    fist(m, p, K.GLOVE, [w[0], w[1] + 0.01, w[2] + 0.06], 0.062, s < 0 ? 1 : -1, s < 0 && thumb);
  }
  const [, hy, hz] = HEADS.dorio;
  limb(m, K.SKIN_O, torso, [[0, 1.62, 0.0, 0.072], [0, 1.78, 0.012, 0.066]], 18);
  head(m, K.FACE_O, top, [0, hy, hz], skull(0.084, 0.095), [0.066, 0.078, 0.122, 0.021, 0.0115], 30, 3);
  // White hair, short at the back, the fringe over one eye.
  ball(m, K.WHITE_HAIR, top, [0, hy + 0.165, hz - 0.012], [0.099, 0.1, 0.118], 22, 0.42, 1);
  for (const [a, dx, long, z] of [[-0.07, -0.25, 0.09, 0.07], [-0.045, -0.2, 0.115, 0.093], [-0.012, -0.16, 0.125, 0.104], [0.022, 0.1, 0.105, 0.102], [0.052, 0.3, 0.1, 0.088], [0.078, 0.35, 0.1, 0.058], [-0.092, -0.2, 0.11, 0.02], [0.094, 0.2, 0.12, 0.015]]) spike(m, K.WHITE_HAIR, top, [a, hy + 0.215, hz + z], [dx * 0.4, -1, 0.12], long, 0.024, 0);
  for (const [a, y, dx, dy] of [[-0.05, 0.12, -0.3, -0.7], [0, 0.1, 0, -0.8], [0.05, 0.12, 0.3, -0.7], [0.085, 0.16, 0.9, -0.3], [-0.085, 0.16, -0.9, -0.3]]) spike(m, K.WHITE_HAIR, top, [a, hy + y + 0.05, hz - 0.095], [dx, dy, -0.7], 0.075, 0.034, 0);
}

function rebecca(m) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`rebecca_${l}`]);
  const base = 0.46;
  box(m, K.CRATE, still, [-0.36, 0, -0.3], [0.36, base, 0.3]);
  for (const y of [0.05, base - 0.05]) box(m, K.BLACK, still, [-0.375, y - 0.025, -0.315], [0.375, y + 0.025, 0.315]);
  legs(m, still, { hip: 1.03, knee: 0.8, out: 0.12, r: 0.054, cloth: K.SKIN_R, boot: K.BLACK, sole: K.LIME, high: 0.16, base });
  limb(m, K.BLACK, still, [[0, 0.98, 0, 0.098, 0.078], [0, 1.08, 0, 0.094, 0.074]], 18);
  limb(m, K.SKIN_R, torso, [[0, 1.06, 0, 0.084, 0.064], [0, 1.2, 0.006, 0.08, 0.062], [0, 1.36, 0.004, 0.1, 0.066], [0, 1.43, 0, 0.05, 0.045]], 18);
  limb(m, K.BLACK, torso, [[0, 1.24, 0.008, 0.09, 0.07], [0, 1.34, 0.006, 0.1, 0.072]], 18);
  // A jacket made for somebody else, black, piped in green.
  wrap(m, K.BLACK, torso, [0, -0.01], [[0.93, 0.18, 0.142], [1.1, 0.176, 0.136], [1.28, 0.172, 0.13], [1.39, 0.15, 0.108], [1.44, 0.095, 0.082]], 0.5, 0.016, null, (u, y) => [0.24 * Math.max(0, 1 - Math.abs(y - 1.02) / 0.14), y / 0.05 + u]);
  wrap(m, K.LIME, torso, [0, -0.01], [[0.945, 0.183, 0.145], [0.962, 0.183, 0.145]], 0.51, 0.012);
  wrap(m, K.BLACK, torso, [0, -0.005], [[1.42, 0.09, 0.075], [1.49, 0.108, 0.094]], 0.7, 0.014);
  wrap(m, K.LIME, torso, [0, -0.005], [[1.48, 0.111, 0.097], [1.493, 0.113, 0.099]], 0.71, 0.01);
  for (const [s, p] of [[-1, right], [1, left]]) {
    const [e, w] = s < 0 ? [[-0.26, 1.2, 0.05], [-0.205, 1.38, 0.17]] : [[0.27, 1.22, -0.04], [0.15, 1.07, 0.09]];
    arm(m, p, K.BLACK, [[s * 0.145, 1.37, 0], e, w], [0.066, 0.068, 0.058]);
    limb(m, K.LIME, p, [[...w, 0.062], [w[0] - (e[0] - w[0]) * 0.06, w[1] + (w[1] - e[1]) * 0.06, w[2] + (w[2] - e[2]) * 0.06, 0.062]], 14);
    fist(m, p, K.SKIN_R, [w[0], w[1] + (s < 0 ? 0.045 : -0.02), w[2] + 0.03], 0.036, -s);
  }
  // The pistol, over her shoulder: pink slab, black grip, pale barrel cap.
  const gun = (k, [x0, y0, z0], [x1, y1, z1]) => limb(m, k, right, [[x0, y0, z0, 0.028, 0.048], [x1, y1, z1, 0.028, 0.048]], 4, false);
  gun(K.GUN, [-0.205, 1.5, 0.2], [-0.215, 1.66, -0.12]);
  gun(K.BLACK, [-0.205, 1.4, 0.2], [-0.205, 1.5, 0.17]);
  gun(K.CHROME, [-0.2155, 1.665, -0.13], [-0.217, 1.69, -0.18]);
  const [, hy, hz] = HEADS.rebecca;
  limb(m, K.SKIN_R, torso, [[0, 1.42, 0.0, 0.034], [0, 1.55, 0.008, 0.032]], 14);
  head(m, K.FACE_R, top, [0, hy, hz], skull(0.088, 0.09, 0.98), [0.05, 0.058, 0.08, 0.009, 0.008], 30, 3);
  // Mint hair, parted in the middle, a black band, and the two tails.
  ball(m, K.MINT, top, [0, hy + 0.15, hz - 0.022], [0.102, 0.106, 0.112], 20, 0.46, 1);
  wrap(m, K.MINT, top, [0, hz - 0.02], [[hy + 0.03, 0.09, 0.09], [hy + 0.155, 0.102, 0.112]], 1.05, 0.014);
  for (const s of [1, -1]) {
    limb(m, K.MINT, top, [[s * 0.014, hy + 0.242, hz + 0.05, 0.016, 0.012], [s * 0.056, hy + 0.205, hz + 0.074, 0.026, 0.014], [s * 0.094, hy + 0.135, hz + 0.046, 0.013, 0.022], [s * 0.1, hy + 0.04, hz + 0.034, 0.009, 0.016], [s * 0.094, hy - 0.05, hz + 0.03, 0.002, 0.003]], 10, false);
    ball(m, K.LIME, top, [s * 0.1, hy + 0.235, hz - 0.035], [0.026, 0.026, 0.026], 10);
    limb(m, K.MINT, top, [[s * 0.1, hy + 0.24, hz - 0.035, 0.022], [s * 0.19, hy + 0.32, hz - 0.06, 0.05, 0.042], [s * 0.29, hy + 0.25, hz - 0.09, 0.058, 0.046], [s * 0.32, hy + 0.05, hz - 0.1, 0.052, 0.042], [s * 0.29, hy - 0.16, hz - 0.08, 0.034, 0.028], [s * 0.34, hy - 0.3, hz - 0.07, 0.003]], 12, true);
  }
  wrap(m, K.BLACK, top, [0, hz - 0.012], [[hy + 0.175, 0.106, 0.12], [hy + 0.205, 0.1, 0.112]], 0.01, 0.01, (f) => 0.02 * f);
}

function kiwi(m) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`kiwi_${l}`]);
  legs(m, still, { hip: 0.95, knee: 0.52, out: 0.1, r: 0.066, cloth: K.LEGGING, boot: K.ROUGE, sole: K.PINK, high: 0.4 });
  limb(m, K.LEGGING, still, [[0, 0.86, 0, 0.122, 0.095], [0, 1.0, 0, 0.115, 0.09]], 20);
  limb(m, K.ROUGE, torso, [[0, 0.92, 0, 0.128, 0.1], [0, 1.08, 0.004, 0.096, 0.08], [0, 1.26, 0.012, 0.118, 0.1], [0, 1.38, 0, 0.128, 0.08], [0, 1.44, 0, 0.06, 0.054]], 24, false);
  limb(m, K.MAROON, torso, [[0, 0.985, 0.002, 0.116, 0.095], [0, 1.02, 0.002, 0.108, 0.09]], 20);
  wrap(m, K.MAROON, torso, [0, 0], [[1.21, 0.134, 0.124], [1.32, 0.142, 0.118]], 0.08, 0.012);
  // The coat's skirts, open in front, down to the calf.
  wrap(m, K.MAROON, still, [0, -0.02], [[0.36, 0.21, 0.2], [0.62, 0.175, 0.155], [0.94, 0.136, 0.112]], 0.8, 0.014, null, (u, y) => [0.24 * Math.max(0, 1 - Math.abs(y - 0.5) / 0.3), u * 2.6]);
  // High collar, up under the mask.
  wrap(m, K.ROUGE, torso, [0, 0.002], [[1.41, 0.072, 0.062], [1.5, 0.074, 0.07], [1.56, 0.08, 0.078]], 0.12, 0.012);
  // Arms folded: the right over the left.
  arm(m, right, K.ROUGE, [[-0.15, 1.36, 0], [-0.21, 1.14, 0.06], [0.06, 1.17, 0.17]], [0.05, 0.043, 0.035]);
  arm(m, left, K.ROUGE, [[0.15, 1.36, 0], [0.21, 1.14, 0.05], [-0.05, 1.12, 0.145]], [0.05, 0.043, 0.035]);
  fingers(m, K.SKIN_O, right, 0.011, [0, 1, 2, 3].map((i) => [[0.07, 1.19 - i * 0.02, 0.175], [0.12, 1.195 - i * 0.021, 0.165], [0.165, 1.19 - i * 0.021, 0.125]]));
  box(m, K.CYAN, right, [-0.2, 1.26, 0.03], [-0.176, 1.29, 0.075]);
  const [, hy, hz] = HEADS.kiwi;
  head(m, K.FACE_K, top, [0, hy, hz], skull(0.078, 0.088, 0.96), [0.06, 0.071, 0.11, 0.012, 0.01], 30, 3);
  // The mask: two shells meeting on a ridge, a filter at each cheek.
  limb(m, K.MASK, top, [[0, hy - 0.012, hz + 0.036, 0.034, 0.045], [0, hy + 0.02, hz + 0.044, 0.066, 0.066], [0, hy + 0.05, hz + 0.046, 0.076, 0.069], [0, hy + 0.077, hz + 0.056, 0.026, 0.05]], 4, false);
  for (const s of [1, -1]) ball(m, K.MAROON, top, [s * 0.066, hy + 0.024, hz + 0.05], [0.017, 0.02, 0.02], 8);
  // The bob, cream, dead straight: a cap, a curtain round three sides, a fringe.
  ball(m, K.CREAM, top, [0, hy + 0.158, hz - 0.01], [0.107, 0.1, 0.116], 22, 0.48, 1);
  wrap(m, K.CREAM, top, [0, hz - 0.008], [[hy - 0.012, 0.106, 0.106], [hy + 0.06, 0.112, 0.116], [hy + 0.162, 0.107, 0.117]], 0.8, 0.016);
  limb(m, K.CREAM, top, [[0, hy + 0.149, hz + 0.042, 0.088, 0.053], [0, hy + 0.175, hz + 0.042, 0.092, 0.06], [0, hy + 0.21, hz + 0.03, 0.08, 0.06]], 22);
}

function pilar(m) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`pilar_${l}`]);
  legs(m, still, { hip: 1.04, knee: 0.55, out: 0.15, r: 0.078, cloth: K.OLIVE, boot: K.BOOT, sole: K.RUST, high: 0.32 });
  limb(m, K.OLIVE, still, [[0, 0.94, 0, 0.14, 0.1], [0, 1.08, 0, 0.132, 0.096]], 20);
  limb(m, K.PATTERN, torso, [[0, 1.02, 0, 0.13, 0.095], [0, 1.24, 0.004, 0.128, 0.094], [0, 1.46, 0.01, 0.168, 0.11], [0, 1.6, 0, 0.16, 0.085], [0, 1.66, 0, 0.07, 0.06]], 24);
  wrap(m, K.COAT, torso, [0, -0.005], [[1.12, 0.158, 0.12], [1.36, 0.168, 0.126], [1.54, 0.192, 0.13], [1.64, 0.13, 0.1]], 0.62, 0.016);
  wrap(m, K.COAT, torso, [0, -0.01], [[1.62, 0.11, 0.09], [1.72, 0.135, 0.115]], 0.7, 0.014);
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.SKIN_P, p, [s * 0.205, 1.57, 0], [0.066, 0.066, 0.064], 14);
    const [e, w] = s < 0 ? [[-0.44, 1.3, 0.12], [-0.34, 1.56, 0.4]] : [[0.5, 1.3, -0.06], [0.24, 1.05, 0.1]];
    arm(m, p, K.SKIN_P, [[s * 0.22, 1.55, 0], e, w], [0.055, 0.042, 0.036], false);
    const at = [w[0], w[1] + (s < 0 ? 0.02 : -0.01), w[2] + (s < 0 ? 0.05 : 0.02)];
    limb(m, K.RUST, p, [[w[0] + (e[0] - w[0]) * 0.22, w[1] + (e[1] - w[1]) * 0.22, w[2] + (e[2] - w[2]) * 0.22, 0.05], [...w, 0.056]], 12);
    // Gold, and half as big again as a hand should be.
    fist(m, p, K.GOLD, at, 0.098, s < 0 ? 1 : -1, s < 0);
  }
  const [, hy, hz] = HEADS.pilar;
  limb(m, K.SKIN_P, torso, [[0, 1.62, 0.0, 0.05], [0, 1.82, 0.02, 0.047]], 14);
  head(m, K.FACE_P, top, [0, hy, hz], skull(0.082, 0.1), [0.064, 0.078, 0.13, 0.032, 0.013], 30, 3);
  // A visor right round, one line of light across it.
  limb(m, K.VISOR_P, top, [[0, hy + 0.098, hz + 0.006, 0.096, 0.118], [0, hy + 0.128, hz + 0.01, 0.1, 0.128], [0, hy + 0.158, hz + 0.004, 0.095, 0.116]], 24);
  for (const s of [1, -1]) box(m, K.BUCKLE, top, [s * 0.098 - 0.014, hy + 0.09, hz - 0.03], [s * 0.098 + 0.014, hy + 0.17, hz + 0.02]);
  // The beard, long and forked, and the crest.
  limb(m, K.RUST, top, [[0, hy + 0.062, hz + 0.07, 0.072, 0.04], [0, hy + 0.01, hz + 0.075, 0.078, 0.05], [0, hy - 0.07, hz + 0.09, 0.055, 0.042], [0, hy - 0.15, hz + 0.1, 0.02, 0.02], [0, hy - 0.2, hz + 0.105, 0.002]], 14, false);
  for (const [z, y, dz, long, w] of [[0.075, 0.215, 0.75, 0.15, 0.034], [0.045, 0.238, 0.38, 0.23, 0.04], [0.008, 0.25, 0.08, 0.28, 0.044], [-0.032, 0.245, -0.28, 0.29, 0.046], [-0.068, 0.215, -0.62, 0.27, 0.044], [-0.095, 0.165, -1.0, 0.24, 0.042], [-0.1, 0.105, -1.5, 0.2, 0.038]]) spike(m, K.RUST, top, [0, hy + y, hz + z], [0.02, 1, dz], long, w, 0.1);
  for (const [z, y, dz, s] of [[0.03, 0.235, 0.2, 1], [-0.02, 0.24, -0.1, -1], [-0.06, 0.21, -0.5, 1], [-0.085, 0.15, -0.9, -1]]) spike(m, K.RUST, top, [s * 0.022, hy + y, hz + z], [s * 0.34, 1, dz], 0.17, 0.034, 0.1);
}

/** `who` of them; `thumb`: whether Dorio's is up. */
export function crewModel(who = WHO, { thumb = true } = {}) {
  const m = sheet();
  for (const [name, make] of Object.entries({ maine, dorio, rebecca, kiwi, pilar })) if (who.includes(name)) make(m, thumb);
  return m.done();
}

/** What Rebecca holds, without her: stood in the ground on its end. */
export function pistolModel() {
  const m = sheet();
  const piece = (k, a, b, wide = 0.052) => limb(m, k, P.rebecca_still, [[...a, wide, 0.034], [...b, wide, 0.034]], 4, false);
  piece(K.CHROME, [0, -0.08, 0], [0.015, 0, 0]);
  piece(K.GUN, [0.015, 0, 0], [0.1, 0.4, 0]);
  piece(K.BLACK, [0.07, 0.36, 0], [0.235, 0.325, 0], 0.042);
  piece(K.BLACK, [0.1, 0.4, 0], [0.108, 0.435, 0], 0.044);
  limb(m, K.BLACK, P.rebecca_still, [[0.075, 0.245, 0, 0.009], [0.15, 0.225, 0, 0.009], [0.178, 0.3, 0, 0.009]], 6);
  return m.done();
}

/** Where the middle of his car is from him, and the ringed tower. */
export const RIDE = { at: [0.35, -1.78], long: 2.7, half: 1 };
export const TOWER = { at: [-2.75, -4.75], r: 1.15, tall: 7.2 };

function faraday(m, alone = false) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`faraday_${l}`]);
  legs(m, still, { hip: 1.0, knee: 0.52, out: 0.13, r: 0.082, cloth: K.BLACK, boot: K.BLACK, sole: K.BLACK, high: 0.2 });
  // The coat: broad, square, buttoned over, to the knee.
  wrap(m, K.RED_COAT, still, [0, -0.005], [[0.46, 0.232, 0.19], [0.72, 0.212, 0.168], [1.0, 0.186, 0.142]], 0.16, 0.018, null, (u, y) => [0.2 * Math.max(0, 1 - Math.abs(y - 0.62) / 0.26), u * 2.7]);
  limb(m, K.RED_COAT, torso, [[0, 0.96, 0, 0.19, 0.146], [0, 1.16, 0.004, 0.176, 0.14], [0, 1.36, 0.012, 0.212, 0.152], [0, 1.5, 0, 0.22, 0.128], [0, 1.555, -0.005, 0.12, 0.09]], 28, false);
  limb(m, K.SHIRT, torso, [[0, 1.26, 0.152, 0.01, 0.03], [0, 1.4, 0.138, 0.054, 0.044], [0, 1.5, 0.1, 0.068, 0.05], [0, 1.57, 0.055, 0.06, 0.03]], 10, false);
  limb(m, K.LAPEL, torso, [[0, 1.26, 0.188, 0.006, 0.007], [0, 1.35, 0.19, 0.022, 0.009], [0, 1.47, 0.166, 0.015, 0.01], [0, 1.535, 0.128, 0.022, 0.012]], 6, false);
  for (const s of [1, -1]) {
    limb(m, K.LAPEL, torso, [[s * 0.012, 1.22, 0.156, 0.012, 0.01], [s * 0.08, 1.36, 0.16, 0.052, 0.012], [s * 0.094, 1.47, 0.12, 0.036, 0.014], [s * 0.07, 1.56, 0.055, 0.02, 0.014]], 8, false);
    limb(m, K.SHIRT, torso, [[s * 0.034, 1.515, 0.082, 0.026, 0.012], [s * 0.05, 1.575, 0.06, 0.024, 0.014]], 6, false);
    // Gold clasps down the front.
    for (const y of [0.98, 1.14]) {
      ball(m, K.GOLD, torso, [s * 0.052, y, 0.15], [0.017, 0.017, 0.012], 10);
      limb(m, K.GOLD, torso, [[s * 0.03, y - 0.028, 0.148, 0.006], [s * 0.074, y + 0.028, 0.144, 0.006]], 6, false);
    }
  }
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.RED_COAT, p, [s * 0.222, 1.475, 0], [0.088, 0.082, 0.09], 16);
    const [e, w] = s < 0 ? [[-0.33, 1.2, -0.02], [-0.29, 0.94, 0.09]] : [[0.35, 1.21, -0.04], [0.2, 1.0, 0.1]];
    arm(m, p, K.RED_COAT, [[s * 0.24, 1.45, 0], e, w], [0.082, 0.07, 0.058]);
    if (s < 0) {
      limb(m, K.SHIRT, p, [[w[0], w[1] - 0.012, w[2] + 0.004, 0.046], [w[0] + 0.002, w[1] - 0.036, w[2] + 0.012, 0.044]], 12);
      limb(m, K.SKIN_F, p, [[w[0], w[1] - 0.04, w[2] + 0.014, 0.034, 0.024], [w[0] + 0.006, w[1] - 0.1, w[2] + 0.03, 0.036, 0.022]], 10, true);
      fingers(m, K.SKIN_F, p, 0.0105, [0, 1, 2, 3].map((i) => [[w[0] + 0.004, w[1] - 0.11, w[2] + 0.052 - i * 0.02], [w[0] + 0.012, w[1] - 0.15, w[2] + 0.056 - i * 0.02], [w[0] + 0.022, w[1] - 0.18, w[2] + 0.05 - i * 0.018]]));
    }
  }
  const [, hy, hz] = HEADS.faraday;
  limb(m, K.SKIN_F, torso, [[0, 1.5, 0.004, 0.056], [0, 1.68, 0.014, 0.053]], 16);
  head(m, K.FACE_F, top, [0, hy, hz], skull(0.08, 0.098, 1.02), [0.064, 0.078, 0.124, 0.024, 0.0125], 34, 3);
  // Grey, cropped close, a peak at the brow.
  ball(m, K.GREY_HAIR, top, [0, hy + 0.158, hz - 0.012], [0.087, 0.105, 0.112], 22, 0.52, 1);
  wrap(m, K.GREY_HAIR, top, [0, hz - 0.012], [[hy + 0.085, 0.083, 0.106], [hy + 0.165, 0.088, 0.112]], 0.98, 0.01);
  for (const [a, dx, long] of [[-0.052, 0.3, 0.036], [-0.026, 0.25, 0.05], [0, 0, 0.056], [0.028, -0.2, 0.046], [0.054, -0.3, 0.034]]) spike(m, K.GREY_HAIR, top, [a, hy + 0.216, hz + 0.074 - a * a * 6], [dx, -1, 0.55], long, 0.02, 0);
  for (const s of [1, -1]) ball(m, K.SKIN_F, top, [s * 0.082, hy + 0.095, hz - 0.01], [0.012, 0.028, 0.019], 10);

  if (alone) return;
  // The car: long, low and black, its tail to the left as he faces.
  const [cx, cz] = RIDE.at;
  const line = [[-2.7, 0.42, 0.94], [-2.62, 0.74, 0.95], [-1.45, 0.88, 0.98], [-0.62, 0.95, 0.96], [0.22, 1.36, 0.76], [1.3, 1.4, 0.76], [2.12, 1.06, 0.9], [2.62, 0.98, 0.94], [2.7, 0.52, 0.94], [2.56, 0.26, 0.92], [-2.5, 0.24, 0.92]].map(([x, y, w]) => [-x + cx, y, w]);
  line.forEach(([x, y, w], i) => {
    const [xn, yn, wn] = line[(i + 1) % line.length];
    m.flat([[x, y, cz + w], [x, y, cz - w], [xn, yn, cz - wn], [xn, yn, cz + wn]], K.CAR, still);
    for (const s of [1, -1]) {
      const tri = [[cx, 0.62, cz + s], [x, y, cz + s * w], [xn, yn, cz + s * wn]];
      m.flat(s > 0 ? tri : [tri[0], tri[2], tri[1]], K.CAR, still);
    }
  });
  for (const x of [-1.72, 1.78]) {
    for (const s of [1, -1]) {
      limb(m, K.TYRE, still, [[cx + x, 0.345, cz + s * 0.74, 0.345], [cx + x, 0.345, cz + s * 1.02, 0.345]], 22);
      limb(m, K.CHROME, still, [[cx + x, 0.345, cz + s * 1.0, 0.2], [cx + x, 0.345, cz + s * 1.035, 0.17]], 7);
    }
  }
  box(m, K.TAIL, still, [cx + 2.61, 0.6, cz - 0.86], [cx + 2.72, 0.7, cz + 0.86]);
  // The door, up like a wing, its lining red.
  const wing = [[1.36, 0.76], [1.86, 1.08], [2.34, 1.2], [2.86, 1.12]];
  for (let i = 0; i + 1 < wing.length; i++) {
    const [[y0, z0], [y1, z1]] = [wing[i], wing[i + 1]];
    const [a, b] = [0.42 + i * 0.03, 1.62 - i * 0.16];
    const [c, d] = [0.42 + (i + 1) * 0.03 + (i === 2 ? 0.12 : 0), 1.62 - (i + 1) * 0.16 - (i === 2 ? 0.5 : 0)];
    const f = [[a, y0, cz + z0], [b, y0, cz + z0], [d, y1, cz + z1], [c, y1, cz + z1]];
    m.flat(f, K.DOOR, still);
    m.flat([f[1], f[0], f[3], f[2]].map(([x, y, z]) => [x, y + 0.02, z - 0.05]), K.CAR, still);
    m.flat([f[1], [f[1][0], f[1][1] + 0.02, f[1][2] - 0.05], [f[2][0], f[2][1] + 0.02, f[2][2] - 0.05], f[2]], K.CAR, still);
    m.flat([f[3], [f[3][0], f[3][1] + 0.02, f[3][2] - 0.05], [f[0][0], f[0][1] + 0.02, f[0][2] - 0.05], f[0]], K.CAR, still);
  }

  // The tower: bands of light round a dark drum, one over the other.
  const [tx, tz] = TOWER.at;
  const drum = (k, y0, y1, r) => limb(m, k, still, [[tx, y0, tz, r], [tx, y1, tz, r]], 30);
  drum(K.DRUM, 0, TOWER.tall, TOWER.r * 0.86);
  [[0.5, 1.7], [2.3, 3.5], [4.1, 5.3], [5.9, 6.9]].forEach(([a, b], i) => drum(K.RING, a, b, TOWER.r * (1 - i * 0.03)));
  m.flat([[-4.6, 0.02, 1.9], [4.4, 0.02, 1.9], [4.4, 0.02, -6], [-4.6, 0.02, -6]], K.POOL, still);
}

// The Night City police, as they stand about their cars in the show: a dark
// round helmet with a short peak, a plate vest over grey sleeves, pale slacks
// with pads at the knee, high boots. What each does with their hands is all
// that tells one from the next, and the face under the peak.
// (face, then each arm's elbow and wrist.)
const DUTY = {
  waver: { face: 1, right: [[-0.43, 1.4, 0.1], [-0.56, 1.64, 0.24]], left: [[0.37, 1.2, 0.03], [0.3, 1.16, 0.29]], wand: true },
  rifle: { face: 2, slight: true, right: [[-0.35, 1.19, -0.07], [-0.13, 1.17, 0.2]], left: [[0.34, 1.17, 0.12], [0.15, 1.04, 0.33]], rifle: true },
  talker: { face: 3, right: [[-0.41, 1.2, -0.09], [-0.2, 1.05, 0.1]], left: [[0.38, 1.2, 0.05], [0.27, 1.27, 0.32]] },
  radio: { face: 1, slight: true, right: [[-0.4, 1.2, -0.08], [-0.2, 1.05, 0.1]], left: [[0.4, 1.3, 0.12], [0.15, 1.6, 0.09]] },
  watcher: { face: 3, right: [[-0.38, 1.18, 0.0], [-0.1, 1.29, 0.19]], left: [[0.38, 1.18, 0.0], [0.1, 1.29, 0.19]] },
};
function officer(m, who) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`${who}_${l}`]);
  const { face, slight, rifle, wand, ...arms } = DUTY[who];
  const s_ = slight ? 0.92 : 1;
  const [FACE, SKIN] = [K[`FACE_${face}`], K[`SKIN_${face}`]];
  legs(m, still, { hip: 0.96, knee: 0.5, out: slight ? 0.13 : 0.155, r: 0.088 * s_, cloth: K.SLACKS, boot: K.KIT, sole: K.BLACK, high: 0.33 });
  for (const s of [1, -1]) {
    const x = s * (slight ? 0.13 : 0.155) * 0.92;
    limb(m, K.HELMET, still, [[x, 0.585, 0.075, 0.056, 0.04], [x, 0.51, 0.09, 0.064, 0.044], [x, 0.43, 0.066, 0.05, 0.036]], 12, true);
  }
  limb(m, K.SLACKS, still, [[0, 0.88, 0, 0.162 * s_, 0.118], [0, 1.0, 0, 0.168 * s_, 0.122]], 24);
  // The belt and what hangs from it: a holster, a pouch, cuffs.
  limb(m, K.BLACK, torso, [[0, 0.975, 0, 0.176 * s_, 0.13], [0, 1.035, 0, 0.174 * s_, 0.13]], 26);
  box(m, K.BUCKLE, torso, [-0.026, 0.985, 0.122], [0.026, 1.025, 0.142]);
  box(m, K.KIT, torso, [-0.215 * s_, 0.8, -0.05], [-0.155 * s_, 1.0, 0.055]);
  box(m, K.BLACK, torso, [-0.212 * s_, 0.99, -0.045], [-0.17 * s_, 1.07, 0.0]);
  box(m, K.KIT, torso, [0.15 * s_, 0.94, 0.0], [0.205 * s_, 1.04, 0.09]);
  // The shirt, and the vest with its plate, its pouches and its straps.
  limb(m, K.SLEEVE, torso, [[0, 0.99, 0, 0.163 * s_, 0.118], [0, 1.2, 0.002, 0.165 * s_, 0.122], [0, 1.38, 0.006, 0.198 * s_, 0.128], [0, 1.465, 0, 0.196 * s_, 0.108], [0, 1.52, -0.006, 0.1, 0.075]], 26);
  limb(m, K.ARMOUR, torso, [[0, 1.05, 0.004, 0.178 * s_, 0.142], [0, 1.09, 0.004, 0.186 * s_, 0.15], [0, 1.26, 0.006, 0.186 * s_, 0.155], [0, 1.4, 0.008, 0.196 * s_, 0.158], [0, 1.46, 0.004, 0.168 * s_, 0.14], [0, 1.485, 0, 0.14 * s_, 0.12]], 30);
  for (const s of [1, -1]) limb(m, K.HELMET, torso, [[s * 0.118, 1.42, 0.14, 0.03, 0.02], [s * 0.128, 1.5, 0.06, 0.032, 0.022], [s * 0.128, 1.5, -0.05, 0.032, 0.022], [s * 0.118, 1.42, -0.135, 0.03, 0.02]], 10, true);
  for (const x of [-0.108, 0, 0.108]) box(m, K.KIT, torso, [x * s_ - 0.043, 1.085, 0.12], [x * s_ + 0.043, 1.19, 0.186 - Math.abs(x) * 0.22]);
  box(m, K.BLACK, torso, [0.075, 1.31, 0.13], [0.125, 1.41, 0.182]);
  limb(m, K.BLACK, torso, [[0.112, 1.4, 0.16, 0.006], [0.12, 1.5, 0.15, 0.004]], 6);
  for (const [s, p, [e, w]] of [[-1, right, arms.right], [1, left, arms.left]]) {
    ball(m, K.SLEEVE, p, [s * 0.212 * s_, 1.42, 0], [0.078 * s_, 0.078, 0.08], 16);
    arm(m, p, K.SLEEVE, [[s * 0.225 * s_, 1.4, 0], e, w], [0.072 * s_, 0.06 * s_, 0.045]);
    limb(m, K.HELMET, p, [[e[0], e[1] + 0.012, e[2] - 0.01, 0.066 * s_], [e[0] + (w[0] - e[0]) * 0.12, e[1] + (w[1] - e[1]) * 0.12, e[2] + (w[2] - e[2]) * 0.12, 0.068 * s_]], 12);
    const past = [0, 1, 2].map((c) => w[c] + (w[c] - e[c]) * 0.16);
    limb(m, K.KIT, p, [[...w.map((c, i) => c - (w[i] - e[i]) * 0.14), 0.05], [...w, 0.044]], 12);
    fist(m, p, K.KIT, past, 0.046, -s);
    if (wand && s < 0) {
      limb(m, K.BLACK, p, [[past[0] + 0.008, past[1] - 0.07, past[2] + 0.02, 0.017], [past[0] - 0.012, past[1] + 0.07, past[2] + 0.02, 0.019]], 10);
      limb(m, K.WAND, p, [[past[0] - 0.012, past[1] + 0.07, past[2] + 0.02, 0.017], [past[0] - 0.035, past[1] + 0.31, past[2] + 0.028, 0.014]], 10, true);
    }
  }
  if (rifle) {
    // Held low across the body, its muzzle to the ground on the left.
    const line = (t, y = 0, z = 0) => [-0.2 + t * 0.62, 1.29 - t * 0.44 + y, 0.215 + t * 0.15 + z];
    const bar = (a, b, up, r, deep, k) => limb(m, k, torso, [[...line(a, up), r, deep], [...line(b, up), r, deep]], 8);
    bar(0.02, 0.24, -0.02, 0.05, 0.02, K.RIFLE);
    bar(0.22, 0.66, 0, 0.046, 0.027, K.RIFLE);
    bar(0.64, 0.86, 0.006, 0.03, 0.022, K.KIT);
    bar(0.84, 1.08, 0.01, 0.013, 0.013, K.RIFLE);
    bar(0.34, 0.54, 0.062, 0.02, 0.018, K.KIT);
    limb(m, K.KIT, torso, [[...line(0.42, -0.03), 0.026, 0.02], [...line(0.36, -0.19), 0.03, 0.02]], 8);
    limb(m, K.BLACK, torso, [[0.13, 1.47, 0.1, 0.014, 0.006], [0.02, 1.38, 0.172, 0.014, 0.006], [...line(0.04, 0, -0.01), 0.014, 0.006]], 6);
  }
  const [, hy, hz] = HEADS[who];
  limb(m, SKIN, torso, [[0, 1.46, 0.0, 0.056 * s_], [0, 1.6, 0.012, 0.052 * s_]], 16);
  limb(m, K.KIT, torso, [[0, 1.47, 0.002, 0.082, 0.078], [0, 1.52, 0.004, 0.068, 0.066]], 16);
  head(m, FACE, top, [0, hy, hz], skull(slight ? 0.075 : 0.081, 0.096, 0.98), slight ? [0.06, 0.071, 0.112, 0.018, 0.0095] : [0.064, 0.078, 0.122, 0.023, 0.0125], 30, 3);
  if (slight) {
    // Her hair, tied at the nape under the helmet.
    ball(m, K.BLACK, top, [0, hy + 0.1, hz - 0.03], [0.086, 0.085, 0.09], 18);
    ball(m, K.BLACK, top, [0, hy + 0.045, hz - 0.125], [0.036, 0.042, 0.036], 12);
  }
  for (const s of [1, -1]) if (!slight) ball(m, SKIN, top, [s * 0.082, hy + 0.092, hz - 0.012], [0.012, 0.027, 0.018], 10);
  // The helmet: round, deep behind, a short peak, a strap under the chin.
  ball(m, K.HELMET, top, [0, hy + 0.146, hz - 0.012], [0.112, 0.112, 0.128], 26, 0.5, 1);
  wrap(m, K.HELMET, top, [0, hz - 0.012], [[hy + 0.052, 0.104, 0.12], [hy + 0.1, 0.112, 0.128], [hy + 0.15, 0.1125, 0.1285]], 0.86, 0.014);
  limb(m, K.HELMET, top, [[0, hy + 0.158, hz + 0.05, 0.106, 0.012], [0, hy + 0.151, hz + 0.118, 0.092, 0.009], [0, hy + 0.146, hz + 0.146, 0.062, 0.006]], 16, true);
  limb(m, K.KIT, top, [[0, hy + 0.15, hz - 0.012, 0.1145, 0.1305], [0, hy + 0.166, hz - 0.012, 0.1145, 0.1305]], 28);
  for (const s of [1, -1]) limb(m, K.BLACK, top, [[s * 0.088, hy + 0.1, hz + 0.02, 0.006, 0.01], [s * 0.066, hy + 0.03, hz + 0.044, 0.005, 0.008], [s * 0.012, hy - 0.006, hz + 0.07, 0.005, 0.008]], 6);
}
export function policeModel() {
  const m = sheet();
  for (const who of POLICE) officer(m, who);
  return m.done();
}

export function faradayModel({ alone = false } = {}) {
  const m = sheet();
  faraday(m, alone);
  return m.done();
}

// D: long and thin under a mass of blue-black hair that stands straight up off
// the head and hangs in two long locks past the jaw; a blue denim jacket with a
// wide white collar and white edges, open over a black suit in plates with red
// seams, to the chin; hands bare past the knuckle.
function dee(m) {
  const [still, torso, top, right, left] = LIMBS.map((l) => P[`d_${l}`]);
  for (const s of [1, -1]) {
    const x = s * 0.125;
    limb(m, K.SUIT, still, [[s * 0.078, 1.0, 0, 0.09], [s * 0.104, 0.76, 0.018, 0.083], [s * 0.114, 0.54, 0.03, 0.064], [s * 0.12, 0.34, 0.0, 0.066], [x, 0.12, -0.02, 0.046]], 13, true);
    limb(m, K.SUIT, still, [[x, 0.1, -0.055, 0.044, 0.05], [x + s * 0.008, 0.085, 0.05, 0.047, 0.05], [x + s * 0.016, 0.055, 0.15, 0.04, 0.034]], 10, true);
    limb(m, K.BLACK, still, [[x, 0.018, -0.085, 0.044, 0.018], [x + s * 0.008, 0.018, 0.05, 0.05, 0.018], [x + s * 0.017, 0.018, 0.175, 0.04, 0.016]], 10, true);
    limb(m, K.SEAM, still, [[x - s * 0.02, 0.135, 0.03, 0.006], [x + s * 0.026, 0.135, 0.026, 0.006]], 6, true);
    // The suit's plates: over the thigh, the knee, the shin.
    limb(m, K.SUIT, still, [[s * 0.1, 0.86, 0.055, 0.062, 0.045], [s * 0.112, 0.74, 0.07, 0.07, 0.046], [s * 0.112, 0.63, 0.062, 0.052, 0.04]], 8, false);
    limb(m, K.SUIT, still, [[s * 0.113, 0.6, 0.075, 0.05, 0.036], [s * 0.114, 0.53, 0.092, 0.056, 0.04], [s * 0.118, 0.45, 0.07, 0.042, 0.034]], 8, false);
    limb(m, K.SUIT, still, [[s * 0.119, 0.43, 0.062, 0.046, 0.03], [s * 0.121, 0.31, 0.05, 0.05, 0.03], [s * 0.124, 0.17, 0.028, 0.032, 0.026]], 8, false);
    limb(m, K.SEAM, still, [[s * 0.166, 0.84, 0.05, 0.006], [s * 0.18, 0.7, 0.045, 0.006], [s * 0.172, 0.6, 0.05, 0.006]], 6, true);
  }
  limb(m, K.SUIT, still, [[0, 0.9, 0, 0.142, 0.1], [0, 1.02, 0, 0.138, 0.1]], 22);
  limb(m, K.SUIT, torso, [[0, 0.98, 0, 0.138, 0.1], [0, 1.12, 0.004, 0.132, 0.1], [0, 1.3, 0.012, 0.165, 0.118], [0, 1.44, 0.004, 0.176, 0.108], [0, 1.51, -0.004, 0.1, 0.082]], 26);
  // A plate over the breastbone, and the collar of it up to the chin.
  limb(m, K.SUIT, torso, [[0, 1.2, 0.094, 0.05, 0.022], [0, 1.31, 0.112, 0.088, 0.026], [0, 1.41, 0.1, 0.096, 0.024], [0, 1.47, 0.07, 0.06, 0.02]], 8, false);
  limb(m, K.SUIT, torso, [[0, 1.46, 0.0, 0.082, 0.08], [0, 1.53, 0.012, 0.066, 0.068], [0, 1.6, 0.022, 0.066, 0.07]], 18);
  wrap(m, K.SEAM, torso, [0, 0.022], [[1.586, 0.069, 0.073], [1.601, 0.07, 0.074]], 0.02, 0.01);
  for (const s of [1, -1]) limb(m, K.SEAM, torso, [[s * 0.034, 1.592, 0.086, 0.0052], [s * 0.042, 1.52, 0.078, 0.0052], [s * 0.026, 1.45, 0.096, 0.0052], [s * 0.04, 1.36, 0.134, 0.0052]], 6, true);
  // The jacket, loose, to the hip, open a hand's width, its hem uneven.
  const loose = (u, y) => [0.2 * Math.max(0, 1 - Math.abs(y - 1.0) / 0.22), u * 2.6 + y * 9];
  wrap(m, K.DENIM, still, [0, -0.008], [[0.79, 0.212, 0.156], [0.85, 0.208, 0.153], [1.0, 0.192, 0.142]], 0.5, 0.018, null, loose);
  wrap(m, K.DENIM, torso, [0, -0.006], [[0.98, 0.193, 0.143], [1.1, 0.188, 0.142], [1.32, 0.212, 0.156], [1.43, 0.206, 0.142], [1.5, 0.13, 0.1]], 0.52, 0.018, null, (u, y) => [0.16 * Math.max(0, 1 - Math.abs(y - 1.14) / 0.12), u * 2.2 + y * 8]);
  wrap(m, K.COLLAR, still, [0, -0.008], [[0.772, 0.215, 0.159], [0.794, 0.215, 0.159]], 0.5, 0.022);
  for (const s of [1, -1]) {
    // Its white edges down the front, and the collar, broad and pointed.
    limb(m, K.COLLAR, still, [[s * 0.106, 0.775, 0.134, 0.014, 0.012], [s * 0.1, 1.0, 0.124, 0.014, 0.012]], 6, false);
    limb(m, K.COLLAR, torso, [[s * 0.1, 0.99, 0.124, 0.014, 0.012], [s * 0.1, 1.14, 0.128, 0.015, 0.012], [s * 0.11, 1.3, 0.136, 0.02, 0.012]], 6, false);
    limb(m, K.COLLAR, torso, [[s * 0.106, 1.235, 0.152, 0.006, 0.01], [s * 0.142, 1.33, 0.158, 0.05, 0.012], [s * 0.15, 1.42, 0.128, 0.066, 0.014], [s * 0.128, 1.5, 0.07, 0.056, 0.016], [s * 0.092, 1.56, 0.02, 0.03, 0.02]], 8, false);
    // A pocket on the chest and one at the hip, a white corner turned over
    // on each.
    for (const [p, y0, y1, x, z] of [[torso, 1.13, 1.24, 0.152, 0.121], [still, 0.83, 0.93, 0.152, 0.126]]) {
      limb(m, K.DENIM, p, [[s * x, y0, z, 0.046, 0.016], [s * x, y1, z, 0.048, 0.016]], 4, false);
      limb(m, K.COLLAR, p, [[s * (x - 0.004), y1 - 0.062, z + 0.013, 0.003, 0.005], [s * x, y1 - 0.012, z + 0.013, 0.036, 0.007], [s * x, y1 + 0.012, z + 0.012, 0.038, 0.007]], 4, false);
    }
  }
  wrap(m, K.COLLAR, torso, [0, -0.018], [[1.49, 0.128, 0.1], [1.545, 0.104, 0.086], [1.585, 0.098, 0.084]], 1.15, 0.016);
  // The arms hang, one hand half shut and out from the side.
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.DENIM, p, [s * 0.2, 1.445, 0], [0.074, 0.07, 0.078], 16);
    const [e, w] = s < 0 ? [[-0.3, 1.19, -0.035], [-0.318, 0.945, 0.06]] : [[0.3, 1.2, -0.05], [0.345, 0.98, 0.09]];
    arm(m, p, K.DENIM, [[s * 0.218, 1.42, 0], e, w], [0.07, 0.058, 0.05]);
    const on = (t) => [0, 1, 2].map((c) => w[c] + (w[c] - e[c]) * t);
    limb(m, K.DENIM, p, [[...on(-0.16), 0.055], [...on(0.02), 0.057]], 14);
    limb(m, K.COLLAR, p, [[...on(-0.02), 0.0585], [...on(0.03), 0.0585]], 14);
    limb(m, K.SUIT, p, [[...on(0.02), 0.04], [...on(0.14), 0.036, 0.028], [...on(0.3), 0.044, 0.025]], 10, true);
    // Bare from the knuckles on.
    const tip = [...on(0.33)];
    const go = [0, 1, 2].map((c) => (w[c] - e[c]) * 0.16);
    fingers(m, K.SKIN_D, p, 0.0108, [0, 1, 2, 3].map((i) => {
      const o = 0.032 - i * 0.021;
      const a = [tip[0], tip[1] + 0.01, tip[2] + o];
      const b = [a[0] - s * 0.012 + go[0], a[1] + go[1], a[2] + go[2] * 0.6];
      return [a, b, [b[0] - s * 0.03, b[1] - 0.026, b[2] - 0.002]];
    }));
    fingers(m, K.SKIN_D, p, 0.0118, [[[...on(0.18).map((v, c) => v + [-s * 0.01, 0, 0.03][c])], [tip[0] - s * 0.018, tip[1] - 0.006, tip[2] + 0.054], [tip[0] - s * 0.03, tip[1] - 0.034, tip[2] + 0.052]]]);
  }
  const [, hy, hz] = HEADS.d;
  limb(m, K.SKIN_D, torso, [[0, 1.56, 0.014, 0.055], [0, 1.68, 0.02, 0.052]], 14);
  head(m, K.FACE_D, top, [0, hy, hz], skull(0.079, 0.1, 1.04), [0.06, 0.074, 0.122, 0.025, 0.0115], 36, 3);
  // The implant, from the ear along the jaw.
  limb(m, K.JAW, top, [[-0.079, hy + 0.108, hz - 0.004, 0.012, 0.017], [-0.082, hy + 0.07, hz + 0.008, 0.013, 0.015], [-0.069, hy + 0.03, hz + 0.03, 0.01, 0.012]], 6, false);
  // The hair: a cap of it parted in the middle, a crown standing straight up,
  // points out behind and to the sides, two long locks, and strands across.
  ball(m, K.HAIR_D, top, [0, hy + 0.17, hz - 0.018], [0.096, 0.105, 0.12], 22, 0.42, 1);
  wrap(m, K.HAIR_D, top, [0, hz - 0.018], [[hy + 0.03, 0.08, 0.1], [hy + 0.1, 0.092, 0.114], [hy + 0.18, 0.096, 0.12]], 1.2, 0.02);
  const lock = (at, way, long, wide, bend = 0) => spike(m, K.HAIR_D, top, [at[0], hy + at[1], hz + at[2]], way, long, wide, bend);
  for (const [x, z, dx, dz, long, wide] of [
    [-0.05, 0.05, -0.34, 0.3, 0.2, 0.05], [-0.008, 0.066, -0.1, 0.34, 0.25, 0.056], [0.042, 0.054, 0.26, 0.26, 0.23, 0.052],
    [-0.066, 0.0, -0.46, 0.02, 0.25, 0.058], [-0.018, 0.012, -0.12, 0.08, 0.31, 0.064], [0.03, 0.006, 0.14, 0.02, 0.34, 0.064], [0.07, -0.008, 0.48, -0.06, 0.24, 0.056],
    [-0.046, -0.052, -0.34, -0.36, 0.28, 0.058], [0.006, -0.058, 0.02, -0.42, 0.31, 0.062], [0.052, -0.05, 0.4, -0.34, 0.25, 0.056],
  ]) lock([x, 0.21, z], [dx, 1, dz], long, wide, 0.02);
  for (const [x, y, z, dx, dy, dz, long] of [
    [-0.082, 0.19, -0.03, -1, 0.42, -0.3, 0.2], [0.082, 0.19, -0.03, 1, 0.42, -0.3, 0.2], [-0.088, 0.14, -0.05, -1, 0.02, -0.45, 0.19], [0.088, 0.14, -0.05, 1, 0.02, -0.45, 0.19],
    [-0.084, 0.09, -0.05, -0.9, -0.5, -0.4, 0.17], [0.084, 0.09, -0.05, 0.9, -0.5, -0.4, 0.17],
    [-0.05, 0.19, -0.11, -0.5, 0.3, -1, 0.21], [0.0, 0.2, -0.12, 0, 0.35, -1, 0.23], [0.05, 0.19, -0.11, 0.5, 0.3, -1, 0.21],
    [-0.045, 0.12, -0.12, -0.4, -0.35, -1, 0.2], [0.012, 0.11, -0.125, 0.05, -0.4, -1, 0.21], [0.05, 0.12, -0.12, 0.4, -0.35, -1, 0.2],
    [-0.04, 0.06, -0.11, -0.3, -1, -0.45, 0.17], [0.0, 0.05, -0.115, 0, -1, -0.4, 0.18], [0.04, 0.06, -0.11, 0.3, -1, -0.45, 0.17],
  ]) lock([x, y, z], [dx, dy, dz], long, 0.044);
  for (const s of [1, -1]) {
    // From the parting over the temple and down past the jaw.
    lock([s * 0.03, 0.232, 0.076], [s * 0.62, -0.42, 0.36], 0.12, 0.028);
    lock([s * 0.09, 0.2, 0.05], [s * 0.2, -1, 0.1], 0.37, 0.028, -0.05);
    lock([s * 0.098, 0.17, 0.02], [s * 0.26, -1, 0], 0.32, 0.03, -0.04);
    lock([s * 0.078, 0.215, 0.07], [s * 0.1, -1, 0.14], 0.22, 0.016, -0.03);
  }
  lock([0.03, 0.225, 0.09], [0.1, -1, 0.2], 0.17, 0.013, -0.04);
  lock([-0.034, 0.222, 0.09], [-0.12, -1, 0.2], 0.15, 0.012, -0.04);
  lock([0.052, 0.22, 0.082], [0.05, -1, 0.17], 0.2, 0.012, -0.03);
}
export function dModel() {
  const m = sheet();
  dee(m);
  return m.done();
}
