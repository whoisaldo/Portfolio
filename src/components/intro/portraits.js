import { DAVID, DROP, LUCY, PLANT } from "../../lib/cues.js";
import {
  BLACK,
  MINT,
  PINK,
  TAU,
  WHITE,
  YELLOW,
  clamp,
  flare,
  glow,
  mix,
  out,
  place,
  poly,
  rain,
  ramp,
  ready,
  smooth,
} from "./ink.js";

function panel(g, points, width) {
  g.save();
  g.lineWidth = width;
  g.strokeStyle = BLACK;
  g.beginPath();
  g.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) g.lineTo(points[i], points[i + 1]);
  g.closePath();
  g.stroke();
  g.clip();
}

// The iris stays fixed. An upper lid opens from the lower lash line,
// with the eyebrow extending past the corner of the eye.
function eyelid(g, amount) {
  if (amount <= 0) return;
  g.save();
  g.globalAlpha = clamp(amount * 6);
  // Follow both halves of the lower lash. At rest its edge curves
  // around the iris rather than leaving a slit of white at the corner.
  const left = mix(170, 271, amount);
  const mid = mix(92, 262, amount);
  const right = mix(80, 236, amount);
  const corner = mix(98, 176, amount);
  g.beginPath();
  g.moveTo(122, 256);
  g.bezierCurveTo(149, left, 264, mid + 35 * amount, 354, mid);
  g.bezierCurveTo(427, right, 455, corner, 473, 111);
  g.lineTo(549, 51);
  g.bezierCurveTo(352, 32, 130, 110, 122, 256);
  g.fillStyle = "#575da0";
  g.fill();
  g.beginPath();
  g.moveTo(117, 252);
  g.bezierCurveTo(158, left - 11, 257, mid + 35 * amount - 24, 354, mid - 11);
  g.bezierCurveTo(417, right - 15, 450, corner - 19, 470, 103);
  g.lineTo(556, 50);
  g.lineTo(476, 118);
  g.bezierCurveTo(464, corner + 4, 431, right + 6, 357, mid + 6);
  g.bezierCurveTo(262, mid + 35 * amount + 6, 149, left + 2, 117, 252);
  g.fillStyle = BLACK;
  g.fill();
  poly(g, "#951941", [466, 106, 554, 53, 520, 91, 468, 117]);
  g.restore();
}

function closeUp(g, film, box, david, t) {
  const [x, y, w, h] = box;
  const zoom = 1 + (david ? 0.09 + 0.34 * t ** 2 : 0.015 + 0.26 * smooth(t));
  const cel = david
    ? film.cel("david", { move: [0.05 - 0.1 * t, 0.01, 0.12 * t], still: 0.51, centre: [0.53, 0.44], lamp: { at: [0.53, 0.45, 0.55], ink: MINT, power: 0.85 * out(ramp(0.22, 0.84, t)), step: 0.42, reach: 0.25 + 0.5 * t }, shade: { ink: "#8a6fc0", power: 0.3 } })
    : film.cel("lucy", { move: [0.03 - 0.06 * t, 0.012, 0.1 * t], still: 0.2, centre: [0.52, 0.42], lamp: { at: [0.05 + 0.3 * t, -0.1, 0.9], ink: "#c4e2ff", power: 0.6 * smooth(ramp(0.05, 0.4, t)), step: 0.66 }, shade: { ink: "#6a6cc8", power: 0.25 } });
  const layout = place(g, cel, x, y, w, h, 0.5, david ? 0.48 : 0.42, zoom);
  g.save();
  g.translate(layout.left, layout.top);
  g.scale(layout.width / 622, layout.height / 350);
  if (david) {
    const power = out(ramp(0.22, 0.84, t));
    const a = 2.2 * t;
    const r = 27 - power * 11;
    g.strokeStyle = "#ffe474";
    g.lineWidth = 1.25;
    for (let i = 0; i < 3; i++) {
      g.beginPath();
      g.arc(330, 155, r, a + 2.1 * i, a + 2.1 * i + 1.34);
      g.stroke();
    }
    glow(g, 339, 161, 125, MINT, 0.52 * power);
    const l = power * 327;
    poly(g, "#50ff77", [331, 153, 335 + l, 155 + l * 0.12, 364, 166, 330, 157]);
    poly(g, WHITE, [329, 155, 335 + l * 0.73, 155 + l * 0.12, 353, 161]);
    flare(g, 330, 155, 5 + 54 * power, MINT, 0.19);
  } else {
    const opened = smooth(ramp(0.035, 0.24, t));
    eyelid(g, 1 - opened);
    const light = Math.sin(Math.PI * ramp(0.14, 0.84, t));
    glow(g, 320, 150, 76, "#77bfff", light * 0.77);
    flare(g, 335, 135, 33 * light ** 4, "#aaf7ff", -0.24);
    // A reflection crosses the cornea, below the moon.
    const u = ramp(0.48, 0.94, t);
    const px = 190 + u * 215;
    const py = 199 + 13 * Math.sin(u * Math.PI);
    const intensity = Math.sin(u * Math.PI);
    poly(g, PINK, [px - 62 * intensity, py + 4, px, py - 2, px + 16 * intensity, py, px, py + 2]);
    glow(g, px, py, 27, PINK, intensity);
  }
  g.restore();
}

function profile(g, film, box, david, t) {
  const [x, y, w, h] = box;
  const cel = david
    ? film.cel("davidFace", { move: [0.09 - 0.18 * t, 0, 0.08 * t], still: 0.56, lamp: { at: [0.42, 0.48, 0.75], ink: MINT, power: 0.8 * out(ramp(0.08, 0.88, t)), step: 0.4, reach: 0.2 + 0.4 * t }, shade: { ink: "#7a66c0", power: 0.35 } })
    : film.cel("lucyFace", { move: [0.09 - 0.18 * t, 0, 0.06 * t], still: 0.66, lamp: { at: [-0.5 + 0.5 * t, 0.12, 0.95], ink: "#c8e6ff", power: 0.75, step: 0.6 }, shade: { ink: "#565ab8", power: 0.4 } });
  const layout = place(g, cel, x, y, w, h, david ? 0.9 : 0.1, david ? 0.48 : 0.37, 1.03 + 0.09 * t);
  g.save();
  g.translate(layout.left, layout.top);
  g.scale(layout.width / 259, layout.height / 460);
  if (david) {
    const power = out(ramp(0.08, 0.88, t));
    poly(g, MINT, [151, 221, 138, 217, 149 - 189 * power, 197, 141, 222]);
    glow(g, 144, 220, 23, MINT, power * 0.98);
    flare(g, 47, 254, 9 * Math.sin(t * Math.PI), YELLOW);
  } else {
    // Three loose strands follow the wind past the cheek.
    for (let i = 0; i < 3; i++) {
      const v = 18 * Math.sin(t * 8 - i);
      g.beginPath();
      g.moveTo(225 + i * 6, 130 + i * 24);
      g.bezierCurveTo(153, 285, 122 + v, 247 + i * 24, 76 - i * 8 + v, 325 + i * 17);
      g.bezierCurveTo(123 + v, 256 + i * 24, 158, 288, 225 + i * 6, 130 + i * 24);
      g.fillStyle = ["#ebcdff", "#a1e5ff", "#e989d2"][i];
      g.fill();
    }
    const glint = Math.sin(Math.PI * ramp(0.38, 0.94, t));
    glow(g, 141, 160, 27, "#8ebdff", glint * 0.72);
    flare(g, 138, 156, glint * 11, "#c8f5ff", 0.12);
  }
  g.restore();
  if (!david) rain(g, x + w, y + h, t * 0.29, 0.49);
}

export function portraits(film, s, david) {
  const { g, w, h, images } = film;
  const t = david ? ramp(DAVID, DROP, s) : ramp(LUCY, PLANT, s);
  const face = david ? images.davidFace : images.lucyFace;
  const eye = david ? images.david : images.lucy;
  if (!ready(face) || !ready(eye)) {
    if (ready(face)) profile(g, film, [0, 0, w, h], david, t);
    else if (ready(eye)) closeUp(g, film, [0, 0, w, h], david, t);
    return;
  }

  const f = david ? out(ramp(0, 0.33, t)) : out(ramp(0.19, 0.47, t));
  const split = david ? 1 - f : f;
  const gap = Math.max(4, Math.min(w, h) * 0.014);
  const color = david ? MINT : PINK;
  if (w > h * 1.15) {
    // On the second beat the eye cuts across the face in the reverse
    // direction. Neither panel ever has to stretch its source drawing.
    const a = david ? mix(0.42, 1.1, split) * w : mix(1.1, 0.66, split) * w;
    const b = a - w * 0.095;
    if (david) {
      profile(g, film, [0, 0, a, h], true, t);
      panel(g, [a, 0, w, 0, w, h, b, h], gap * 2);
      closeUp(g, film, [b, 0, Math.max(w - b, 0.66 * w), h], true, t);
    } else {
      closeUp(g, film, [0, 0, a, h], false, t);
      panel(g, [a, 0, w, 0, w, h, b, h], gap * 2);
      profile(g, film, [b, 0, Math.max(w - b, 0.43 * w), h], false, t);
    }
    g.restore();
    poly(g, color, [a, 0, a + gap * 0.24, 0, b, h]);
  } else {
    const a = (david ? mix(0.57, 1.14, split) : mix(-0.02, 0.64, split)) * h;
    const b = a - 0.12 * h;
    profile(g, film, [0, 0, w, Math.max(a, 0.58 * h)], david, t);
    panel(g, [0, a, w, b, w, h, 0, h], gap * 2);
    closeUp(g, film, [0, b, w, Math.max(h - b, 0.48 * h)], david, t);
    g.restore();
    poly(g, color, [0, a, w, b, w, b + gap * 0.28]);
  }
}
