// src/world/maelstrom-model.js: Maelstrom, before the Totentanz: Talia Yang,
// and three of the gang.
//
// Each on their own spot at the origin, facing +z, the left hand at +x, in
// metres, as Maine's crew are (crew-model.js). Told apart by outline alone:
// Talia by two long feelers of hair that bow out from the crown, a sheet of
// pink cut to points and a braid like a chain that never hangs straight;
// "optics" tall and bald in a long coat, lenses where a face was; "brute" as
// wide as a door, with pistons for arms; "blades" all edges, bent forward.
import { HEADS, K, LIMBS, P, arm, fist, legs, skull } from "./crew-model.js";
import { ball, box, fingers, head, limb, sheet, spike, wrap } from "./heroes-model.js";

const parts = (who) => LIMBS.map((l) => P[`${who}_${l}`]);

function talia(m) {
  const [still, torso, top, right, left] = parts("talia");
  // Legs of dark plate, lavender let into them, up on a heel.
  for (const s of [1, -1]) {
    const x = s * 0.105;
    limb(m, K.MASK_T, still, [[s * 0.07, 0.94, 0, 0.088], [s * 0.092, 0.74, 0.014, 0.08], [s * 0.1, 0.51, 0.026, 0.055], [s * 0.103, 0.33, -0.004, 0.058], [x, 0.13, -0.022, 0.036]], 14, true);
    limb(m, K.PLATE_T, still, [[s * 0.118, 0.86, 0.045, 0.036, 0.05], [s * 0.132, 0.74, 0.05, 0.05, 0.05], [s * 0.118, 0.62, 0.05, 0.026, 0.036]], 6, false);
    limb(m, K.PLATE_T, still, [[s * 0.1, 0.56, 0.056, 0.03, 0.026], [s * 0.1, 0.51, 0.068, 0.034, 0.028], [s * 0.1, 0.45, 0.054, 0.02, 0.022]], 6, false);
    limb(m, K.PLATE_T, still, [[s * 0.108, 0.4, 0.036, 0.03, 0.036], [s * 0.106, 0.3, 0.034, 0.036, 0.036], [x, 0.17, 0.01, 0.02, 0.026]], 6, false);
    limb(m, K.MASK_T, still, [[x, 0.1, -0.05, 0.034, 0.04], [x + s * 0.006, 0.075, 0.045, 0.038, 0.034], [x + s * 0.012, 0.04, 0.135, 0.03, 0.024]], 10, true);
    limb(m, K.RED_T, still, [[x, 0.014, 0.03, 0.036, 0.014], [x + s * 0.012, 0.014, 0.145, 0.032, 0.013]], 8, true);
    limb(m, K.RED_T, still, [[x, 0.1, -0.062, 0.022, 0.024], [x, 0.0, -0.07, 0.011, 0.013]], 8);
  }
  // Hips and waist: plate, with skin down the front of it.
  limb(m, K.MASK_T, still, [[0, 0.85, 0, 0.148, 0.104], [0, 0.95, 0, 0.146, 0.104], [0, 1.01, 0, 0.118, 0.09]], 24);
  for (const s of [1, -1]) limb(m, K.PLATE_T, still, [[s * 0.126, 0.99, 0.035, 0.02, 0.04], [s * 0.136, 0.92, 0.045, 0.034, 0.052], [s * 0.09, 0.85, 0.088, 0.018, 0.02]], 6, false);
  limb(m, K.MASK_T, torso, [[0, 0.98, 0, 0.12, 0.09], [0, 1.08, 0.002, 0.104, 0.08], [0, 1.2, 0.008, 0.122, 0.094], [0, 1.3, 0.006, 0.13, 0.092]], 26);
  limb(m, K.SKIN_T, torso, [[0, 0.93, 0.088, 0.02, 0.018], [0, 1.0, 0.08, 0.052, 0.022], [0, 1.08, 0.071, 0.044, 0.022], [0, 1.17, 0.083, 0.058, 0.024]], 10, false);
  // A red top, and skin to the collar's plates.
  limb(m, K.RED_T, torso, [[0, 1.16, 0.012, 0.126, 0.1], [0, 1.235, 0.03, 0.134, 0.118], [0, 1.3, 0.024, 0.128, 0.108]], 22, false);
  limb(m, K.SKIN_T, torso, [[0, 1.285, 0.022, 0.124, 0.102], [0, 1.36, 0.006, 0.134, 0.09], [0, 1.415, 0, 0.074, 0.066], [0, 1.44, 0.002, 0.052, 0.052]], 26);
  limb(m, K.MASK_T, torso, [[0, 1.43, 0.002, 0.056, 0.057], [0, 1.47, 0.01, 0.048, 0.052], [0, 1.52, 0.016, 0.05, 0.056]], 16);
  // The jacket: black, hooded, off the ribs, piped in violet.
  wrap(m, K.JACKET_T, torso, [0, -0.008], [[1.07, 0.178, 0.142], [1.13, 0.176, 0.142], [1.28, 0.19, 0.15], [1.38, 0.176, 0.13], [1.44, 0.11, 0.09]], 0.62, 0.02, null, (u, y) => [0.2 * Math.max(0, 1 - Math.abs(y - 1.12) / 0.1), u * 2.6 + y * 7]);
  wrap(m, K.VIOLET_T, torso, [0, -0.008], [[1.055, 0.181, 0.145], [1.072, 0.181, 0.145]], 0.62, 0.024);
  wrap(m, K.JACKET_T, torso, [0, -0.026], [[1.4, 0.124, 0.106], [1.46, 0.15, 0.13], [1.5, 0.136, 0.124]], 0.7, 0.024, (f) => 0.03 * Math.max(-f, 0));
  wrap(m, K.VIOLET_T, torso, [0, -0.026], [[1.486, 0.141, 0.128], [1.504, 0.14, 0.127]], 0.72, 0.02, (f) => 0.03 * Math.max(-f, 0));
  // The hood, down, a fold of it behind.
  limb(m, K.JACKET_T, torso, [[-0.12, 1.45, -0.07, 0.04, 0.05], [-0.06, 1.4, -0.15, 0.062, 0.062], [0.06, 1.4, -0.15, 0.062, 0.062], [0.12, 1.45, -0.07, 0.04, 0.05]], 14, true);
  for (const s of [1, -1]) {
    limb(m, K.VIOLET_T, torso, [[s * 0.106, 1.075, 0.112, 0.008, 0.01], [s * 0.114, 1.26, 0.126, 0.008, 0.01], [s * 0.1, 1.4, 0.1, 0.008, 0.01]], 6, false);
    // Its collar's corners, red.
    limb(m, K.RED_T, torso, [[s * 0.1, 1.42, 0.098, 0.03, 0.01], [s * 0.112, 1.34, 0.124, 0.004, 0.008]], 4, false);
  }
  // The left hand on the hip; the right, gloved in red, a pistol along the thigh.
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.SLEEVE_T, p, [s * 0.172, 1.375, 0], [0.066, 0.062, 0.068], 16);
    const [e, w] = s < 0 ? [[-0.262, 1.13, -0.03], [-0.262, 0.9, 0.07]] : [[0.33, 1.17, -0.06], [0.17, 1.0, 0.075]];
    arm(m, p, K.SLEEVE_T, [[s * 0.188, 1.355, 0], e, w], [0.062, 0.054, 0.046]);
    const on = (t) => [0, 1, 2].map((c) => w[c] + (w[c] - e[c]) * t);
    limb(m, K.JACKET_T, p, [[...on(-0.3), 0.052], [...on(0.0), 0.05]], 14);
    limb(m, K.VIOLET_T, p, [[...on(-0.02), 0.0515], [...on(0.02), 0.0515]], 14);
    if (s < 0) {
      fist(m, p, K.RED_T, on(0.22), 0.046, 1);
      const [x, y, z] = on(0.24);
      box(m, K.GUN, p, [x - 0.017, y - 0.2, z + 0.02], [x + 0.017, y + 0.03, z + 0.07]);
      box(m, K.BLACK, p, [x - 0.012, y - 0.235, z + 0.032], [x + 0.012, y - 0.2, z + 0.058]);
    } else {
      limb(m, K.MASK_T, p, [[...on(0.0), 0.036], [...on(0.18), 0.036, 0.026]], 10, true);
      fingers(m, K.MASK_T, p, 0.0095, [0, 1, 2, 3].map((i) => [[0.142, 0.985 - i * 0.019, 0.108], [0.112, 0.975 - i * 0.02, 0.12], [0.084, 0.965 - i * 0.02, 0.112]]));
    }
  }
  const [, hy, hz] = HEADS.talia;
  head(m, K.FACE_T, top, [0, hy, hz], skull(0.075, 0.092, 1.0), [0.06, 0.072, 0.114, 0.018, 0.01], 34, 3);
  for (const s of [1, -1]) {
    ball(m, K.SKIN_T, top, [s * 0.079, hy + 0.09, hz - 0.012], [0.012, 0.03, 0.02], 10);
    limb(m, K.TAG_T, top, [[s * 0.084, hy + 0.066, hz - 0.004, 0.006, 0.01], [s * 0.086, hy + 0.036, hz - 0.004, 0.002, 0.003]], 4, false);
  }
  // The mask: plates to a ridge, over the nose to under the chin.
  limb(m, K.MASK_T, top, [[0, hy - 0.016, hz + 0.034, 0.03, 0.046], [0, hy + 0.012, hz + 0.046, 0.056, 0.066], [0, hy + 0.05, hz + 0.046, 0.076, 0.072], [0, hy + 0.078, hz + 0.036, 0.077, 0.072], [0, hy + 0.092, hz + 0.05, 0.03, 0.058]], 6, false);
  limb(m, K.MASK_T, top, [[0, hy + 0.0, hz + 0.082, 0.014, 0.02], [0, hy + 0.04, hz + 0.104, 0.02, 0.018], [0, hy + 0.078, hz + 0.1, 0.012, 0.016]], 4, false);
  // The hair: a cap, a sheet to the jaw behind cut straight and flared out,
  // a fringe in long points, paler where it comes forward.
  ball(m, K.HAIR_T, top, [0, hy + 0.158, hz - 0.016], [0.1, 0.104, 0.118], 24, 0.46, 1);
  wrap(m, K.HAIR_T, top, [0, hz - 0.016], [[hy - 0.05, 0.142, 0.146], [hy + 0.03, 0.118, 0.13], [hy + 0.16, 0.1, 0.119]], 0.98, 0.02, null);
  for (const [a, y, dx, dz, long, w] of [[-0.13, -0.03, -0.5, -0.3, 0.13, 0.034], [0.13, -0.03, 0.5, -0.3, 0.13, 0.034], [-0.07, -0.03, -0.2, -0.5, 0.13, 0.04], [0.07, -0.03, 0.2, -0.5, 0.13, 0.04], [0, -0.03, 0, -0.5, 0.14, 0.044]]) spike(m, K.HAIR_T, top, [a, hy + y, hz - 0.016 - Math.sqrt(Math.max(0, 0.0205 - a * a))], [dx, -1, dz * 0.4], long, w, 0);
  const lock = (k, at, way, long, wide, bend = 0) => spike(m, k, top, [at[0], hy + at[1], hz + at[2]], way, long, wide, bend);
  for (const s of [1, -1]) {
    lock(K.PALE_T, [s * 0.078, 0.2, 0.052], [s * 0.2, -1, 0.06], 0.36, 0.028, -0.05);
    lock(K.HAIR_T, [s * 0.092, 0.17, 0.014], [s * 0.2, -1, 0.0], 0.3, 0.034, -0.02);
    lock(K.HAIR_T, [s * 0.056, 0.222, 0.074], [s * 0.16, -1, 0.14], 0.17, 0.024, -0.03);
  }
  for (const [a, dx, long, w] of [[-0.036, -0.04, 0.155, 0.022], [-0.01, 0.05, 0.13, 0.02], [0.016, 0.02, 0.175, 0.022], [0.04, 0.14, 0.13, 0.02]]) lock(K.HAIR_T, [a, 0.228, 0.088], [dx, -1, 0.2], long, w, -0.03);
  lock(K.PALE_T, [-0.052, 0.225, 0.086], [-0.12, -1, 0.17], 0.27, 0.017, -0.04);
  // Two feelers, up off the crown and over: one in a wide thin bow that comes
  // down past the hip, the other short.
  limb(m, K.PALE_T, top, [[-0.026, hy + 0.236, hz + 0.034, 0.02, 0.014], [-0.075, hy + 0.35, hz + 0.055, 0.016, 0.01], [-0.19, hy + 0.44, hz + 0.05, 0.011, 0.007], [-0.33, hy + 0.36, hz + 0.02, 0.0085, 0.006], [-0.42, hy + 0.1, hz - 0.02, 0.007, 0.005], [-0.41, hy - 0.26, hz - 0.03, 0.005, 0.004], [-0.33, hy - 0.56, hz - 0.02, 0.001, 0.001]], 6, true);
  limb(m, K.HAIR_T, top, [[0.034, hy + 0.236, hz + 0.026, 0.021, 0.014], [0.075, hy + 0.33, hz + 0.04, 0.016, 0.01], [0.16, hy + 0.385, hz + 0.045, 0.01, 0.007], [0.25, hy + 0.33, hz + 0.04, 0.006, 0.005], [0.3, hy + 0.2, hz + 0.03, 0.001, 0.001]], 6, true);
  // The braid: a chain of shards that kinks as it goes, held off the back.
  const chain = [[0.02, hy + 0.12, hz - 0.13], [0.1, hy + 0.0, hz - 0.22], [0.05, hy - 0.13, hz - 0.29], [0.19, hy - 0.24, hz - 0.33], [0.13, hy - 0.4, hz - 0.38], [0.29, hy - 0.5, hz - 0.36], [0.25, hy - 0.68, hz - 0.34], [0.42, hy - 0.74, hz - 0.26], [0.47, hy - 0.92, hz - 0.18]];
  for (let i = 0; i + 1 < chain.length; i++) {
    const [a, b] = [chain[i], chain[i + 1]];
    const mid = a.map((v, c) => v + (b[c] - v) * 0.45);
    limb(m, i % 2 ? K.PALE_T : K.HAIR_T, top, [[...a, 0.006, 0.005], [...mid, 0.03 - i * 0.0016, 0.014], [...b, 0.005, 0.004]], 4, false);
  }
}

/** Lenses set in a plate: [x, y, r] each, on the front of a face at `z`. */
function lenses(m, p, [hx, hy, hz], z, list) {
  for (const [x, y, r] of list) {
    const out = z - Math.abs(x) * 0.55;
    limb(m, K.CHROME, p, [[hx + x, hy + y, hz + out - 0.03, r * 1.34], [hx + x, hy + y, hz + out + 0.006, r * 1.34]], 12);
    limb(m, K.OPTIC, p, [[hx + x, hy + y, hz + out + 0.004, r], [hx + x, hy + y, hz + out + 0.012, r * 0.86], [hx + x, hy + y, hz + out + 0.017, r * 0.4]], 12);
  }
}

function optics(m) {
  const [still, torso, top, right, left] = parts("optics");
  legs(m, still, { hip: 1.02, knee: 0.54, out: 0.15, r: 0.092, cloth: K.LEATHER, boot: K.BOOT, sole: K.BLACK, high: 0.4 });
  limb(m, K.LEATHER, torso, [[0, 0.98, 0, 0.165, 0.118], [0, 1.1, 0, 0.16, 0.118]], 24);
  box(m, K.BUCKLE, torso, [-0.04, 1.0, 0.108], [0.04, 1.06, 0.13]);
  // Bare to the belt, a breastplate of chrome bolted over the ribs.
  limb(m, K.SKIN_X, torso, [[0, 1.06, 0.004, 0.152, 0.112], [0, 1.24, 0.012, 0.17, 0.126], [0, 1.44, 0.014, 0.205, 0.136], [0, 1.56, 0, 0.18, 0.108], [0, 1.62, -0.006, 0.09, 0.078]], 26);
  limb(m, K.CHROME, torso, [[0, 1.24, 0.118, 0.05, 0.03], [0, 1.36, 0.138, 0.1, 0.028], [0, 1.48, 0.128, 0.13, 0.026], [0, 1.55, 0.09, 0.1, 0.024]], 6, false);
  for (const y of [1.13, 1.19]) limb(m, K.CHROME, torso, [[-0.09, y, 0.108, 0.012], [0, y - 0.008, 0.126, 0.012], [0.09, y, 0.108, 0.012]], 6);
  // The coat, to the shin, open, its collar up.
  wrap(m, K.LEATHER, still, [0, -0.015], [[0.3, 0.3, 0.25], [0.62, 0.262, 0.212], [1.0, 0.206, 0.158]], 0.62, 0.018, null, (u, y) => [0.24 * Math.max(0, 1 - Math.abs(y - 0.5) / 0.32), u * 3]);
  wrap(m, K.LEATHER, torso, [0, -0.01], [[0.98, 0.206, 0.158], [1.2, 0.2, 0.158], [1.44, 0.246, 0.176], [1.57, 0.226, 0.152], [1.64, 0.13, 0.11]], 0.6, 0.02);
  wrap(m, K.LEATHER, torso, [0, -0.02], [[1.58, 0.15, 0.124], [1.7, 0.158, 0.136], [1.79, 0.186, 0.16]], 0.78, 0.018, (f) => 0.05 * Math.max(-f, 0));
  for (const s of [1, -1]) for (const y of [1.49, 1.43]) spike(m, K.CHROME, torso, [s * 0.225, y + 0.07, 0.0], [s * 1, 0.7, 0], 0.075, 0.02, 0);
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.LEATHER, p, [s * 0.256, 1.51, 0], [0.09, 0.082, 0.09], 16);
    const [e, w] = s < 0 ? [[-0.38, 1.24, -0.02], [-0.32, 1.32, 0.24]] : [[0.36, 1.22, -0.03], [0.35, 0.96, 0.07]];
    arm(m, p, K.LEATHER, [[s * 0.275, 1.48, 0], e, w], [0.084, 0.072, 0.056]);
    fist(m, p, K.CHROME, [w[0], w[1] + (s < 0 ? 0.03 : -0.05), w[2] + (s < 0 ? 0.03 : 0.01)], 0.056, -s);
  }
  // A length of pipe over the right shoulder, studded at its end.
  const [a, b] = [[-0.31, 1.26, 0.32], [-0.36, 1.98, -0.3]];
  limb(m, K.CHROME, right, [[...a, 0.018], [...b, 0.024]], 10);
  const on = (t) => a.map((v, i) => v + (b[i] - v) * t);
  limb(m, K.RIFLE, right, [[...on(0.76), 0.036], [...on(1.0), 0.04]], 8);
  for (let i = 0; i < 8; i++) spike(m, K.CHROME, right, on(0.8 + (i % 4) * 0.055), [Math.cos(i * 2.4), Math.sin(i * 2.4) * 0.7, Math.sin(i * 2.4) * 0.6], 0.075, 0.012, 0);
  const at = HEADS.optics;
  const [, hy, hz] = at;
  limb(m, K.SKIN_X, torso, [[0, 1.6, 0.0, 0.064], [0, 1.76, 0.014, 0.06]], 16);
  for (const s of [1, -1]) limb(m, K.CABLE, torso, [[s * 0.05, 1.8, -0.04, 0.012], [s * 0.1, 1.74, -0.08, 0.012], [s * 0.09, 1.62, -0.1, 0.012]], 8, true);
  head(m, K.SKIN_X, top, [0, hy, hz], skull(0.083, 0.098, 1.03), [0.06, 0.074, 0.12, 0.004, 0.012], 30, 3);
  // Where the face was: a plate from brow to lip, five lenses in it; a jaw of
  // chrome slats.
  limb(m, K.RIFLE, top, [[0, hy + 0.058, hz + 0.05, 0.06, 0.056], [0, hy + 0.09, hz + 0.044, 0.079, 0.068], [0, hy + 0.15, hz + 0.034, 0.082, 0.072], [0, hy + 0.178, hz + 0.036, 0.06, 0.058]], 6, false);
  lenses(m, top, at, 0.118, [[-0.036, 0.112, 0.021], [0.034, 0.118, 0.0165], [0.05, 0.084, 0.012], [-0.05, 0.158, 0.012], [0.006, 0.156, 0.0145]]);
  limb(m, K.CHROME, top, [[0, hy - 0.016, hz + 0.04, 0.044, 0.05], [0, hy + 0.02, hz + 0.05, 0.066, 0.062], [0, hy + 0.052, hz + 0.046, 0.07, 0.062]], 6, false);
}

function brute(m) {
  const [still, torso, top, right, left] = parts("brute");
  legs(m, still, { hip: 1.06, knee: 0.56, out: 0.29, r: 0.158, cloth: K.TROUSER, boot: K.BOOT, sole: K.BLACK, high: 0.38 });
  limb(m, K.TROUSER, still, [[0, 0.93, 0, 0.27, 0.2], [0, 1.12, 0, 0.275, 0.2]], 24);
  for (const s of [1, -1]) limb(m, K.CHROME, still, [[s * 0.262, 0.7, 0.1, 0.09, 0.07], [s * 0.268, 0.57, 0.12, 0.1, 0.075], [s * 0.274, 0.44, 0.09, 0.08, 0.06]], 6, false);
  limb(m, K.LEATHER, torso, [[0, 1.04, 0, 0.285, 0.205], [0, 1.16, 0.004, 0.28, 0.205]], 24);
  box(m, K.BUCKLE, torso, [-0.075, 1.055, 0.18], [0.075, 1.15, 0.222]);
  limb(m, K.SKIN_Y, torso, [[0, 1.13, 0.01, 0.275, 0.205], [0, 1.34, 0.03, 0.32, 0.23], [0, 1.56, 0.03, 0.375, 0.235], [0, 1.74, 0.0, 0.35, 0.19], [0, 1.86, -0.02, 0.2, 0.15]], 30);
  // A vest of leather and plate, straps across it.
  wrap(m, K.LEATHER, torso, [0, 0.006], [[1.12, 0.3, 0.228], [1.36, 0.342, 0.25], [1.6, 0.392, 0.254], [1.76, 0.36, 0.21], [1.86, 0.23, 0.17]], 0.66, 0.024);
  for (const y of [1.26, 1.45, 1.63]) {
    limb(m, K.RIFLE, torso, [[-0.27, y, 0.19, 0.026, 0.014], [0, y - 0.01, 0.272, 0.026, 0.014], [0.27, y, 0.19, 0.026, 0.014]], 6, true);
    box(m, K.BUCKLE, torso, [-0.035, y - 0.04, 0.262], [0.035, y + 0.022, 0.296]);
  }
  limb(m, K.RIFLE, torso, [[-0.24, 1.8, 0.02, 0.1, 0.12], [0, 1.9, -0.05, 0.15, 0.13], [0.24, 1.8, 0.02, 0.1, 0.12]], 14, true);
  // Arms: chrome to the shoulder, a piston along each, fists like engine blocks.
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.CHROME, p, [s * 0.45, 1.66, 0], [0.165, 0.155, 0.16], 18);
    limb(m, K.RIFLE, p, [[s * 0.38, 1.79, 0.0, 0.07, 0.13], [s * 0.56, 1.75, 0.0, 0.05, 0.13]], 8, true);
    const [e, w] = s < 0 ? [[-0.63, 1.33, -0.02], [-0.58, 1.02, 0.17]] : [[0.63, 1.34, -0.02], [0.6, 1.02, 0.15]];
    arm(m, p, K.CHROME, [[s * 0.5, 1.6, 0], e, w], [0.13, 0.115, 0.105], false);
    limb(m, K.RIFLE, p, [[e[0] + s * 0.03, e[1], e[2], 0.128], [e[0] + s * 0.02, e[1] - 0.05, e[2] + 0.02, 0.128]], 14);
    limb(m, K.BUCKLE, p, [[s * 0.62, 1.58, 0.1, 0.022], [e[0] + s * 0.05, e[1] + 0.03, 0.1, 0.022]], 8);
    limb(m, K.RED_T, p, [[w[0], w[1] + 0.06, w[2] - 0.03, 0.118], [w[0], w[1] + 0.03, w[2] - 0.015, 0.118]], 14);
    fist(m, p, K.CHROME, [w[0], w[1] - 0.075, w[2] + 0.04], 0.118, -s);
  }
  const at = HEADS.brute;
  const [, hy, hz] = at;
  limb(m, K.SKIN_Y, torso, [[0, 1.78, 0.0, 0.13], [0, 1.95, 0.03, 0.115]], 18);
  head(m, K.SKIN_Y, top, [0, hy, hz], skull(0.098, 0.108, 0.98), [0.06, 0.074, 0.12, 0.004, 0.014], 30, 3);
  // Three great lenses in a mask of plate, and the jaw of a digger.
  limb(m, K.RIFLE, top, [[0, hy + 0.05, hz + 0.05, 0.09, 0.07], [0, hy + 0.1, hz + 0.046, 0.102, 0.08], [0, hy + 0.17, hz + 0.034, 0.098, 0.08], [0, hy + 0.2, hz + 0.03, 0.07, 0.062]], 6, false);
  lenses(m, top, at, 0.13, [[-0.046, 0.102, 0.026], [0.046, 0.102, 0.026], [0.0, 0.158, 0.02]]);
  limb(m, K.CHROME, top, [[0, hy - 0.05, hz + 0.05, 0.06, 0.06], [0, hy - 0.01, hz + 0.066, 0.1, 0.08], [0, hy + 0.05, hz + 0.05, 0.098, 0.076]], 6, false);
  for (const x of [-0.06, -0.02, 0.02, 0.06]) spike(m, K.BUCKLE, top, [x, hy + 0.02, hz + 0.138 - Math.abs(x) * 0.3], [0, 1, 0.12], 0.055, 0.014, 0);
  for (const [z, long] of [[0.05, 0.1], [0.0, 0.13], [-0.05, 0.13], [-0.09, 0.1]]) spike(m, K.OPTIC, top, [0, hy + 0.21 - Math.max(0, -z) * 0.4, hz + z], [0, 1, z * 3], long, 0.022, 0);
}

function blades(m) {
  const [still, torso, top, right, left] = parts("blades");
  // Legs that bend the wrong way and end in a point.
  for (const s of [1, -1]) {
    limb(m, K.RIFLE, still, [[s * 0.07, 1.0, 0, 0.08], [s * 0.12, 0.78, 0.09, 0.066], [s * 0.13, 0.66, 0.11, 0.05]], 10, true);
    limb(m, K.CHROME, still, [[s * 0.13, 0.68, 0.12, 0.05, 0.036], [s * 0.145, 0.46, -0.02, 0.036, 0.05], [s * 0.15, 0.36, -0.08, 0.026, 0.03]], 6, false);
    limb(m, K.BLADE, still, [[s * 0.15, 0.4, -0.08, 0.012, 0.05], [s * 0.155, 0.2, -0.04, 0.012, 0.046], [s * 0.16, 0.0, 0.08, 0.004, 0.012]], 4, false);
    limb(m, K.RED_T, still, [[s * 0.12, 0.77, 0.15, 0.008], [s * 0.128, 0.69, 0.158, 0.008]], 6, true);
  }
  limb(m, K.RIFLE, torso, [[0, 0.94, 0, 0.11, 0.09], [0, 1.08, 0.01, 0.078, 0.068], [0, 1.26, 0.05, 0.12, 0.1], [0, 1.4, 0.05, 0.15, 0.1], [0, 1.47, 0.04, 0.08, 0.07]], 14, false);
  // Ribs, and a spine that stands out of the back in blades.
  for (const [y, w] of [[1.15, 0.082], [1.21, 0.1], [1.27, 0.114], [1.33, 0.122]]) limb(m, K.CHROME, torso, [[-w, y + 0.02, 0.05, 0.011], [-w * 0.5, y, 0.138, 0.011], [0, y - 0.012, 0.156, 0.011], [w * 0.5, y, 0.138, 0.011], [w, y + 0.02, 0.05, 0.011]], 6, true);
  for (const [y, long] of [[1.04, 0.13], [1.16, 0.19], [1.28, 0.24], [1.4, 0.26]]) spike(m, K.BLADE, torso, [0, y, -0.03], [0, 0.6, -1], long, 0.03, 0);
  for (const [s, p] of [[-1, right], [1, left]]) {
    ball(m, K.CHROME, p, [s * 0.18, 1.42, 0.05], [0.062, 0.056, 0.062], 12);
    for (const [dx, dy, long] of [[1, 0.9, 0.2], [1, 0.4, 0.15]]) spike(m, K.BLADE, p, [s * 0.2, 1.45, 0.03], [s * dx, dy, -0.3], long, 0.026, 0);
    const e = s < 0 ? [-0.4, 1.2, 0.02] : [0.42, 1.24, 0.0];
    limb(m, K.RIFLE, p, [[s * 0.2, 1.41, 0.05, 0.04], [...e, 0.034]], 8);
    limb(m, K.OPTIC, p, [[e[0] - 0.004, e[1] + 0.022, e[2], 0.036], [e[0] - 0.004, e[1] + 0.008, e[2], 0.036]], 10);
    // From the elbow, one long blade each, its back straight and its edge curved.
    const tip = s < 0 ? [-0.46, 0.22, 0.62] : [0.62, 0.3, 0.5];
    const b = (t, side, up) => e.map((v, i) => v + (tip[i] - v) * t + [side, up, up * 0.8][i]);
    limb(m, K.CHROME, p, [[...b(-0.06, 0, 0.0), 0.036], [...b(0.14, 0, 0.0), 0.03, 0.05]], 8);
    limb(m, K.BLADE, p, [[...b(0.08, 0, 0.0), 0.007, 0.05], [...b(0.36, 0, 0.035), 0.008, 0.074], [...b(0.7, 0, 0.045), 0.007, 0.062], [...b(1, 0, 0), 0.002, 0.004]], 4, false);
  }
  const [, hy, hz] = HEADS.blades;
  limb(m, K.CABLE, torso, [[0, 1.44, 0.05, 0.042], [0, 1.54, 0.1, 0.036]], 10);
  // A wedge for a head, one slit across it, a crest of knives.
  limb(m, K.CHROME, top, [[0, hy - 0.03, hz + 0.09, 0.02, 0.03], [0, hy + 0.04, hz + 0.06, 0.052, 0.082], [0, hy + 0.12, hz + 0.01, 0.07, 0.1], [0, hy + 0.2, hz - 0.03, 0.05, 0.08], [0, hy + 0.23, hz - 0.05, 0.02, 0.04]], 6, false);
  limb(m, K.OPTIC, top, [[-0.058, hy + 0.108, hz + 0.074, 0.009, 0.012], [0, hy + 0.094, hz + 0.128, 0.01, 0.01], [0.058, hy + 0.108, hz + 0.074, 0.009, 0.012]], 6, true);
  for (const [z, long] of [[0.05, 0.13], [0.005, 0.2], [-0.04, 0.24], [-0.085, 0.2]]) spike(m, K.BLADE, top, [0, hy + 0.2 + z * 0.3, hz + z - 0.01], [0, 1, -0.7 + z * 2], long, 0.024, 0);
}

export function maelstromModel() {
  const m = sheet();
  talia(m);
  optics(m);
  brute(m);
  blades(m);
  return m.done();
}
