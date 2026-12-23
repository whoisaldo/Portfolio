import { DIVE, SHARD, TOSS } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  TAU,
  WHITE,
  YELLOW,
  disc,
  flare,
  focus,
  fract,
  glow,
  mix,
  out,
  poly,
  put,
  ramp,
  seed,
  smooth,
} from "./ink.js";
import { cabin } from "./passengers.js";
import { flecks, rake, screen } from "./print.js";
import { soundMark } from "./lettering.js";

const outline = [
  -46, -92, -38, -103, 20, -103, 20, -98, 41, -98, 47, -87, 47, -18, 40, -12, 40, 38, 47, 46, 47, 83, 36, 92, 36, 108, -35,
  108, -35, 94, -46, 85, -46, 43, -40, 39, -40, 16, -46, 10,
];

// A moon cut into the red shard catches the light, then opens into sky
// when the two hands meet. The same arc sits between them in the close-up.
function crescent(g) {
  g.save();
  g.rotate(-0.51);
  g.fillStyle = WHITE;
  g.beginPath();
  g.arc(0, 0, 22, 0.11, 1.47 * Math.PI);
  g.bezierCurveTo(-12, 2, 3, 14, 22, 2);
  g.fill();
  flare(g, 9, -9, 6, MINT);
  g.restore();
}

function circuitry(g, light) {
  poly(g, "#be1130", outline);
  g.lineWidth = 2;
  g.strokeStyle = "#ff6e79";
  g.stroke();
  poly(g, "#fa1b2e", [-42, -89, -36, -99, 15, -99, 16, -91, 38, -91, 38, -37, -42, 26]);
  poly(g, "#66102c", [44, 46, 44, 81, 28, 89, -36, 89, -39, 83, 1, 39]);
  poly(
    g,
    "#290d23",
    [-40, -79, 33, -79, 40, -72, 40, -30, 31, -21, 31, 18, 10, 39, -40, 39, -40, 32, -34, 29, -34, -6, -40, -12]
  );
  poly(g, BLACK, [-31, -51, 28, -51, 32, -44, 32, -32, 24, -26, 24, 16, 14, 27, -30, 27]);
  g.strokeStyle = "#cf8755";
  g.lineWidth = 1;
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 12;
    g.beginPath();
    g.moveTo(x, -36);
    g.lineTo(x, -48 - i * 3);
    g.lineTo(x + 8, -56 - i * 3);
    g.lineTo(x + 8, -74);
    g.stroke();
    g.beginPath();
    g.moveTo(x, 16);
    g.lineTo(x, 46 + i * 4);
    g.lineTo(x - 8, 54 + i * 4);
    g.lineTo(x - 8, 78);
    g.stroke();
  }
  for (let i = 0; i < 8; i++) {
    const x = i * 8 - 31;
    g.fillStyle = i === 1 ? BLACK : "#ffae50";
    g.fillRect(x, 85, 6, 23);
    g.fillStyle = "#fff984";
    g.fillRect(x, 98, 6, 5);
  }
  for (const i of [-1, 1]) {
    disc(g, i * 31, -88, 3.8, BLACK);
    disc(g, i * 31, -88, 1.6, "#d7656d");
    disc(g, i * 34, 74, 3.4, BLACK);
    disc(g, i * 34, 74, 1.3, "#d7656d");
  }
  poly(g, "#3f0c29", [-32, -21, -12, -39, 29, -39, 29, 17, 15, 31, -31, 31]);
  disc(g, 0, -4, 29, BLACK);
  g.translate(0, -4);
  crescent(g);
  g.translate(0, 4);
  g.fillStyle = light > 0.5 ? MINT : PINK;
  g.fillRect(24, -76, 5, 21);
  g.fillStyle = WHITE;
  g.fillRect(12, 53, 7, 14);
  g.fillRect(22, 53, 2, 14);
  poly(g, "#fff5e83b", [-41, 59, -41, 72, 38, 11, 38, -8]);
  poly(g, "#ffffff6b", [-41, -60, 2, -94, 12, -94, -41, -49]);
}

// The frame of the two faces comes from a real 3-axis rotation of the
// shard. Its thickness is still visible as the contact edge turns to us.
export function chip(g, x, y, height, yaw, pitch, roll, power = 0) {
  const cy = Math.cos(yaw),
    sy = Math.sin(yaw);
  const ax = Math.cos(pitch),
    bx = Math.sin(pitch);
  const scale = height / 212;
  const front = cy * ax > 0 ? 1 : -1;
  const dx = sy * 13 * front;
  const dy = -cy * bx * 13 * front;
  g.save();
  g.translate(x, y);
  g.rotate(roll);
  g.scale(scale, scale);
  g.translate(-dx / 2, -dy / 2);
  g.save();
  g.transform(cy, sy * bx, 0, ax, 0, 0);
  poly(g, BLACK, outline);
  g.restore();
  for (let i = 0; i < outline.length; i += 2) {
    const j = (i + 2) % outline.length;
    const x1 = outline[i] * cy,
      y1 = outline[i + 1] * ax + outline[i] * sy * bx;
    const x2 = outline[j] * cy,
      y2 = outline[j + 1] * ax + outline[j] * sy * bx;
    const c = i >= 18 && i <= 28 ? "#f9ab59" : i % 4 ? "#8f1030" : "#3b0e2a";
    poly(g, c, [x1, y1, x2, y2, x2 + dx, y2 + dy, x1 + dx, y1 + dy]);
  }
  g.translate(dx, dy);
  if (Math.abs(cy * ax) > 0.006) {
    g.save();
    g.transform(cy, sy * bx, 0, ax, 0, 0);
    circuitry(g, power);
    g.restore();
  }
  glow(g, 0, 0, 77, MINT, power * 0.84);
  glow(g, dx - 32 * cy, -88 * ax, 72, "#ff1543", 0.54);
  flare(g, dx - 33 * cy, -91 * ax, 12 + 19 * power, YELLOW, 0.18 - roll);
  g.restore();
}

// Particles spool around a common axle. A sliver of glass at the edge
// takes the same path the chip did a few drawings earlier.
function slipstream(g, w, h, x, y, t, travel) {
  g.save();
  g.translate(x, y);
  g.rotate(t * 0.74);
  const span = Math.max(w, h);
  for (let i = 0; i < 94; i++) {
    const z = fract(seed(i + 10) + t * (0.2 + 0.56 * seed(i + 113)));
    const r = (0.075 + z * z * 0.6) * span;
    const theta = TAU * seed(i + 52);
    const a = Math.cos(theta),
      b = Math.sin(theta);
    const step = (0.34 + r / span) * travel;
    const n = z * h * (0.009 + 0.09 * seed(i + 414) ** 6);
    const u = n * (0.3 + step);
    const v = n * 0.18;
    const px = a * r,
      py = b * r;
    const c = [MINT, "#ff1631", WHITE, "#ff719c", BLACK][i % 5];
    poly(g, c, [px - a * u, py - b * u, px - b * v, py + a * v, px + a * v, py + b * v, px + b * v, py - a * v]);
  }
  g.restore();
}

export function shatter({ g, w, h }, s) {
  const t = ramp(SHARD, DIVE, s);
  const hit = out(ramp(0, 0.22, t));
  const pull = ramp(0.76, 1, t) ** 2;
  const size = Math.min(h * 0.67, w * 0.68);
  const x = w * (0.415 + 0.085 * hit) + 0.04 * size * Math.sin(TAU * t);
  const y = h * 0.5 + size * (-0.31 * (1 - hit) - 0.025 * Math.sin(t * 5));
  g.fillStyle = "#100921";
  g.fillRect(0, 0, w, h);
  const c = "#fd123f";
  const r = 0.35 + t * 0.66;
  g.save();
  g.translate(x, y);
  g.rotate(-0.23 - 0.16 * t);
  g.scale(r, r);
  poly(g, c, [-2 * w, 0, 2 * w, -h * 0.6, 2 * w, h * 0.02, -2 * w, h * 0.65]);
  rake(g, -1.23 * w, h * 0.173, w * 2.6, h * 0.37, -0.21, c);
  screen(g, -1.3 * w, -h, 3 * w, 2 * h, 0.39, w / 84);
  g.restore();
  slipstream(g, w, h, x, y, t, 0.6 + pull);
  for (let i = 0; i < 3; i++) {
    const turn = TAU * (i * 0.31 + t);
    g.beginPath();
    g.ellipse(x, y, size * (0.85 + i * 0.23), size * (0.19 + 0.029 * i), -0.43 + t * 0.24, turn, turn + 4.2);
    g.lineWidth = h * (0.002 + i * 0.002);
    g.strokeStyle = i ? WHITE : MINT;
    g.stroke();
  }
  const run = out(ramp(0, 0.85, t));
  chip(g, x, y, size * (0.67 + 0.17 * hit + 0.12 * t + 7.8 * pull), 0.21 + TAU * run, -0.52 + 0.68 * t, 0.98 - 1.26 * run, t);
  const charge = ramp(0.59, 1, t) ** 2;
  focus(g, x, y, w, h, t, 0.5, BLACK, 1.5 + charge, 89);
  glow(g, x, y, 0.55 * h, MINT, charge);
  flare(g, x, y, charge * size * 1.08, MINT, -0.12);
  flecks(g, x, y, size * 0.8, pull, 39, MINT);
}

// The arc is relative to the wrist until release. Once it leaves Lucy's
// palm the chip carries its own velocity while the wrist follows through.
export function toss(film, s) {
  const { g, w, h, images } = film;
  const t = ramp(TOSS, SHARD, s);
  const rise = out(ramp(0, 0.24, t));
  const throwUp = smooth(ramp(0.285, 0.49, t));
  const air = ramp(0.43, 1, t);
  const size = Math.max(w / 1290, h / 843);
  const pivot = w * 0.49 + size * 386;
  const y = h * (0.718 + 0.39 * (1 - rise) - 0.094 * throwUp + 0.64 * air * air);
  const angle = -0.1 + 0.34 * throwUp - 0.28 * air;
  cabin(film, s, 0.37, 1.42 + 0.2 * t);
  g.fillStyle = "#0a092289";
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(pivot, y);
  g.rotate(angle);
  g.scale(size, size);
  g.translate(-820, -967);
  // (Red on the palm for as long as the chip is over it.)
  const palm = film.cel("hands", {
    cell: [0, 710, 1254, 530],
    move: [0.03 - 0.06 * t, 0.02 * throwUp, 0.06 * t],
    still: 0.6,
    lamp: { at: [0.36, 0.33 - 1.5 * air, 0.62], ink: "#ff3a50", power: 1 - 0.6 * air, step: 0.3, reach: 0.5 + 0.4 * air },
    shade: { ink: "#6a5cb8", power: 0.42 },
  });
  if (palm.canvas) put(g, palm, 0, 710, 1254, 530);
  else g.drawImage(images.hands, 0, 710, 1254, 530, 0, 710, 1254, 530);
  glow(g, 453, 934, 169, "#fe183b", 1 - air);
  g.restore();
  const center = w * 0.49 - 0.075 * w * air;
  const level = y - size * (90 + 386 * Math.sin(angle));
  const cy = mix(level, h * (0.422 - 0.67 * air + 0.536 * air * air), out(ramp(0, 0.29, air)));
  const length = Math.min(h * 0.29, 0.235 * w) * (1 + 0.69 * air);
  const tilt = -1.22 + angle + air * 2.28;
  chip(g, center, cy, length, 0.07 + TAU * air, -0.4, tilt, 0.47 * throwUp);
  if (air > 0) {
    const u = 1 - ramp(0.42, 1, air);
    const d = length * 0.78;
    const span = u * length * 1.9;
    poly(g, WHITE, [center - d, cy, center - d * 0.53, cy + span, center - d + u * d * 0.13, cy + span * 0.36]);
    poly(g, PINK, [center + d, cy, center + d * 1.27, cy + span * 2, center + d * 0.98, cy + span * 0.49]);
    flecks(g, center, cy, h * 0.41, air, 39);
  }
  focus(g, w * 0.5, h * 0.57, w, h, t, 0.49, BLACK, 0.64 + throwUp);
  soundMark(g, "click", 0.085 * w, 0.245 * h, Math.min(w * 0.32, h * 0.49), -0.14, (t - 0.32) / 0.69);
}
