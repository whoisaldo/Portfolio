import { CITY_IN, DROP, IGNITION, LIVE_S4, LUNGE, WIPE_START } from "../../lib/cues.js";
import { CUT } from "../../lib/intro-cut.js";
import { NEAR, SHIFT } from "../../world/intro-drive.js";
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
  glow,
  mix,
  out,
  place,
  poly,
  put,
  ramp,
  ready,
  seed,
  smooth,
  spray,
} from "./ink.js";
import { soundMark } from "./lettering.js";
import { tracer } from "./eyeline.js";
import { rushDrawing, rushFrame } from "./registration.js";

export function leap(film, s) {
  const { g, w, h, images, expose } = film;
  const t = ramp(LUNGE, CITY_IN, s);
  const strike = out(ramp(0, 0.28, t));
  const push = smooth(ramp(0.25, 0.79, t));
  const fall = ramp(0.68, 1, t) ** 2;
  const long = w / h > 1.55;
  const x = w * (0.48 + 0.04 * strike + 0.025 * push);
  const y = h * (0.48 - 0.08 * push);
  const size = Math.max(w * 1.1, h * 1.72) * (0.84 + 0.19 * strike + 0.24 * push + 1.6 * fall);
  g.fillStyle = t < 0.12 ? MINT : "#131130";
  g.fillRect(0, 0, w, h);
  if (ready(images.vista) && t > 0.13) {
    place(g, images.vista, 0, 0, w, h, 0.9, 0.5, 1 + t);
  }
  focus(g, x, y, w, h, t, 0.18, BLACK, 5, 120);
  focus(g, x, y, w, h, t, 0.42, MINT, 3, 90);
  if (!ready(images.leap)) return;
  g.save();
  g.translate(x, y);
  g.rotate(-0.088 + 0.11 * push);
  // Map both irises in the original artwork. Anchor the push on the
  // nearer eye as the foreground wipes over the edge of the picture.
  const unit = size / 1536;
  g.scale(unit, unit);
  g.translate(-mix(710, 791, fall), -mix(405, 395, fall));
  for (let i = 3; i >= 0; i--) {
    const a = (1 - strike * 0.88) * (i + 1);
    g.drawImage(expose(images.leap, i), -96 * a, -28 * a, 1536, 1024);
  }
  // He comes out of it at the lens: the fist most, his back least, and what
  // his eyes throw is on his own face and sleeves.
  put(g, film.cel("leap", {
    move: [0.05 - 0.09 * strike, 0.03 * push, 0.12 + 0.5 * push],
    still: 0.73,
    centre: [0.47, 0.4],
    lamp: { at: [0.47, 0.41, 0.6], ink: "#7dffa0", power: 0.75, step: 0.3, reach: 0.2 + 0.2 * strike },
    shade: { ink: "#8a78c8", power: 0.3 },
  }), 0, 0, 1536, 1024);
  const eyes = [
    [648, 413, -1],
    [792, 394, 1],
  ];
  for (const [px, py, side] of eyes) {
    const k = Math.floor(t * 18);
    const tail = 170 + 230 * seed(k + 23 * side);
    const lift = 28 + 90 * seed(k + 5 * side);
    const n = 1 - push * 0.6;
    poly(g, "#80ff39", [
      px,
      py,
      px + side * 119,
      py - 29,
      px + side * tail,
      py - lift - 20,
      px + side * (tail + 310),
      py - lift - 90,
      px + side * tail,
      py - lift,
      px + side * 48,
      py - 4,
    ]);
    poly(g, WHITE, [px, py, px + side * 161, py - 37, px + side * 42, py - 7]);
    glow(g, px, py, 68, MINT, 0.65 * n);
    flare(g, px, py, (14 + 52 * Math.sin(Math.PI * strike)) * n, MINT, -side * 0.16);
  }
  g.restore();
  focus(g, x, y, w, h, s, long ? 0.45 : 0.51, BLACK, 3 - strike, 82);
  focus(g, x, y, w, h, s, 0.57, WHITE, 0.79, 57);
}

function ring(g, radius, color, line, start = 0, end = TAU) {
  g.beginPath();
  g.arc(0, 0, radius, start, end);
  g.strokeStyle = color;
  g.lineWidth = line;
  g.stroke();
}

const dialAngle = (rpm) => Math.PI * (0.656 + rpm * 0.208);

// The left instrument from the S4 cabin. The scale is inked once.
// Hold the lettering in the same plane as the needle and the bezel.
function tachometer() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 960;
  const g = canvas.getContext("2d");
  g.translate(480, 480);
  g.scale(2, 2);
  disc(g, 0, 0, 228, "#090f23");
  ring(g, 226, BLACK, 26);
  ring(g, 222, "#2d2c55", 12);
  ring(g, 227, "#776b99", 3);
  ring(g, 223, "#a1e3ff", 10, 3.3, 4.15);
  ring(g, 219, WHITE, 5, 2.85, 4.6);
  ring(g, 220, PINK, 5, 5.3, 6.1);
  ring(g, 221, "#85255f", 7, 0.06, 1.5);
  ring(g, 206, "#532e61", 3);
  ring(g, 200, WHITE, 2.5, dialAngle(0), dialAngle(6.5));
  ring(g, 195, "#ff164a", 14, dialAngle(6.5), dialAngle(8));
  ring(g, 170, "#3e4369", 1.5, dialAngle(0), dialAngle(8));
  g.textAlign = "center";
  g.textBaseline = "middle";
  for (let i = 0; i <= 40; i++) {
    const n = i / 5;
    const angle = dialAngle(n);
    const major = i % 5 === 0;
    g.save();
    g.rotate(angle);
    g.fillStyle = n > 6.5 ? "#ff707d" : major ? WHITE : "#98b2d7";
    g.fillRect(major ? 164 : 187, major ? -3 : -1, major ? 36 : 12, major ? 6 : 2);
    g.restore();
    if (major) {
      g.font = 'italic 700 34px "Chakra Petch", sans-serif';
      g.fillStyle = n > 6 ? "#ff3a5c" : WHITE;
      g.fillText(n, 136 * Math.cos(angle), 136 * Math.sin(angle));
    }
  }
  g.fillStyle = "#b4cedd";
  g.font = '600 13px "Barlow", sans-serif';
  g.fillText("1/min × 1000", 0, -70);
  poly(g, "#ff1745", [-47, 66, 9, 66, -3, 98, -61, 98]);
  g.font = 'italic 700 36px "Chakra Petch", sans-serif';
  g.fillStyle = WHITE;
  g.fillText("S4", 10, 82);
  return canvas;
}

function rev(film, time) {
  const { g, w, h } = film;
  const tall = w < h * 1.08;
  const slide = out(ramp(0, 0.16, time)) * out(ramp(1, 0.84, time));
  const size = (tall ? Math.min(w * 0.86, h * 0.63) : Math.min(h * 1.18, w * 0.57)) * (1 + time * 0.09);
  const rpm =
    1.1 +
    3.44 * out(ramp(0.025, 0.42, time)) -
    1.65 * smooth(ramp(0.32, 0.57, time)) +
    4.09 * smooth(ramp(0.51, 0.98, time));
  const ox = w * 0.15 - (1 - slide) * 0.29 * w;
  const oy = h * 0.25 - (1 - slide) * 0.3 * h;
  const edge = tall
    ? [0, 0, w, 0, w, oy - h * 0.065, 0, oy + h * 0.065]
    : [0, 0, ox + w * 0.245, 0, ox + w * 0.06, h, 0, h];
  g.save();
  g.beginPath();
  for (let i = 0; i < edge.length; i += 2) g.lineTo(edge[i], edge[i + 1]);
  g.closePath();
  g.strokeStyle = BLACK;
  g.lineWidth = Math.min(w, h) * 0.035;
  g.stroke();
  g.strokeStyle = MINT;
  g.lineWidth = Math.min(w, h) * 0.01;
  g.stroke();
  g.clip();
  g.fillStyle = BLACK;
  g.fillRect(0, 0, w, h);
  g.save();
  g.translate(tall ? w * 0.41 : ox - w * 0.05, tall ? oy : h * 0.55);
  g.scale(size / 480, size / 480);
  g.rotate((tall ? -0.48 : -0.2) + 0.1 * time);
  film.dial ??= tachometer();
  g.drawImage(film.dial, -240, -240, 480, 480);
  g.rotate(dialAngle(rpm + Math.sin(time * 88) * 0.042));
  glow(g, 153, 0, 96, "#ff1a40", 0.62);
  poly(g, "#ff183c", [-42, -9, 196, -2, 199, 0, 196, 3, -42, 9]);
  poly(g, "#fff2ed", [-24, -2, 194, -1, 181, 1, 7, 2]);
  flare(g, 183, -2, 30, PINK, time * TAU);
  disc(g, 0, 0, 29, BLACK);
  ring(g, 26, "#484868", 4);
  ring(g, 25, WHITE, 3, 2.9, 4.15);
  g.restore();
  focus(g, w * 0.19, h * 0.34, w, h, time, 0.28, "#8290b1", 0.66, 42);
  g.restore();
}

export function rush(film, s) {
  const { g, w, h, condensed } = film;
  const t = ramp(DROP, condensed ? DROP + 1.55 : LIVE_S4, s);
  const { tall, photo } = rushDrawing(film);
  if (!ready(photo)) return;
  const { left, top, width, height, x, y } = rushFrame(film, photo, tall, t);
  g.drawImage(photo, left, top, width, height);
  focus(g, w * 0.65, h * 0.52, w, h, s, 0.51, WHITE, 0.9, 64);
  spray(g, w * 0.48, h * 0.85, w * 0.51, t * 0.8, 60, 1);
  flare(g, x, y, h * (0.045 + 0.14 * (1 - t)), WHITE, -0.04);
  glow(g, x, y, h * 0.17, "#8ad4ff", 0.7 - t * 0.4);
}

// Allow the live shot to play unobstructed between accents. The
// compositor can discard its transparent layer once the car drifts.
export function overStreet(film, s) {
  const { g, w, h } = film;
  if (s < IGNITION) {
    const dive = ramp(CITY_IN, IGNITION, s);
    const power = 1 - smooth(ramp(0.2, 0.76, dive));
    focus(g, w * 0.52, h * 0.42, w, h, s, 0.5, BLACK, 2.4 * power);
    focus(g, w * 0.52, h * 0.42, w, h, s, 0.43, MINT, power, 69);
    tracer(g, w, h, dive);
    return;
  }
  // (From here to the drop: the two dimensional film only. The live one has
  // flatOut.)
  if (s < IGNITION + 1.83) {
    const k = ramp(IGNITION + 0.43, IGNITION + 1.83, s);
    if (k > 0 && k < 1) rev(film, k);
    return;
  }
  if (s < DROP) {
    const k = ramp(IGNITION + 1.83, IGNITION + 2.46, s);
    focus(g, w * 0.44, h * 0.67, w, h, s, 0.54, BLACK, 2 * (1 - k), 78);
    return;
  }
  const impulse = ramp(WIPE_START, WIPE_START + 0.41, s);
  if (s >= WIPE_START && impulse < 1) {
    focus(g, w / 2, h * 0.64, w, h, s, 0.55, MINT, 1.55 * (1 - impulse), 68);
    soundMark(g, "hit", w * 0.095, h * 0.18, Math.min(w * 0.28, h * 0.27), -0.22, impulse, YELLOW);
  }
}

/** What is drawn over the live street from the way down to the drop: air
 *  torn past the lens, thicker as it goes by; and nothing on its paint. */
export function flatOut(film, s) {
  const { g, w, h } = film;
  const by = Math.exp(-(((s - NEAR) / 0.09) ** 2));
  const change = s > SHIFT + 0.08 ? Math.exp(-11 * (s - SHIFT - 0.08)) : 0;
  const cut = Math.max(...[CUT.city, CUT.roll, CUT.beside, CUT.chased].map((c) => (s >= c ? Math.exp(-14 * (s - c)) : 0)));
  const force = 0.5 + 1.3 * by + 0.9 * change + 0.8 * cut;
  focus(g, w * 0.5, h * 0.46, w, h, s, 0.62, WHITE, force * 0.42, 46);
  focus(g, w * 0.5, h * 0.46, w, h, s + 7, 0.66, BLACK, force * 0.75, 62);
}
