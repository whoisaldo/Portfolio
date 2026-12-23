// src/world/inside/bell-paint.js: the pictures in the Bell Loft: the harbour
// out of its round windows, the chart of what lies under it, the tide board,
// what her receivers show, and a warning she took off a wall somewhere.
import { LETTERS } from "./bell-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  view: [0, 0, 1024, 360], chart: [0, 364, 420, 300], tide: [424, 364, 300, 150], scope: [424, 518, 300, 146], slow: [728, 364, 296, 400],
  log: [0, 668, 300, 200], plate: [304, 668, 300, 90], gauge: [304, 762, 160, 160], snap: [470, 768, 220, 170],
};
const dice = (n) => Math.abs(Math.sin(n * 12.9898) * 43758.5453) % 1;

export function drawBell() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS);
  cut("view", (w, h) => {
    // The harbour from high up: flat water, a far shore, cranes, a lighthouse.
    fill("#0d3a44", 0, 0, w, h);
    fill("#15525a", 0, 92, w, 100);
    fill("#1f6a68", 0, 142, w, 50);
    for (let i = 0; i < 46; i++) {
      const [x, tall] = [i * 23 - 8, 14 + dice(i) * 46];
      fill("#0b2c36", x, 192 - tall, 25, tall);
      for (let y = 197 - tall; y < 188; y += 8) if (dice(i * 7 + y) > 0.6) fill(dice(y + i) > 0.7 ? "#ffb347" : "#7fd8c4", x + 4 + dice(y) * 13, y, 4, 4);
    }
    fill("#082630", 0, 192, w, h - 192);
    for (let i = 0; i < 120; i++) { const y = 197 + dice(i) ** 1.6 * 158; fill(dice(i + 9) > 0.8 ? "#d98a3a" : "#1a5358", dice(i + 40) * w, y, 12 + (y - 190) * 0.5, 2 + (y - 190) * 0.014); }
    // Two cranes asleep over the quay.
    for (const [x, s] of [[190, 1], [735, 0.8]]) {
      const y = 262;
      for (const d of [-20, 20]) line("#041820", 8 * s, [[x + d * s, y], [x + d * 0.6 * s, y - 118 * s]]);
      line("#041820", 7 * s, [[x - 62 * s, y - 118 * s], [x + 134 * s, y - 118 * s]]);
      line("#041820", 4 * s, [[x - 58 * s, y - 118 * s], [x, y - 168 * s], [x + 130 * s, y - 118 * s]]);
      line("#041820", 5 * s, [[x, y - 168 * s], [x, y - 110 * s]]);
      line("#041820", 2 * s, [[x + 96 * s, y - 118 * s], [x + 96 * s, y - 52 * s]]);
      disc("#ff5a3c", x, y - 170 * s, 5 * s);
    }
    poly("#041820", [[0, h], [0, 278], [120, 262], [330, 268], [352, h]]);
    poly("#041820", [[610, h], [640, 272], [900, 262], [w, 280], [w, h]]);
    // The lighthouse, on its own rock.
    poly("#041820", [[452, 226], [486, 208], [548, 210], [580, 226]]);
    poly("#d8e8da", [[500, 212], [506, 118], [526, 118], [532, 212]]);
    poly("#b8482e", [[503, 166], [505, 142], [527, 142], [529, 166]]);
    fill("#0b2c36", 502, 104, 28, 14);
    fill("#ffe2a0", 507, 105, 18, 11);
    poly("#0b2c36", [[500, 104], [516, 92], [532, 104]]);
  });
  cut("chart", (w, h) => {
    // How deep it is, by rings, and where the lines run.
    fill("#d8cda2", 0, 0, w, h);
    const ringOf = (r, hex) => poly(hex, Array.from({ length: 40 }, (_, i) => { const a = (i / 40) * Math.PI * 2; const k = r * (1 + 0.16 * Math.sin(a * 3 + 1) + 0.09 * Math.sin(a * 5 + r * 0.02)); return [240 + Math.cos(a) * k * 1.3, 168 + Math.sin(a) * k * 0.86]; }));
    for (const [r, hex] of [[140, "#a9c2a0"], [112, "#7fae9e"], [84, "#4f8e8c"], [55, "#2c6870"], [28, "#174552"]]) ringOf(r, hex);
    for (let i = 1; i < 8; i++) { line("#9a9068", 1, [[i * 53, 0], [i * 53, h]]); if (i < 6) line("#9a9068", 1, [[0, i * 52], [w, i * 52]]); }
    line("#24302e", 4, [[0, 236], [96, 214], [176, 226], [246, 168], [318, 124], [w, 96]]);
    line("#24302e", 2, [[70, h], [130, 240], [246, 168], [286, 40], [302, 0]]);
    ring("#c8321e", 246, 168, 15, 5);
    line("#c8321e", 4, [[258, 180], [296, 226]]);
    say("sound", 14, 42, 40, "#24302e");
    say("fath", 16, 62, 15, "#24302e");
    say("n1", 62, 130, 16, "#24302e");
    say("n2", 154, 170, 16, "#e8e0c0");
    say("n3", 214, 152, 17, "#e8e0c0");
    line("#24302e", 5, [[4, 4], [w - 4, 4], [w - 4, h - 4], [4, h - 4]], true);
  });
  cut("tide", (w, h) => {
    fill("#0a1c1c", 0, 0, w, h);
    say("tide", 14, 48, 44, "#ffb347");
    say("low", 14, 86, 24, "#ffd89a");
    say("high", 14, 118, 24, "#a87434");
    line("#ffb347", 4, Array.from({ length: 24 }, (_, i) => [110 + i * 8, 32 - Math.sin(i * 0.52) * 14]));
    disc("#ffe2a0", 190, 36, 6);
  });
  cut("scope", (w, h) => {
    fill("#04201c", 0, 0, w, h);
    for (let i = 1; i < 8; i++) line("#0d4a40", 1.5, [[i * 37, 0], [i * 37, h]]);
    for (let i = 1; i < 4; i++) line("#0d4a40", 1.5, [[0, i * 37], [w, i * 37]]);
    say("listen", 12, 26, 19, "#6fe0b8");
  });
  cut("slow", (w, h) => {
    // A diver small on a long line, and what every one of them is told.
    fill("#e08a2c", 0, 0, w, h);
    poly("#123c42", [[0, 96], [70, 82], [150, 100], [226, 84], [w, 98], [w, 310], [0, 310]]);
    poly("#0a262e", [[0, 236], [90, 222], [180, 240], [w, 220], [w, 310], [0, 310]]);
    line("#f4e6c0", 3, [[148, 0], [148, 170]]);
    disc("#f4e6c0", 148, 184, 15);
    disc("#123c42", 148, 184, 8);
    poly("#f4e6c0", [[130, 198], [166, 198], [172, 236], [158, 262], [150, 238], [142, 264], [126, 236]]);
    for (const [x, y, r] of [[178, 160, 7], [190, 136, 5], [182, 116, 4]]) ring("#f4e6c0", x, y, r, 2.5);
    say("slow", w / 2, 364, 47, "#0a262e", { mid: true });
    line("#f4e6c0", 6, [[8, 8], [w - 8, 8], [w - 8, h - 8], [8, h - 8]], true);
  });
  cut("log", (w, h) => {
    fill("#e8dcb8", 0, 0, w, h);
    fill("#b8a87a", w / 2 - 3, 0, 6, h);
    for (let i = 0; i < 9; i++) for (const x of [16, 164]) line("#2a4a52", 2.5, Array.from({ length: 12 }, (_, j) => [x + j * (7 + dice(i + x) * 3.4), 26 + i * 19 + (dice(i * 13 + j + x) - 0.5) * 8]));
  });
  cut("plate", (w, h) => {
    fill("#a8682c", 0, 0, w, h);
    line("#5a3018", 4, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
    say("brandt", w / 2, 50, 50, "#2c160e", { mid: true });
    say("trade", w / 2, 76, 20, "#2c160e", { mid: true });
  });
  cut("gauge", (w) => {
    fill("#1c2a2a", 0, 0, w, w);
    disc("#e8e0c4", 80, 80, 72);
    for (let i = 0; i < 11; i++) { const a = 2.4 + i * 0.45; line(i > 7 ? "#c8321e" : "#1c2a2a", 5, [[80 + Math.cos(a) * 54, 80 + Math.sin(a) * 54], [80 + Math.cos(a) * 66, 80 + Math.sin(a) * 66]]); }
    line("#1c2a2a", 6, [[80, 80], [112, 42]]);
    disc("#1c2a2a", 80, 80, 9);
  });
  cut("snap", (w, h) => {
    // Her crew on a deck, long ago: five in a row, squinting.
    fill("#e8dcb8", 0, 0, w, h);
    fill("#6fa8a0", 10, 10, w - 20, 100);
    fill("#7a5a3c", 10, 104, w - 20, 40);
    [["#e07a2c", "#6a3a24"], ["#2c5a62", "#d8a078"], ["#d8b84a", "#8a5232"], ["#a83a2a", "#e0b48c"], ["#38624a", "#4a2a20"]].forEach(([coat, skin], i) => { const x = 34 + i * 38; poly(coat, [[x - 15, 142], [x - 13, 82], [x + 13, 82], [x + 15, 142]]); disc(skin, x, 68 - (i % 2) * 5, 11, 13); });
  });
  return canvas;
}
