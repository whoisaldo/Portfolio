import { CHROME, PLANT, RELAYS, SPRINT } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  WHITE,
  TAU,
  clamp,
  glow,
  flare,
  focus,
  out,
  place,
  poly,
  rain,
  ramp,
  ready,
  seed,
  smooth,
  spray,
} from "./ink.js";
import { soundMark } from "./lettering.js";
import { seen } from "./relief.js";

export function footfall(film, s) {
  const { g, w, h, images } = film;
  if (!ready(images.plant)) return;
  const t = ramp(PLANT, CHROME, s);
  const down = out(ramp(0, 0.19, t));
  const landing = Math.sin(36 * t) * Math.exp(-6 * t);
  const lift = smooth(ramp(0.78, 1, t));
  const zoom = 1.16 - 0.1 * down + 0.09 * t + 0.12 * lift;
  const ax = 0.49 + 0.2 * t;
  const y = h * (-0.091 * (1 - down) + 0.043 * landing);
  // The lens is on the road and comes up as the foot goes down; the neon is
  // thrown up at the shoe off the water.
  const slap = Math.exp(-5 * Math.max(t - 0.1, 0)) * ramp(0.06, 0.12, t);
  const cel = place(g, film.cel("plant", {
    move: [0.05 - 0.1 * t, 0.1 * (1 - down) - 0.03 * t, 0.12 * down + 0.12 * lift],
    still: 0.31,
    centre: [0.6, 0.74],
    lamp: { at: [0.78, 0.9, 0.52], ink: "#ff5fb8", power: 0.45 + 0.55 * slap, step: 0.32, reach: 0.45 + 0.5 * slap },
    shade: { ink: "#7a68c8", power: 0.3 },
  }), 0, y, w, h, ax, 0.72, zoom);
  const { left, top, width, height } = cel;
  const toe = left + width * 0.75;
  const floor = top + height * 0.74;
  const hit = ramp(0.1, 1.05, t);
  // Concentric water rings, flattened in the road's perspective.
  g.save();
  g.translate(toe, floor);
  g.rotate(-0.081);
  g.scale(1, 0.13);
  g.lineWidth = width * 0.005;
  for (let i = 0; i < 3; i++) {
    const life = hit - i * 0.092;
    if (life <= 0) break;
    g.globalAlpha = (1 - life) * 0.76;
    g.strokeStyle = [PINK, WHITE, MINT][i];
    g.beginPath();
    g.arc(0, 0, width * life * 0.43, 0, Math.PI);
    g.stroke();
  }
  g.restore();
  spray(g, toe, floor, width * 0.73, hit * 1.1, 130);
  spray(g, left + width * 0.45, top + height * 0.78, width * 0.5, hit * 1.25, 84, -1);
  rain(g, w, h, s * 0.52, 0.84);
  const flash = Math.sin(Math.PI * ramp(0.09, 0.72, t));
  flare(g, left + width * 0.514, top + height * 0.31, h * 0.1 * flash, WHITE, -0.34);
  focus(g, w * 0.62, h * 0.69, w, h, s, 0.58, BLACK, 1.66 * (1 - t), 74);
  soundMark(g, "step", w * 0.73, h * 0.16, Math.min(w * 0.22, h * 0.32), -0.16, (t - 0.08) / 0.88);
}

// Coordinates traced along the five steel plates in the neck drawing.
// Each tuple gives the slot, half-width, shoulder corner and outer edge, and
// how near the slot and the corner are (assets/Intro/depth/chrome).
const PLATES = [
  [846, 775, 60, 1031, 711, 1165, 0.73, 0.51],
  [845, 602, 46, 983, 559, 1073, 0.6, 0.41],
  [845, 466, 35, 947, 432, 1014, 0.49, 0.36],
  [844, 353, 28, 925, 325, 970, 0.43, 0.3],
  [844, 254, 24, 910, 228, 940, 0.36, 0.31],
];

function discharge(g, x, y, strength, frame, side) {
  if (strength <= 0) return;
  g.save();
  g.translate(x, y);
  g.scale(side, 1);
  g.globalAlpha *= strength;
  const n = 11;
  g.beginPath();
  g.moveTo(0, 0);
  for (let i = 1; i <= n; i++) {
    const j = frame * 37 + i + side * 45;
    const px = (i * 49 + seed(j + 77) * 70) * strength;
    const py = Math.sin(frame * 0.24 + i * 0.46) * 90 + (seed(j) - 0.5) * 130;
    g.lineTo(px, py);
    if (i % 3 === 1) {
      g.lineTo(px + 36, py - 50);
      g.lineTo(px + 93, py - 85);
      g.lineTo(px + 38, py - 46);
      g.lineTo(px, py + 4);
    }
  }
  g.lineWidth = 6;
  g.strokeStyle = MINT;
  g.stroke();
  g.lineWidth = 2;
  g.strokeStyle = WHITE;
  g.stroke();
  g.restore();
}

export function activation(film, s) {
  const { g, w, h, images } = film;
  if (!ready(images.chrome)) return;
  const t = ramp(CHROME, SPRINT, s);
  const overdrive = smooth(ramp(0.69, 0.99, t));
  const snap = Math.sin(t * 62) * Math.exp(-5 * t);
  const zoom = 1 + 0.25 * (1 - out(t)) + 0.035 * snap + 0.17 * overdrive;
  const y = 0.8 - 0.65 * smooth(t);
  // Up along the spine, each plate throwing its light over the neck and the
  // collar as it comes on.
  const lit = Math.max(0, RELAYS.findLastIndex((at) => s >= at));
  const [plateX, plateY] = PLATES[Math.min(lit, PLATES.length - 1)];
  const since = s - RELAYS[lit];
  const view = {
    move: [0.035 * Math.sin(t * 3.4 - 0.6), 0.16 - 0.24 * smooth(t), 0.1 + 0.34 * smooth(t)],
    still: 0.45,
    centre: [0.505, 0.3],
    lamp: { at: [plateX / 1672, lit > 4 ? 0.12 : plateY / 941, 0.52], ink: MINT, power: s < RELAYS[0] ? 0 : 0.45 + 0.55 * Math.exp(-5 * since), step: 0.24, reach: 0.24 + 0.05 * lit + 0.3 * Math.exp(-7 * since) },
    shade: { ink: "#6c62b8", power: 0.4 },
  };
  const { left, top, scale } = place(g, film.cel("chrome", view), 0, 0, w, h, 0.505, y, zoom);
  g.save();
  g.translate(left, top);
  g.scale(scale, scale);
  const frame = Math.floor(s * 18);
  const surge = ramp(RELAYS[0] - 0.02, RELAYS[4], s);
  // Keep attention on the joint that is about to fire.
  g.fillStyle = "#090831";
  g.globalAlpha = 0.47 * (1 - surge);
  g.fillRect(0, 0, 1672, 941);
  g.globalAlpha = 1;
  for (let i = 0; i < PLATES.length; i++) {
    const [px, py, pk, pElbow, pEdgeY, pEdge, near, elbowNear] = PLATES[i];
    // (Where they are in that view, if there is one.)
    const flat = !film.relief();
    const to = (a, b, z) => { const [u, v, k] = flat ? [a / 1672, b / 941, 1] : seen(view, [a / 1672, b / 941], z); return [u * 1672, v * 941, k]; };
    const [x, y, grown] = to(px, py, near);
    const k = pk * grown;
    const [elbow, edgeY] = to(pElbow, pEdgeY, elbowNear);
    const [edge] = to(pEdge, pEdgeY, elbowNear);
    const age = s - RELAYS[i];
    const power = out(ramp(0, 0.06, age));
    const strike = age < 0 ? 0 : Math.exp(-6 * age);
    g.fillStyle = "#111724";
    g.fillRect(x - k * 1.19, y - k * 0.28, 2.38 * k, k * 0.56);
    g.fillStyle = "#163637";
    g.fillRect(x - k, y - k * 0.095, k * 2, k * 0.19);
    if (!power) continue;
    const extent = k * power;
    poly(g, WHITE, [
      x - extent,
      y,
      x - extent + 4,
      y - k * 0.13,
      x + extent - 4,
      y - k * 0.13,
      x + extent,
      y,
      x + extent - 4,
      y + k * 0.13,
      x - extent + 4,
      y + k * 0.13,
    ]);
    glow(g, x, y, k * (2.5 + 3 * strike), MINT, 0.64 + strike * 0.65);
    flare(g, x, y, k * (strike * 3.3 + overdrive * 0.5), MINT);
    for (const side of [-1, 1]) {
      g.save();
      g.translate(x, y);
      g.scale(side, 1);
      const a = elbow - x,
        b = edgeY - y;
      g.globalAlpha = 0.57 + 0.43 * strike;
      poly(g, MINT, [a * 0.41, b * 0.37, a * 0.72, b, a, b - 4, edge - x, k * 1.55, a - 6, b + 4, a * 0.74, b + 5]);
      g.restore();
      if (age < 0.18) discharge(g, x + side * (elbow - x), edgeY, Math.sin((age / 0.18) * Math.PI) * 0.9, frame, side);
    }
  }
  // The final pulse travels up the spine and escapes into the next cut.
  const fired = ramp(RELAYS[4], SPRINT, s);
  if (fired) {
    const core = 778 - 592 * out(fired);
    for (const side of [-1, 1]) discharge(g, 845, core, 0.85 + 0.15 * Math.sin(fired * TAU), frame + 4, side);
    glow(g, 845, core, 390, MINT, fired);
    flare(g, 845, core, 360 * fired, MINT, -0.08);
  }
  g.restore();
  focus(g, w / 2, h * 0.38, w, h, s, 0.6 - fired * 0.36, "#040919", 2 * clamp(surge - 0.2), 108);
  focus(g, w / 2, h * 0.38, w, h, s, 0.46, MINT, 1.65 * fired, 49);
}
