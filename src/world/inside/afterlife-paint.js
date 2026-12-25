// src/world/inside/afterlife-paint.js: what is written and shown in Afterlife:
// the sign with the bolt of lightning for an A, what there is to drink, the tape
// over two of the cold doors, the screens, and two who drank here once.
import { LETTERS } from "./afterlife-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  sign: [0, 0, 1024, 346], drinks: [0, 350, 440, 220], after: [444, 350, 440, 220], tape: [0, 574, 512, 48], survive: [516, 574, 200, 56],
  cold: [720, 574, 180, 130], exit: [904, 574, 120, 60], ui1: [0, 640, 230, 130], ui2: [234, 640, 230, 130], ui3: [468, 640, 230, 130],
  silver: [0, 776, 170, 230], black: [174, 776, 170, 230], news: [348, 776, 400, 230], guns: [752, 776, 260, 60],
};
const LIME = "#c4ff62";

/** A letter of the sign: boxes on a grid of 10 by 14, leaning. */
const SHAPES = {
  F: [[0, 0, 4, 14], [0, 0, 10.6, 4], [0, 6, 8.6, 9.4]],
  T: [[0, 0, 10.6, 4], [3.2, 0, 7.2, 14]],
  E: [[0, 0, 4, 14], [0, 0, 10.6, 4], [0, 5.6, 8.8, 8.7], [0, 10.4, 10.2, 14]],
  R: [[0, 0, 4, 14], [0, 0, 10.4, 4], [6.6, 0, 10.4, 7.6], [0, 5, 10.4, 8.4]],
  L: [[0, 0, 4, 14], [0, 10.4, 9.8, 14]],
  I: [[0, 0, 4, 14]],
};

export function drawAfterlife() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS, { fine: 2 });
  fill("#000000", 0, 0, 1024, 1024);
  cut("sign", () => {
    // The bolt: in from the left, up to a point, down to another, and out under
    // the whole word.
    poly(LIME, [[6, 150], [112, 158], [106, 178], [352, 8], [276, 214], [322, 196], [1018, 196], [972, 236], [330, 236], [166, 340], [222, 232], [246, 140], [26, 276], [44, 196], [0, 190]]);
    const k = 7.7;
    let x = 338;
    for (const ch of "FTERLIFE") {
      const at = (u, v) => [x + u * k + (14 - v) * k * 0.3, 70 + v * k];
      for (const [a, b, e, f] of SHAPES[ch]) poly(LIME, [at(a, b), at(e, b), at(e, f), at(a, f)]);
      if (ch === "R") poly(LIME, [at(4.6, 8), at(8.4, 8), at(11, 14), at(6.8, 14)]);
      x += (ch === "I" ? 5.1 : ch === "L" ? 10.7 : 11.7) * k * 0.985;
    }
  });
  for (const [name, over] of [["drinks", false], ["after", true]]) cut(name, (w, h) => {
    fill("#04181a", 0, 0, w, h);
    line("#2fd8d0", 3, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
    fill("#2fd8d0", 6, 6, 130, 34);
    say("drinks", 16, 33, 28, "#04181a");
    say("johnny", 20, 78, 30, LIME);
    say("johnny2", 20, 100, 21, "#8fe8dc");
    if (over) {
      fill("#c4ff62", 10, 112, w - 20, 58);
      say("david", 20, 141, 30, "#0a2410");
      say("david2", 20, 163, 21, "#0a2410");
      say("bro", 20, 203, 24, "#59c8c0");
    } else {
      say("cent", 20, 138, 25, "#59c8c0");
      say("bro", 20, 172, 25, "#59c8c0");
      for (let i = 0; i < 4; i++) fill("#1c6a68", 20 + i * 60, 190, 44, 8);
    }
    for (let i = 0; i < 3; i++) fill("#ff5a3a", w - 60 + i * 15, 18, 9, 9);
  });
  cut("tape", (w, h) => {
    fill("#c8cc3a", 0, 0, w, h);
    fill("#1a2410", 0, 0, w, 4);
    fill("#1a2410", 0, h - 4, w, 4);
    say("tape", w / 4, 37, 40, "#1a2410", { mid: true });
    say("tape", (w * 3) / 4, 37, 40, "#1a2410", { mid: true });
  });
  cut("survive", (w, h) => {
    fill("#10181c", 0, 0, w, h);
    say("survive", w / 2, 43, 42, "#eafff0", { mid: true });
  });
  cut("cold", (w, h) => {
    fill("#c2c63a", 0, 0, w, h);
    fill("#17211a", 6, 6, w - 12, 60);
    say("cold", w / 2, 34, 21, "#c2c63a", { mid: true });
    say("keep", w / 2, 57, 18, "#c2c63a", { mid: true });
    for (let i = 0; i < 9; i++) poly("#17211a", [[i * 24 - 10, h], [i * 24 + 2, h], [i * 24 + 22, h - 26], [i * 24 + 10, h - 26]]);
    poly("#17211a", [[w / 2, 70], [w / 2 + 18, 100], [w / 2 - 18, 100]]);
  });
  cut("exit", (w, h) => {
    fill("#0c3a1c", 0, 0, w, h);
    say("exit", w / 2, 45, 44, LIME, { mid: true });
  });
  // The screens: whatever the bar is told, in thin lines of light.
  [["ui1", "#4fe8e0"], ["ui2", "#4fe8e0"], ["ui3", "#8dff6a"]].forEach(([name, hex], n) => cut(name, (w, h) => {
    fill("#052226", 0, 0, w, h);
    line(hex, 2.5, [[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], true);
    line(hex, 2.5, [[8, 34], [w - 70, 34], [w - 70, h - 8]]);
    for (let i = 0; i < 7; i++) fill(hex, 18, 44 + i * 11, 30 + ((i * 37 + n * 50) % 90), 4);
    for (let i = 0; i < 5; i++) fill(i === n ? "#ff6a4a" : hex, w - 58 + (i % 3) * 16, 44 + Math.floor(i / 3) * 18, 10, 10);
    fill(hex, 18, 17, 60, 8);
    if (n === 2) line("#eaffd0", 2.5, Array.from({ length: 12 }, (_, i) => [16 + i * 12, 100 - 22 * Math.abs(Math.sin(i * 1.7 + 1))]));
  }));
  // Two on the wall: one with the long hair and the dark glasses, one with
  // the collar up and a hand of black metal.
  cut("silver", (w, h) => {
    fill("#0b3a34", 0, 0, w, h);
    for (let i = 0; i < 9; i++) fill("#124e44", 0, i * 26, w, 12);
    poly("#062019", [[34, 92], [52, 40], [88, 24], [124, 44], [138, 100], [142, 158], [110, 150], [56, 152], [26, 160]]);
    poly("#7fe0b8", [[60, 74], [84, 54], [110, 74], [112, 112], [96, 140], [84, 146], [70, 136], [58, 108]]);
    poly("#062019", [[56, 84], [82, 88], [84, 84], [114, 82], [112, 98], [92, 100], [84, 92], [76, 101], [58, 98]]);
    poly("#062019", [[70, 122], [98, 120], [94, 144], [84, 150], [74, 142]]);
    fill("#7fe0b8", 76, 128, 16, 3);
    poly("#0a2c26", [[14, 200], [44, 158], [82, 172], [122, 156], [156, 200]]);
    fill("#04120f", 0, 196, w, 34);
    say("silver", w / 2, 220, 21, LIME, { mid: true });
  });
  cut("black", (w, h) => {
    fill("#0b3a34", 0, 0, w, h);
    for (let i = 0; i < 9; i++) poly("#124e44", [[i * 26 - 40, 0], [i * 26 - 28, 0], [i * 26 + 30, h], [i * 26 + 18, h]]);
    poly("#062019", [[50, 70], [58, 36], [88, 26], [118, 40], [122, 72]]);
    poly("#7fe0b8", [[56, 62], [116, 62], [116, 104], [102, 132], [86, 140], [70, 132], [56, 104]]);
    for (const x of [64, 92]) poly("#062019", [[x, 78], [x + 18, 78], [x + 18, 86], [x, 84]]);
    line("#062019", 3, [[74, 116], [100, 114]]);
    line("#3f9a80", 3, [[104, 70], [110, 104]]);
    poly("#062019", [[8, 200], [26, 140], [56, 118], [84, 150], [116, 116], [146, 140], [164, 200]]);
    poly("#9fb8b8", [[104, 196], [104, 162], [112, 146], [120, 158], [126, 142], [133, 158], [140, 148], [144, 166], [142, 196]]);
    line("#17312e", 2.5, [[106, 176], [143, 176]]);
    fill("#04120f", 0, 196, w, 34);
    say("black", w / 2, 220, 21, LIME, { mid: true });
  });
  // What is on over the bar with the sound off: the city, and a line that runs.
  cut("news", (w, h) => {
    fill("#0a3a40", 0, 0, w, h);
    disc("#8fe8c8", 300, 70, 40);
    for (let i = 0; i < 16; i++) {
      const t = 40 + ((i * 53) % 110);
      fill(i % 3 ? "#062228" : "#0a2e34", i * 26, h - 40 - t, 24, t);
      for (let y = h - 34 - t; y < h - 44; y += 9) for (let x = i * 26 + 4; x < i * 26 + 20; x += 7) if ((x * 7 + y * 13) % 5 < 2) fill("#a8f070", x, y, 3, 4);
    }
    ring("#4fe8e0", 90, 80, 46, 4);
    ring("#4fe8e0", 90, 80, 30, 2);
    fill("#c4ff62", 0, h - 38, w, 30);
    for (let i = 0; i < 12; i++) fill("#0a2410", 12 + i * 33, h - 28, 12 + ((i * 7) % 14), 9);
  });
  cut("guns", (w, h) => {
    fill("#10201a", 0, 0, w, h);
    line("#c2c63a", 3, [[5, 5], [w - 5, 5], [w - 5, h - 5], [5, h - 5]], true);
    say("guns", w / 2, 41, 30, "#c2c63a", { mid: true });
  });
  return canvas;
}
