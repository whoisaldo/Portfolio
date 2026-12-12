import { DROP, HANDOFF, IGNITION, KICK, TRAIL } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  TAU,
  WHITE,
  YELLOW,
  flare,
  fract,
  glow,
  mix,
  out,
  poly,
  ramp,
  ready,
  seed,
  smooth,
  spray,
} from "./ink.js";
import { flecks, rake } from "./print.js";

// The 3D road fills the screen. The ink only fills the space between
// the bars. Convert projected coordinates after the camera has rolled.
function point({ w, h, bleed }, p) {
  return [((1 + p.x) * w) / 2, h / 2 - p.y * (h / 2 + bleed)];
}

function lamps(film, s) {
  const { g, h, w, marks } = film;
  const { eye, lights } = marks;
  const d = s - DROP;
  const front = eye.z > 0;
  const face = Math.abs(eye.z) / Math.hypot(eye.x, eye.z);
  const tint = front ? (d < 0.53 ? "#b6f5ff" : MINT) : "#ff235f";
  const unit = Math.min(h, w);
  const pulse = front
    ? d < 0
      ? smooth(ramp(IGNITION + 1.83, IGNITION + 2.94, s))
      : 1 - ramp(0.41, 0.83, d)
    : d < 0
      ? Math.sin(Math.PI * ramp(0, 0.83, s - IGNITION))
      : smooth(ramp(1.16, 1.73, d)) * (1 - smooth(ramp(2.21, 3.34, d)));
  if (pulse <= 0.001 || face < 0.091) return;
  const power = pulse * smooth(ramp(0.091, 0.37, face));
  const size = unit * (d < 0 ? 0.112 : 0.136) * power;
  for (let i = 0; i < 2; i++) {
    const p = lights[i + (front ? 0 : 2)];
    if (p.z < 0 || p.z > 1 || Math.abs(p.x) > 1.1) continue;
    if (face < 0.68 && eye.x > 0 !== (i === 0)) continue;
    const [x, y] = point(film, p);
    const red = d >= 0 && !front;
    if (front && d >= 0 && d < 0.74) {
      // A bright nib pulled out of the illustrated LED across the grille.
      const stroke = (1 - smooth(ramp(0.35, 0.74, d))) * unit;
      const len = Math.min(w * 0.6, stroke * 0.83);
      const tip = y + (i ? -0.07 : 0.092) * len;
      poly(g, "#40ffdf", [x, y - stroke * 0.015, x - len, tip, x + stroke * 0.07, y + stroke * 0.005]);
      poly(g, WHITE, [x + stroke * 0.06, y - stroke * 0.011, x - len, tip, x + stroke * 0.024, y + stroke * 0.01]);
    }
    const angle = red ? -0.052 : -0.019 + 0.036 * Math.sin(1.8 * s);
    const k = smooth(ramp(0, 0.42, Math.abs(face)));
    glow(g, x, y, size * 1.94, tint, 0.46 * k);
    flare(g, x, y, size * 0.95, tint, angle);
    if (d < 0) continue;
    // The broken tail catches the drift, then dies away at the curb.
    const len = size * (red ? 4.6 : 2.9);
    const tip = x + len;
    poly(g, tint, [
      x,
      y - 2,
      x + 0.12 * len,
      y - size * 0.054,
      tip,
      y - len * 0.105,
      x + len * 0.36,
      y - size * 0.05,
      x + len * 0.39,
      y - size * 0.073,
      x,
      y + 2,
    ]);
  }
}

// Catch a few moving spokes and a broken rim on the near edge. The
// elliptical projection comes from the S4's actual steering knuckles.
function rim(film, wheel, d, strength) {
  const { g } = film;
  const [x, y] = point(film, wheel.hub);
  const [a, b] = point(film, wheel.back);
  const [c, e] = point(film, wheel.top);
  const width = Math.hypot(a - x, b - y);
  if (width < 1.5 || y - e < 2) return;
  g.save();
  g.globalAlpha *= strength;
  g.transform(a - x, b - y, c - x, e - y, x, y);
  for (const [angle, span, color, weight] of [
    [0.72, 1.74, "#a7ebff", 0.038],
    [3.41, 0.92, PINK, 0.053],
    [5.47, 0.82, MINT, 0.04],
  ]) {
    g.beginPath();
    g.arc(0, 0, 1, angle, angle + span);
    g.strokeStyle = color;
    g.lineWidth = weight;
    g.stroke();
  }
  g.rotate(-43 * d);
  for (let i = 0; i < 10; i++) {
    g.rotate(TAU / 10);
    poly(g, i % 3 ? "#7898b5" : "#c6fbff", [0.17, 0.03, 0.9, -0.15, 0.94, -0.12, 0.7, -0.053]);
  }
  g.restore();
}

// Carry the printed puddles and broken turquoise bow wave through the
// first twelve frames of the physical slide. Let the actual road take
// over under the brake lights, with no full-screen flash or crossfade.
export function tyreSpray({ g, w, h }, d, x, y) {
  const u = Math.min(w, h);
  const wash = 1 - smooth(ramp(0.33, 0.69, d));
  if (wash > 0) {
    g.save();
    g.globalAlpha = wash;
    const pan = d * 3.1;
    for (let i = 0; i < 84; i++) {
      const depth = seed(i + 217);
      const a = w * (fract(seed(i + 51) + pan * (0.16 + 0.38 * depth)) * 1.46 - 0.23);
      const b = y + h * 0.032 + depth * (h - y) - (a - x) * 0.15;
      const len = u * (0.028 + 0.47 * seed(i) ** 3);
      const r = u * (0.001 + 0.017 * seed(i + 802) ** 4);
      const ink = ["#ff148ebd", "#ff0182", "#fd31887a", "#43ffc5bd", "#8aeaff", "#f6fcff"][i % 6];
      poly(g, ink, [a - len, b + len * 0.29, a, b - r, a + len * 0.4, b - len * 0.104, a - len * 0.23, b + r + len * 0.07]);
    }
    glow(g, x - u * 0.41, y + u * 0.17, u * 0.26, "#ff016e", 0.46);
    glow(g, x, y, u * 0.28, MINT, 0.49);
    for (let i = 0; i < 4; i++) {
      spray(g, x, y, u * 0.87, fract(3.34 * d + 0.25 * i), 58, 1);
    }
    for (let i = 0; i < 38; i++) {
      const a = x + seed(i) ** 2 * u * 0.47;
      const b = y - (a - x) * 0.21 - u * seed(i + 551) ** 3 * 0.062;
      const l = u * (0.012 + 0.18 * seed(i + Math.floor(d * 24) * 174));
      const r = u * (0.003 + seed(i + 47) ** 3 * 0.041);
      poly(g, i % 5 ? MINT : WHITE, [
        a - l * 0.39,
        b + r,
        a + l * 0.24,
        b - r,
        a + l,
        b - l * 0.39,
        a + l * 0.32,
        b,
        a,
        b + r,
      ]);
    }
    g.restore();
  }
  return wash;
}

function wetInk(film, d) {
  const { marks } = film;
  if (!marks.front || !marks.rear || d < 0.27 || d > 2.05) return;
  const wash = tyreSpray(film, d, ...point(film, marks.front.contact));
  const exposure = (0.59 + 0.4 * wash) * (1 - smooth(ramp(1.32, 2.05, d)));
  rim(film, marks.front, d, exposure);
  rim(film, marks.rear, d * 1.9, exposure);
}

function wake(film, d) {
  const { g, w, h, marks } = film;
  if (!marks.wake) return;
  const force = smooth(ramp(0.38, 0.85, d)) * (1 - smooth(ramp(1.83, 2.55, d)));
  const sheet = Math.floor(d * 22);
  const unit = Math.min(w, h) * force;
  const points = marks.wake.map((p) => point(film, p));
  g.save();
  g.globalAlpha = force;
  const colors = [MINT, WHITE, "#55d0ff", PINK];
  for (let strand = 0; strand < 4; strand++) {
    g.beginPath();
    for (const side of [1, -1]) {
      for (let i = 0; i < points.length; i++) {
        const j = side > 0 ? i : points.length - 1 - i;
        const [x, y] = points[j];
        const t = j / (points.length - 1);
        const fleck = seed(j * 7 + sheet * 101 + strand * 901);
        const gap = (strand - 0.84) * Math.sin(t * 2.63) * 0.021;
        const width = (strand === 0 ? 0.012 : 0.005) * (1 - t) * (0.21 + fleck);
        g.lineTo(x, y + unit * (gap + width * side + (fleck - 0.5) * 0.007));
      }
    }
    g.closePath();
    g.fillStyle = colors[strand];
    g.fill();
  }
  for (let i = 1; i < points.length - 1; i++) {
    const [x, y] = points[i];
    const k = seed(i + sheet * 19);
    const height = unit * k ** 2 * 0.075;
    const reach = unit * seed(i * 71 + sheet) * 0.13;
    poly(g, i % 3 ? MINT : WHITE, [
      x,
      y,
      x + reach * 0.69,
      y - height * 0.87,
      x + reach * 0.6,
      y - height * 0.59,
      x + reach,
      y - height,
      x + reach * 0.47,
      y - height * 0.26,
    ]);
  }
  g.restore();
}

function kickUp(film, s) {
  const { g, w, h, marks } = film;
  const t = s - KICK;
  if (!marks.tyre || t < -0.49 || t > 1.86) return;
  const [x, y] = point(film, marks.tyre);
  const u = Math.min(w, h) * 0.46;
  const force = out(ramp(-0.51, -0.21, t)) * (1 - smooth(ramp(1.05, 1.86, t)));
  if (x < -u || x > w || y > h * 1.07 || y < 0) return;
  const frame = Math.floor(s * 18);
  g.save();
  g.globalAlpha = force;
  for (let i = 0; i < 4; i++) spray(g, x, y, u * (0.73 + 0.21 * i), fract(2.86 * t + i * 0.25), 41, 1);
  for (let i = 0; i < 25; i++) {
    const n = seed(frame * 23 + i);
    const rise = seed(i + frame * 59) ** 3 * 0.16;
    const a = x + u * seed(i + 72) * 0.21;
    const b = y + u * (n - 0.5) * 0.045;
    const dx = u * (0.052 + 0.62 * n ** 2);
    const c = i % 3 === 0 ? WHITE : TRAIL[i % 4];
    const dy = rise * u;
    const d = u * (0.003 + seed(i) ** 2 * 0.016);
    const direction = frame % 2 && i % 3 ? 1 : -1;
    poly(g, c, [
      a,
      b,
      a + dx * 0.48,
      b - dy * 0.42,
      a + dx * 0.43,
      b - dy * 0.27 + d * direction,
      a + dx,
      b - dy,
      a + dx * 0.57,
      b - dy * 0.41 + u * 0.011,
      a + dx * 0.62,
      b - dy * 0.48 + d,
      a + dx * 0.16,
      b + d,
    ]);
  }
  glow(g, x, y, u * 0.49, MINT, 0.51);
  g.restore();
}

export function liveInk(film, s) {
  if (!film.marks || s < IGNITION || s > HANDOFF) return;
  if (s >= DROP) {
    wake(film, s - DROP);
    wetInk(film, s - DROP);
  }
  lamps(film, s);
  kickUp(film, s);
}

// The title on the cover gets the last word, above the path of the car.
// Only its ink is drawn here. The live street continues behind the paper.
export function imprint({ g, w, h, images }, s) {
  const t = ramp(HANDOFF - 1.38, HANDOFF + 0.06, s);
  if (!ready(images.lettering) || t <= 0 || t >= 1) return;
  const punch = out(ramp(0, 0.23, t));
  const release = smooth(ramp(0.77, 1, t));
  const size = Math.min(w * 0.78, h * 0.94) * (1.31 - punch * 0.36 + 0.044 * t);
  const y = h * mix(0.25, 0.29, 1 - ramp(0.65, 1.36, w / h));
  g.save();
  g.translate(w * 0.5, y);
  g.rotate(-0.039 + 0.023 * t);
  g.scale(size, size);
  const start = -0.67 + 1.36 * release;
  const end = -0.67 + 1.37 * punch;
  g.beginPath();
  g.moveTo(start, -0.4);
  g.lineTo(end + 0.12, -0.4);
  for (let i = 0; i <= 29; i++) {
    const y = i / 29 - 0.5;
    g.lineTo(end - 0.39 * y + 0.106 * seed(i), y);
  }
  g.lineTo(start - 0.18, 0.4);
  for (let i = 29; i >= 0; i--) {
    const y = i / 29 - 0.5;
    g.lineTo(start - 0.39 * y - 0.116 * seed(i + 28), y);
  }
  g.closePath();
  g.clip();
  flecks(g, 0, 0, 0.59, 0.27 * t, 48, YELLOW);
  rake(g, -0.48, 0.1, 1, 0.275, -0.17, BLACK);
  g.drawImage(images.lettering, -0.5, -0.194, 1, 0.388);
  g.restore();
  const k = Math.sin(Math.PI * ramp(0.18, 0.76, t));
  flare(g, w * 0.5 + size * (t - 0.4), y - size * 0.139, size * 0.058 * k ** 3, WHITE, -0.21);
}
