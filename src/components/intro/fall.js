import { DIVE, PURSUIT, REACH, TRAIL } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  TAU,
  WHITE,
  YELLOW,
  flare,
  focus,
  fract,
  glow,
  out,
  poly,
  put,
  ramp,
  ready,
  seed,
  smooth,
} from "./ink.js";
import { chip } from "./shard.js";
import { flecks, rake, screen } from "./print.js";

// Bounds, point of balance, eye and leading fingertip on the original
// animation drawings. The outstretched arms cross the registration line,
// so the two lower drawings have a shared, angled cut between them.
const drawings = {
  dive: [
    [175, 67, 501, 558, 326, 294, 285, 215, 202, 283],
    [633, 12, 1232, 610, 873, 300, 820, 129, 665, 435],
    [0, 633, 601, 1243, 273, 871, 224, 698, 9, 732],
    [484, 712, 1254, 1186, 889, 917, 752, 812, 516, 821],
  ],
  plunge: [
    [38, 0, 534, 597, 302, 288, 401, 112, 417, 127],
    [605, 59, 1181, 624, 923, 326, 1116, 234, 1107, 320],
    [8, 674, 632, 1242, 293, 907, 429, 840, 593, 852],
    [457, 732, 1254, 1134, 893, 934, 1059, 872, 1242, 853],
  ],
};
const divide = {
  dive: "M0 632H470V851L573 953 625 1220V1254H0Z",
  plunge: "M0 632H622V929L436 1035V1254H0Z",
};

export function pose(film, side, index) {
  const cache = (film.poses ??= {});
  const id = side + index;
  if (cache[id]) return cache[id];
  const [x, y, end, bottom, cx, cy, ex, ey, tipX, tipY] = drawings[side][index];
  const cel = document.createElement("canvas");
  cel.width = end - x;
  cel.height = bottom - y;
  const g = cel.getContext("2d");
  g.translate(-x, -y);
  if (index >= 2) {
    const path = new Path2D(divide[side]);
    if (index === 3) path.rect(0, 632, 1254, 622);
    g.clip(path, "evenodd");
  }
  g.drawImage(film.images[side], 0, 0);
  const part = (px, py) => [(px - x) / (end - x), (py - y) / (bottom - y)];
  return (cache[id] = {
    cel, x: x - cx, y: y - cy, eye: [ex - cx, ey - cy], tip: [tipX - cx, tipY - cy],
    side, index, cell: [x, y, end - x, bottom - y], from: [cx, cy], eyeAt: part(ex, ey), tipAt: part(tipX, tipY), deep: DEEP[side][index],
  });
}

// How near the eye and the fingertip of each are (assets/Intro/depth).
const DEEP = {
  dive: [[0.5, 0.58], [0.25, 0.51], [0.44, 0.71], [0.37, 0.55]],
  plunge: [[0.32, 0.3], [0.5, 0.24], [0.58, 0.36], [0.84, 0.67]],
};
/** One of the drawings, about its own point of balance, in depth and lit. What
 *  holds still is its eye, or the tip of its hand (`by` "tip"). */
export function figure(film, drawing, view, by = "eye") {
  const { g } = film;
  const { cel, x, y, side, index, cell, from, eyeAt, tipAt, deep } = drawing;
  const seen = film.cel(side, { cell, still: deep[by === "eye" ? 0 : 1], centre: by === "eye" ? eyeAt : tipAt, ...view(by === "eye" ? eyeAt : tipAt) });
  if (!seen.canvas) return g.drawImage(cel, x, y);
  g.save();
  if (index >= 2) {
    // (The two below share a sheet's width: each has its own side of a cut.)
    g.translate(-from[0], -from[1]);
    const path = new Path2D(divide[side]);
    if (index === 3) path.rect(0, 632, 1254, 622);
    g.clip(path, "evenodd");
    g.translate(from[0], from[1]);
  }
  put(g, seen, x, y, cell[2], cell[3]);
  g.restore();
}

// Debris shares the moving camera, so an object on the near side of the
// lens accelerates past a far one. The shard light catches the thin edges.
function shards(g, w, h, travel, turn, front) {
  g.save();
  g.translate(w / 2, h / 2);
  const scale = Math.hypot(w, h);
  for (let i = 0; i < 134; i++) {
    const depth = fract(seed(i + 613) - travel * (0.22 + 0.18 * seed(i + 53)));
    if (depth < 0.34 !== front) continue;
    const a = seed(i) * TAU + turn;
    const distance = (0.039 + 0.251 * seed(i + 82)) / (0.013 + depth);
    if (distance > 0.68) continue;
    const px = Math.cos(a) * distance * scale,
      py = Math.sin(a) * distance * scale;
    const r = (0.001 + seed(i + 166) ** 4 * 0.024) * distance * scale;
    const b = a + travel * (1 + seed(i) * 6);
    const x = Math.cos(b) * r,
      y = Math.sin(b) * r;
    const n = Math.sin(b + a);
    const dx = -y * n,
      dy = x * n;
    const c = i % 3 === 2 ? "#7cfffd" : "#ff2e6d";
    const v = [px - 2 * x, py - 2 * y, px + dx * 1.3, py + dy * 1.3, px + 4 * x, py + 4 * y, px - dx, py - dy];
    poly(g, front ? "#0a091edb" : "#1b0636a1", v);
    poly(g, Math.abs(n) < 0.29 ? WHITE : c, [
      px - 2 * x,
      py - 2 * y,
      px + dx * 1.3,
      py + dy * 1.3,
      px + 3 * x,
      py + 3 * y,
      px + dx * 0.63,
      py + dy * 0.63,
    ]);
    if (r > 6 && n > 0.7) flare(g, px + 4 * x, py + 4 * y, r * 1.35, c, b);
  }
  g.restore();
}

export function abyss(film, distance, angle, live) {
  const { g, w, h, images } = film;
  const d = Math.hypot(w, h);
  g.fillStyle = BLACK;
  g.fillRect(0, 0, w, h);
  if (ready(images.vertigo)) {
    // Down it: the same walls again and again, each time nearer.
    const cel = film.cel("vertigo", { centre: [0.5, 0.5], fall: { far: 0.35 + distance * 0.85, blur: 0.055 } });
    const side = cel.canvas ? d : d * (1 + 0.16 * distance);
    g.save();
    g.translate(w * 0.5, h * 0.5);
    g.rotate(angle);
    put(g, cel, -side / 2, -side / 2, side, side);
    g.restore();
  }
  g.fillStyle = live ? "#020d3278" : "#24032958";
  g.fillRect(0, 0, w, h);
  glow(g, w / 2, h / 2, 0.4 * d, live ? "#018784" : "#d00032", 0.63);
  shards(g, w, h, distance, angle, false);
}

// A helix of red signal lines winds around Lucy. The back halves pass
// behind the drawings and the front halves travel over the near sleeve.
function signal(g, x, y, span, travel, front) {
  g.save();
  g.translate(x, y);
  g.rotate(-0.17 + 0.4 * travel);
  g.scale(span, span);
  for (let i = 0; i < 3; i++) {
    const start = (front ? 0 : 1) * Math.PI;
    const offset = fract(0.38 + i / 3 + travel * 0.85);
    const r = 0.26 + 0.54 * (1 - offset);
    const level = (offset - 0.36) * 1.45;
    const pressure = Math.sin(Math.PI * offset);
    g.globalAlpha = 0.88 * pressure;
    const curve = (a) => {
      const k = a + start;
      return [Math.cos(k) * r, level - 0.19 * (k / Math.PI) + Math.sin(k) * (0.065 + r * 0.08)];
    };
    g.beginPath();
    for (let j = 0; j <= 24; j++) g.lineTo(...curve((Math.PI * j) / 24));
    for (const [colour, weight] of [
      ["#990233", 0.021],
      ["#ff1c48", 0.011],
      ["#ffbda9", 0.0035],
    ]) {
      g.strokeStyle = colour;
      g.lineWidth = weight;
      g.stroke();
    }
    const phase = fract(travel * 2.7 + i * 0.31);
    const [a, b] = curve(Math.PI * phase);
    g.save();
    g.scale(1 / span, 1 / span);
    flare(g, a * span, b * span, span * 0.058, PINK, 0.18);
    g.restore();
    for (let k = 1; k < 12; k++) {
      const pos = k / 12;
      const [px, py] = curve(Math.PI * pos);
      g.fillStyle = k % 4 === 0 ? WHITE : "#ff1642";
      g.fillRect(px, py + 0.019, 0.022 * Math.sin(Math.PI * pos), 0.005);
    }
  }
  g.restore();
}

function launch(g, w, h, t) {
  const open = out(ramp(0, 0.22, t));
  g.fillStyle = YELLOW;
  g.fillRect(0, 0, w, h);
  rake(g, -0.2 * w, h * 0.55, 1.4 * w, h * 0.62, -0.14, BLACK);
  screen(g, 0, 0, w, h, 0.37, Math.min(w, h) * 0.023);
  focus(g, w * 0.57, h * 0.48, w, h, t, 0.38, BLACK, open * 2, 92);
}

// Discrete key changes on the drawing track. Position and lens keep
// moving between exposures, including the six earlier poses of David.
export function flightAt(david, t, aspect) {
  const portrait = 1 - smooth(ramp(0.74, 1.61, aspect));
  const side = david ? 1 : -1;
  const key = david ? (t < 0.155 ? 0 : t < 0.326 ? 1 : t < 0.528 ? 2 : 3) : t < 0.272 ? 0 : t < 0.498 ? 1 : t < 0.67 ? 2 : 3;
  const surge = out(ramp(0, 0.32, t));
  const follow = smooth(ramp(0.31, 0.88, t));
  const pass = ramp(0.82, 1, t) ** 2;
  let x = 0.5 + side * (0.27 * follow - 0.118) * (1 - 0.72 * portrait);
  let y = 0.49 + 0.032 * Math.sin(4 * t - 0.36) + side * (follow - 0.5) * portrait * 0.21;
  const angle = david
    ? -0.98 + (0.87 + portrait * 0.86) * surge + 0.057 * follow - 0.12 * pass
    : 0.59 - 0.98 * surge + portrait * 0.94 * follow - 0.06 * t;
  const zoom = david
    ? 0.94 + 0.255 * surge - 0.195 * follow + 1.07 * pass
    : 0.29 + 0.94 * surge - 0.22 * follow + 0.52 * pass;
  const scale = Math.min(0.00167, aspect * 0.00141) * zoom;
  // Keep the gaze in shot even as the hand reaches beyond the picture.
  const [, , , , cx, cy, ex, ey] = (david ? drawings.plunge : drawings.dive)[key];
  const a = Math.cos(angle),
    b = Math.sin(angle);
  const dx = (((ex - cx) * a - (ey - cy) * b) * scale) / aspect;
  const dy = ((ey - cy) * a + (ex - cx) * b) * scale;
  x = Math.max(0.11 - dx, Math.min(0.89 - dx, x));
  y = Math.max(0.127 - dy, Math.min(0.84 - dy, y));
  return { key, x, y, angle, scale };
}

function actor(film, david, t, prior) {
  const { g, w, h, expose } = film;
  const { key, x, y, angle, scale } = flightAt(david, Math.max(0, t - 0.051 * prior), w / h);
  const drawing = pose(film, david ? "plunge" : "dive", key);
  const { cel, x: left, y: top, eye } = drawing;
  const u = h * scale;
  const k = smooth(ramp(0.06, 0.43, t));
  const lag = prior * (0.03 + 0.07 * k);
  g.save();
  g.translate(w * (x - lag), h * (y - 0.04 * Math.sin(prior * 0.9) * k - prior * 0.044 * Math.max(angle, 0)));
  g.rotate(angle - lag * 0.32);
  g.scale(u, u);
  if (prior) {
    g.globalAlpha = (1 - prior * 0.068) * ramp(0.018 * prior, 0.018 * prior + 0.19, t);
    if (g.globalAlpha) g.drawImage(expose(cel, prior - 1), left, top, cel.width, cel.height);
  } else {
    // Red off what winds round her; his own eyes' green on him.
    const round = 7.4 * t;
    figure(film, drawing, ([ex, ey]) => ({
      move: [0.09 * Math.cos(3 * t), 0.09 * Math.sin(3 * t), david ? 0.35 * t : 0.2],
      lamp: david
        ? { at: [ex, ey, 0.75], ink: MINT, power: 0.5, step: 0.36, reach: 0.62 }
        : { at: [0.5 + 0.7 * Math.cos(round), 0.5 + 0.6 * Math.sin(round), 0.75], ink: "#ff7a90", power: 0.7, step: 0.42 },
      room: 0.08,
      shade: { ink: david ? "#8494d0" : "#9a74c4", power: 0.34 },
    }));
    const [ex, ey] = eye;
    if (david) {
      const arc = -80 + 36 * Math.sin(t * 21);
      poly(g, MINT, [ex, ey, ex - 45, ey + 8, ex - 256, ey + arc, ex - 528, ey + arc * 0.4, ex - 220, ey + arc - 7]);
      poly(g, WHITE, [ex, ey, ex - 156, ey + arc * 0.61, ex - 52, ey + arc * 0.12]);
      glow(g, ex, ey, 48, MINT, 0.77);
      flare(g, ex, ey, 32, MINT, -0.18);
    } else {
      const power = Math.sin(Math.PI * ramp(0.28, 0.81, t));
      glow(g, ex, ey, 42, PINK, power * 0.49);
      flare(g, ex, ey, 19 * power, WHITE, -0.05);
    }
  }
  g.restore();
}

export function freefall(film, s, david) {
  const { g, w, h } = film;
  const t = david ? ramp(PURSUIT, REACH, s) : ramp(DIVE, PURSUIT, s);
  const distance = david ? 1.74 + 1.9 * t : 1.74 * t;
  const angle = david ? 1.3 + 0.11 * t : -0.43 + 1.73 * smooth(t);
  const span = Math.min(w, h * 1.47);
  abyss(film, distance, angle, david);
  if (david && t < 0.16) {
    g.save();
    g.globalAlpha = 1 - smooth(ramp(0.05, 0.16, t));
    launch(g, w, h, t);
    g.restore();
  }
  if (!david) {
    const x = w * (0.46 + 0.09 * Math.cos(Math.PI * t));
    const y = h * (0.5 + 0.05 * Math.sin(4 * t));
    signal(g, x, y, span, t, false);
    actor(film, false, t, 0);
    signal(g, x, y, span, t, true);
    const k = ramp(0, 0.8, t);
    if (k < 1) {
      const p = w * (0.34 - 0.46 * k * k);
      const q = h * (0.37 + 0.24 * Math.sin(6 * k));
      chip(g, p, q, (0.052 + 0.074 * k) * span, TAU * t, 0.13, t * 4, 0.51);
    }
    glow(g, w * 0.5, h * 0.5, h * 0.94, MINT, 1 - out(ramp(0, 0.23, t)));
  } else {
    for (let i = TRAIL.length; i >= 0; i--) actor(film, true, t, i);
  }
  shards(g, w, h, distance, angle, true);
  const boost = ramp(0.68, 1, t);
  focus(g, w * 0.5, h * 0.51, w, h, s, 0.58, BLACK, 1.8 + 3 * boost, 102);
  focus(g, w * 0.5, h * 0.51, w, h, s, 0.62, david ? MINT : PINK, 1.2 + boost, 78);
  if (david) flecks(g, w * 0.43, h * 0.43, span, t, 96, MINT);
}
