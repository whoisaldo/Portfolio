import { SPRINT, EXTEND, TRAIL } from "../../lib/cues.js";
import { soundMark } from "./lettering.js";
import { BEATS, PACE, strideAt, TRAVEL } from "../../lib/intro-stride.js";
import {
  BLACK,
  MINT,
  PINK,
  WHITE,
  YELLOW,
  clamp,
  focus,
  fract,
  glow,
  mix,
  out,
  poly,
  put,
  ramp,
  ready,
  seed,
  smooth,
  spray,
} from "./ink.js";

// Film-space cel numbers move with the pavement. The camera tracks the
// hips, so the tangent of each planted shoe cancels the ground velocity.
function avenue(g, vista, w, h, u, floor, distance, time, freeze) {
  const track = distance * u;
  const rise = h * 0.14;
  g.fillStyle = "#130d2d";
  g.fillRect(-w, -h, 3 * w, 3 * h);
  if (ready(vista)) {
    const width = Math.max(w * 1.55, h * 2.85);
    const height = (width * vista.naturalHeight) / vista.naturalWidth;
    const k = clamp(time / (EXTEND - SPRINT + 0.83));
    g.drawImage(vista, -width * 0.13 - (width * 0.87 - w * 1.02) * k, (floor - height) * 0.68, width, height);
  }
  // The distant blocks fall into violet shadow. A pair of nearer
  // suspended guideways cross the background at different depths.
  const dusk = g.createLinearGradient(0, 0, 0, floor);
  dusk.addColorStop(0, "#0a0c2833");
  dusk.addColorStop(0.68, "#160b3433");
  dusk.addColorStop(1, "#241340d9");
  g.fillStyle = dusk;
  g.fillRect(-w, -h, 3 * w, 3 * h);
  for (let i = 0; i < 2; i++) {
    const y = floor - (0.62 - i * 0.21) * rise - (i ? 0 : h * 0.04);
    const step = u * (520 + i * 330);
    const x0 = -fract(distance / (i ? 2240 : 5010)) * step;
    g.fillStyle = i ? "#180c31" : "#21133b";
    g.fillRect(-w, y - 0.02 * h, 3 * w, 0.2 * h);
    g.fillStyle = i ? "#ad306b" : "#28b5e7";
    g.fillRect(-w, y - h * 0.023, 3 * w, h * 0.003);
    for (let x = x0 - step; x < w + step; x += step) {
      g.fillStyle = BLACK;
      g.fillRect(x, y - h * 0.063, step * 0.056, h * 0.14);
      g.fillStyle = i ? PINK : "#56daff";
      g.fillRect(x, y - h * 0.06, step * (0.22 + i * 0.12), h * 0.009);
      g.fillRect(x + step * 0.86, y + h * 0.035, step * 0.1, 2 * u);
    }
  }

  // The lit lip of the roof and the wet surface underneath.
  const edge = floor - 64 * u;
  g.fillStyle = BLACK;
  g.fillRect(-w, edge, 3 * w, 2 * h);
  g.fillStyle = "#408eba";
  g.fillRect(-w, edge, 3 * w, 3.5 * u);
  g.fillStyle = "#24305a";
  g.fillRect(-w, edge + 7 * u, 3 * w, 4 * u);
  const asphalt = g.createLinearGradient(0, floor - 28 * u, 0, h);
  asphalt.addColorStop(0, "#213a67");
  asphalt.addColorStop(0.4, "#0b122c");
  asphalt.addColorStop(1, "#140b29");
  g.fillStyle = asphalt;
  g.fillRect(-w, floor - 28 * u, 3 * w, 1.2 * h);
  for (let i = 0; i < 105; i++) {
    const z = seed(i) ** 1.44;
    const y = floor - 27 * u + z * (h - floor + 64 * u);
    const n = 0.26 * w * (0.13 + seed(i + 611));
    const x = fract(seed(i + 241) - (track * (0.96 + z * 0.4)) / (w + 2 * n)) * (w + 2 * n) - n;
    const thin = u * (0.6 + 6 * seed(i + 9) ** 6);
    g.fillStyle = ["#3a80ae", "#23426e", "#8646a4", BLACK, "#f3299580", "#1dd5d887"][i % 6];
    g.fillRect(x, y, n, thin);
  }
  // Thin windows of colour smear at the edge of the shutter.
  g.globalAlpha = 0.65 + freeze * 0.35;
  for (let i = 0; i < 85; i++) {
    const z = seed(i + 901);
    const len = h * (0.1 + seed(i) * (0.15 + z * 0.48));
    const x = fract(seed(i + 73) - ((0.12 + z * 0.85) * track) / (w + len)) * (w + len) - len;
    const y = (0.5 + (seed(i + 33) - 0.5) * 1.34) * h;
    const d = u * (0.4 + 3.2 * z ** 3);
    poly(g, [WHITE, PINK, "#42eeff", "#e0a0ff", BLACK][i % 5], [x, y, x + len, y - d, x + len * 0.78, y]);
  }
  g.globalAlpha = 1;
}

function wake(g, w, h, t, u, frame, x, y) {
  // Travelling ink fragments alternate with the compression of each foot.
  const lift = frame % BEATS;
  for (let i = 0; i <= 1; i++) {
    spray(g, x + (135 - (lift + i * BEATS) * TRAVEL) * u, y, u * 680, (lift + i * BEATS) / 7.2, 33, -1);
  }
  const p = strideAt(frame);
  const ex = x + u * (p.shoulder.x + 166);
  const ey = y + u * (p.shoulder.y - 21);
  g.save();
  g.globalCompositeOperation = "lighter";
  for (let i = 0; i < 4; i++) {
    const r = h * seed(i + 20) * 0.06;
    const tail = ex - w * (0.4 + seed(i + 50) * 0.64);
    poly(g, i < 2 ? MINT : "#00a9ab", [
      ex,
      ey,
      ex - u * 116,
      ey - u * 12,
      tail,
      ey - r * 2,
      ex - u * 138,
      ey - u * 8 + Math.sin(28 * t + i) * 6 * u,
    ]);
  }
  glow(g, ex, ey, u * 36, MINT, 0.8);
  g.restore();
}

export function sprint({ g, w, h, images, cycle, expose }, s) {
  const t = s - SPRINT;
  const open = out(ramp(0, 0.53, t));
  const end = smooth(ramp(1.8, 2.41, t));
  const widen = smooth(ramp(0.58, 1.55, t));
  const frame = t * PACE;
  const key = Math.floor(frame);
  const scale = Math.min(0.00122 * h, w / 1080);
  const u = scale * (1 + 0.68 * (1 - open) - 0.2 * widen + 0.09 * end);
  const x = Math.min(w * 0.968 - 430 * u, w * (0.49 + 0.19 * widen + 0.06 * end) - 225 * u * (1 - open));
  const floor = h * 0.47 + 355 * u + 0.05 * h * (1 - open);
  const distance = frame * TRAVEL;
  const reveal = smooth(ramp(0.2, 1.2, t));
  const roll = -0.042 + 0.063 * widen - 0.138 * end;
  g.save();
  g.translate(w / 2, h / 2);
  g.rotate(roll);
  g.translate(-w / 2, -h / 2);
  avenue(g, images.vista, w, h, u, floor, distance, t, reveal);
  const cell = cycle.at(key);
  g.save();
  g.translate(x, floor);
  g.scale(u, u);
  // The puddle catches just the tips of the bright sneakers.
  g.save();
  g.scale(1, -0.55);
  g.globalAlpha = 0.27;
  cycle.paint(g, cell);
  g.restore();
  g.fillStyle = "#00061ba6";
  g.beginPath();
  g.ellipse(-8, 4, 345, 14, 0, 0, Math.PI * 2);
  g.fill();

  for (let i = TRAIL.length - 1; i >= 0; i--) {
    const offset = (i + 1) * (0.19 + 0.76 * reveal);
    const k = ramp(offset * 0.08, offset * 0.08 + 0.26, t);
    if (!k) continue;
    const gap = offset * Math.min(TRAVEL * 1.45, (w / u) * 0.125);
    const older = cycle.at(key - i - 1);
    g.save();
    g.globalAlpha = k * (0.85 - i * 0.067);
    g.translate(-gap, 4 * i);
    cycle.paint(g, expose(older, i));
    g.restore();
  }
  cycle.paint(g, cell);
  g.restore();
  wake(g, w, h, t, u, frame, x, floor);

  // A near gantry wipes in front of the lens, once. A second, smaller
  // piece catches the transition into the held extension at the end.
  for (const passing of [0.71, 1.97]) {
    const f = (t - passing) / 0.19;
    if (f < 0 || f > 1) continue;
    const b = w * (1.25 - 1.62 * f);
    poly(g, BLACK, [b, -h, b + w * 0.15, -h, b - w * 0.16, 2 * h, b - w * 0.26, 2 * h]);
    poly(g, PINK, [b, -h, b + 0.007 * w, -h, b - w * 0.25, 2 * h, b - w * 0.26, 2 * h]);
  }
  g.restore();
  if (h > w * 1.4) soundMark(g, "speed", w * 0.18, h * 0.17, w * 0.6, -0.18, (t - 0.39) / 0.92);
  if (open < 1) focus(g, x, h * 0.5, w, h, t, 0.43, MINT, 1.9 * (1 - open));
}

export function extension(film, s) {
  const { g, w, h, images, expose } = film;
  const t = s - EXTEND;
  const hit = out(ramp(0, 0.14, t));
  const turn = smooth(ramp(0.14, 0.73, t));
  const go = ramp(0.7, 0.9, t) ** 2;
  const bright = ramp(0, 0.13, t);
  const tall = smooth(ramp(1.23, 0.58, w / h));
  const size = Math.min(w * (0.83 + 0.32 * tall), h * 1.48) * (0.88 + 0.12 * hit + 0.11 * turn);
  const angle = mix(-0.11, -0.21, turn) - 0.36 * tall;
  const x = w * (0.86 + 0.025 * turn + 1.15 * go) - size * (0.405 * Math.cos(angle) + 0.122 * Math.sin(angle));
  const y = h * (0.53 - 0.03 * turn);
  g.fillStyle = bright < 1 ? BLACK : YELLOW;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  const full = Math.max(w, h) * 1.65;
  poly(g, "#05091b", [-full, -h * 0.46, full, -h * 0.13, full, h * 0.2, -full, h * 0.32]);
  for (let i = 0; i < 82; i++) {
    const py = (seed(i) - 0.5) * h * 1.6;
    const px = (fract(seed(i + 84) - t * 1.44) - 0.5) * 2.4 * full;
    const len = 0.04 + 0.68 * seed(12 + i);
    poly(g, [WHITE, MINT, BLACK, YELLOW][i % 4], [
      px,
      py,
      px + len * full,
      py,
      px + full * 0.13,
      py + seed(i + 3) ** 4 * h * 0.036,
    ]);
  }
  if (ready(images.stride)) {
    for (let i = TRAIL.length - 1; i >= 0; i--) {
      g.globalAlpha = 0.98 - i * 0.04;
      const offset = (i + 1) * (0.017 + 0.093 * hit + 0.06 * turn) * size;
      g.drawImage(
        expose(images.stride, i),
        -size / 2 - offset - go * i * w * 0.15,
        -size / 4 - offset * 0.14,
        size,
        size / 2
      );
    }
    g.globalAlpha = 1;
    put(g, film.cel("stride", {
      move: [0.07 - 0.14 * turn, 0.02, 0.1 + 0.3 * turn + 0.6 * go],
      still: 0.52,
      centre: [0.905, 0.256],
      room: 0.12,
      lamp: { at: [1.15, 0.05, 0.9], ink: "#fff6b8", power: 0.8, step: 0.45 },
      shade: { ink: "#7f74c8", power: 0.32 },
    }), -size / 2, -size / 4, size, size / 2);
    const eye = size * 0.405,
      line = -size * 0.122;
    poly(g, "#92ff97", [
      eye,
      line,
      -size * 0.15,
      line - 0.02 * size,
      -size,
      line - 0.09 * size,
      eye - size * 0.02,
      line - 0.006 * size,
    ]);
    glow(g, eye, line, size * 0.03, MINT, 0.82);
  }
  g.restore();
  focus(g, w * 0.59, h * 0.5, w, h, t, 0.55, BLACK, 1.7, 105);
  soundMark(
    g,
    "speed",
    w * (0.09 + tall * 0.18),
    h * (0.17 - tall * 0.06),
    Math.min(w * 0.55, h * 0.5),
    -0.16,
    t / 0.77,
    BLACK
  );
}
