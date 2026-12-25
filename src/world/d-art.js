// src/world/d-art.js: D's face, as the city's screens show it (takeover.js).
//
// Three cuts of one face on one sheet: wide, the two green eyes in the stain
// with the hair hanging over them; tall, the head and the white collar; and a
// strip, one eye to the other, for the longest boards. Flat inks, every edge
// cut: drawn once in the browser.
export const SHEET = [1280, 768];
/** Each cut's place on it, pixels from the top left. */
export const CUTS = { wide: [0, 0, 768, 512], tall: [768, 0, 512, 768], strip: [0, 512, 768, 256] };

const C = {
  back: "#ff2f8e", bar: "#c40f66", ink: "#0a0716", hair: "#1c2c40", dark: "#101829", sheen: "#35506b",
  skin: "#f4e2cf", shade: "#c786a4", stain: "#d23a54", deep: "#7d1d30", white: "#eef2f5", dim: "#a7b3c6",
  green: "#7df050", mid: "#46b436", rim: "#12331a", red: "#cf3b38", collar: "#e9ecee", fold: "#9aa3bd", denim: "#3f6fc4", suit: "#1d1e2c",
};

const poly = (c, fill, points) => {
  c.fillStyle = fill;
  c.beginPath();
  points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
  c.closePath();
  c.fill();
};
/** A lock: from its root to its point, bowed by `bow`, `w` wide at the root. */
const lock = (c, [x0, y0], [x1, y1], w, bow, fill, line = 0) => {
  const [dx, dy] = [x1 - x0, y1 - y0];
  const l = Math.hypot(dx, dy) || 1;
  const [nx, ny] = [-dy / l, dx / l];
  const mid = [(x0 + x1) / 2 + nx * bow, (y0 + y1) / 2 + ny * bow];
  c.beginPath();
  c.moveTo(x0 - nx * w, y0 - ny * w);
  c.quadraticCurveTo(mid[0] - nx * w * 0.8, mid[1] - ny * w * 0.8, x1, y1);
  c.quadraticCurveTo(mid[0] + nx * w * 0.8, mid[1] + ny * w * 0.8, x0 + nx * w, y0 + ny * w);
  c.closePath();
  c.fillStyle = fill;
  c.fill();
  if (line) {
    c.lineWidth = line;
    c.strokeStyle = C.ink;
    c.stroke();
  }
};
const line = (c, points, w, stroke = C.ink) => {
  c.lineWidth = w;
  c.strokeStyle = stroke;
  c.lineJoin = "round";
  c.lineCap = "round";
  c.beginPath();
  points.forEach(([x, y], i) => c[i ? "lineTo" : "moveTo"](x, y));
  c.stroke();
};

/** An eye about (x, y), `r` half as wide, its outer corner to the `s` side. */
function eye(c, x, y, r, s) {
  const p = (u, v) => [x + u * r * s, y + v * r];
  poly(c, C.deep, [p(-1.25, 0.2), p(-0.9, -0.5), p(0, -0.78), p(1.1, -0.56), p(1.34, -0.1), p(1.05, 0.44), p(0.1, 0.74), p(-0.8, 0.56)]);
  const shape = () => {
    c.beginPath();
    c.moveTo(...p(-1.08, 0.2));
    c.quadraticCurveTo(...p(-0.5, -0.42), ...p(0.2, -0.4));
    c.quadraticCurveTo(...p(0.8, -0.38), ...p(1.14, -0.14));
    c.quadraticCurveTo(...p(0.7, 0.42), ...p(0.05, 0.44));
    c.quadraticCurveTo(...p(-0.6, 0.44), ...p(-1.08, 0.2));
    c.closePath();
  };
  c.save();
  shape();
  c.clip();
  poly(c, C.white, [p(-1.3, -1), p(1.3, -1), p(1.3, 1), p(-1.3, 1)]);
  poly(c, C.dim, [p(-1.3, -1), p(1.3, -1), p(1.3, -0.12), p(0.2, -0.16), p(-1.3, 0.16)]);
  const disc = (d, fill, dy = 0) => {
    c.fillStyle = fill;
    c.beginPath();
    c.arc(x - 0.04 * r * s, y - 0.02 * r + dy * r, d * r, 0, 7);
    c.fill();
  };
  disc(0.52, C.rim);
  disc(0.45, C.mid);
  disc(0.45, C.green, 0.12);
  disc(0.3, C.mid);
  disc(0.25, C.green, 0.05);
  disc(0.135, C.ink);
  c.restore();
  shape();
  c.lineWidth = r * 0.05;
  c.strokeStyle = C.ink;
  c.stroke();
  // The lid, heavy; the tired lines under.
  line(c, [p(-1.12, 0.2), p(-0.5, -0.27), p(0.2, -0.42), p(0.85, -0.32), p(1.26, -0.12)], r * 0.13);
  line(c, [p(-0.8, 0.6), p(-0.1, 0.68), p(0.6, 0.56)], r * 0.035);
  line(c, [p(-0.55, 0.76), p(0.05, 0.82), p(0.5, 0.74)], r * 0.028);
}

/** The face between the hair: `k` pixels a unit, the eyes' middle at (0, 0). */
function face(c, k) {
  const q = (list) => list.map(([x, y]) => [x * k, y * k]);
  poly(c, C.skin, q([[-1.52, -2.4], [1.5, -2.4], [1.56, 0.5], [1.36, 1.5], [0.52, 2.52], [-0.42, 2.52], [-1.3, 1.56], [-1.54, 0.5]]));
  poly(c, C.shade, q([[1.16, -2.4], [1.5, -2.4], [1.56, 0.5], [1.36, 1.5], [0.52, 2.52], [0.3, 2.52], [1.02, 1.36], [1.24, 0.3]]));
  // The stain, its foot torn: over the brow, both eyes, and down one cheek.
  poly(c, C.stain, q([[-1.6, -2.4], [0.52, -2.4], [0.44, -1.7], [0.62, -1.32], [0.6, -0.86], [1.12, -0.62], [1.26, -0.12], [1.2, 0.5], [0.98, 0.36], [0.92, 0.62], [0.7, 0.4], [0.52, 0.5], [0.3, 0.3], [0.16, 0.46], [-0.06, 0.3], [-0.2, 0.5], [-0.42, 0.42], [-0.5, 0.74], [-0.66, 0.6], [-0.78, 1.02], [-0.94, 0.9], [-1.02, 1.4], [-1.14, 1.3], [-1.24, 1.84], [-1.6, 1.4]]));
  poly(c, C.deep, q([[-1.6, -2.4], [-1.02, -2.4], [-1.18, -0.9], [-1.36, -0.2], [-1.3, 0.9], [-1.24, 1.84], [-1.6, 1.4]]));
  // The nose's far side, its foot; the brows; the mouth.
  poly(c, C.deep, q([[0.1, -0.7], [0.3, -0.36], [0.2, 0.1], [0.14, 0.36], [0.02, 0.0]]));
  poly(c, C.shade, q([[0.14, 0.4], [0.32, 1.02], [0.06, 1.12]]));
  line(c, q([[-0.18, 1.02], [0.02, 1.14], [0.22, 1.02]]), k * 0.045);
  for (const s of [-1, 1]) {
    eye(c, s * 0.72 * k, 0, 0.42 * k, s);
    poly(c, C.ink, q([[s * 0.2, -0.44], [s * 0.34, -0.56], [s * 0.94, -0.72], [s * 1.36, -0.6], [s * 0.92, -0.6], [s * 0.36, -0.42]]));
  }
  line(c, q([[-0.42, 1.72], [-0.1, 1.76], [0.44, 1.7]]), k * 0.05);
  line(c, q([[0.06, 1.92], [0.1, 1.98]]), k * 0.03);
  // The implant, from the ear down the jaw.
  poly(c, C.ink, q([[-1.56, 0.1], [-1.36, 0.3], [-1.4, 0.72], [-1.2, 1.28], [-1.12, 1.62], [-1.28, 1.58], [-1.56, 0.96]]));
}

function wide(c, w, h, k, up) {
  poly(c, C.dark, [[0, 0], [w, 0], [w, h], [0, h]]);
  c.translate(w / 2, h * up);
  face(c, k);
  // Curtains of hair to either edge, and strands down over the eyes.
  for (const s of [-1, 1]) {
    poly(c, C.dark, [[s * 1.3 * k, -h], [s * 1.5 * k, -0.2 * k], [s * 1.42 * k, h], [s * w, h], [s * w, -h]]);
    for (const [x, x1, y1, fat, bow, fill] of [[1.5, 1.36, 2.3, 0.2, 0.1, C.hair], [1.86, 1.72, 2.8, 0.22, -0.06, C.hair], [2.26, 2.0, 2.4, 0.18, 0.1, C.dark], [2.6, 2.44, 2.9, 0.24, 0, C.hair], [1.24, 1.18, 1.5, 0.12, 0.08, C.hair]]) lock(c, [s * x * k, -2.9 * k], [s * x1 * k, y1 * k], fat * k, bow * k * s, fill, k * 0.02);
    line(c, [[s * 1.62 * k, -2 * k], [s * 1.5 * k, 1.2 * k]], k * 0.03, C.sheen);
    line(c, [[s * 2.36 * k, -2 * k], [s * 2.2 * k, 1.6 * k]], k * 0.03, C.sheen);
  }
  poly(c, C.dark, [[-1.5 * k, -3 * k], [1.5 * k, -3 * k], [0.9 * k, -1.72 * k], [0.5 * k, -1.9 * k], [0.16 * k, -1.5 * k], [-0.12 * k, -1.96 * k], [-0.6 * k, -1.62 * k], [-1.1 * k, -1.9 * k]]);
  lock(c, [0.36 * k, -2.6 * k], [0.46 * k, 0.86 * k], 0.1 * k, 0.1 * k, C.hair, k * 0.02);
  lock(c, [0.62 * k, -2.6 * k], [0.98 * k, 1.1 * k], 0.11 * k, -0.12 * k, C.hair, k * 0.02);
  lock(c, [-0.7 * k, -2.6 * k], [-1.08 * k, 0.7 * k], 0.1 * k, 0.12 * k, C.hair, k * 0.02);
}

function tall(c, w, h) {
  const k = w * 0.138;
  c.translate(w / 2, h * 0.47);
  // The mass behind the head, standing up and out.
  for (const [a, l, fat] of [[-2.96, 3.0, 0.5], [-2.62, 3.3, 0.6], [-2.28, 3.5, 0.62], [-1.98, 3.75, 0.62], [-1.7, 3.95, 0.62], [-1.42, 3.9, 0.62], [-1.14, 3.7, 0.62], [-0.84, 3.4, 0.6], [-0.52, 3.2, 0.6], [-0.18, 2.95, 0.5], [0.16, 2.6, 0.4], [2.98, 2.6, 0.4]]) lock(c, [Math.cos(a) * 0.7 * k, (Math.sin(a) * 0.7 - 0.5) * k], [Math.cos(a) * l * k, (Math.sin(a) * l - 0.5) * k], fat * k, 0.12 * k, C.dark, k * 0.03);
  // The jacket, its collar, the suit to the chin.
  poly(c, C.denim, [[-3.8 * k, h], [-3.4 * k, 3.6 * k], [-1.6 * k, 2.6 * k], [1.6 * k, 2.6 * k], [3.4 * k, 3.6 * k], [3.8 * k, h]]);
  poly(c, C.suit, [[-1.0 * k, 1.7 * k], [1.0 * k, 1.7 * k], [1.3 * k, h], [-1.3 * k, h]]);
  for (const s of [-1, 1]) {
    poly(c, C.collar, [[s * 0.98 * k, 2.3 * k], [s * 1.7 * k, 2.6 * k], [s * 2.7 * k, 3.5 * k], [s * 2.2 * k, 4.6 * k], [s * 1.2 * k, h], [s * 0.86 * k, h], [s * 0.98 * k, 3.4 * k]]);
    poly(c, C.fold, [[s * 0.98 * k, 2.3 * k], [s * 1.24 * k, 2.42 * k], [s * 1.34 * k, 3.6 * k], [s * 1.0 * k, h], [s * 0.86 * k, h], [s * 0.98 * k, 3.4 * k]]);
    line(c, [[s * 0.98 * k, 2.3 * k], [s * 1.7 * k, 2.6 * k], [s * 2.7 * k, 3.5 * k], [s * 2.2 * k, 4.6 * k]], k * 0.04);
  }
  face(c, k * 0.94);
  poly(c, C.suit, [[-0.98 * k, 2.0 * k], [-0.42 * k, 2.44 * k], [0.5 * k, 2.44 * k], [0.98 * k, 2.0 * k], [0.94 * k, 3.4 * k], [-0.94 * k, 3.4 * k]]);
  line(c, [[-1.0 * k, 1.98 * k], [-0.42 * k, 2.46 * k], [0.5 * k, 2.46 * k], [1.0 * k, 1.98 * k]], k * 0.1, C.red);
  for (const s of [-1, 1]) line(c, [[s * 0.46 * k, 2.5 * k], [s * 0.6 * k, 3.1 * k], [s * 0.34 * k, 3.8 * k]], k * 0.07, C.red);
  // In front: the parting, two long locks, strands.
  poly(c, C.dark, [[-1.62 * k, -0.6 * k], [-1.5 * k, -2.4 * k], [0, -2.7 * k], [1.5 * k, -2.4 * k], [1.62 * k, -0.6 * k], [1.2 * k, -1.5 * k], [0.7 * k, -1.3 * k], [0.24 * k, -1.72 * k], [-0.1 * k, -1.36 * k], [-0.62 * k, -1.62 * k], [-1.2 * k, -1.2 * k]]);
  for (const s of [-1, 1]) {
    lock(c, [s * 1.36 * k, -1.7 * k], [s * 1.5 * k, 3.6 * k], 0.3 * k, -0.2 * k * s, C.hair, k * 0.03);
    lock(c, [s * 1.7 * k, -1.4 * k], [s * 1.94 * k, 2.9 * k], 0.26 * k, -0.14 * k * s, C.dark, k * 0.03);
    lock(c, [s * 1.08 * k, -1.8 * k], [s * 1.2 * k, 1.5 * k], 0.15 * k, -0.1 * k * s, C.hair, k * 0.03);
    line(c, [[s * 1.42 * k, -1.1 * k], [s * 1.56 * k, 1.4 * k]], k * 0.04, C.sheen);
  }
  lock(c, [0.3 * k, -1.9 * k], [0.5 * k, 0.7 * k], 0.11 * k, 0.08 * k, C.hair, k * 0.03);
  lock(c, [-0.5 * k, -1.8 * k], [-0.9 * k, 0.6 * k], 0.11 * k, 0.1 * k, C.hair, k * 0.03);
}

/** The sheet. */
export function drawD(canvas = document.createElement("canvas")) {
  [canvas.width, canvas.height] = SHEET;
  // (Kept off the GPU until it is sent there whole: a canvas that lives on it
  // is painted in the frame that first asks for it, a quarter of a second.)
  const c = canvas.getContext("2d", { willReadFrequently: true });
  const cut = (name, draw) => {
    const [x, y, w, h] = CUTS[name];
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    // Hot pink behind, a few bars of it darker.
    poly(c, C.back, [[0, 0], [w, 0], [w, h], [0, h]]);
    for (let i = 0; i < 9; i++) poly(c, C.bar, [[0, ((i * 0.618) % 1) * h], [w, ((i * 0.618) % 1) * h], [w, ((i * 0.618) % 1) * h + 4 + (i % 4) * 7], [0, ((i * 0.618) % 1) * h + 4 + (i % 4) * 7]]);
    draw(w, h);
    c.restore();
  };
  cut("wide", (w, h) => wide(c, w, h, w * 0.19, 0.46));
  cut("strip", (w, h) => wide(c, w, h, w * 0.17, 0.52));
  cut("tall", (w, h) => tall(c, w, h));
  return canvas;
}
