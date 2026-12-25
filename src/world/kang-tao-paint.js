// src/world/kang-tao-paint.js: what is written on Kang Tao's tower, on one
// sheet, white on nothing: 康陶 Kang Tao as its mark has it (the two characters
// cut out of a leaning bar, the name after them in one line), the line under
// it, what it says of itself, and the smart pistol it is known for.
import { LETTERS } from "./kang-tao-letters.js";

export const SHEET = [1024, 512];
/** Where each thing is on it: x, y, width, height. */
export const CUTS = { name: [0, 0, 1024, 168], tag: [0, 172, 760, 64], slogan1: [0, 240, 512, 60], slogan2: [0, 304, 620, 60], kang: [768, 172, 120, 120], tao: [892, 172, 120, 120], gun: [640, 300, 384, 212] };

const put = (c, name, x, y, size) => {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.fill(new Path2D(LETTERS[name][1]));
  c.restore();
};

/** The pistol, its muzzle to the right: one long slab of a slide, the frame
 *  under it with its sensor block, a round guard, a raked grip. */
function gun(c, x, y, s) {
  const poly = (pts) => {
    c.beginPath();
    pts.forEach(([a, b]) => c.lineTo(x + a * s, y + b * s));
    c.closePath();
    c.fill();
  };
  // The slide, stepped at its nose, a sight at each end.
  poly([[3, 7], [8, 7], [9, 4], [13, 4], [14, 7], [78, 7], [79, 4.5], [82, 4.5], [83, 7], [91, 8], [95, 12], [95, 20], [3, 20], [1, 15]]);
  // The frame, and the grip raked back from it.
  poly([[5, 21.5], [95, 21.5], [92, 32], [66, 32], [62, 27.5], [34, 28], [31, 34], [23, 63], [21, 65], [1, 65], [0, 62], [9, 33], [4, 27]]);
  // The guard: a band round nothing.
  c.lineWidth = 3.1 * s;
  c.lineJoin = "round";
  c.strokeStyle = "#fff";
  c.beginPath();
  for (const [a, b] of [[32, 30], [30.5, 40], [34, 43.5], [47, 43.5], [54, 38], [57, 29]]) c.lineTo(x + a * s, y + b * s);
  c.stroke();
  poly([[38, 27], [42.5, 27], [41, 34], [37.5, 38], [36.5, 37.5], [38.5, 33]]);
  c.globalCompositeOperation = "destination-out";
  // Cut: the port, the grooves by the hammer, the sensor's lens, the grip.
  poly([[42, 10], [58, 10], [56, 14.5], [41, 14.5]]);
  for (let i = 0; i < 5; i++) poly([[8 + i * 4.2, 9.5], [10 + i * 4.2, 9.5], [8 + i * 4.2, 18], [6 + i * 4.2, 18]]);
  poly([[76, 24.5], [89, 24.5], [88, 28.5], [75, 28.5]]);
  poly([[64, 15.5], [90, 15.5], [90, 16.8], [64, 16.8]]);
  for (let i = 0; i < 4; i++) poly([[12.5 - i * 1.9, 37 + i * 6], [22.5 - i * 1.9, 37 + i * 6], [22 - i * 1.9, 39 + i * 6], [12 - i * 1.9, 39 + i * 6]]);
  c.globalCompositeOperation = "source-over";
}

export function drawKangTao() {
  const canvas = document.createElement("canvas");
  [canvas.width, canvas.height] = SHEET;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.fillStyle = "#fff";
  // The bar, and the characters out of it.
  const k = 1.16;
  c.beginPath();
  for (const [x, y] of [[22, 6], [285, 6], [262, 130], [0, 130]]) c.lineTo(x, y);
  c.fill();
  c.globalCompositeOperation = "destination-out";
  c.save();
  c.transform(1, 0, -0.17, 1, 34, 111);
  put(c, "kangtao", 0, 0, k * 0.93);
  c.restore();
  c.globalCompositeOperation = "source-over";
  put(c, "latin", 270, 128, k * 0.985);
  put(c, "tag", 100, 220, 1);
  c.fillRect(0, 203, 82, 5);
  c.fillRect(676, 203, 82, 5);
  // "This is Kang Tao." and "This is intelligence.", a line each.
  put(c, "slogan1", 2, 284, 1.42);
  put(c, "slogan2", 2, 348, 1.42);
  put(c, "kang", 772, 276, 1.12);
  put(c, "tao", 896, 276, 1.12);
  gun(c, 650, 318, 3.75);
  return canvas;
}
