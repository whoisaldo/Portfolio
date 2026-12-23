// src/world/inside/sheet.js: a painter's sheet: every picture there is in a
// room, laid out in cuts on one canvas (kit.js, pic), and what they are drawn
// with. `cuts`: { name: [x, y, wide, tall] } out of `size`; `letters` as
// harness/glyphs.py makes them. Colours are given as they are wanted, and put
// down as the city's light and lens need them.
import { pot } from "../cel-paint.js";

export function painter(cuts, letters = {}, { size = 1024, fine = 2 } = {}) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size * fine;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.scale(fine, fine);
  const known = new Map();
  const C = (hex) => {
    if (!known.has(hex)) known.set(hex, `rgb(${pot(hex).map((v) => Math.round(Math.min(1, Math.max(0, v)) ** (1 / 2.2) * 255)).join(",")})`);
    return known.get(hex);
  };
  const path = (pts) => {
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  };
  return {
    canvas,
    c,
    C,
    /** Everything `draw(wide, tall)` does, kept inside a cut. */
    cut(name, draw) {
      const [x, y, w, h] = cuts[name];
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
      draw(w, h);
      c.restore();
    },
    fill(hex, x, y, w, h) {
      c.fillStyle = C(hex);
      c.fillRect(x, y, w, h);
    },
    poly(hex, pts) {
      c.fillStyle = C(hex);
      path(pts);
      c.closePath();
      c.fill();
    },
    line(hex, wide, pts, shut = false) {
      c.strokeStyle = C(hex);
      c.lineWidth = wide;
      c.lineJoin = c.lineCap = "round";
      path(pts);
      if (shut) c.closePath();
      c.stroke();
    },
    disc(hex, x, y, r, ry = r) {
      c.fillStyle = C(hex);
      c.beginPath();
      c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2);
      c.fill();
    },
    ring(hex, x, y, r, wide) {
      c.strokeStyle = C(hex);
      c.lineWidth = wide;
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.stroke();
    },
    /** A word, `tall` to the em, from (x, y) its baseline, or centred on x. */
    say(key, x, y, tall, hex, { mid = false, edge = null, thick = 8 } = {}) {
      const [w, d] = letters[key];
      const k = tall / 100;
      c.save();
      c.translate(x - (mid ? (w * k) / 2 : 0), y);
      c.scale(k, k);
      const p = new Path2D(d);
      if (edge) {
        c.lineWidth = thick / k;
        c.lineJoin = "round";
        c.strokeStyle = C(edge);
        c.stroke(p);
      }
      c.fillStyle = C(hex);
      c.fill(p);
      c.restore();
    },
  };
}
/** Where a cut is on its sheet, as a face's four corners want it. */
export const cornersOf = (cuts, name, size = 1024) => {
  const [x, y, w, h] = cuts[name];
  return [[x / size, 1 - (y + h) / size], [(x + w) / size, 1 - (y + h) / size], [(x + w) / size, 1 - y / size], [x / size, 1 - y / size]];
};
