// The 2D drive for the full cut when there is no WebGL context. It shares
// the starter motor, dial, impact drawing and tyre sounds of the live S4.
import { CITY_IN, DAVID, DROP, IGNITION, KICK, LIVE_S4, REVEAL, TRAIL } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  TAU,
  WHITE,
  disc,
  flare,
  focus,
  fract,
  glow,
  out,
  poly,
  ramp,
  ready,
  seed,
  smooth,
  spray,
} from "./ink.js";
import { overStreet } from "./chase.js";
import { abyss } from "./fall.js";
import { matchProfile, rearRegistration, rushDrawing } from "./registration.js";
import { tyreSpray } from "./reflections.js";
import { skyline } from "./rail.js";

function road(film, t, track, level) {
  const { g, w, h, images } = film;
  skyline(g, images.rails, w, h, t, ramp(4, 0, t), 0.71, 1.32);
  g.fillStyle = "#08152269";
  g.fillRect(-w, -h, w * 3, h * 2);
  g.fillStyle = "#10112d";
  g.fillRect(-w, level - 0.07 * h, w * 3, h * 2);
  g.fillStyle = "#345774";
  g.fillRect(-w, level - 0.063 * h, w * 3, h * 0.009);
  g.fillStyle = BLACK;
  g.fillRect(-w, level, w * 3, h);
  for (let i = 0; i < 149; i++) {
    const z = seed(i + 481);
    const x = fract(seed(i + 721) + track * (0.22 + 0.3 * z)) * 1.43 * w - 0.37 * w;
    const y = level + (h - level) * z;
    const len = w * (0.052 + seed(i + 63) * 0.23);
    const radius = 0.4 + h * 0.008 * seed(i + 12) ** 3;
    const c = ["#aba5ff60", "#2b59a7", "#a51357", "#196383", "#413267", "#ff296c83"][i % 6];
    poly(g, c, [x, y, x + len, y - radius, x + len * 0.86, y + radius]);
  }
  glow(g, w * 0.38, level, 0.46 * w, "#5e089d", 0.4);
}

function brakeLight(g, power) {
  for (const [x, y] of [
    [596, 218],
    [1168, 267],
  ]) {
    glow(g, x, y, 207, "#ff1654", 0.2 + 0.72 * power);
    flare(g, x, y, 46 + 88 * power, "#ff2d46", 0.071);
  }
}

function rear(film, s) {
  const { g, w, h, images } = film;
  const t = s - IGNITION;
  const punch = out(ramp(0.32, 0.56, t)) * (1 - ramp(1.48, 1.81, t));
  const charge = ramp(0.87, 1.85, t) ** 2;
  const span = Math.min(h * 1.84, w * 1.7) * (0.97 - 0.25 * charge);
  const unit = span / 1254;
  const base = h * 0.6 + 0.27 * span;
  const x = w * 0.56 - span * 0.61 - 0.095 * w * charge;
  road(film, t, charge, h * 0.7);
  if (!ready(images.slide) || !ready(images.plate)) return;
  g.save();
  g.translate(x, base - 685 * unit);
  g.scale(unit, unit);
  g.translate(0, Math.sin(53 * t) * punch * 3);
  g.drawImage(images.slide, 0, 0, 1254, 721, 0, 0, 1254, 721);
  rearRegistration(g, images.plate);
  brakeLight(g, punch);
  g.restore();
}

// Repaint the spokes in the plane of the tyre. The caliper stays fixed.
function wheel(g, x, y, r, angle) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  disc(g, 0, 0, 0.97, "#070813");
  disc(g, 0, 0, 0.83, "#292e44");
  poly(g, "#bf1840", [0.41, -0.32, 0.72, -0.2, 0.68, 0.25, 0.44, 0.29]);
  g.rotate(angle);
  for (let i = 0; i < 10; i++) {
    g.rotate(TAU / 10);
    poly(g, BLACK, [0, -0.09, 0.91, -0.16, 0.96, 0.08, 0, 0.09]);
    poly(g, "#6b6881", [0.12, 0.01, 0.89, -0.09, 0.89, -0.027, 0, 0.02]);
  }
  disc(g, 0, 0, 0.155, BLACK);
  disc(g, 0, 0, 0.094, "#585a72");
  g.restore();
}

function body(image) {
  const cel = document.createElement("canvas");
  cel.width = 1254;
  cel.height = 475;
  cel.getContext("2d").drawImage(image, 0, 766, 1254, 475, 0, 0, 1254, 475);
  return cel;
}

function slide(film, s, drift) {
  const { g, w, h, images, expose } = film;
  const t = drift ? ramp(LIVE_S4, REVEAL, s) : ramp(IGNITION + 1.83, DAVID, s);
  const speed = drift ? t * 7 + t * t * 5 : t * t * 2;
  const exit = smooth(ramp(0.54, 1, t));
  const pan = out(ramp(0, 0.46, t));
  const zoom = drift ? 1.1 - 0.45 * pan - 0.27 * exit : 2.23 - 0.82 * pan + 0.11 * t;
  const span = Math.min(w * 1.07, h * 1.96) * zoom;
  const unit = span / 1254;
  const x = drift ? w * (0.62 - 0.28 * pan - 0.57 * exit) - span / 2 : w * 0.52 - span * 0.27;
  const floor = Math.min(h * 0.88, h * 0.57 + span * 0.173);
  const y = floor - unit * 450;
  road(film, t * 2, speed, h * 0.615);
  if (!ready(images.slide)) return;
  const pavement = (film.body ??= body(images.slide));
  let pose;
  g.save();
  if (drift) {
    const { tall, photo } = rushDrawing(film);
    pose = matchProfile(film, photo, tall, s - LIVE_S4, x, y, unit);
    g.translate(pose.x, pose.y);
    g.rotate(pose.roll);
    g.scale(pose.scale, pose.scale);
    g.translate(-200, -246);
  } else {
    g.translate(x, y);
    g.scale(unit, unit);
  }
  g.save();
  g.translate(0, 772);
  g.scale(1, -0.69);
  g.globalAlpha = 0.25;
  g.drawImage(pavement, 0, 0);
  g.restore();
  if (drift) {
    const fan = (0.56 + 0.44 * smooth(ramp(0, 0.24, t))) * (1 - smooth(ramp(0.49, 0.83, t)));
    for (let i = TRAIL.length - 1; i >= 0; i--) {
      const n = (i + 1) * fan;
      g.globalAlpha = fan * (0.9 - 0.07 * i);
      g.drawImage(expose(pavement, i), n * 143, n * -21, 1254, 475);
    }
    g.globalAlpha = 1;
  }
  g.drawImage(pavement, 0, 0);
  wheel(g, 380, 343, 97, -speed * 25);
  wheel(g, 1058, 335, 95, -speed * 25);
  for (let i = 0; i < 3; i++) spray(g, 1044, 436, 841, fract(t * 7 + i / 3), 35, 1);
  glow(g, 200, 246, 184, MINT, 0.58);
  flare(g, 200, 246, 144, WHITE, 0.02);
  glow(g, 1221, 201, 155, PINK, 0.69);
  g.restore();
  if (pose && s < DROP + 0.69) {
    // Contact is directly under the front axle in the side drawing.
    const a = pose.scale * Math.cos(pose.roll),
      b = pose.scale * Math.sin(pose.roll);
    tyreSpray(film, s - DROP, pose.x + 180 * a - 194 * b, pose.y + 180 * b + 194 * a);
  }
  focus(g, w * 0.34, h * 0.57, w, h, s, 0.52, drift ? MINT : BLACK, 0.7 + pan, 82);
}

export function avenue(film, s) {
  if (s < IGNITION) {
    const t = ramp(CITY_IN, IGNITION, s);
    abyss(film, t * 12, 0.64 * (1 - smooth(t)), true);
  } else if (s < IGNITION + 1.83) rear(film, s);
  else slide(film, s, false);
  overStreet(film, s);
}

export function drift(film, s) {
  slide(film, s, true);
  if (s < KICK + 0.42) overStreet(film, s);
}
