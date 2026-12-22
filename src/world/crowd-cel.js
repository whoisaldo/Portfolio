// src/world/crowd-cel.js: the people as cel animation draws them.
//
// Where the city is drawn as cel animation (uCel, glsl.js) a person is flat
// shapes with a line round them and nothing modelled: every garment, the
// skin and the hair one colour in the light and one in shadow (45 % of it,
// toward the night's blue), one hard edge between the two. The edge follows
// one light a person, on the side of them the brightest sign near them is
// on, over the smooth form of a whole sleeve, coat or head and not over its
// folds, so it falls as one shape down one side. The lit side has a pixel
// or two of the scene's second colour along its edge close to, and everyone
// within forty metres a dark line round every piece of them (the same
// figures drawn once more, inside out and a line's width larger).
//
// Here: the wardrobe (sixteen colours, dealt so that a third of them are
// loud and nobody has a neighbour's top), what the city's people have that
// the built figure has not (crests, cuts to one side, spikes, collars,
// cropped jackets, lit eyes, steel), the pots they are mixed in
// (cel-paint.js), the figure's smooth form, and the shaders' own lines (crowd.js puts them in where it
// is made with uCel on: CEL, and HULL for the line's draw).
import * as THREE from "three";
import { pot, shadowOf } from "./cel-paint.js";
import { PART, SEG, TAG, RIG, CARRIED, POSES } from "./crowd-people.js";

// ---- the wardrobe ------------------------------------------------------------
// (0, 1, 4, 8, 9 and 13 are also what gloves, shoes, a tie, paper and a
// uniform are made of.)
export const CLOTH = ["#d9cfb4", "#6a1c26", "#4a3330", "#3f2350", "#f2cc12", "#2f3a52", "#1c948f", "#ee5a1a", "#e8ecf4", "#1c2550", "#e2226e", "#4a4d2c", "#3563bc", "#20222e", "#9adc1e", "#59607a"];
const [CREAM, OXBLOOD, BROWN, PLUM, YELLOW, SLATE, TEAL, ORANGE, WHITE, NAVY, MAGENTA, OLIVE, DENIM, CHARCOAL, ACID, GREY] = CLOTH.keys();
const SKIN = ["#e3ae8a", "#b97a58", "#efc7a6", "#7d5140", "#d39a74", "#9c6748"];
const HAIR = ["#14131f", "#2a1c22", "#50302a", "#ecd07c", "#e6287e", "#19b4c4", "#d2341e", "#c5cad8", "#3fb350", "#7430bc"];
const BAG = ["#20222e", "#5a3a2c", "#6a1c26", "#c9cbd4", "#e0a818", "#3c4a68"];
const NEON = ["#19e6ff", "#ff2e88", "#e8ecf4", "#fcee0a"];
const HELMET = ["#f2cc12", "#e8ecf4", "#ee5a1a"];
const CANOPY = ["#20222e", "#1c2550", "#6a1c26", "#1f6f6c", "#3f2350", "#8a98b4", "#e0a818", "#3c4a68"];
const DASH = ["#19e6ff", "#ff3a2a", "#fcee0a"];
const INK = "#0b0d24";
const LISTS = { cloth: CLOTH, skin: SKIN, hair: HAIR, bag: BAG, neon: NEON, helmet: HELMET, canopy: CANOPY, ink: [INK], steel: ["#aab2c4"], crate: ["#8a6238"], dash: DASH };
export const POT = { size: 0 };
for (const [name, list] of Object.entries(LISTS)) {
  POT[name] = POT.size;
  POT.size += list.length;
}

/** Every colour as it is written to land in the light, and in shadow. */
export function pots() {
  const list = Object.values(LISTS).flat();
  return { lit: new Float32Array(list.flatMap((c) => pot(c))), shade: new Float32Array(list.flatMap((c) => pot(shadowOf(c)))) };
}

// How a place wears them: [colour, odds]. Two in three are dressed in dark
// slate, brown and black, so that whoever is loud rings.
const DARK = [[CHARCOAL, 10], [SLATE, 9], [BROWN, 8], [NAVY, 6], [OLIVE, 6], [OXBLOOD, 5], [PLUM, 4], [GREY, 4]];
const LOUD = {
  street: [[MAGENTA, 9], [ACID, 9], [YELLOW, 8], [ORANGE, 6], [TEAL, 6], [DENIM, 6], [WHITE, 3], [CREAM, 2]],
  corpo: [[WHITE, 6], [CREAM, 6], [OXBLOOD, 5], [DENIM, 3], [MAGENTA, 2]],
  santo: [[ORANGE, 9], [YELLOW, 9], [ACID, 5], [DENIM, 4], [TEAL, 2]],
};
const QUIET = { corpo: [[CHARCOAL, 12], [NAVY, 9], [SLATE, 9], [GREY, 5], [PLUM, 2]] };
const LEGS_WORN = [[CHARCOAL, 14], [NAVY, 6], [SLATE, 7], [BROWN, 5], [OLIVE, 4], [GREY, 3]];
const UNDER = [[CHARCOAL, 6], [WHITE, 5], [CREAM, 4], [GREY, 4], [OXBLOOD, 3], [TEAL, 2], [YELLOW, 2], [MAGENTA, 2]];
const ODDS = { street: 0.38, corpo: 0.2, santo: 0.4 };
const tone = CLOTH.map((hex) => [0.3, 0.5, 0.2].reduce((sum, k, i) => sum + (k * parseInt(hex.slice(1 + 2 * i, 3 + 2 * i), 16)) / 255, 0));
const apart = (a, b) => a !== b && Math.abs(tone[a] - tone[b]) > 0.05;

/** What somebody wears: the top, the trousers and what is under the top (as
 *  indices into CLOTH). `near`: whoever is dressed beside them, the nearest
 *  last, each with the `top` this gave them. */
export function outfit(place, near, r) {
  const draw = (list, ok) => {
    let fit = list.filter(([v]) => ok(v));
    if (!fit.length) fit = list;
    let x = r() * fit.reduce((sum, [, odds]) => sum + odds, 0);
    for (const [v, odds] of fit) if ((x -= odds) < 0) return v;
    return fit[fit.length - 1][0];
  };
  const taken = near.slice(-4).map((n) => n.top);
  const loud = r() < ODDS[place];
  // One loud thing on most of them, the trousers on some, both on a few.
  const how = r();
  const top = draw(loud && how < 0.8 ? LOUD[place] : (QUIET[place] ?? DARK), (v) => !taken.includes(v));
  return [top, draw(loud && how > 0.68 && place !== "corpo" ? LOUD[place] : LEGS_WORN, (v) => apart(v, top)), draw(UNDER, (v) => apart(v, top))];
}

// ---- what the show's people have that the built figure has not ---------------
// How somebody's hair is cut (one of CUTS, over whatever they were dealt),
// and a bit each for a collar stood up round the jaw, a jacket cropped at
// the ribs and swollen, two lit dashes for eyes, and a jaw of steel. They
// are carried with the hair's colour: colour + 16 * (cut + 8 * bits).
export const CUTS = ["own", "crest", "shear", "spikes", "bob", "cloud"];
export const GEAR = { collar: 8, crop: 16, dash: 32, jaw: 64 };
const PIECE = { crest: 49, shear: 50, spikes: 51, bob: 52, cloud: 53, collar: 56, band: 57, dash: 58 };

/** The gear dealt to a grown-up. `free`: nothing is on their head. */
export function gearOf(place, { free, garment, umbrella }, r) {
  const street = place === "street";
  let gear = 0;
  if (free && r() < (street ? 0.72 : place === "corpo" ? 0.3 : 0.45)) {
    const k = r();
    // (Under an umbrella nothing stands up off the head.)
    gear = umbrella ? (k < 0.5 ? 2 : 4) : street ? (k < 0.3 ? 1 : k < 0.52 ? 2 : k < 0.76 ? 3 : k < 0.9 ? 4 : 5) : k < 0.4 ? 2 : k < 0.8 ? 4 : 3;
  }
  // (A coat and a jacket: a collar; a jacket and a puffer: cropped.)
  if (garment < 2.5 && r() < (street ? 0.42 : 0.25)) gear += GEAR.collar;
  if ((garment === 0 || garment === 2) && place !== "corpo" && r() < (garment === 2 ? 0.8 : 0.42)) gear += GEAR.crop;
  if (r() < (street ? 0.2 : 0.12)) gear += GEAR.dash;
  if (!umbrella && r() < 0.09) gear += GEAR.jaw;
  return gear;
}

/** Those pieces, as more of the figure's own vertices. */
function pieces(far) {
  const P = [];
  const N = [];
  const R = [];
  const { torso, head } = SEG;
  let o = null;
  const tri = (a, b, c, ref) => {
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
    const v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const l = Math.hypot(...n);
    if (l < 1e-9) return;
    const m = [0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3 - ref[k]);
    const flip = n[0] * m[0] + n[1] * m[1] + n[2] * m[2] < 0;
    n = n.map((x) => (flip ? -x : x) / l);
    for (const p of flip ? [a, c, b] : [a, b, c]) {
      P.push(p[0], p[1], p[2]);
      N.push(...n.map((x) => x * (o.shade ?? 1)));
      R.push(o.seg, o.part, o.tag, 0);
    }
  };
  const quad = (a, b, c, d, ref) => {
    tri(a, b, c, ref);
    tri(a, c, d, ref);
  };
  // A shell: rings outside, the same a little in, closed along its edges, so
  // it has an outside from everywhere and a line round it.
  const shell = (rows, thick, middle, closed) => {
    const inner = rows.map((row) => row.map((p) => p.map((v, k) => (k === 1 ? v : v + (middle[k] - v) * thick))));
    const n = rows[0].length;
    const mid = (...ps) => [0, 1, 2].map((k) => ps.reduce((s, p) => s + p[k], 0) / ps.length);
    for (let i = 0; i < rows.length - 1; i++) {
      for (let j = 0; j < (closed ? n : n - 1); j++) {
        const q = (j + 1) % n;
        const [a, b, c, d] = [rows[i][j], rows[i][q], rows[i + 1][q], rows[i + 1][j]];
        const [e, f, g, h] = [inner[i][j], inner[i][q], inner[i + 1][q], inner[i + 1][j]];
        quad(a, b, c, d, mid(e, f, g, h));
        const own = o;
        o = { ...own, shade: 0.4 };
        quad(e, f, g, h, mid(a, b, c, d));
        o = own;
        const heart = mid(a, b, c, d, e, f, g, h);
        if (i === 0) quad(a, b, f, e, heart);
        if (i === rows.length - 2) quad(d, c, g, h, heart);
        if (!closed && j === 0) quad(a, d, h, e, heart);
        if (!closed && j === n - 2) quad(b, c, g, f, heart);
      }
    }
  };
  const hair = (tag) => (o = { seg: head, part: PART.hair, tag });

  // A tall crest: a fin of spikes from the brow over the crown to the nape.
  hair(PIECE.crest);
  {
    const tips = [[0.1, 1.735, 1], [0.155, 1.8, 0.2], [0.108, 1.835, 0.7], [0.15, 1.92, 0.1], [0.08, 1.9, 0.7], [0.095, 1.995, 0.1], [0.03, 1.935, 0.7], [0.015, 2.03, 0.1], [-0.03, 1.94, 0.7], [-0.075, 2.02, 0.1], [-0.09, 1.905, 0.7], [-0.16, 1.955, 0.1], [-0.135, 1.835, 0.7], [-0.205, 1.845, 0.1], [-0.15, 1.755, 0.7], [-0.19, 1.72, 0.1], [-0.12, 1.66, 1]];
    const root = (t) => [[0.088, 1.715], [0.06, 1.742], [0, 1.758], [-0.06, 1.745], [-0.096, 1.69], [-0.1, 1.645]].reduce((_, __, i, all) => {
      const u = Math.min(t * (all.length - 1), all.length - 1.001);
      const k = Math.floor(u);
      return [all[k][0] + (all[k + 1][0] - all[k][0]) * (u - k), all[k][1] + (all[k + 1][1] - all[k][1]) * (u - k)];
    }, null);
    for (let i = 0; i < tips.length - 1; i++) {
      const [a, b] = [tips[i], tips[i + 1]];
      const [ra, rb] = [root(i / (tips.length - 1)), root((i + 1) / (tips.length - 1))];
      const w = 0.026;
      for (const s of [-1, 1]) quad([s * w, ra[1], ra[0]], [s * w, rb[1], rb[0]], [s * 0.014 * b[2], b[1], b[0]], [s * 0.014 * a[2], a[1], a[0]], [0, (ra[1] + rb[1]) / 2, (ra[0] + rb[0]) / 2]);
      quad([-0.014 * a[2], a[1], a[0]], [0.014 * a[2], a[1], a[0]], [0.014 * b[2], b[1], b[0]], [-0.014 * b[2], b[1], b[0]], [0, 1.74, 0]);
    }
  }
  // Cut to one side: shaved on the other, over the crown in one sheet and
  // down past the jaw to points.
  hair(PIECE.shear);
  {
    const zs = far ? [0.112, 0.03, -0.12] : [0.118, 0.085, 0.045, 0, -0.05, -0.1, -0.128];
    const tip = far ? [1.55, 1.52, 1.58] : [1.6, 1.51, 1.57, 1.525, 1.59, 1.555, 1.62];
    const rows = zs.map((z, i) => {
      const front = Math.max(0, z - 0.06) / 0.058;
      const back = Math.max(0, -z - 0.06) / 0.068;
      const pinch = 1 - 0.32 * front - 0.3 * back;
      const drop = -0.035 * front - 0.05 * back;
      return [[-0.05, 1.772 + drop], [0.0, 1.822 + drop], [0.062, 1.81 + drop], [0.108, 1.75 + drop * 0.6], [0.122, 1.67], [0.1, tip[i]]].map(([x, y]) => [x * pinch + (x > 0.05 ? 0.012 * (i % 2) : 0), y, z]);
    });
    shell(rows, 0.22, [0, 1.68, -0.01], false);
  }
  // Swept up in one mass: a quiff thrown forward off the brow, the crown
  // standing, the back raked behind. Uneven, and rooted all over the crown:
  // even spikes round the rim of the head draw a paper crown.
  hair(PIECE.spikes);
  {
    // Where each is rooted, which way it goes, how long, how thick.
    const list = [
      [0.012, 1.738, 0.066, 0.12, 0.72, 0.68, 0.17, 0.062], [-0.042, 1.732, 0.056, -0.22, 0.86, 0.46, 0.14, 0.056], [0.052, 1.73, 0.05, 0.36, 0.7, 0.6, 0.12, 0.052],
      [-0.008, 1.758, 0.004, -0.1, 0.97, 0.12, 0.19, 0.07], [0.048, 1.752, -0.006, 0.34, 0.92, 0, 0.13, 0.06], [-0.052, 1.75, -0.012, -0.42, 0.88, -0.1, 0.155, 0.06],
      [0.01, 1.748, -0.062, 0.08, 0.76, -0.64, 0.2, 0.068], [0.05, 1.724, -0.066, 0.36, 0.56, -0.74, 0.15, 0.06], [-0.05, 1.724, -0.066, -0.3, 0.6, -0.74, 0.17, 0.06],
      [0, 1.69, -0.088, -0.06, 0.2, -0.98, 0.14, 0.062], [0.05, 1.664, -0.078, 0.26, -0.1, -0.96, 0.1, 0.052], [-0.05, 1.664, -0.078, -0.26, -0.06, -0.96, 0.115, 0.052],
    ];
    for (const [x, y, z, dx, dy, dz, len, wide] of list) {
      const l = Math.hypot(dx, dy, dz);
      const d = [dx / l, dy / l, dz / l];
      const flat = Math.hypot(d[0], d[2]) || 1;
      const u = [d[2] / flat, 0, -d[0] / flat];
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]];
      const c = [x - d[0] * 0.02, y - d[1] * 0.02, z - d[2] * 0.02];
      const n = far ? 3 : 4;
      const ring = Array.from({ length: n }, (_, i) => {
        const q = ((i + 0.5) / n) * Math.PI * 2;
        return [0, 1, 2].map((k) => c[k] + (u[k] * Math.cos(q) + v[k] * Math.sin(q) * 0.7) * wide);
      });
      const point = [c[0] + d[0] * len, c[1] + d[1] * len, c[2] + d[2] * len];
      for (let i = 0; i < n; i++) tri(ring[i], ring[(i + 1) % n], point, c);
    }
  }
  // A bob: a helmet of it to the jaw, cut straight over the brows.
  hair(PIECE.bob);
  {
    const n = far ? 8 : 16;
    const at = (y, rx, rz, cut) => Array.from({ length: n }, (_, i) => {
      const a = ((i + 0.5) / n) * Math.PI * 2;
      const face = Math.cos(a) > 0.62;
      return [Math.sin(a) * rx, cut && face ? 1.694 : y, -0.006 + Math.cos(a) * (cut && face ? rz * 1.02 : rz)];
    });
    shell([at(1.565, 0.116, 0.122, true), at(1.7, 0.108, 0.12, false), at(1.765, 0.088, 0.098, false), at(1.806, 0.046, 0.052, false), at(1.814, 0.004, 0.004, false)], 0.16, [0, 1.68, -0.006], true);
  }
  // A cloud of it, round and bigger than the head.
  hair(PIECE.cloud);
  {
    const n = far ? 7 : 12;
    const rows = far ? [-0.75, -0.2, 0.4, 0.85] : [-0.85, -0.5, -0.1, 0.3, 0.65, 0.92];
    const ring = (h, i) => Array.from({ length: n }, (_, k) => {
      const a = ((k + 0.5 * (i % 2)) / n) * Math.PI * 2;
      const r = 0.148 * Math.sqrt(1 - h * h) * (1 + 0.06 * (k % 2 ? 1 : -1));
      return [Math.sin(a) * r, 1.755 + h * 0.13, -0.056 + Math.cos(a) * r * 0.9];
    });
    const rings = rows.map(ring);
    const c = [0, 1.755, -0.05];
    for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < n; k++) quad(rings[i][k], rings[i][(k + 1) % n], rings[i + 1][(k + 1) % n], rings[i + 1][k], c);
    for (const [r, y] of [[rings[0], 1.63], [rings[rings.length - 1], 1.884]]) for (let k = 0; k < n; k++) tri(r[k], r[(k + 1) % n], [0, y, -0.056], c);
  }
  // A collar stood up round the jaw, open at the throat, flared at its top.
  o = { seg: torso, part: PART.jacket, tag: PIECE.collar };
  {
    const n = far ? 7 : 13;
    const row = (y, rx, rz, dip) => Array.from({ length: n }, (_, i) => {
      const a = (24 + (312 * i) / (n - 1)) * (Math.PI / 180);
      const front = Math.max(0, Math.cos(a));
      return [Math.sin(a) * rx, y - dip * front, -0.006 + Math.cos(a) * rz];
    });
    shell([row(1.425, 0.105, 0.098, 0.035), row(1.52, 0.104, 0.1, 0.01), row(1.605, 0.128, 0.124, 0.03)], 0.13, [0, 1.5, -0.006], false);
  }
  // What a cropped jacket shows round the waist.
  o = { seg: torso, part: PART.shirt, tag: PIECE.band };
  {
    const n = far ? 8 : 16;
    const row = (y, rx, rz) => Array.from({ length: n }, (_, i) => [Math.sin(((i + 0.5) / n) * Math.PI * 2) * rx, y, Math.cos(((i + 0.5) / n) * Math.PI * 2) * rz + 0.003]);
    const rows = [row(0.93, 0.15, 0.108), row(1.04, 0.136, 0.102), row(1.2, 0.15, 0.108)];
    for (let i = 0; i < 2; i++) for (let k = 0; k < n; k++) quad(rows[i][k], rows[i][(k + 1) % n], rows[i + 1][(k + 1) % n], rows[i + 1][k], [0, 1.05, 0]);
  }
  // Two lit dashes for eyes.
  o = { seg: head, part: PART.eye, tag: PIECE.dash };
  for (const s of [-1, 1]) quad([s * 0.012, 1.6625, 0.106], [s * 0.052, 1.6655, 0.092], [s * 0.054, 1.6755, 0.092], [s * 0.012, 1.6705, 0.106], [0, 1.667, 0]);
  return { position: P, normal: N, aRig: R };
}

/** The built figure with those pieces on it. */
export function dressed(geometry, far) {
  const own = geometry.attributes;
  const more = pieces(far);
  const n = own.position.count;
  const index = [...geometry.index.array];
  for (let i = 0; i < more.position.length / 3; i++) index.push(n + i);
  const g = new THREE.BufferGeometry();
  g.setIndex(index);
  for (const [name, size] of [["position", 3], ["normal", 3], ["aRig", 4]]) {
    const all = new Float32Array(own[name].array.length + more[name].length);
    all.set(own[name].array);
    all.set(more[name], own[name].array.length);
    g.setAttribute(name, new THREE.BufferAttribute(all, size));
  }
  return withForm(g);
}

// Whether somebody wears a vertex, by their gear; on them, their own hair's
// lengths are gone where it is cut some other way.
export const CEL_WORN = /* glsl */ `
    float gear = floor(aWear.w / 16.0 + 0.001);
    float cut = mod(gear, 8.0);
    if (tag > 48.5) worn = tag < 55.5 ? abs(tag - ${PIECE.crest - 1}.0 - cut) < 0.5 : tag < ${PIECE.collar}.5 ? bit(gear, 3.0) > 0.5 : tag < ${PIECE.band}.5 ? bit(gear, 4.0) > 0.5 : bit(gear, 5.0) > 0.5;
    else if (cut > 0.5 && int(aRig.y + 0.5) == ${PART.hair}) worn = false;
    if (bit(gear, 3.0) > 0.5 && abs(tag - ${TAG.collar}.0) < 0.5) worn = false;
    if (bit(gear, 5.0) > 0.5 && tag < 0.5 && (int(aRig.y + 0.5) == ${PART.eye} || int(aRig.y + 0.5) == ${PART.sclera})) worn = false;
`;
// How they carry themselves: shoulders round, head down, and half of those
// who walk with their hands in their pockets. (After the pose is chosen.)
export const CEL_BEARING = /* glsl */ `
    if (kid < 0.5 && old < 0.5) {
      float slump = rnd(seed * 41.3);
      if (walking) {
        pitch += 0.03 + 0.09 * slump;
        nod += 0.02 + 0.2 * slump * slump;
        if (umbrella < 0.5 && slump > 0.5 && !(side > 0.0 && phoneUp > 0.5) && !(side < 0.0 && bit(aLook.x, ${TAG.tote}.0) > 0.5)) {
          vec4 pocket = armAt(1.0, side);
          sp = pocket.x + 0.12 * sp;
          sr = pocket.y + 0.05;
          el = pocket.z;
          inw = pocket.w;
        }
      } else if (aBody.z < 1.5) {
        pitch += 0.07 * slump;
        nod += 0.1 * slump;
      }
    }
`;
// A jacket cropped at the ribs and swollen over thin legs; the dashes and
// what else is thinner than a pixel kept to one. (Goes where a person's own
// proportions are given.)
export const CEL_SHAPE = /* glsl */ `
    bool crop = bit(gear, 4.0) > 0.5;
    if (crop && seg < 1.5 && (part == ${PART.jacket} || part == ${PART.lapel} || part == ${PART.seam} || part == ${PART.fasten} || part == ${PART.trim} || part == ${PART.band} || (part == ${PART.shirt} && tag < 48.5))) {
      if (p.y < 1.16) p.y = 1.1 + (p.y - 0.9) * 0.23;
      p.xz *= 1.0 + 0.2 * smoothstep(1.08, 1.17, p.y) * (1.0 - smoothstep(1.36, 1.47, p.y)) + 0.05;
    }
    if (crop && seg > 2.5 && seg < 4.5 && (part == ${PART.sleeve} || part == ${PART.cuff}) && !machine) {
      float ax = side * ${RIG.shoulderX};
      float fat = part == ${PART.sleeve} ? 0.42 * smoothstep(0.93, 1.0, p.y) * (1.0 - smoothstep(1.36, 1.44, p.y)) + 0.04 : 0.04;
      p.x = ax + (p.x - ax) * (1.0 + fat);
      p.z *= 1.0 + fat;
    }
    // (An oversized coat: wide all the way down, wider at its hem.)
    if (garment > 0.5 && garment < 1.5 && kid < 0.5 && seg < 1.5 && (part == ${PART.jacket} || part == ${PART.coat} || part == ${PART.lapel} || part == ${PART.fasten})) p.xz *= 1.06 + (part == ${PART.coat} ? 0.14 * aux : 0.0);
    if (seg > 4.5 && part == ${PART.trousers} && kid < 0.5) {
      float ax = side * ${RIG.hipX};
      float thin = 1.0 - 0.13 * (1.0 - smoothstep(0.7, 0.9, p.y / LEGS));
      p.x = ax + (p.x - ax) * thin;
      p.z *= thin;
    }
    if (tag > ${PIECE.dash - 1}.5) {
      p.y = 1.668 + (p.y - 1.668) * max(1.0, 0.9 * px / 0.005);
      p.x *= max(1.0, min(0.5 * px / 0.012, 1.4));
    }
`;

// ---- the form ----------------------------------------------------------------
/** The figure's form, two more normals a vertex: aForm, what a painter
 *  shades (a trunk, a limb, a head: round, whatever the cloth does), and
 *  aHull, the way out of the solid it is part of, for its line. */
export function withForm(geometry) {
  if (geometry.attributes.aForm) return geometry;
  const P = geometry.attributes.position.array;
  const N = geometry.attributes.normal.array;
  const R = geometry.attributes.aRig.array;
  const I = geometry.index.array;
  const n = P.length / 3;
  const key = (i) => `${Math.round(P[i * 3] * 5000)},${Math.round(P[i * 3 + 1] * 5000)},${Math.round(P[i * 3 + 2] * 5000)}`;
  const keys = Array.from({ length: n }, (_, i) => key(i));
  const faces = new Map();
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    const u = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const v = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const f = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (let k = 0; k < 3; k++) {
      const id = keys[I[t + k]];
      (faces.get(id) ?? faces.set(id, []).get(id)).push(f);
    }
  }
  const unit = (x, y, z) => {
    const l = Math.hypot(x, y, z) || 1;
    return [x / l, y / l, z / l];
  };
  const hull = new Float32Array(n * 3);
  const form = new Float32Array(n * 3);
  const { torso, head, upper, fore, thigh, shin } = SEG;
  const BODY = [PART.jacket, PART.coat, PART.trousers, PART.shirt, PART.fasten, PART.seam, PART.band, PART.tie, PART.trim, PART.hood, PART.lapel];
  for (let i = 0; i < n; i++) {
    const own = unit(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]);
    // Every face that meets here, but not the back of a sheet drawn twice.
    const sum = [0, 0, 0];
    for (const f of faces.get(keys[i]) ?? []) {
      if ((f[0] * own[0] + f[1] * own[1] + f[2] * own[2]) / (Math.hypot(...f) || 1) > -0.25) for (let k = 0; k < 3; k++) sum[k] += f[k];
    }
    const weld = Math.hypot(...sum) > 1e-12 ? unit(...sum) : own;
    hull.set(weld, i * 3);
    const [x, y, z] = [P[i * 3], P[i * 3 + 1], P[i * 3 + 2]];
    const [seg, part, tag] = [R[i * 4], R[i * 4 + 1], R[i * 4 + 2]];
    const s = Math.sign(x) || 1;
    // The solid it stands for: out from the trunk's middle, a limb's, or
    // the head's.
    let round = null;
    let much = 0;
    if (tag === TAG.umbrella || tag === CARRIED || tag === PIECE.collar) much = 0;
    else if (seg <= torso && BODY.includes(part)) [round, much] = [[x / 0.17, 0, (z - 0.004) / 0.11], 0.85];
    else if (seg === thigh || seg === shin) [round, much] = [[(x - s * RIG.hipX) / 0.06, 0, z / 0.066], 0.85];
    else if ((seg === upper || seg === fore) && y > 0.93) [round, much] = [[(x - s * (0.206 - 0.05 * Math.max(0, y - 1.15))) / 0.042, 0, z / 0.046], y > 1.4 ? 0.4 : 0.85];
    else if (seg === head && y > 1.545 && part !== PART.brim) [round, much] = [[x / 0.0064, (y - 1.655) / 0.0135, (z + 0.008) / 0.0098], part === PART.skin || part === PART.scalp ? 0.92 : 0.75];
    if (round && Math.hypot(...round) > 1e-6) {
      round = unit(...round);
      // (Upright solids keep some of the surface's own lean, for a
      // shoulder's top and a hem.)
      if (seg !== head) round = unit(round[0], weld[1] * 0.8, round[2]);
      form.set(unit(...weld.map((v, k) => v * (1 - much) + round[k] * much)), i * 3);
    } else form.set(weld, i * 3);
  }
  geometry.setAttribute("aForm", new THREE.BufferAttribute(form, 3));
  geometry.setAttribute("aHull", new THREE.BufferAttribute(hull, 3));
  return geometry;
}

// ---- the shaders -------------------------------------------------------------
const f = (x) => (Number.isInteger(x) ? x.toFixed(1) : String(x));

/** How near the page's first lens somebody is all dark, and from where on
 *  they wear their colours, in metres. */
export const HERO_NEAR = ["18.0", "24.0"];

/** Legs a twentieth longer than built. */
export const LEGS = 1.05;

// Which parts are drawn on another and have no line of their own.
const DRAWN_ON = [PART.rim, PART.phone, PART.ember, PART.eye, PART.mouth, PART.trim, PART.brow, PART.seam, PART.sclera, PART.line, PART.flap, PART.metal, PART.band, PART.tie, PART.socket, PART.sole, PART.stitch, PART.fasten];
const maskOf = (from) => DRAWN_ON.filter((p) => p >= from && p < from + 24).reduce((m, p) => m + 2 ** (p - from), 0);

export const CEL_VERTEX_HEAD = /* glsl */ `
  attribute vec3 aForm;
  attribute vec3 aHull;
  uniform vec3 uPot[${POT.size}];
  uniform vec3 uPotShade[${POT.size}];
  // How wide the line is, in pixels.
  uniform float uLine;
  // The colour in shadow; how far into the light it is (0 its edge), how
  // square on to the eye it is seen, and the rim's width in pixels; the
  // rim's colour; and on a face or a neck where on it (metres, the light's
  // side plus; 1 for skin there, 2 for the front of a face, 3 on hair, 4 on
  // an arm that is a machine), and whether that jaw is steel, what a phone
  // lights of it, and how warm they are there (WARM, below).
  varying vec3 vShade;
  varying vec3 vTurn;
  varying vec3 vRim;
  varying vec3 vFace;
  varying vec3 vOdd;
  bool drawnOn(int part) {
    return ((part < 24 ? ${maskOf(0)} >> part : ${maskOf(24)} >> (part - 24)) & 1) == 1;
  }
`;

// Out of main() once the figure is posed: what it is made of, from the pots,
// and one light. (What \`glow\` and \`lit\` are for is as in crowd.js.)
export const CEL_VERTEX_PAINT = /* glsl */ `
    int top = int(aWear.x + 0.5);
    int legs = int(mod(aWear.y, 16.0) + 0.5);
    int under = int(floor(aWear.y / 16.0) + 0.5);
    int skin = ${POT.skin} + int(aWear.z + 0.5);
    int hair = ${POT.hair} + int(mod(aWear.w, 16.0) + 0.5);
    int neon = ${POT.neon} + int(mod(aLook.z, 4.0) + 0.5);
    int bagAt = int(floor(aLook.z / 4.0) + 0.5);
    int bag = ${POT.bag} + bagAt;
    int hat = ${POT.helmet} + int(mod(float(bagAt), 3.0) + 0.5);
    float flags = aLook.y;
    bool bare = garment > 2.5 && bit(flags, 5.0) > 0.5;
    bool face3 = seg > 1.5 && seg < 2.5;
    int c = top;
    // Always in shadow: the inside of a hood or a hem, under the chin.
    bool dark = shade < 0.62;
    float glow = 0.0;
    if (part == ${PART.skin}) {
      c = skin;
      if (seg > 3.5 && seg < 4.5 && bit(flags, 9.0) > 0.5) c = 13;
    }
    else if (part == ${PART.hair} || part == ${PART.brow}) { c = hair; dark = dark || part == ${PART.brow}; }
    else if (part == ${PART.scalp}) {
      c = bit(flags, 2.0) > 0.5 ? bag : hair;
      if (uFigure == 0) {
        if (bit(aLook.x, ${f(TAG.hardhat)}) > 0.5) c = hat;
        else if (bit(aLook.x, ${f(TAG.hair)}) < 0.5) c = bit(aLook.x, ${f(TAG.hood)}) > 0.5 ? under : skin;
      }
      // Shaved under a crest, and on one side of a cut to the other.
      if (c == hair && (cut > 0.5 && cut < 1.5 || (cut > 1.5 && cut < 2.5 && position.x < 0.03))) { c = skin; dark = true; }
    }
    else if (part == ${PART.sleeve}) { if (garment > 2.5) c = bare ? skin : under; }
    else if (part == ${PART.cuff}) { c = bare ? 13 : garment > 2.5 ? under : top; dark = false; }
    else if (part == ${PART.hood} || part == ${PART.shirt}) c = under;
    else if (part == ${PART.lapel} || part == ${PART.seam} || part == ${PART.fasten}) dark = true;
    else if (part == ${PART.tie}) c = top == 1 ? 4 : 1;
    else if (part == ${PART.band}) c = 0;
    else if (part == ${PART.helmet}) c = hat;
    else if (part == ${PART.socket} || part == ${PART.mouth}) c = skin;
    else if (part == ${PART.trousers} || part == ${PART.stitch}) c = legs;
    else if (part == ${PART.shoe}) c = bit(flags, 6.0) > 0.5 ? 8 : 13;
    else if (part == ${PART.sole}) c = bit(flags, 6.0) > 0.5 ? 13 : 8;
    else if (part == ${PART.bag} || part == ${PART.brim}) c = bag;
    else if (part == ${PART.flap}) { c = bag; dark = true; }
    else if (part == ${PART.tote}) c = ${POT.bag} + int(mod(float(bagAt) + 3.0, 6.0) + 0.5);
    else if (part == ${PART.dark} || part == ${PART.line} || part == ${PART.eye}) c = ${POT.ink};
    else if (part == ${PART.crate}) c = ${POT.crate};
    else if (part == ${PART.canopy}) {
      // Its cloth: one colour, or two in turns, gore by gore.
      float kind = mod(floor(flags / 128.0), 4.0);
      float k = mod(floor(flags / 32768.0), 8.0);
      float gore = floor(mod(atan(normal.z, normal.x) / 0.7854 + 8.0, 8.0));
      c = ${POT.canopy} + int((kind > 0.5 && kind < 1.5 && mod(gore, 2.0) < 0.5 ? mod(k + 4.0, 8.0) : k) + 0.5);
      dark = normal.y < 0.0;
    }
    else if (part == ${PART.sclera} || part == ${PART.paper}) c = 8;
    else if (part == ${PART.metal}) c = ${POT.steel};
    else if (part == ${PART.visor}) { c = ${POT.ink}; if (rnd(seed * 19.7) > 0.5) { c = neon; glow = 1.0; } }
    else if (part == ${PART.rim} || part == ${PART.trim}) { c = part == ${PART.rim} && neon == ${POT.neon + 2} ? ${POT.neon} : neon; glow = 1.0; }
    if (part == ${PART.eye} && bit(flags, 4.0) > 0.5) { c = neon; glow = 1.0; }
    if (tag > ${PIECE.dash - 1}.5) { c = ${POT.dash} + int(floor(rnd(seed * 19.7) * 2.999)); glow = 1.0; }
    if (machine) {
      if (part == ${PART.cuff}) { c = neon; glow = 1.0; }
      else if (part == ${PART.sleeve} || part == ${PART.skin} || part == ${PART.shirt} || part == ${PART.seam} || part == ${PART.stitch}) { c = ${POT.steel}; dark = false; }
    }
    vec3 col = uPot[c];
    vec3 low = uPotShade[c];
    if (part == ${PART.phone}) { col = vec3(0.6, 0.85, 1.0) * 1.4 * aux; glow = 1.0; }
    if (part == ${PART.ember}) { col = vec3(1.0, 0.38, 0.08) * (1.2 + 1.8 * drag); glow = 1.0; }
    // Hair is one flat shape.
    bool locks = (part == ${PART.hair} || part == ${PART.scalp}) && c == hair;
    if (glow > 0.5 || (locks && !dark)) low = col;
    else if (dark) col = low;
    // Whoever stands near the page's first lens is a dark shape with one lit
    // edge, and what the picture is of is behind them (the drive has none of
    // it: uHero). A visor and a phone stay lit.
    float framing = uHero * (1.0 - smoothstep(${HERO_NEAR[0]}, ${HERO_NEAR[1]}, distance(root.xz, uCam.xz)));
    if (glow < 0.5) {
      col = mix(col, uPotShade[c] * 0.3, framing);
      low = mix(low, uPotShade[c] * 0.14, framing);
    }

    // One light: on the side of them the brightest sign round them is, as
    // the eye sees them, and always far enough round to throw a shadow down
    // the other side and never so far that they are all shadow.
    vec3 key;
    vec3 dim;
    vec3 about;
    vec2 dir;
    streetAt(root, key, dim, about, dir);
    vec2 toEye = normalize(uCam.xz - root.xz + 1e-5);
    vec2 across = vec2(toEye.y, -toEye.x);
    float a = dot(dir, across);
    float round_ = a / (abs(a) + 0.12) * mix(0.85, 1.25, 0.5 - 0.5 * dot(dir, toEye));
    vec3 L = normalize(vec3(toEye * cos(round_) + across * sin(round_), 0.3).xzy);
    vec3 V = normalize(uCam - world);
    // (Skin's shadow is the smaller.)
    vTurn = vec3(dot(N, L) + (part == ${PART.skin} && face3 ? 0.12 : 0.05), dot(N, V), glow > 0.5 || dark || drawnOn(part) || locks || part == ${PART.shoe} ? 0.0 : (1.1 - 0.45 * framing) * uLine * (1.0 - smoothstep(18.0, 25.0, eye)));
    // The rim is the scene's second colour: lavender, or teal where the
    // light is cyan.
    float peak = max(key.r, max(key.g, key.b));
    vRim = mix(vec3(0.306, 0.286, 0.453), vec3(0.119, 0.731, 0.561), smoothstep(0.25, 0.6, (min(key.g, key.b) - key.r) / max(peak, 1e-3))) * (1.0 - 0.45 * framing);
    vFace = vec3(position.x * (dot(L.xz, vec2(face.y, -face.x)) < 0.0 ? -1.0 : 1.0), position.y, part == ${PART.skin} && seg > 0.5 && seg < 2.5 ? (uFigure > 0 && face3 && position.z > 0.0 ? 2.0 : 1.0) : 0.0);
    if (locks && !dark) {
      // The band of light round it, at its own height on each cut.
      float up = cut < 0.5 ? 1.742 : cut < 1.5 ? 1.87 : cut < 2.5 ? 1.762 : cut < 3.5 ? 1.8 : cut < 4.5 ? 1.748 : 1.83;
      vFace = vec3(atan(position.x, position.z + 0.01), position.y - up - 0.12 * (position.z + 0.01), 3.0);
    }
    if (machine && glow < 0.5) vFace = vec3(0.0, position.y, 4.0);
    vOdd = vec3(bit(gear, 6.0), abs(aBody.z - ${f(POSES.indexOf("phone"))}) < 0.5 || (walking && phoneUp > 0.5 && umbrella < 0.5) ? 1.0 : 0.0, 0.0);
    if (glow < 0.5 && part != ${PART.canopy} && part != ${PART.bag} && part != ${PART.tote} && part != ${PART.crate} && part != ${PART.brim} && part != ${PART.flap} && part != ${PART.metal} && part != ${PART.paper} && !(machine && (part == ${PART.sleeve} || part == ${PART.skin})))
      vOdd.z = c == skin ? 1.0 : locks ? 0.36 : part == ${PART.shoe} || part == ${PART.sole} ? 0.3 : c == legs ? 0.58 : 0.74;
    vShade = cityFog(low, world, glow);
    vColor = cityFog(col, world, glow);
`;

// Its line: the same figure's far side, pushed out across the screen by the
// line's width and a little back.
export const CEL_VERTEX_HULL = /* glsl */ `
    float thick = uLine * mix(1.0, 0.45, smoothstep(5.0, 30.0, eye)) * (1.0 - smoothstep(30.0, 40.0, eye));
    vec4 mv = viewMatrix * vec4(world, 1.0);
    vec3 out_ = mat3(viewMatrix) * N;
    mv.xy += out_.xy / max(length(out_.xy), 0.2) * thick * uPass.y * -mv.z;
    mv.z -= 0.003;
    vColor = cityFog(uPot[${POT.ink}], world, 0.0);
    gl_Position = drawnOn(part) || thick <= 0.0 ? vec4(2.0, 2.0, 2.0, 1.0) : projectionMatrix * mv;
`;

// How warm a person is, for whoever looks at heat (the braindance's thermal
// layer, src/braindance/layers.js). It is in the alpha of the city's frame,
// which nothing else reads: 1 is cold, as all else is, and half is skin.
export const WARM = /* glsl */ `1.0 - 0.5 * vOdd.z * (0.8 + 0.2 * on)`;

export const CEL_FRAGMENT_HEAD = /* glsl */ `
  varying vec3 vShade;
  varying vec3 vTurn;
  varying vec3 vRim;
  varying vec3 vFace;
  varying vec3 vOdd;
  const vec3 STEEL = vec3(${pot("#aab2c4").map((v) => v.toFixed(4)).join(", ")});
  const vec3 STEEL_LOW = vec3(${pot("#4c5470").map((v) => v.toFixed(4)).join(", ")});
  const vec3 INKED = vec3(${pot(INK).map((v) => v.toFixed(4)).join(", ")});
  const vec3 SCREEN = vec3(${pot("#a9ecf4").map((v) => v.toFixed(4)).join(", ")});
`;
export const CEL_FRAGMENT = /* glsl */ `
    float soft = 0.7 * fwidth(vTurn.x) + 1e-4;
    float on = smoothstep(-soft, soft, vTurn.x);
    // A nose is the shape of its shadow, on the side the light is not.
    if (vFace.z > 1.99 && vFace.z < 2.5) {
      vec2 q = vec2(-vFace.x, vFace.y);
      float nose = max(max(1.619 - q.y, -q.x - 0.001), (q.x - 0.0165) + (q.y - 1.619) * 0.36);
      on *= smoothstep(-0.6 * fwidth(vFace.y), 0.6 * fwidth(vFace.y), nose);
    }
    // A neck is in the shadow of the chin.
    if (vFace.z > 0.99 && vFace.z < 2.5) on *= smoothstep(-0.6 * fwidth(vFace.y), 0.6 * fwidth(vFace.y), vFace.y - 1.545);
    vec3 col = mix(vShade, vColor, on);
    float aa = 0.6 * fwidth(vFace.y) + 1e-5;
    if (vFace.z > 0.99 && vFace.z < 2.5) {
      // A steel jaw, from the ears down, a seam along its top.
      if (vOdd.x > 0.5) {
        float top = vFace.y - 1.6 - 0.35 * abs(vFace.x);
        col = mix(mix(STEEL_LOW, STEEL, on), col, smoothstep(-aa, aa, top));
        col = mix(col, INKED, 1.0 - smoothstep(0.0025, 0.0025 + 2.0 * aa, abs(top)));
      }
      // A phone's light: from below, one flat patch up to the cheeks.
      else if (vOdd.y > 0.5 && vFace.z > 1.99) col = mix(mix(col, SCREEN, 0.72), col, smoothstep(-aa, aa, vFace.y - 1.652 + 0.5 * abs(vFace.x) - 0.018 * step(abs(vFace.x), 0.012)));
    }
    // Hair's one band of light, its lower edge in teeth.
    else if (vFace.z > 2.5 && vFace.z < 3.5) {
      float teeth = 0.013 * abs(fract(vFace.x * 2.1) * 2.0 - 1.0);
      float band = smoothstep(-aa, aa, vFace.y + teeth) * (1.0 - smoothstep(-aa, aa, vFace.y - 0.011));
      col = mix(col, col * 1.25 + vec3(0.055, 0.058, 0.075), band * step(aa, 0.02));
    }
    // A machine's arm: one dark seam above the elbow and one at the wrist.
    else if (vFace.z > 3.5) {
      float seam = min(abs(vFace.y - 1.2), abs(vFace.y - 0.925));
      col = mix(col, INKED, 1.0 - smoothstep(0.007, 0.007 + 2.0 * aa, seam));
    }
    // The lit edge: as many pixels in from it as the turn away from the eye
    // says (its square falls evenly to nothing at a round thing's edge).
    if (vTurn.z > 0.0) {
      float square = vTurn.y * vTurn.y;
      col = mix(col, vRim, smoothstep(0.3, 0.36, vTurn.x) * (1.0 - smoothstep(vTurn.z - 0.5, vTurn.z + 0.5, square / max(fwidth(square), 1e-5))));
    }
`;
