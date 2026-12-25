// src/world/inside/flat-paint.js: the pictures in David's flat: what is out of
// the window, the two boards on the wall that sell them things while they
// sleep, what the door and the washing machine want, and the photograph.
import { LETTERS } from "./flat-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  view: [0, 0, 1024, 400], foods: [0, 404, 280, 280], water: [284, 404, 200, 280], photo: [488, 404, 210, 280], rent: [702, 404, 322, 130], funds: [702, 538, 322, 60],
  jk: [702, 602, 150, 200], moon: [856, 602, 168, 230], news: [488, 688, 210, 130], stripe: [0, 688, 128, 128],
};

export function drawFlat() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS);
  cut("view", (w, h) => {
    // The city at night from forty floors up: towers in three steps of dark,
    // and one that stands over all of them.
    fill("#2a1f5c", 0, 0, w, h);
    fill("#4a2a7a", 0, 150, w, 250);
    fill("#7a3a8c", 0, 250, w, 150);
    disc("#f4e6f4", 830, 92, 46);
    disc("#d8c8e8", 846, 84, 12);
    disc("#d8c8e8", 818, 108, 9);
    const row = (y0, hex, lit, seed, wide, tall) => {
      let x = -20;
      let i = 0;
      while (x < w) {
        const a = Math.abs(Math.sin(seed + i * 12.9898) * 43758.5453) % 1;
        const b = Math.abs(Math.sin(seed + i * 78.233) * 43758.5453) % 1;
        const [bw, bh] = [wide * (0.6 + a), tall * (0.45 + b)];
        fill(hex, x, y0 - bh, bw, bh + 200);
        for (let yy = y0 - bh + 10; yy < h; yy += 13) for (let xx = x + 7; xx < x + bw - 8; xx += 11) if ((Math.abs(Math.sin(xx * 3.1 + yy * 7.7 + seed) * 9999) % 1) > 0.66) fill(lit[(i + Math.round(yy)) % lit.length], xx, yy, 5, 6);
        if (a > 0.72) fill(["#ff4fa0", "#39e0ff", "#ffb02e"][i % 3], x + bw * 0.35, y0 - bh + 14, 12, bh * 0.6);
        x += bw + 5;
        i += 1;
      }
    };
    row(300, "#4a3288", ["#8a6ad0"], 1.7, 70, 170);
    // Arasaka's.
    poly("#1c1540", [[430, 400], [446, 40], [470, 14], [520, 14], [544, 40], [560, 400]]);
    line("#ff3148", 5, [[447, 60], [447, 380]]);
    line("#ff3148", 5, [[543, 60], [543, 380]]);
    ring("#ff3148", 495, 104, 24, 6);
    for (const x of [485, 495, 505]) line("#ff3148", 5, [[x, x === 495 ? 90 : 97], [x, 118]]);
    row(345, "#2c2060", ["#ffcf6a", "#ff7ab8", "#6fd8ff"], 5.2, 92, 150);
    row(395, "#15102e", ["#ffb84a", "#ff5a9a", "#4fe0ff", "#ffe6a0"], 9.4, 130, 130);
  });
  cut("foods", (w, h) => {
    fill("#ff4fb4", 0, 0, w, h);
    poly("#ff86cc", [[0, 0], [w, 0], [w, 90], [0, 190]]);
    line("#ffd6f0", 7, [[10, 10], [w - 10, 10], [w - 10, h - 10], [10, h - 10]], true);
    say("all", w / 2, 128, 86, "#fff4fb", { mid: true, edge: "#b01e78", thick: 10 });
    say("foods", w / 2, 196, 66, "#fff4fb", { mid: true, edge: "#b01e78", thick: 10 });
    disc("#ffe14a", 84, 238, 20);
    disc("#7dff6a", 140, 240, 18);
    disc("#ff6a3a", 194, 238, 20);
  });
  cut("water", (w, h) => {
    fill("#1f6ad8", 0, 0, w, h);
    poly("#5fc0ff", [[0, 190], [50, 160], [110, 196], [160, 164], [w, 190], [w, h], [0, h]]);
    disc("#e8faff", w / 2, 110, 34, 46);
    poly("#e8faff", [[w / 2 - 30, 90], [w / 2, 26], [w / 2 + 30, 90]]);
    disc("#8fdcff", w / 2 - 10, 124, 9, 14);
    say("water", w / 2, 250, 27, "#ffffff", { mid: true });
  });
  cut("photo", (w, h) => {
    // The two of them, the day he got in.
    fill("#12304a", 0, 0, w, h);
    fill("#2a6a8c", 10, 10, w - 20, h - 20);
    say("arasaka", w / 2, 46, 24, "#e8fbff", { mid: true });
    say("academy", w / 2, 68, 17, "#e8fbff", { mid: true });
    // Gloria: red hair, the yellow jacket, laughing.
    poly("#e8c21e", [[24, 270], [30, 168], [58, 146], [96, 150], [112, 176], [112, 270]]);
    fill("#f4f0d8", 30, 206, 82, 12);
    disc("#f0b48c", 72, 118, 21, 26);
    poly("#c8242e", [[46, 126], [48, 92], [70, 82], [96, 92], [97, 118], [86, 100], [62, 106]]);
    disc("#c8242e", 74, 82, 12);
    line("#7a1420", 3, [[63, 128], [72, 134], [82, 127]]);
    // David, not.
    poly("#33354a", [[104, 270], [110, 182], [134, 162], [166, 166], [186, 190], [188, 270]]);
    poly("#c8242e", [[140, 164], [148, 206], [156, 165]]);
    disc("#e8a982", 148, 134, 19, 25);
    poly("#1a1420", [[126, 128], [130, 100], [152, 84], [178, 96], [170, 124], [152, 108]]);
    line("#5a2a2a", 3, [[140, 150], [156, 149]]);
    line("#8fe8ff", 4, [[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], true);
  });
  cut("rent", (w, h) => {
    fill("#2a0612", 0, 0, w, h);
    line("#ff2f4e", 6, [[7, 7], [w - 7, 7], [w - 7, h - 7], [7, h - 7]], true);
    say("rent", w / 2, 54, 30, "#ff5f76", { mid: true });
    say("owed", w / 2, 104, 40, "#fff0f0", { mid: true });
  });
  cut("funds", (w, h) => {
    fill("#1a0a06", 0, 0, w, h);
    say("funds", w / 2, 40, 21, "#ff8a2e", { mid: true });
  });
  cut("jk", (w, h) => {
    fill("#14060c", 0, 0, w, h);
    poly("#ff3b1e", [[20, 200], [40, 96], [75, 60], [110, 96], [130, 200]]);
    disc("#1f2a24", 75, 98, 26, 34);
    line("#ff3b1e", 5, [[66, 70], [66, 98]]);
    line("#ff3b1e", 5, [[84, 70], [84, 98]]);
    say("jk", w / 2, 46, 42, "#ff3b1e", { mid: true });
    say("edge", w / 2, 188, 17, "#ffe6c0", { mid: true });
  });
  cut("moon", (w, h) => {
    fill("#0c1030", 0, 0, w, h);
    disc("#f0f0e6", w / 2, 104, 62);
    for (const [x, y, r] of [[66, 88, 13], [100, 118, 17], [92, 76, 8], [62, 130, 9]]) disc("#c8ccd8", x, y, r);
    say("moon", w / 2, 212, 34, "#f0f0e6", { mid: true });
  });
  cut("news", (w, h) => {
    fill("#10304a", 0, 0, w, h);
    fill("#ff3148", 0, 96, w, 34);
    say("news", 10, 122, 27, "#ffffff");
    disc("#e8b48c", 106, 48, 20, 26);
    poly("#2a2a44", [[66, 96], [78, 72], [134, 72], [146, 96]]);
    poly("#e8d08a", [[84, 48], [88, 20], [124, 20], [128, 48], [118, 32], [94, 32]]);
  });
  cut("stripe", (w, h) => {
    fill("#d8cce8", 0, 0, w, h);
    for (let i = 0; i < 6; i++) fill("#6a4a78", 0, 6 + i * 22, w, 10);
  });
  return canvas;
}
