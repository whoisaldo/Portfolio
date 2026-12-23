import { ALIGN, LINK, LUCY } from "../../lib/cues.js";
import { MINT, PINK, WHITE, disc, flare, fract, glow, mix, out, place, poly, ramp, ready, seed, smooth } from "./ink.js";
import { figure, pose } from "./fall.js";

// The blast of colour dies away into high, suspended points of light.
function stardust(g, w, h, t, near) {
  g.save();
  const r = Math.max(w, h);
  const total = near ? 52 : 380;
  for (let i = 0; i < total; i++) {
    const z = seed(i + 313);
    const x = w * fract(seed(i + 94) + 0.034 * t * z);
    const y = h * fract(seed(i + 521) - t * (near ? 0.44 : 0.035) * (0.47 + z));
    const s = r * (0.00026 + (near ? 0.0024 : 0.0012) * z ** 4);
    const power = 0.56 + 0.43 * Math.cos(t * (4.6 + z * 2) + i * 22);
    const color = i % 3 === 0 ? "#ffc5e3" : "#92fcff";
    g.globalAlpha = power;
    if (near) {
      const length = s * (7 + seed(i + 46) * 91);
      poly(g, color, [x, y, x - s * 0.25, y - length, x + s * 0.28, y - 3 * s]);
    } else {
      disc(g, x, y, s, color);
      if (z > 0.94) flare(g, x, y, s * 8, WHITE, 0.13);
    }
  }
  g.restore();
}

// Build the arc out of two opposing curves, leaving the sky visible
// inside it. The small white inset and the colour fringe separate on
// the first exposure, as they do in the character splashes.
function arc(g, x, y, r, turn) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  for (const [offset, color] of [
    [0.041, "#ff6fbd"],
    [0.02, "#6affff"],
    [0, WHITE],
  ]) {
    g.beginPath();
    g.arc(0, 0, r, 0.03 * Math.PI, 1.39 * Math.PI);
    g.bezierCurveTo(-r * 1.1, r * 0.04, -r * 0.15, r * 1.54, r, 0);
    g.fillStyle = color;
    g.fill();
    g.rotate(offset);
  }
  g.restore();
}

function comet(g, x, y, width, turn, phase, back, color) {
  g.save();
  g.translate(x, y);
  g.rotate(turn);
  g.scale(width, width);
  const start = back ? Math.PI : 0;
  for (let i = 0; i < 5; i++) {
    const r = 0.37 + 0.038 * i;
    const vy = 0.094 + 0.043 * i;
    const a = start + Math.PI * (i * 0.095 + phase * 0.09);
    const b = start + Math.PI * (0.72 + 0.22 * phase + 0.02 * i);
    g.beginPath();
    g.ellipse(0, 0, r, vy, 0, a, b);
    g.globalAlpha = 1 - 0.14 * i;
    g.strokeStyle = i % 3 === 0 ? color : WHITE;
    g.lineWidth = i === 0 ? 0.005 : 0.00086;
    g.stroke();
  }
  g.restore();
}

function linked(film, side, len, angle, t) {
  const { g } = film;
  const drawing = pose(film, side, 3);
  const { tip } = drawing;
  const david = side === "plunge";
  const settling = 1 - out(ramp(0, 0.15, t));
  const swing = Math.sin(Math.PI * t) * 0.143;
  const theta = angle + (david ? 0.03 + swing : -0.079 - swing * 1.21);
  const u = len / 1610;
  g.save();
  g.translate(film.w / 2, film.h * (0.47 + 0.046 * t));
  g.rotate(theta);
  g.scale(u, u);
  g.translate((david ? -1 : 1) * 132 * settling, 0);
  // Pivot about the finger, keeping the two hands locked to the same
  // world point while the rest of the bodies have separate rotations.
  // (Their hands are what holds still, and what lights them; the moon is
  // behind.)
  g.translate(-tip[0], -tip[1]);
  const flash = Math.exp(-(((t - 0.13) / 0.12) ** 2));
  figure(film, drawing, ([tx, ty]) => ({
    // (Little: each is cut from beside another of the same sheet.)
    move: [0.05 * (0.5 - t), 0.05 * (t - 0.5), 0.12 * t],
    lamp: { at: [tx, ty, 0.62], ink: "#b9f6ff", power: 0.9, step: 0.3, reach: 0.42 + 0.9 * flash },
    far: { at: [david ? 0.75 : 0.25, 0.1, -0.12], ink: "#dff2ff", power: 0.7, step: 0.3 },
    room: 0.08,
    shade: { ink: "#8c98e8", power: 0.3 },
  }), "tip");
  g.restore();
}

export function orbit(film, s) {
  const { g, w, h, images } = film;
  const t = ramp(LINK, ALIGN, s);
  const breathe = out(ramp(0, 0.55, t));
  const push = ramp(0.73, 1, t) ** 2;
  const portrait = 1 - smooth(ramp(0.56, 1.37, w / h));
  const angle = -0.5 + 0.6 * smooth(t) - 1.05 * portrait;
  const x = w * 0.5,
    y = h * (0.47 + 0.046 * t);
  const span = mix(Math.min(w * 0.93, h * 1.96), Math.min(h * 0.89, w * 1.6), portrait);
  const len = span * (1.36 - 0.59 * breathe + 0.62 * push);
  const r = Math.min(w, h) * (0.43 - 0.052 * breathe + 0.086 * push);
  if (ready(images.horizon)) {
    place(g, images.horizon, 0, 0, w, h, 0.5, 0.86, 1 + 0.087 * (1 - breathe) + 0.05 * push);
  } else {
    g.fillStyle = "#082865";
    g.fillRect(0, 0, w, h);
  }
  glow(g, x, y, r * 1.9, "#177bbe", 0.43);
  stardust(g, w, h, t, false);
  arc(g, x, y, r, -0.4 + t * 0.73);
  glow(g, x - r * 0.84, y + r * 0.26, r * 0.68, "#47dbff", 0.65);
  comet(g, x, y, len, angle + 0.1, t, true, PINK);
  linked(film, "plunge", len, angle, t);
  linked(film, "dive", len, angle, t);
  comet(g, x, y, len, angle + 0.1, t, false, MINT);
  const flash = Math.exp(-(((t - 0.13) / 0.058) ** 2));
  glow(g, x, y, r * (0.34 + 0.86 * flash), MINT, 0.52 + flash);
  flare(g, x, y, r * (0.072 + 0.87 * flash), WHITE, -0.075);
  stardust(g, w, h, t, true);
}

// A loose lock follows through, then the suspended bead of water rises.
// Anchor everything to the original cel, including on a tall crop.
export function promise(film, s) {
  const { g, w, h } = film;
  const t = ramp(ALIGN, LUCY, s);
  // The lens goes round behind his shoulder, and what is between them lights
  // them both.
  const near = Math.sin(Math.PI * t);
  const cover = place(g, film.cel("promise", {
    move: [0.05 * (1 - 2 * smooth(t)), 0.012 * t, 0.12 * smooth(t)],
    still: 0.47,
    centre: [0.487, 0.5],
    lamp: { at: [0.487, 0.535, 0.42], ink: "#a8f4ff", power: 0.25 + 0.6 * near, step: 0.34, reach: 0.34 + 0.4 * near },
    shade: { ink: "#8286e0", power: 0.3 },
  }), 0, 0, w, h, 0.495, 0.43, 1 + Math.min(0.132, (w / h) * 0.138) * smooth(t));
  g.save();
  g.translate(cover.left, cover.top);
  g.scale(cover.width / 1774, cover.height / 887);
  const fly = smooth(t);
  const wave = Math.sin(t * 5.7);
  for (let i = 0; i < 3; i++) {
    const end = 394 - 59 * i - 312 * fly;
    const lift = Math.sin(t * 5.7 - i * 0.43);
    const start = 1228 + i * 16;
    g.beginPath();
    g.moveTo(start, 312 + i * 3);
    g.bezierCurveTo(1310, 393 + wave * 42, 1540, 414 + lift * 85, 1801, end);
    g.bezierCurveTo(1548, 416 + lift * 85, 1309, 408 + wave * 42, start, 312 + i * 3);
    g.fillStyle = ["#d5e7ff", "#ffefe9", "#e48ad9"][i];
    g.fill();
  }
  // The first drop follows the cheek, pulling into a sphere when it
  // loosens. A second pinprick of light stays at the lower eyelash.
  const loose = smooth(ramp(0.18, 1, t));
  const px = 1078 - 123 * loose;
  const py = 449 + 20 * Math.sin(t * 4.3) - 21 * loose;
  const size = 6.4 - 1.5 * loose;
  disc(g, px, py, size, "#75bcdf");
  disc(g, px - 1.7, py - 1.8, size * 0.68, WHITE);
  glow(g, px, py, 32, "#4af0ff", 0.43);
  flare(g, px, py, 18 * Math.sin(Math.PI * t), WHITE, 0.13);
  flare(g, 1076, 447, 11 * loose, WHITE, 0.13);
  const soft = Math.sin(Math.PI * t);
  glow(g, 723, 378, 77, MINT, 0.33 * soft);
  glow(g, 1038, 396, 84, "#adfaff", 0.38 * soft);
  glow(g, 854, 474, 246, "#9feeff", 0.68 * soft);
  flare(g, 866, 473, soft ** 5 * 88, WHITE, -0.084);
  g.restore();
  stardust(g, w, h, 0.4 * t, true);
}
