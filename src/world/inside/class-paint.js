// src/world/inside/class-paint.js: what shows in the class at Arasaka Academy:
// the palms behind the glass, and the Academy's own mark and name, as they are
// over its doors in the street (academy-paint.js).
import * as Academy from "../academy-paint.js";
import { painter } from "./sheet.js";

export const CUTS = { jungle: [0, 0, 1024, 420], mark: [0, 424, 300, 300], arasaka: [304, 424, 720, 105], academy: [304, 533, 720, 105], lesson: [304, 642, 340, 240] };
const roll = (i) => { const s = Math.sin(i * 127.1 + 3.1) * 43758.5453; return s - Math.floor(s); };

export function drawClass() {
  const { canvas, c, cut, fill, poly, line, ring, disc } = painter(CUTS, {}, { fine: 2 });
  fill("#000000", 0, 0, 1024, 1024);
  // Palms, three deep, the near ones dark: the light is behind them.
  cut("jungle", (w, h) => {
    fill("#8ff4dc", 0, 0, w, h);
    for (let i = 0; i < 60; i++) fill(i % 2 ? "#6fe6d0" : "#b4fff0", roll(i) * w, roll(i + 90) * h, 30 + roll(i + 40) * 90, 14 + roll(i + 7) * 50);
    const frond = (x, y, long, angle, hex, thin) => {
      const [dx, dy] = [Math.cos(angle), Math.sin(angle)];
      const at = (u) => [x + dx * long * u, y + dy * long * u + long * 0.55 * u * u];
      for (let k = 1; k < 13; k++) {
        const [a, b] = at(k / 13);
        const q = long * 0.34 * Math.sin((k / 13) * Math.PI * 0.86 + 0.3);
        for (const s of [1, -1]) poly(hex, [[a, b], [a + dx * 5 - dy * s * 3, b + dy * 5 + dx * s * 3], [a + dx * q * 0.6 - dy * s * q, b + dy * q * 0.6 + dx * s * q + q * 0.5]]);
      }
      line(hex, thin, Array.from({ length: 9 }, (_, k) => at(k / 8)));
    };
    for (const [n, hex, every, long, thick] of [[1, "#3fc4b4", 74, 120, 7], [2, "#1f8f8a", 112, 170, 11], [3, "#0b4a50", 168, 230, 17]]) {
      for (let x = -30 + n * 20, i = 0; x < w + 60; x += every * (0.7 + roll(n * 31 + i) * 0.7), i++) {
        const top = h * (0.18 + 0.2 * roll(n * 50 + i)) + (3 - n) * 26;
        line(hex, thick, [[x + 14 * roll(i), h], [x + 6, (h + top) / 2], [x, top]]);
        for (let k = 0; k < 9; k++) frond(x, top, long * (0.7 + 0.4 * roll(n * 7 + i * 9 + k)), -2.95 + k * 0.36 + 0.15 * roll(k + i), hex, thick * 0.35);
      }
      for (let i = 0; i < 26; i++) { const x = roll(n * 80 + i) * w; const t = 30 + n * 18 * roll(n * 60 + i); poly(hex, [[x, h], [x + 9, h - t], [x + 20, h]]); poly(hex, [[x + 8, h], [x + 24, h - t * 0.8], [x + 30, h]]); }
    }
  });
  const from = Academy.drawAcademy();
  const k = from.width / Academy.SHEET;
  Academy.drawTree(c, CUTS.mark, "#ffffff");
  for (const name of ["arasaka", "academy"]) {
    const [sx, sy, sw, sh] = Academy.CUTS[name];
    const [x, y, w, h] = CUTS[name];
    c.drawImage(from, sx * k, sy * k, sw * k, sh * k, x, y, w, h);
  }
  // The lesson: breathe in, breathe out.
  cut("lesson", (w, h) => {
    fill("#062a30", 0, 0, w, h);
    for (let i = 0; i < 5; i++) ring(i % 2 ? "#2f9aa4" : "#8ff8ff", w / 2, h / 2, 20 + i * 21, i === 4 ? 4 : 2);
    line("#8ff8ff", 3, Array.from({ length: 60 }, (_, i) => [10 + i * 5.4, h / 2 + 46 * Math.sin(i * 0.31)]));
    disc("#f0ffff", w / 2, h / 2, 9);
  });
  return canvas;
}
