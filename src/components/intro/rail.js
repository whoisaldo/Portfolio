import { GLANCE, RAIL } from "../../lib/cues.js";
import { CUT } from "../../lib/intro-cut.js";
import {
  BLACK,
  MINT,
  PINK,
  WHITE,
  YELLOW,
  flare,
  focus,
  fract,
  glow,
  mix,
  place,
  poly,
  rain,
  ramp,
  ready,
  seed,
  smooth,
} from "./ink.js";
import { soundMark } from "./lettering.js";

// Project the guideway and the sides of the carriages from the same
// vanishing point. The camera turns to follow the train as it passes.
function guideway(g, edge, level, z, t) {
  const deck = level + 0.52;
  const side = (color, x, a, b) => poly(g, color, [0, 0, x * z, a * z, x * z, b * z]);
  const strip = (color, y, a, b) => poly(g, color, [0, 0, a * z, y * z, b * z, y * z]);
  side("#03081c", edge - 0.34, deck, deck + 0.44);
  side("#224460", edge - 0.34, deck + 0.02, deck + 0.07);
  side("#15152b", edge - 0.34, deck + 0.11, deck + 0.14);
  side("#fa2e6e", edge - 0.34, deck + 0.4, deck + 0.44);
  strip("#141227", deck, edge - 0.34, edge + 1.16);
  for (let i = 1; i < 34; i++) {
    const k = Math.max(0.01, i - fract(t * 4.7));
    const a = 4.2 / k,
      b = 4.2 / (k + 0.55);
    const x = edge - 0.341;
    if (a > 0.25) {
      const p = b * z * 0.2;
      poly(g, "#112139", [
        x * p,
        deck * p,
        x * p,
        (deck + 0.37) * p,
        x * p - p * 0.035,
        (deck + 0.39) * p,
        x * p - p * 0.045,
        (deck + 0.02) * p,
      ]);
    }
    poly(g, i % 4 ? "#2d3b5b" : "#80345b", [
      x * a * z * 0.15,
      deck * a * z * 0.15,
      (edge + 1.1) * a * z * 0.15,
      deck * a * z * 0.15,
      (edge + 1.1) * b * z * 0.15,
      deck * b * z * 0.15,
      x * b * z * 0.15,
      deck * b * z * 0.15,
    ]);
  }
  for (const x of [edge - 0.31, edge + 0.16, edge + 0.8, edge + 1.12]) {
    strip(BLACK, deck, x, x + 0.16);
    strip("#1b1a33", deck - 0.01, x + 0.023, x + 0.108);
    strip("#547592", deck - 0.012, x, x + 0.08);
    strip("#93edfd", deck - 0.02, x, x + 0.019);
    strip("#536484", deck, x + 0.129, x + 0.14);
    strip("#366393", deck, x - 0.08, x - 0.073);
  }
}

// Map each side panel onto the moving plane in thin strips. The two
// edges of a strip are unprojected separately, keeping the windows at
// their correct spacing as they accelerate past the lens.
function carriages(g, coach, u, edge, level, depth, limit) {
  const project = (z) => (edge * u) / Math.max(0.014, z);
  const length = 0.214;
  const top = (level - 0.445) / edge;
  const sill = (level + 0.345) / edge;
  const bottom = (level + 0.49) / edge;
  const far = project(depth + 8 * length);
  const near = Math.min(limit, project(depth));
  poly(g, "#0d142f", [far, top * far, near, top * near, near, bottom * near, far, bottom * far]);
  poly(g, "#364061", [far, sill * far, near, sill * near, near, (sill + 0.025) * near, far, (sill + 0.025) * far]);
  if (!ready(coach)) return;
  // Work relative to the centre line of the car. Shear one time only.
  g.save();
  const mid = (sill + top) / 2;
  g.transform(1, mid, 0, 1, 0, 0);
  for (let n = 0; n < 8; n++) {
    const z = depth + n * length;
    const a = project(z + length * 0.983);
    const b = Math.min(near, project(z));
    if (a >= b) continue;
    const source = (x) => (1 - ((u * edge) / x - z) / length) * coach.naturalWidth;
    const count = Math.ceil((b - a) / Math.max(2, limit / 720));
    const step = (b - a) / count;
    for (let i = 0; i < count; i++) {
      const x = a + step * i;
      const height = (x + 0.5 * step) * (sill - top);
      const sx = source(x);
      g.drawImage(coach, sx, 0, source(x + step) - sx, coach.naturalHeight, x, -height / 2, step + 0.62, height);
    }
  }
  g.restore();
  poly(g, "#37143740", [far, top * far, near, top * near, near, sill * near, far, sill * far]);
  // A moving reflection and the red guide light at floor level.
  for (let i = 0; i < 4; i++) {
    const x = project(fract(i * 0.25 + depth * 0.44) * 0.67);
    if (x > near || x < far) continue;
    poly(g, "#35fff450", [
      x * 1.07,
      top * x * 1.06,
      x * 1.16,
      top * x * 1.15,
      x * 0.93,
      sill * x * 0.92,
      x * 0.9,
      sill * x * 0.92,
    ]);
  }
  poly(g, PINK, [far, sill * far, near, sill * near, near, (sill + 0.008) * near, far, (sill + 0.008) * far]);
}

function train(g, { ncart: nose, coach }, w, h, t) {
  const pan = smooth(ramp(0.72, 1, t));
  const portrait = Math.min(1, w / h);
  const pivot = w * (mix(0.073, 0.24, portrait) - 1.22 * pan);
  const vanish = mix(0.374, 0.51, pan) * h;
  const size = Math.min(0.78 * h, 0.62 * w);
  const edge = 0.47 + pan * 1.5;
  const level = 0.184 - pan * 0.082;
  const depth = 0.912 - t;
  const unit = size * 0.219;
  const a = unit / Math.max(0.012, depth);
  g.save();
  g.translate(pivot, vanish);
  guideway(g, edge, level, h * 5, t);
  carriages(g, coach, unit, edge, level, depth, w * 1.28 - pivot);
  if (edge * a + pivot < 1.22 * w) {
    const x = edge * a;
    const y = (level - 0.5) * a;
    // Finish the front bevel where the profile meets the face.
    poly(g, "#693548", [
      x - a * 0.038,
      y + a * 0.08,
      x + a * 0.17,
      y + a * 0.019,
      x + a * 0.05,
      y + a * 0.2,
      x - a * 0.023,
      y + a * 0.2,
    ]);
    poly(g, BLACK, [x - a * 0.048, y + a * 0.079, x + a * 0.213, y, x + a * 0.213, y + a * 0.014]);
    g.drawImage(nose, x - 0.013 * a, y, a, a);
    const flareUp = smooth(ramp(0.31, 0.77, t));
    for (const side of [0.153, 0.818]) {
      const px = x + side * a;
      const py = y + a * 0.64;
      glow(g, px, py, a * 0.33, "#2fffee", 0.46 + 0.39 * flareUp);
      flare(g, px, py, a * (0.08 + 0.21 * flareUp), "#86ffff", 0.024);
      poly(g, "#e7ffffba", [
        px - a * 0.72,
        py - a * 0.094,
        px,
        py - a * 0.018,
        px + a * 0.043,
        py,
        px - a * 0.25,
        py - a * 0.018,
      ]);
    }
  }
  g.restore();
  if (t > 0.5) focus(g, pivot, vanish, w, h, t * 2, 0.56, "#84eeff", ramp(0.5, 0.85, t) * 1.45, 95);
}

// Two aircraft fly on a layer between the window and the distant towers.
export function skyline(g, img, w, h, t, x, y, zoom) {
  g.fillStyle = "#170e34";
  g.fillRect(-w, -h, 3 * w, 3 * h);
  if (ready(img)) {
    const box = place(g, img, 0, 0, w, h, x, y, zoom);
    glow(g, box.left + box.width * 0.56, box.top + box.height * 0.257, h * 0.085, "#ff324c", 0.12 + Math.cos(t * 9) * 0.08);
  }
  for (const n of [0, 1, 2]) {
    const a = n % 2 ? -1 : 1;
    const z = h * (1 + 0.41 * n);
    const p = (fract(0.518 + n * 0.27 + t * (0.6 + n * 0.082) * a) * 1.52 - 0.26) * w;
    const q = (0.13 + 0.221 * n) * h - p * 0.05;
    const c = n === 2 ? PINK : "#ff4732";
    poly(g, BLACK, [
      p - z * 0.034 * a,
      q - z * 0.004,
      p - z * 0.026 * a,
      q - z * 0.018,
      p,
      q - z * 0.007,
      p + z * 0.013 * a,
      q,
      p,
      q + z * 0.002,
      p - z * 0.032 * a,
      q + z * 0.004,
    ]);
    poly(g, c, [p, q, p - z * 0.064 * a, q - z * 0.003, p - z * 0.19 * a, q + z * 0.009, p - z * 0.052 * a, q + z * 0.002]);
    glow(g, p, q, z * 0.038, c, 0.75);
    flare(g, p, q, z * 0.018, c, -0.04);
  }
}

/** The name is a drawing of lines: made a picture once, before it is wanted (it
 *  is the dearest thing in the frame after the click), and not for every bar. */
export function drawnName(image, w, h) {
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(w * 1.4));
  canvas.height = Math.max(1, Math.round(h * 1.4));
  const g = canvas.getContext("2d");
  g.drawImage(image, 0, 0, canvas.width, canvas.height);
  g.getImageData(0, 0, 1, 1); // (now, and not when it is first shown)
  return canvas;
}

// The name off the title screen, as it was there, comes at the lens and goes to
// pieces: bars of it that slide apart, its three colours after them.
function burst({ g, mark, scale, bleed }, s) {
  const t = ramp(CUT.open, CUT.open + 0.34, s);
  if (!mark || t >= 1 || !ready(mark.image)) return;
  const w = mark.w * scale;
  const h = mark.h * scale;
  mark.drawn ??= drawnName(mark.image, w, h);
  const image = mark.drawn;
  const bars = 14;
  g.save();
  g.translate(mark.x * scale + w / 2, mark.y * scale - bleed + h / 2);
  g.rotate(-0.09 * t * t);
  for (let ghost = 2; ghost >= 0; ghost--) {
    const k = 1 + (1.5 + 0.55 * ghost) * t * t;
    g.globalAlpha = (1 - smooth(ramp(0.45, 1, t))) * (ghost ? 0.34 * ramp(0, 0.2, t) : 1);
    for (let i = 0; i < bars; i++) {
      const apart = (seed(i * 7 + Math.floor(s * 24) * 3) - 0.5) * w * 0.5 * t * (1 + ghost);
      g.drawImage(image, 0, (image.height * i) / bars, image.width, image.height / bars, (-w / 2) * k + apart, (-h / 2 + (h * i) / bars) * k, w * k, (h / bars) * k + 0.6);
    }
  }
  g.restore();
}

// A diagonal rip pulls the cover off the first panel. Keep the paper
// fibres fixed in space as the leading edge passes through the rain.
export function roof(film, s) {
  const { g, w, h, images } = film;
  rain(g, w, h, s, 0.45);
  focus(g, w * 0.62, h * 0.5, w, h, s, 0.5, WHITE, 1.5 * ramp(CUT.open + 0.05, RAIL - 0.2, s), 70);
  burst(film, s);
  if (s < RAIL - 0.38 || !ready(images.rails) || !ready(images.ncart)) return;
  const t = smooth(ramp(RAIL - 0.38, RAIL, s));
  const y = (1.85 * t - 0.72) * h;
  const edge = (x) => y + (1 - x) * h * 0.63;
  g.save();
  g.beginPath();
  g.moveTo(0, -h);
  g.lineTo(w, -h);
  for (let i = 80; i >= 0; i--) {
    const x = i / 80;
    g.lineTo(x * w, edge(x) + h * 0.014 * seed(i));
  }
  g.closePath();
  g.clip();
  rail(film, s);
  for (const [ink, thickness] of [
    [BLACK, 0.047],
    [WHITE, 0.026],
    [YELLOW, 0.014],
  ]) {
    const d = thickness * h;
    poly(g, ink, [0, edge(0) - d, w, edge(1) - d * 0.42, w, edge(1) + 0.02 * h, 0, edge(0) + 0.02 * h]);
  }
  g.restore();
  for (let i = 0; i < 42; i++) {
    const x = seed(i + 58);
    const l = 0.165 * seed(i + 12);
    const a = edge(x) + h * (0.072 * seed(i + 31) - 0.042);
    poly(g, i % 3 ? WHITE : MINT, [x * w, a, (x + l) * w, a - 0.63 * h * l, x * w, a + h * 0.007 * seed(i)]);
  }
}

export function rail({ g, w, h, images }, s) {
  // It is well on its way when the picture opens, is at the lens on the beat
  // it goes by, and what it stands on shakes with it.
  const t = s < CUT.pass ? mix(0.4, 0.8, ramp(RAIL, CUT.pass, s)) : mix(0.8, 1, ramp(CUT.pass, GLANCE, s));
  const weight = smooth(ramp(0.46, 0.82, t)) * (1 - 0.55 * ramp(0.86, 1, t));
  const beatOf = Math.floor(s * 24);
  const close = smooth(ramp(0.76, 0.994, t));
  const tilt = -0.065 + 0.14 * smooth(t) - 0.24 * close;
  g.save();
  g.translate(w * 0.5 + h * 0.013 * weight * (seed(beatOf) - 0.5) * 2, h * 0.5 + h * 0.021 * weight * (seed(beatOf + 71) - 0.5) * 2);
  g.rotate(tilt);
  g.scale(1 + 0.05 * weight, 1 + 0.05 * weight);
  g.translate(-w * 0.5, -h * 0.5);
  skyline(g, images.rails, w, h, t, 0.47 + 0.16 * t, 0.42, 1.31 - 0.17 * t + close * 0.4);
  train(g, images, w, h, t);
  g.restore();
  const whip = ramp(0.903, 1, t);
  if (whip > 0) {
    const x = (1.31 - 1.75 * whip) * w;
    poly(g, BLACK, [x, 0, w, 0, w, h, x + w * 0.16, h]);
    poly(g, MINT, [x, 0, x + 0.011 * w, 0, x + w * 0.16, h]);
  }
  soundMark(g, "rail", w * 0.073, h * 0.164, Math.min(h * 0.45, w * 0.43), -0.18, (t - 0.47) / 0.42, WHITE);
}
