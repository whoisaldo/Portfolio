// src/world/academy-paint.js: what is written and drawn on Arasaka Academy
// and its street, on one sheet: the names, Arasaka's mark, a class at their
// desks under braindance wreaths, and who is about in the hall. Red is the
// shape, green what glows on it.
import { letter } from "./letters.js";

export const SHEET = 1024;
/** Where each thing is on it: x, y, width, height. */
export const CUTS = {
  arasaka: [0, 0, 1024, 150], academy: [0, 150, 1024, 150], mark: [0, 304, 400, 400],
  militech: [410, 304, 614, 80], kiroshi: [410, 384, 614, 80], petrochem: [410, 464, 614, 80], zetatech: [410, 544, 614, 80], nokota: [410, 624, 614, 80],
  class: [0, 708, 1024, 136], hall: [0, 848, 1024, 176],
};

const SOLID = "#f00";
const LIT = "#ff0";

/** Somebody at a desk, seen from outside: `s` pixels to a head's width. */
function pupil(c, x, foot, s, kind) {
  c.fillStyle = SOLID;
  const head = foot - s * 3.35;
  c.beginPath();
  c.moveTo(x - s * 1.25, foot);
  c.quadraticCurveTo(x - s * 1.3, foot - s * 2, x - s * 0.35, foot - s * 2.35);
  c.lineTo(x + s * 0.35, foot - s * 2.35);
  c.quadraticCurveTo(x + s * 1.3, foot - s * 2, x + s * 1.25, foot);
  c.fill();
  c.fillRect(x - s * 0.2, foot - s * 2.8, s * 0.4, s * 0.6);
  c.beginPath();
  c.ellipse(x, head, s * 0.48, s * 0.62, 0, 0, 7);
  c.fill();
  c.beginPath();
  if (kind % 4 === 0) c.ellipse(x, head - s * 0.05, s * 0.6, s * 0.78, 0, Math.PI * 0.9, Math.PI * 2.1);
  else if (kind % 4 === 1) for (let i = -3; i <= 3; i++) c.lineTo(x + i * s * 0.2, head - s * (i % 2 ? 0.86 : 0.74));
  else if (kind % 4 === 2) c.rect(x - s * 0.62, head - s * 0.55, s * 1.24, s * 1.25);
  else c.ellipse(x, head - s * 0.8, s * 0.26, s * 0.26, 0, 0, 7);
  c.fill();
  // The wreath: a band round the brow, lit, a node at either temple.
  c.fillStyle = LIT;
  c.fillRect(x - s * 0.62, head - s * 0.26, s * 1.24, s * 0.2);
  c.fillRect(x - s * 0.72, head - s * 0.38, s * 0.2, s * 0.44);
  c.fillRect(x + s * 0.52, head - s * 0.38, s * 0.2, s * 0.44);
}

/** Somebody on their feet in the hall, `tall` pixels high. */
function figure(c, x, foot, tall, kind) {
  const s = tall / 100;
  const girl = kind % 2 === 1;
  c.fillStyle = SOLID;
  const poly = (...p) => {
    c.beginPath();
    p.forEach(([a, b]) => c.lineTo(x + a * s, foot - b * s));
    c.fill();
  };
  const step = [7, 4, 9, 3][kind % 4];
  poly([-7, 50], [0, 50], [-step + 3, 2], [-step + 5, 0], [-step - 5, 0]);
  poly([0, 50], [7, 50], [step + 4, 0], [step - 5, 0], [step - 2, 3]);
  if (girl) poly([-7, 58], [7, 58], [11, 36], [-11, 36]);
  poly([-11, 78], [-5, 83], [5, 83], [11, 78], [9, 45], [-9, 45]);
  poly([-11, 79], [-15, 60], [-12, 44], [-8, 45], [-9, 62]);
  poly([11, 79], [15, 62], kind % 3 ? [11, 44] : [20, 52], kind % 3 ? [8, 46] : [18, 47], [9, 62]);
  c.fillRect(x - 2.4 * s, foot - 88 * s, 4.8 * s, 8 * s);
  c.beginPath();
  c.ellipse(x, foot - 92.5 * s, 5.2 * s, 6.8 * s, 0, 0, 7);
  c.fill();
  if (girl) poly([-6.6, 97], [0, 101], [6.6, 97], [7, 82], [3, 84], [-3, 84], [-7, 82]);
  else poly([-6, 91], [-6.2, 98], [-3, 101.5], [3, 102], [6.4, 98.5], [6, 91], [4, 95], [-4, 95.5]);
  if (kind % 3 === 1) poly([10, 58], [19, 58], [19, 42], [10, 42]);
}

/** The Academy's own mark: a tree of three round crowns, in a ring. */
export function drawTree(c, [x, y, w, h], hex) {
  c.save();
  c.translate(x + w / 2, y + h / 2);
  c.scale(w, h);
  c.strokeStyle = c.fillStyle = hex;
  c.lineWidth = 0.058;
  c.beginPath();
  c.arc(0, 0, 0.455, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 0.068;
  for (const path of [[[0, 0.36], [0, -0.12]], [[0, 0.2], [0.17, 0.05]], [[0, 0.2], [-0.17, 0.05]]]) {
    c.beginPath();
    path.forEach(([u, v], i) => (i ? c.lineTo(u, v) : c.moveTo(u, v)));
    c.stroke();
  }
  for (const [u, v, r] of [[0, -0.18, 0.128], [0.225, -0.01, 0.118], [-0.225, -0.01, 0.118]]) {
    c.beginPath();
    c.arc(u, v, r, 0, Math.PI * 2);
    c.fill();
  }
  c.restore();
}

export function drawAcademy(canvas = document.createElement("canvas")) {
  canvas.width = canvas.height = SHEET;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "#000";
  c.fillRect(0, 0, SHEET, SHEET);
  c.strokeStyle = SOLID;
  for (const [name, [x, y, w, h]] of Object.entries(CUTS)) {
    if (name === "mark" || name === "class" || name === "hall") continue;
    const big = h > 100;
    letter(c, name.toUpperCase(), x + w / 2, y + h / 2, w - (big ? 24 : 16), h - (big ? 22 : 16), big ? 1.35 : 1.25);
  }
  drawTree(c, CUTS.mark, SOLID);
  const [kx, ky, kw, kh] = CUTS.class;
  for (let i = 0; i < 9; i++) pupil(c, kx + (kw / 9) * (i + 0.5), ky + kh, 25 + (i * 7) % 5, i * 3 + (i >> 2));
  const [hx, hy, , hh] = CUTS.hall;
  [60, 128, 330, 455, 512, 690, 830, 905].forEach((x, i) => figure(c, hx + x, hy + hh, 158 + ((i * 5) % 4) * 4, i));
  return canvas;
}
