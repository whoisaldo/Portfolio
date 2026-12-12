import { DROP, HANDOFF, IGNITION, KICK, TRAIL } from "../../lib/cues.js";
import { BLACK, MINT, WHITE, YELLOW, flare, fract, glow, mix, out, poly, ramp, ready, seed, smooth, spray } from "./ink.js";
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
  const tint = front ? (d < 0 ? "#9be6ff" : MINT) : "#ff235f";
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

function kickUp(film, s) {
  const { g, w, h, marks } = film;
  const t = s - KICK;
  if (!marks.tyre || t < -0.35 || t > 1.86) return;
  const [x, y] = point(film, marks.tyre);
  const u = Math.min(w, h) * 0.46;
  const force = out(ramp(-0.35, 0.16, t)) * (1 - smooth(ramp(1.05, 1.86, t)));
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
