// src/braindance/roam/capri-art.js: the drawings of Capri.
//
// Capri is a projection and is drawn as one: flat shards with nothing round
// about them but the eyes. A black body, thin and long, with panels of pure
// green and crimson let into it; a violet edge down the lower right of every
// shard; a crooked green visor for a face, two ringed blue eyes in it, and
// under it a row of white teeth like a torn edge; and hair that is an
// explosion, crimson, with bits of it come loose and hanging in the air.
//
// Each pose is a few joints; the limbs are cut along them, so every pose is
// the same body. Metres, y up, the origin at the hip, the car to the left.
// Every pose is drawn twice with the hair thrown another way, and the two
// are shown in turn. One sheet, made once in the browser (capri.js).
export const COLOURS = { ink: "#07050e", green: "#05f562", red: "#ff0a49", blue: "#2c6fe0", white: "#f8f4ff", edge: "#5a28ff" };
const { ink, green, red, blue, white, edge } = COLOURS;

export const TILE = 768; // pixels
export const SPAN = 3.3; // metres a tile covers,
export const FOOT = [-1.35, -1.25]; // from here
export const POSES = ["lounge", "prone", "hold", "burst"];
export const VARIANTS = 2;

/** Where each pose's head is, and how far it is tilted: capri.js shuts the
 *  eyes there. */
export const HEADS = {
  lounge: { at: [-0.2, 0.86], tilt: -0.17, size: 1.12 },
  prone: { at: [-0.62, 0.3], tilt: 0.12, size: 1.16 },
  hold: { at: [-0.5, 0.42], tilt: -0.32, size: 1.12 },
  burst: { at: [0.02, 0.84], tilt: 0.1, size: 1.24 },
};

/** The same every time for the same seed. */
const dice = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
const mix = (a, b, t) => a + (b - a) * t;

/** One flat piece, its violet edge under it. */
function shard(c, points, fill, rim = 0.015) {
  if (fill === ink && rim) rim *= 1.4;
  const path = (dx, dy) => {
    c.beginPath();
    points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x + dx, y + dy));
    c.closePath();
  };
  if (rim) {
    // (Slid along, and not only copied: no gap at a sharp corner.)
    c.fillStyle = edge;
    for (const k of [0.35, 0.7, 1]) {
      path(rim * k, -rim * k * 0.8);
      c.fill();
    }
  }
  c.fillStyle = fill;
  path(0, 0);
  c.fill();
}

/** The outline of a limb along its joints, [x, y, half width] each: straight
 *  between them and cut to a corner at each, further out on the bend. */
export function cut(joints) {
  const [left, right] = [[], []];
  const n = joints.length;
  const way = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [(b[0] - a[0]) / d, (b[1] - a[1]) / d];
  };
  joints.forEach(([x, y, w], i) => {
    const into = way(joints[Math.max(i - 1, 0)], joints[Math.max(i, 1)]);
    const out = way(joints[Math.min(i, n - 2)], joints[Math.min(i + 1, n - 1)]);
    const m = [into[0] + out[0], into[1] + out[1]];
    const d = Math.hypot(...m) || 1;
    const [nx, ny] = [-m[1] / d, m[0] / d];
    const turn = into[0] * out[1] - into[1] * out[0];
    const miter = Math.min(1.7, 1 / Math.max(0.45, d / 2));
    left.push([x + nx * w * miter * (turn < -0.2 ? 1.25 : 1), y + ny * w * miter * (turn < -0.2 ? 1.25 : 1)]);
    right.unshift([x - nx * w * miter * (turn > 0.2 ? 1.25 : 1), y - ny * w * miter * (turn > 0.2 ? 1.25 : 1)]);
  });
  return [...left, ...right];
}
const limb = (c, joints, fill, rim) => {
  // (A colour that crosses its own has a line of ink between.)
  if (fill !== ink && rim !== 0) shard(c, cut(joints.map(([x, y, w]) => [x, y, w + 0.015])), ink, 0);
  shard(c, cut(joints), fill, rim);
};
/** A point part of the way along a limb, with the width it has there. */
const along = (a, b, t, w = 1) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) * w];

/** A hand: a wedge and four long points and a thumb, spread by `open`. */
function hand(c, [x, y], angle, size, fill, open = 0.5) {
  const at = (r, a) => [x + Math.cos(angle + a) * r * size, y + Math.sin(angle + a) * r * size];
  const points = [at(0.03, 1.6), at(0.075, 0.75 + open * 0.2)];
  [0.52, 0.18, -0.16, -0.5].forEach((a, i) => {
    points.push(at([0.2, 0.25, 0.24, 0.19][i], a * (0.45 + open)));
    points.push(at(0.1, (a - 0.17) * (0.7 + open * 0.4)));
  });
  points.push(at(0.14, -0.95 - open * 0.35), at(0.04, -1.5));
  shard(c, points, fill, 0.011);
}

/** Hair: one torn star of a mass, its longest points along `lean`, with
 *  black slivers in it, two bolts trailing from it and pieces come away. */
const TILED = [FOOT[0], FOOT[0] + SPAN, FOOT[1] + SPAN];
function hair(c, [x, y], roll, { lean, from, to, long, bolts, loose, colour = red, within: [x0, x1, y1] = TILED }) {
  const at = (r, a, o = [x, y]) => [o[0] + Math.cos(a) * r, o[1] + Math.sin(a) * r];
  // (Never past the edge of its tile.)
  const room = (a) => Math.min(
    Math.cos(a) > 0 ? (x1 - 0.05 - x) / Math.cos(a) : Infinity,
    Math.cos(a) < 0 ? (x0 + 0.05 - x) / Math.cos(a) : Infinity,
    Math.sin(a) > 0 ? (y1 - 0.05 - y) / Math.sin(a) : Infinity,
  );
  const reach = (a) => long * (0.56 + 0.44 * Math.max(0, Math.cos(a - lean)) ** 1.3);
  // Behind it, black, a few longer still.
  for (let i = 0; i < 6; i++) {
    const a = mix(from, to, (i + 0.2 + roll() * 0.6) / 6);
    const r = Math.min(room(a), reach(a) * mix(1.0, 1.22, roll()));
    shard(c, [at(0.2, a - 0.3), at(r * 0.6, a - 0.1), at(r, a), at(r * 0.55, a + 0.08), at(0.2, a + 0.3)], ink, 0.012);
  }
  // Broad planes, each a slab with one side cut straight and the other torn.
  const n = 8;
  const mass = [at(0.14, from - 0.5)];
  const tips = [];
  for (let i = 0; i < n; i++) {
    const [a0, a1] = [mix(from, to, i / n), mix(from, to, (i + 1) / n)];
    const a = mix(a0, a1, 0.3 + roll() * 0.4);
    const r = Math.min(room(a) - 0.06, reach(a) * mix(0.8, 1.14, roll()));
    const turn = (lean - a) * 0.14;
    const wide = (a1 - a0) * mix(0.42, 0.62, roll());
    tips.push([a + turn, r]);
    mass.push(at(r * mix(0.6, 0.78, roll()), a + turn - wide));
    if (i % 2) mass.push(at(r * 0.66, a + turn - wide * 0.45), at(r * 0.8, a + turn - wide * 0.5));
    mass.push(at(r, a + turn));
    mass.push(at(r * mix(0.7, 0.86, roll()), a + turn + wide * 0.3));
    if (!(i % 2)) mass.push(at(r * 0.7, a + turn + wide * 0.62), at(r * 0.58, a + turn + wide * 0.4));
    mass.push(at(reach(a1) * mix(0.42, 0.56, roll()), a1));
  }
  mass.push(at(0.14, to + 0.5));
  shard(c, mass, colour, 0.022);
  // Slivers of ink where one plane lies over another.
  for (let i = 0; i < n; i++) {
    if (roll() < 0.3) continue;
    const [a, r] = tips[i];
    const w = 0.02 + roll() * 0.035;
    const k = a - (to - from) / n * 0.46;
    shard(c, [at(0.22, k - 0.04), at(r * 0.4, k - w), at(r * mix(0.6, 0.86, roll()), k + 0.02), at(r * 0.36, k + w)], ink, 0);
  }
  for (const [a, size, tone] of bolts) {
    const u = [Math.cos(a), Math.sin(a)];
    const v = [-u[1], u[0]];
    const p = (l, s) => [x + (u[0] * l + v[0] * s) * size, y + (u[1] * l + v[1] * s) * size];
    const k = (roll() - 0.5) * 0.06;
    shard(c, [p(0.2, 0.1), p(0.78, 0.15 + k), p(0.74, -0.09 + k), p(1.32, 0.12 - k), p(0.8, -0.2 + k), p(0.81, 0.03 + k), p(0.24, -0.1)], tone, 0.016);
  }
  for (const [px, py, size, a, tone] of loose) {
    const o = [px + (roll() - 0.5) * 0.09, py + (roll() - 0.5) * 0.09];
    const s = size * mix(0.85, 1.15, roll());
    const q = a + (roll() - 0.5) * 0.24;
    shard(c, [at(s, q, o), at(s * 0.3, q + 0.72, o), at(s * 0.42, q + 1.5, o), at(s * 0.2, q + 2.2, o), at(s * 0.85, q + 3.1, o), at(s * 0.24, q - 2.1, o), at(s * 0.34, q - 1.0, o)], tone, 0.014);
  }
}

/** The face. `mouth`: "grin", its teeth; or "line", a crooked one. */
function face(c, { at: [x, y], tilt, size }, mouth) {
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  c.scale(size, size);
  // Black slivers of hair either side of it, and the skull.
  shard(c, [[-0.17, 0.05], [-0.37, 0.17], [-0.26, 0.05], [-0.4, -0.02], [-0.16, -0.06]], ink, 0);
  shard(c, [[0.17, 0.06], [0.33, 0.27], [0.27, 0.1], [0.42, 0.09], [0.17, -0.05]], ink, 0);
  shard(c, [[-0.215, 0.12], [-0.2, -0.08], [-0.115, -0.205], [-0.02, -0.265], [0.09, -0.215], [0.2, -0.085], [0.235, 0.115], [0.1, 0.2], [-0.09, 0.185]], ink, 0.016);
  shard(c, [[-0.2, 0.112], [0.222, 0.098], [0.196, -0.07], [-0.178, -0.088]], green, 0);
  for (const s of [-1, 1]) {
    const [ex, ey] = [s < 0 ? -0.095 : 0.108, s < 0 ? 0.012 : 0.008];
    const disc = (r, fill, squash = 1) => {
      c.fillStyle = fill;
      c.beginPath();
      c.ellipse(ex, ey, r, r * squash, 0, 0, Math.PI * 2);
      c.fill();
    };
    // Its lashes run out to the visor's corners.
    shard(c, [[ex - s * 0.045, ey + 0.05], [ex + s * 0.02, ey + 0.083], [ex + s * 0.112, ey + 0.092], [ex + s * 0.068, ey + 0.03]], ink, 0);
    shard(c, [[ex - s * 0.06, ey - 0.012], [ex - s * 0.03, ey - 0.06], [ex + s * 0.05, ey - 0.066], [ex + s * 0.105, ey - 0.084], [ex + s * 0.06, ey - 0.02]], ink, 0);
    disc(0.07, ink);
    disc(0.0585, green);
    disc(0.0515, ink);
    disc(0.0385, blue);
    disc(0.0125, white);
  }
  // The lock that falls between them.
  shard(c, [[-0.1, 0.22], [0.075, 0.23], [0.032, 0.1], [0.004, -0.035], [-0.022, 0.09]], red, 0);
  shard(c, [[-0.15, 0.2], [-0.085, 0.21], [-0.125, 0.085]], red, 0);
  if (mouth === "grin") {
    shard(c, [[-0.085, -0.105], [-0.06, -0.135], [-0.036, -0.105], [-0.01, -0.14], [0.018, -0.106], [0.044, -0.138], [0.072, -0.106], [0.096, -0.126], [0.084, -0.17], [0.058, -0.152], [0.034, -0.196], [0.006, -0.158], [-0.02, -0.2], [-0.045, -0.155], [-0.068, -0.172]], white, 0);
  } else {
    c.strokeStyle = white;
    c.lineWidth = 0.011;
    c.lineJoin = "miter";
    c.beginPath();
    [[-0.075, -0.15], [-0.045, -0.126], [-0.025, -0.158], [0.01, -0.13], [0.03, -0.156], [0.085, -0.122]].forEach(([a, b], i) => c[i ? "lineTo" : "moveTo"](a, b));
    c.stroke();
  }
  c.restore();
}

/** A leg: black, or crimson with a band of black over the knee, and a green
 *  panel at the hip if it is asked for. It ends in a point. */
function leg(c, hip, knee, ankle, toe, fill, { panel = false, band = false } = {}) {
  const j = [[...hip, 0.095], [...knee, 0.062], [...ankle, 0.026], [...toe, 0.004]];
  limb(c, [j[0], along(j[0], j[1], 0.55, 1.08), j[1], along(j[1], j[2], 0.36, 1.45), j[2], along(j[2], j[3], 0.42, 1.9), j[3]], fill);
  // The heel.
  const d = [toe[0] - ankle[0], toe[1] - ankle[1]];
  const l = Math.hypot(...d);
  shard(c, [[ankle[0] + d[1] / l * 0.018, ankle[1] - d[0] / l * 0.018], [ankle[0] - d[0] / l * 0.085 + d[1] / l * 0.05, ankle[1] - d[1] / l * 0.085 - d[0] / l * 0.05], [ankle[0] + d[0] / l * 0.07, ankle[1] + d[1] / l * 0.07]], fill, 0.01);
  if (panel) limb(c, [along(j[0], j[1], 0.04, 1.02), along(j[0], j[1], 0.36, 1.12)], green, 0);
  if (band) limb(c, [along(j[0], j[1], 0.5, 1.12), along(j[0], j[1], 0.66, 1.16)], ink, 0);
}
function arm(c, shoulder, elbow, wrist, fill, { cuff = null, reach = null, open = 0.5 } = {}) {
  const j = [[...shoulder, 0.052], [...elbow, 0.036], [...wrist, 0.019]];
  limb(c, [j[0], j[1], along(j[1], j[2], 0.35, 1.5), j[2]], fill, 0.012);
  if (cuff) limb(c, [along(j[0], j[1], 0.12, 1.08), along(j[0], j[1], 0.44, 1.12)], cuff, 0);
  hand(c, wrist, reach ?? Math.atan2(wrist[1] - elbow[1], wrist[0] - elbow[0]), 0.92, fill, open);
}
/** The body between the shoulders and the hip: black, a crimson rib down it
 *  broken in three, a green plate on the near shoulder and one at the waist. */
function body(c, [sx, sy], [hx, hy], width = 0.2) {
  const d = [sx - hx, sy - hy];
  const l = Math.hypot(...d);
  const u = [d[0] / l, d[1] / l];
  const v = [u[1], -u[0]];
  const p = (t, s) => [hx + d[0] * t + v[0] * s, hy + d[1] * t + v[1] * s];
  shard(c, [p(1.0, -0.045), p(1.42, -0.03), p(1.42, 0.03), p(1.0, 0.045)], ink, 0.01);
  shard(c, [p(1.04, -width), p(1.12, -0.04), p(1.12, 0.05), p(1.03, width), p(0.72, width * 0.62), p(0.45, 0.075), p(0.22, 0.12), p(-0.12, 0.15), p(-0.22, 0), p(-0.12, -0.14), p(0.2, -0.105), p(0.46, -0.07), p(0.74, -width * 0.66)], ink);
  shard(c, [p(1.0, -0.035), p(1.02, 0.075), p(0.86, 0.1), p(0.8, 0.035), p(0.74, 0.085), p(0.52, 0.05), p(0.55, -0.035), p(0.8, -0.055)], red, 0);
  shard(c, [p(0.49, -0.03), p(0.47, 0.035), p(0.28, 0.07), p(0.12, 0.0), p(0.3, -0.045)], red, 0);
  shard(c, [p(1.02, -width * 0.98), p(1.07, -0.075), p(0.88, -0.05), p(0.7, -width * 0.6)], green, 0);
  shard(c, [p(0.26, -0.1), p(0.36, -0.045), p(0.06, 0.02), p(-0.08, -0.13)], green, 0);
}

// How each pose is put together, back to front.
const DRAW = {
  // On nothing at all, as if on a sofa: a hand out toward the car, one knee
  // up, the other leg out along the air.
  lounge(c, roll) {
    const [s, h] = [[-0.1, 0.5], [0.02, 0]];
    hair(c, [-0.17, 0.95], roll, { lean: 1.0, from: -0.2, to: 3.2, long: 1.2, bolts: [[0.12, 1.1, red], [2.9, 0.86, red]], loose: [[0.98, 1.12, 0.2, 1.1, green], [1.3, 0.72, 0.16, 1.7, green], [-0.86, 1.24, 0.13, 2.2, red], [0.72, 1.5, 0.15, 0.6, red]] });
    arm(c, [0.08, 0.5], [0.44, 0.38], [0.76, 0.64], red, { cuff: ink, reach: 0.02, open: 0.35 });
    leg(c, [0.1, -0.06], [0.66, -0.02], [1.2, 0.12], [1.52, 0.36], ink, { panel: true });
    body(c, s, h);
    leg(c, [-0.03, -0.05], [0.44, 0.36], [0.66, -0.42], [0.84, -0.72], red, { band: true });
    arm(c, [-0.28, 0.48], [-0.6, 0.24], [-0.88, 0.5], ink, { cuff: green, reach: 2.5, open: 0.7 });
    face(c, HEADS.lounge, "line");
    shard(c, [[0.94, -0.36], [1.0, -0.12], [1.05, -0.4], [1.1, -0.44], [1.02, -0.84], [0.97, -0.52]], red, 0.014);
    shard(c, [[1.24, -0.3], [1.27, -0.14], [1.32, -0.36], [1.26, -0.6]], green, 0.014);
  },
  // Along the air on the front, chin on the hands, heels in the air behind.
  prone(c, roll) {
    const [s, h] = [[-0.38, 0.02], [0.2, -0.12]];
    hair(c, [-0.56, 0.42], roll, { lean: 0.8, from: 0.05, to: 3.1, long: 1.22, bolts: [[0.18, 1.02, red], [2.86, 0.7, red]], loose: [[0.66, 0.82, 0.18, 0.5, green], [0.98, 1.12, 0.14, 0.9, red], [-1.08, 0.86, 0.13, 2.3, green]] });
    leg(c, [0.22, -0.13], [0.76, -0.26], [1.04, 0.3], [0.94, 0.66], ink, { panel: true });
    body(c, s, h, 0.17);
    leg(c, [0.18, -0.16], [0.7, -0.36], [1.22, 0.12], [1.38, 0.46], red, { band: true });
    arm(c, [-0.34, 0.02], [-0.42, -0.36], [-0.5, 0.0], red, { cuff: ink, reach: 1.7, open: 0.2 });
    arm(c, [-0.46, 0.04], [-0.86, -0.34], [-0.76, 0.02], ink, { cuff: green, reach: 1.35, open: 0.2 });
    face(c, HEADS.prone, "grin");
    shard(c, [[0.3, -0.6], [0.52, -0.5], [0.86, -0.62], [0.5, -0.66]], red, 0.014);
    shard(c, [[1.1, -0.46], [1.26, -0.4], [1.5, -0.5], [1.24, -0.56]], green, 0.014);
  },
  // Holding on to the car with both hands, all the rest of it streaming out.
  hold(c, roll) {
    const [s, h] = [[-0.26, 0.12], [0.3, -0.08]];
    hair(c, [-0.42, 0.54], roll, { lean: 0.34, from: -0.3, to: 2.35, long: 1.62, bolts: [[0.02, 1.2, red], [0.95, 0.95, red]], loose: [[1.12, 0.62, 0.22, 0.15, green], [1.46, 0.9, 0.16, 0.3, red], [1.5, 0.3, 0.14, 0.0, green]] });
    arm(c, [-0.18, 0.18], [-0.56, 0.06], [-0.98, 0.2], red, { cuff: ink, reach: 3.0, open: 0.25 });
    leg(c, [0.32, -0.06], [0.84, 0.06], [1.3, -0.2], [1.66, -0.12], ink, { panel: true });
    body(c, s, h, 0.18);
    leg(c, [0.3, -0.12], [0.8, -0.26], [1.18, -0.08], [1.56, -0.34], red, { band: true });
    arm(c, [-0.32, 0.08], [-0.66, -0.16], [-1.02, 0.02], ink, { cuff: green, reach: 3.05, open: 0.25 });
    face(c, HEADS.hold, "grin");
    shard(c, [[0.5, -0.5], [0.84, -0.44], [1.4, -0.56], [0.86, -0.56]], red, 0.014);
  },
  // Face on, everything flung out: how they arrive, and what a crash gets.
  burst(c, roll) {
    const [s, h] = [[0.02, 0.44], [0, -0.05]];
    hair(c, [0.02, 0.92], roll, { lean: 1.57, from: -0.6, to: 3.75, long: 1.3, bolts: [[0.28, 1.1, red], [2.86, 1.1, red]], loose: [[1.24, 1.32, 0.2, 0.8, green], [-1.06, 1.36, 0.2, 2.3, green], [1.4, 0.3, 0.14, 0.2, red], [-1.12, 0.24, 0.15, 3.0, red]] });
    leg(c, [0.09, -0.12], [0.46, -0.44], [0.4, -0.86], [0.58, -1.16], ink, { panel: true });
    leg(c, [-0.09, -0.12], [-0.5, -0.36], [-0.42, -0.84], [-0.66, -1.12], red, { band: true });
    arm(c, [0.2, 0.42], [0.56, 0.2], [0.92, 0.52], red, { cuff: ink, open: 1 });
    arm(c, [-0.18, 0.42], [-0.56, 0.24], [-0.88, 0.56], ink, { cuff: green, open: 1 });
    body(c, s, h);
    face(c, HEADS.burst, "grin");
  },
};

/** Every drawing on one canvas: a column a pose, a row a variant. */
export function drawCapri(canvas = document.createElement("canvas")) {
  canvas.width = TILE * POSES.length;
  canvas.height = TILE * VARIANTS;
  const c = canvas.getContext("2d");
  POSES.forEach((pose, i) => {
    for (let v = 0; v < VARIANTS; v++) {
      c.save();
      c.beginPath();
      c.rect(i * TILE, v * TILE, TILE, TILE);
      c.clip();
      const k = TILE / SPAN;
      c.setTransform(k, 0, 0, -k, i * TILE - FOOT[0] * k, (v + 1) * TILE + FOOT[1] * k);
      DRAW[pose](c, dice(911 + i * 131 + v * 7717));
      c.restore();
    }
  });
  return canvas;
}

/** Capri behind D at the crossing (world/crossing.js): metres, the origin at
 *  D's feet: what the drawing covers, from its lower left corner. */
export const REACH = { from: [-1.75, 0.12], size: [4.5, 3.3] };
const SHARP = 236; // pixels a metre

/** Out from behind D's shoulder: the hair up over both of them, the face by
 *  D's, an arm thrown out with its fingers spread, one knee drawn up and the
 *  foot of it down at the kerb, the other leg out along the crossing, and
 *  green shards hanging in the air past it. A row a variant. */
export function drawReach(canvas = document.createElement("canvas")) {
  const { from: [x0, y0], size: [w, h] } = REACH;
  const [W, H] = [Math.round(w * SHARP), Math.round(h * SHARP)];
  canvas.width = W;
  canvas.height = H * VARIANTS;
  const c = canvas.getContext("2d", { willReadFrequently: true }); // (as d-art.js drawD)
  for (let v = 0; v < VARIANTS; v++) {
    c.save();
    c.beginPath();
    c.rect(0, v * H, W, H);
    c.clip();
    c.setTransform(SHARP, 0, 0, -SHARP, -x0 * SHARP, (v + 1) * H + y0 * SHARP);
    const roll = dice(4211 + v * 7717);
    const nod = v ? 0.012 : 0;
    const at = [0.4, 1.86 + nod];
    hair(c, [0.24, 2.0 + nod], roll, {
      lean: 2.0, from: 0.1, to: 3.7, long: 1.5, within: [x0, x0 + w, y0 + h],
      bolts: [[0.3, 1.15, red], [3.5, 1.0, red], [2.95, 1.2, red]],
      loose: [[-1.3, 2.0, 0.24, 2.0, red], [-1.02, 1.36, 0.2, 2.6, red], [1.3, 2.86, 0.2, 0.7, red], [-1.42, 2.72, 0.12, 0.6, ink]],
    });
    // The far leg, black, out along the crossing; a green panel at its hip.
    leg(c, [0.62, 1.02], [1.36, 1.16], [1.98, 1.3 + nod], [2.26, 1.58], ink, { panel: true });
    arm(c, [0.5, 1.5], [0.94, 1.42], [1.24, 1.8 + nod], red, { reach: 1.0, open: 1 });
    body(c, [0.42, 1.52], [0.58, 0.98], 0.19);
    // The near one, crimson: the knee up, the foot down.
    leg(c, [0.6, 1.0], [1.02, 1.54], [1.2, 0.72], [1.34, 0.36], red, { band: true });
    arm(c, [0.3, 1.5], [0.02, 1.2], [0.2, 0.94], ink, { cuff: green, reach: -1.2, open: 0.5 });
    face(c, { at, tilt: 0.16, size: 1.02 }, "grin");
    // What hangs in the air past them.
    shard(c, [[2.02, 2.62], [2.3, 2.96 + nod], [2.52, 3.02], [2.36, 2.7], [2.2, 2.2], [2.1, 2.14]], green, 0.022);
    shard(c, [[1.78, 2.36], [2.0, 1.98], [2.08, 1.74], [2.24, 1.16], [2.14, 1.7], [2.06, 2.06]], green, 0.018);
    shard(c, [[2.5, 2.3], [2.6, 1.98 + nod], [2.56, 1.62], [2.4, 1.06], [2.44, 1.66], [2.4, 1.96]], green, 0.02);
    shard(c, [[1.56, 2.3], [1.68, 1.9], [1.76, 1.62], [1.66, 1.56], [1.6, 1.4], [1.54, 1.82]], red, 0.018);
    shard(c, [[1.8, 1.9 + nod], [1.86, 1.2], [1.95, 1.02], [1.88, 0.86], [1.84, 0.44], [1.79, 1.0], [1.74, 1.12], [1.8, 1.24]], red, 0.018);
    shard(c, [[0.9, 0.86], [1.0, 0.6], [1.3, 0.34], [1.66, 0.22], [1.3, 0.24], [0.98, 0.44]], red, 0.018);
    shard(c, [[2.3, 0.92], [2.38, 0.9], [2.36, 0.72], [2.29, 0.7]], green, 0.014);
    for (const [px, py, r] of [[-1.5, 1.7, 0.1], [-1.1, 1.04, 0.06], [2.62, 1.3, 0.05]]) {
      c.fillStyle = edge;
      c.beginPath();
      c.arc(px + 0.02, py - 0.016, r, 0, 7);
      c.fill();
      c.fillStyle = ink;
      c.beginPath();
      c.arc(px, py, r, 0, 7);
      c.fill();
    }
    c.restore();
  }
  return canvas;
}
