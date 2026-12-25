// src/world/inside/lucy-flat-paint.js: what hangs and shows in Lucy's flat: the
// Moon over her bed, and small ones of it wherever there was room; her screens;
// the city in the window.
import { LETTERS } from "./lucy-flat-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  moon: [0, 0, 420, 420], ticket: [424, 0, 200, 290], walk: [628, 0, 190, 270], map: [822, 0, 202, 202], net: [424, 294, 200, 126], code: [628, 274, 190, 146], cam: [822, 206, 202, 126], face: [822, 336, 202, 84],
  city: [0, 424, 1024, 400], label: [0, 828, 200, 60], knock: [204, 828, 180, 54],
};
const roll = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };

export function drawLucyFlat() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS, { fine: 2 });
  /** The Moon, `r` wide: its seas, and holes with a lit lip. */
  const moon = (x, y, r, light, sea, dark, seed = 1) => {
    disc(light, x, y, r);
    for (const [u, v, a, b] of [[-0.35, -0.3, 0.3, 0.24], [-0.05, -0.42, 0.2, 0.16], [0.22, -0.22, 0.24, 0.2], [0.42, -0.02, 0.17, 0.22], [-0.5, 0.05, 0.2, 0.34], [-0.2, 0.28, 0.16, 0.13], [0.3, 0.2, 0.14, 0.11]]) disc(sea, x + u * r, y + v * r, a * r, b * r);
    for (let i = 0; i < 34; i++) {
      const [a, d] = [roll(i + seed) * 6.283, 0.95 * Math.sqrt(roll(i + seed + 40))];
      const q = r * (0.015 + 0.05 * roll(i + seed + 80) ** 2) * (1.1 - d * 0.5);
      const [cx, cy] = [x + Math.cos(a) * d * r * 0.93, y + Math.sin(a) * d * r * 0.93];
      disc(dark, cx, cy, q);
      disc(light, cx + q * 0.3, cy + q * 0.3, q * 0.74);
    }
  };
  cut("moon", (w, h) => {
    fill("#0d0a24", 0, 0, w, h);
    for (let i = 0; i < 90; i++) fill(i % 5 ? "#8f86c8" : "#ffffff", roll(i) * w, roll(i + 200) * h, 1.6 + (i % 7 === 0 ? 1.6 : 0), 1.6);
    moon(w * 0.5, h * 0.47, 158, "#efe9f6", "#b3a6d0", "#8f82b4");
    say("moon", 22, h - 22, 32, "#efe9f6");
    line("#ff4fa8", 3, [[22, h - 58], [120, h - 58]]);
  });
  cut("ticket", (w, h) => {
    fill("#2a1450", 0, 0, w, h);
    fill("#ff4fa8", 0, 0, w, 58);
    say("one", 16, 40, 34, "#1a0c34");
    moon(w * 0.62, 150, 62, "#ffe2f4", "#e89ccc", "#b86aa4", 9);
    poly("#ffd0ee", [[20, 262], [64, 196], [78, 206], [40, 268]]);
    poly("#ff9a3c", [[20, 262], [40, 268], [14, 286]]);
    poly("#ffffff", [[64, 196], [92, 172], [78, 206]]);
    say("moon", 84, 276, 17, "#ffd0ee");
  });
  cut("walk", (w, h) => {
    fill("#11162e", 0, 0, w, h);
    fill("#c8c2b4", 0, h - 78, w, 78);
    for (let i = 0; i < 14; i++) disc("#8f8878", roll(i) * w, h - 70 + roll(i + 9) * 62, 5 + roll(i + 30) * 9, 2.4);
    disc("#3f7fb0", 146, 52, 26);
    disc("#c8e8f0", 140, 46, 13, 7);
    // Somebody in a white suit, a long way from anything.
    poly("#f0eef4", [[84, 196], [82, 150], [90, 138], [112, 138], [120, 150], [118, 196], [106, 196], [102, 170], [98, 196]]);
    disc("#f0eef4", 101, 126, 16);
    disc("#e8a83c", 104, 126, 10, 9);
    fill("#b8b4c4", 74, 142, 12, 32);
    say("walk", w / 2, 22, 17, "#f0eef4", { mid: true });
  });
  cut("map", (w, h) => {
    fill("#1c1440", 0, 0, w, h);
    ring("#8f7ae0", w / 2, h / 2 - 8, 78, 2);
    for (const r of [26, 52]) ring("#5a48a8", w / 2, h / 2 - 8, r, 1.4);
    for (let i = 0; i < 6; i++) line("#5a48a8", 1.4, [[w / 2 - 78 * Math.cos(i * 0.52), h / 2 - 8 - 78 * Math.sin(i * 0.52)], [w / 2 + 78 * Math.cos(i * 0.52), h / 2 - 8 + 78 * Math.sin(i * 0.52)]]);
    line("#ff4fa8", 3, [[60, 128], [84, 100], [118, 92], [140, 62]]);
    disc("#ff4fa8", 140, 62, 6);
    say("sea", w / 2, h - 8, 17, "#c9b8ff", { mid: true });
  });
  cut("net", (w, h) => {
    fill("#07142a", 0, 0, w, h);
    for (let i = 0; i < 26; i++) line(i % 4 ? "#2f8fd0" : "#ff4fa8", 1.5, [[w / 2, h / 2], [w / 2 + Math.cos(i * 0.79) * (30 + roll(i) * 90), h / 2 + Math.sin(i * 0.79) * (16 + roll(i) * 50)]]);
    for (let i = 0; i < 26; i++) disc(i % 4 ? "#8fe8ff" : "#ff8fd0", w / 2 + Math.cos(i * 0.79) * (30 + roll(i) * 90), h / 2 + Math.sin(i * 0.79) * (16 + roll(i) * 50), 3);
    disc("#ffffff", w / 2, h / 2, 6);
  });
  cut("code", (w, h) => {
    fill("#120a2c", 0, 0, w, h);
    fill("#8f6aff", 0, 0, w, 16);
    say("run", 8, 14, 15, "#120a2c");
    for (let i = 0; i < 11; i++) for (let j = 0, x = 10 + (i % 4) * 12; j < 4 && x < w - 20; j++) { const q = 10 + roll(i * 7 + j) * 44; fill(["#c9b8ff", "#6fe8ff", "#ff8fd0", "#6a58b8"][(i + j) % 4], x, 26 + i * 11, q, 5); x += q + 7; }
  });
  cut("cam", (w, h) => {
    fill("#0a2230", 0, 0, w, h);
    for (let i = 0; i < 9; i++) { const t = 26 + roll(i + 3) * 70; fill(i % 2 ? "#123a4c" : "#0e2c3c", i * 24, h - t, 22, t); for (let y = h - t + 6; y < h - 4; y += 9) if (roll(i + y) > 0.4) fill("#6fe8ff", i * 24 + 4 + roll(y) * 10, y, 5, 3); }
    line("#ff5a4a", 2, [[84, 40], [84, 30], [94, 30]]);
    line("#ff5a4a", 2, [[128, 40], [128, 30], [118, 30]]);
    line("#ff5a4a", 2, [[84, 70], [84, 80], [94, 80]]);
    line("#ff5a4a", 2, [[128, 70], [128, 80], [118, 80]]);
  });
  cut("face", (w, h) => {
    fill("#1a0c34", 0, 0, w, h);
    line("#ff4fa8", 2.5, Array.from({ length: 40 }, (_, i) => [6 + i * 5, h / 2 + 26 * Math.sin(i * 0.9) * Math.sin(i * 0.16) * (0.4 + roll(i))]));
  });
  // Night City from high up: a wall of it, violet, a great deal of it lit.
  cut("city", (w, h) => {
    fill("#1a1048", 0, 0, w, h);
    fill("#2e1a70", 0, h * 0.34, w, h);
    fill("#55268c", 0, h * 0.58, w, h);
    fill("#8a3496", 0, h * 0.78, w, h);
    for (const [n, base, wide, low, tall, body, lights] of [[1, 0, 52, 90, 210, ["#241660", "#2c1a6c"], ["#7f6ad0", "#b87ae0"]], [2, 0, 84, 60, 230, ["#170f44", "#1c124c"], ["#ffcf7a", "#ff7ac0", "#7ae8ff"]], [3, 0, 150, 30, 130, ["#0e0930", "#120b38"], ["#ffd890", "#ff5ab0", "#5ae0ff", "#ffffff"]]]) {
      for (let x = -20, i = 0; x < w; i++) {
        const [bw, bh] = [wide * (0.6 + roll(n * 40 + i) * 0.8), low + tall * roll(n * 70 + i * 3)];
        fill(body[i % 2], x, h - bh - base, bw, bh + base);
        const s = 5 + n * 2;
        for (let y = h - bh - base + 8; y < h - 4; y += s) for (let xx = x + 5; xx < x + bw - 6; xx += s * 0.95) if (roll(xx * 1.7 + y * 3.1 + n) > 0.62) fill(lights[Math.floor(roll(xx + y * 7) * lights.length)], xx, y, s * 0.45, s * 0.4);
        if (roll(n * 90 + i) > 0.6) fill(["#ff3f9e", "#2fe0ff", "#b06aff", "#ffb02e"][i % 4], x + bw * 0.3, h - bh - base + 14, 6 + n * 3, bh * 0.4);
        x += bw + 2 + roll(i + n) * 16;
      }
    }
  });
  cut("label", (w, h) => {
    fill("#120a2c", 0, 0, w, h);
    say("luna", w / 2, 45, 44, "#ff8fd0", { mid: true });
  });
  cut("knock", (w, h) => {
    fill("#e8d8ff", 0, 0, w, h);
    say("nope", w / 2, 38, 30, "#2a1450", { mid: true });
  });
  return canvas;
}
