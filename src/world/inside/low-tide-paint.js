// src/world/inside/low-tide-paint.js: the pictures in the Low Tide: its name
// over the bar, tonight's odds, how high the water is, what they pour, and who
// is on at the weekend.
import { LETTERS } from "./low-tide-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  sign: [0, 0, 640, 170], odds: [0, 174, 420, 250], race: [424, 174, 300, 250], level: [728, 174, 296, 250],
  menu: [0, 428, 300, 230], divers: [304, 428, 200, 280], mind: [508, 428, 320, 90], station: [508, 522, 420, 60], juke: [508, 586, 240, 330], portrait: [752, 586, 190, 250], label: [0, 662, 120, 60],
};

export function drawLowTide() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS);
  // (What is black of the sign is cut away: low-tide.js, SIGN.)
  cut("sign", (w, h) => {
    fill("#000000", 0, 0, w, h);
    say("low", w / 2, 122, 128, "#ffe9cf", { mid: true, edge: "#ff5a36", thick: 13 });
  });
  cut("odds", (w, h) => {
    fill("#0b1c30", 0, 0, w, h);
    fill("#ff6a3c", 0, 0, w, 50);
    say("race", 16, 38, 36, "#14122a");
    disc("#fff0d8", 336, 25, 7);
    say("live", 350, 37, 32, "#fff0d8");
    [["heron", "#ffd08a"], ["copper", "#ffd08a"], ["mudlark", "#6fc8e8"], ["tinfin", "#ff7d62"]].forEach(([key, hex], i) => {
      if (i % 2) fill("#12304a", 0, 58 + i * 47, w, 46);
      say(key, 48, 94 + i * 47, 37, hex);
      poly(hex, i === 3 ? [[16, 72 + i * 47], [36, 72 + i * 47], [26, 90 + i * 47]] : [[16, 90 + i * 47], [36, 90 + i * 47], [26, 72 + i * 47]]);
    });
  });
  cut("race", (w, h) => {
    // The tunnel, and two of them in it: skiffs, their lamps lit.
    fill("#0c2238", 0, 0, w, h);
    for (let i = 0; i < 6; i++) ring(i % 2 ? "#1f5674" : "#2f7d98", 170 - i * 6, 104, 22 + i * i * 7, 5 + i * 2);
    poly("#174a66", [[0, h], [0, 200], [150, 112], [180, 112], [w, 196], [w, h]]);
    for (const [x, y, s, hex] of [[96, 192, 1.25, "#ff6a3c"], [206, 158, 0.75, "#ffd08a"]]) {
      poly("#0a1424", [[x - 60 * s, y + 8 * s], [x + 56 * s, y + 8 * s], [x + 34 * s, y + 26 * s], [x - 44 * s, y + 26 * s]]);
      poly(hex, [[x - 60 * s, y + 8 * s], [x - 20 * s, y - 14 * s], [x + 22 * s, y - 10 * s], [x + 56 * s, y + 8 * s]]);
      disc("#0a1424", x - 4 * s, y - 20 * s, 12 * s);
      disc("#fff4dc", x + 50 * s, y + 4 * s, 6 * s);
      line("#bfeaf4", 4 * s, [[x - 62 * s, y + 30 * s], [x + 40 * s, y + 30 * s]]);
    }
  });
  cut("level", (w, h) => {
    fill("#101a30", 0, 0, w, h);
    poly("#1c6f92", [[0, 176], [60, 164], [120, 178], [190, 162], [250, 176], [w, 166], [w, h], [0, h]]);
    line("#ff6a3c", 4, [[0, 146], [w, 146]]);
    say("level", 18, 44, 34, "#8fdcee");
    say("num", 16, 118, 70, "#fff0d8");
    say("pumps", 18, 226, 32, "#d8f4f8");
  });
  cut("menu", (w, h) => {
    fill("#1b2030", 0, 0, w, h);
    line("#c87a48", 7, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
    say("marrow", w / 2, 62, 41, "#ffb46a", { mid: true });
    say("parts", w / 2, 94, 25, "#f4e6d2", { mid: true });
    poly("#f4e6d2", [[118, 112], [182, 112], [174, 178], [126, 178]]);
    poly("#e8622e", [[122, 134], [178, 134], [172, 174], [128, 174]]);
    line("#f4e6d2", 4, [[162, 128], [190, 104]]);
    say("tab", w / 2, 210, 25, "#8fdcee", { mid: true });
  });
  cut("divers", (w, h) => {
    fill("#e8dcc4", 0, 0, w, h);
    disc("#e8622e", w / 2, 112, 78);
    for (const [x, y, s] of [[64, 120, 0.8], [136, 120, 0.8], [100, 142, 1]]) {
      disc("#14283e", x, y, 32 * s);
      disc("#8fdcee", x, y, 19 * s);
      poly("#14283e", [[x - 40 * s, y + 72 * s], [x - 26 * s, y + 26 * s], [x + 26 * s, y + 26 * s], [x + 40 * s, y + 72 * s]]);
    }
    fill("#14283e", 0, 208, w, 72);
    say("divers", w / 2, 240, 27, "#ffb46a", { mid: true });
    say("sat", w / 2, 267, 22, "#e8dcc4", { mid: true });
  });
  cut("mind", (w, h) => {
    fill("#e8a03a", 0, 0, w, h);
    for (let i = -1; i < 12; i++) for (const y of [0, h - 14]) poly("#1a1a28", [[i * 32, y + 14], [i * 32 + 16, y + 14], [i * 32 + 30, y], [i * 32 + 14, y]]);
    say("mind", w / 2, 61, 44, "#1a1a28", { mid: true });
  });
  cut("station", (w, h) => {
    fill("#d8ccb4", 0, 0, w, h);
    say("station", w / 2, 45, 46, "#28405a", { mid: true });
  });
  cut("juke", (w, h) => {
    fill("#14182c", 0, 0, w, h);
    disc("#ff6a3c", w / 2, 120, 112);
    disc("#ffb46a", w / 2, 120, 96);
    disc("#14283e", w / 2, 120, 80);
    for (const r of [66, 52, 38]) ring("#2f6d88", w / 2, 120, r, 3);
    disc("#ffe9cf", w / 2, 120, 22);
    fill("#ffe9cf", 20, 236, w - 40, 34);
    say("song", w / 2, 263, 30, "#a03222", { mid: true });
    for (let i = 0; i < 10; i++) fill(i % 3 ? "#5fc0d8" : "#ff6a3c", 22 + (i % 5) * 41, 280 + Math.floor(i / 5) * 22, 32, 15);
  });
  cut("portrait", (w, h) => {
    // Marrow, that the drink is for: nobody has seen what was in the suit.
    fill("#7a4630", 0, 0, w, h);
    fill("#d8c49c", 14, 14, w - 28, h - 28);
    fill("#8fa89a", 22, 22, w - 44, h - 80);
    poly("#2c4252", [[34, 192], [52, 136], [138, 136], [156, 192]]);
    disc("#b8733e", w / 2, 98, 47);
    disc("#5c3028", w / 2, 100, 30);
    disc("#13222e", w / 2, 100, 23);
    line("#d8c49c", 4, [[84, 92], [94, 84]]);
    for (const x of [44, 146]) disc("#b8733e", x, 100, 10);
    say("marrow", w / 2, 222, 21, "#5c3028", { mid: true });
  });
  cut("label", (w, h) => {
    fill("#e8dcc4", 0, 0, w, h);
    line("#c4482a", 6, [[8, 38], [34, 24], [60, 38], [86, 24], [112, 38]]);
  });
  return canvas;
}
