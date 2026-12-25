// src/world/kabuki-paint.js: every picture there is in Kabuki Market, on one
// sheet: its name, the signs of the shops it is known for (KNJ's, EdgeNet,
// Gun-O-Rama, Snapped Synapse Roasters), what goes round on the ring over it,
// and what is laid out to buy.
//
// Painted in the colours the city's own light and lens make the wanted ones of
// (cel-paint.js pot), so the shader takes them as they are.
import { LETTERS } from "./kabuki-letters.js";
import { pot } from "./cel-paint.js";

export const SHEET = 1024;
const FINE = 2; // (drawn at twice that: people walk up to it)
/** Where each thing is on it: x, y, width, height. */
export const CUTS = {
  name: [0, 0, 1024, 124], ring: [0, 126, 1024, 130],
  knj: [0, 260, 340, 84], edgenet: [342, 260, 340, 84], gunorama: [684, 260, 340, 84],
  buckaslice: [0, 346, 340, 84], roasters: [342, 346, 340, 84], bunraku: [684, 346, 340, 84],
  chrome: [0, 432, 340, 84], clinic: [342, 432, 340, 84], wreaths: [684, 432, 340, 84],
  h24: [0, 518, 340, 60], open: [342, 518, 200, 60], fish: [544, 518, 150, 84], noodles: [696, 518, 150, 84], yakitori: [848, 518, 176, 84], fruit: [544, 604, 176, 84], papers: [722, 604, 150, 84],
  hotel: [0, 580, 120, 440], lantern: [874, 604, 150, 150],
  // What is on the counters.
  gKnj: [122, 690, 224, 80], gEdge: [348, 690, 224, 80], gGun: [574, 690, 224, 80],
  gBuck: [122, 772, 224, 80], gCoffee: [348, 772, 224, 80], gFish: [574, 772, 224, 80],
  gNoodles: [122, 854, 224, 80], gYaki: [348, 854, 224, 80], gFruit: [574, 854, 224, 80],
  gWreath: [122, 936, 224, 80], gArms: [348, 936, 224, 80], gPapers: [574, 936, 224, 80],
};

const known = new Map();
/** A colour, as it has to be on the sheet to come out as `hex`. */
const C = (hex) => {
  if (!known.has(hex)) known.set(hex, `rgb(${pot(hex).map((v) => Math.round(255 * Math.min(1, v) ** (1 / 2.2))).join(",")})`);
  return known.get(hex);
};

export function drawKabuki() {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SHEET * FINE;
  const c = canvas.getContext("2d", { willReadFrequently: true });
  c.scale(FINE, FINE);
  const inCut = (name, draw) => {
    const [x, y, w, h] = CUTS[name];
    c.save();
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
    c.translate(x, y);
    draw(w, h);
    c.restore();
  };
  const fill = (hex, w, h) => { c.fillStyle = C(hex); c.fillRect(0, 0, w, h); };
  /** A line of letters, `tall` pixels to the em, from (x, y) its baseline, or
   *  centred on x; `ring` a line round it. */
  const say = (key, x, y, tall, hex, { mid = false, edge = null, thick = 8, lean = 0, wide = 1 } = {}) => {
    const [w, d] = LETTERS[key];
    const k = tall / 100;
    c.save();
    c.translate(x - (mid ? (w * k * wide) / 2 : 0), y);
    c.transform(1, 0, lean, 1, 0, 0);
    c.scale(k * wide, k);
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
  };
  const poly = (hex, pts) => { c.fillStyle = C(hex); c.beginPath(); for (const [a, b] of pts) c.lineTo(a, b); c.closePath(); c.fill(); };
  const disc = (hex, x, y, r, ry = r, turn = 0) => { c.fillStyle = C(hex); c.beginPath(); c.ellipse(x, y, r, ry, turn, 0, 7); c.fill(); };
  const line = (hex, wide, pts) => { c.strokeStyle = C(hex); c.lineWidth = wide; c.lineCap = c.lineJoin = "round"; c.beginPath(); for (const [a, b] of pts) c.lineTo(a, b); c.stroke(); };
  const star = (hex, x, y, r) => poly(hex, Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + (i * Math.PI) / 5; const q = i % 2 ? r * 0.42 : r; return [x + Math.cos(a) * q, y + Math.sin(a) * q]; }));
  const frame = (hex, w, h, by = 5, thick = 4) => { c.strokeStyle = C(hex); c.lineWidth = thick; c.strokeRect(by, by, w - 2 * by, h - 2 * by); };

  inCut("name", (w, h) => {
    fill("#1a0711", w, h);
    // Three lit boxes with the characters; the name; the market's.
    for (let i = 0; i < 3; i++) { c.fillStyle = C("#ff2f4e"); c.fillRect(14 + i * 100, 13, 94, 98); }
    say("kabuki", 11, 98, 100, "#fff4e2");
    say("name", 336, 99, 104, "#ffd84a", { edge: "#ff2f6e", thick: 9, wide: 0.555 });
    c.fillStyle = C("#ff2f4e");
    c.fillRect(848, 13, 162, 98);
    say("ichiba", 852, 92, 78, "#fff4e2");
  });
  inCut("ring", (w, h) => {
    const at = (x, wide, hex) => { c.fillStyle = C(hex); c.fillRect(x, 0, wide, h); };
    at(0, 268, "#ffe9d0");
    say("eezy", 134, 64, 58, "#ff4a2a", { mid: true });
    say("wriggle", 134, 102, 29, "#1c1a4a", { mid: true });
    at(268, 250, "#0a2f6a");
    disc("#7fe0ff", 300, 65, 26, 26);
    say("water", 412, 80, 29, "#e8fbff", { mid: true });
    at(518, 256, "#e8231e");
    say("nicola", 646, 86, 74, "#fff6ee", { mid: true });
    at(774, 250, "#ffc21a");
    poly("#d8361c", [[774, 130], [830, 40], [850, 90], [890, 20], [905, 96], [960, 34], [1024, 130]]);
    say("burrito", 899, 82, 40, "#fff7de", { mid: true, edge: "#3a120a", thick: 7 });
  });
  inCut("knj", (w, h) => {
    fill("#0c1c24", w, h);
    // A dog in its roll, mustard along it.
    c.save();
    c.translate(66, 44);
    c.rotate(-0.42);
    disc("#e8a04a", 0, 8, 52, 20);
    disc("#b8391e", 0, -2, 58, 13);
    line("#ffd62e", 5, Array.from({ length: 13 }, (_, i) => [-48 + i * 8, -4 + (i % 2 ? 5 : -5)]));
    c.restore();
    say("knj", 128, 66, 62, "#8ff6ff", { edge: "#0f6d86", thick: 6 });
    frame("#2fd6e8", w, h);
  });
  inCut("edgenet", (w, h) => {
    fill("#141018", w, h);
    say("edge", w / 2, 60, 58, "#fff8f2", { mid: true, edge: "#ff6a3a", thick: 5 });
    c.fillStyle = C("#ff6a3a");
    c.fillRect(24, 70, 292, 5);
    c.fillRect(24, 9, 120, 5);
  });
  inCut("gunorama", (w, h) => {
    fill("#062a28", w, h);
    frame("#25e6b4", w, h, 6, 5);
    say("gun", 48, 52, 44, "#4dffcf");
    say("rama", 172, 52, 44, "#4dffcf");
    disc("#ff3b3b", 164, 36, 15);
    disc("#062a28", 164, 36, 6);
    star("#ff3b3b", 30, 38, 13);
    star("#ff3b3b", 314, 38, 13);
    c.fillStyle = C("#ff3b3b");
    c.fillRect(58, 58, 226, 17);
    say("ranges", 171, 71, 17, "#fff2ea", { mid: true });
  });
  inCut("buckaslice", (w, h) => {
    fill("#c81e1a", w, h);
    poly("#ffd046", [[14, 16], [92, 10], [58, 76]]);
    poly("#a8501c", [[10, 17], [94, 4], [96, 15], [13, 24]]);
    for (const [x, y] of [[40, 30], [66, 28], [56, 48]]) disc("#d8281c", x, y, 7);
    say("buck", 104, 62, 50, "#fff3c2", { edge: "#5a0a10", thick: 7 });
  });
  inCut("roasters", (w, h) => {
    fill("#5a1c14", w, h);
    say("snapped", w / 2, 37, 31, "#ffe9d6", { mid: true });
    say("roasters", w / 2, 68, 27, "#ffe9d6", { mid: true });
  });
  inCut("bunraku", (w, h) => {
    fill("#ffb21c", w, h);
    say("bunraku", w / 2, 46, 45, "#2a0c12", { mid: true });
    c.fillStyle = C("#2a0c12");
    c.fillRect(18, 54, 304, 22);
    say("street", w / 2, 72, 23, "#ffb21c", { mid: true });
  });
  inCut("chrome", (w, h) => {
    fill("#0e1024", w, h);
    say("chrome", w / 2, 54, 39, "#dfe8ff", { mid: true, edge: "#6a4bff", thick: 5 });
    line("#ff4fae", 4, [[20, 68], [130, 68], [142, 58], [156, 76], [168, 68], [320, 68]]);
  });
  inCut("clinic", (w, h) => {
    fill("#eafff6", w, h);
    c.fillStyle = C("#ff2f4a");
    c.fillRect(24, 34, 48, 16);
    c.fillRect(40, 18, 16, 48);
    say("clinic", 92, 58, 45, "#0c5a50");
  });
  inCut("wreaths", (w, h) => {
    fill("#2a0a3e", w, h);
    say("bd", w / 2, 52, 38, "#ff9af0", { mid: true, edge: "#b01ce0", thick: 5 });
    line("#5ff0ff", 4, [[24, 68], [316, 68]]);
  });
  inCut("h24", (w, h) => { fill("#26060c", w, h); say("h24", w / 2, 47, 54, "#ff4a58", { mid: true }); frame("#ff4a58", w, h, 4, 3); });
  inCut("open", (w, h) => { fill("#06261e", w, h); say("open", w / 2, 48, 54, "#7dffc8", { mid: true }); frame("#7dffc8", w, h, 4, 3); });
  const board = (name, key, ground, ink, tall = 78) => inCut(name, (w, h) => { fill(ground, w, h); say(key, w / 2, h / 2 + tall * 0.37, tall, ink, { mid: true }); frame(ink, w, h, 4, 4); });
  board("fish", "sakana", "#0a4a86", "#e6fbff");
  board("noodles", "men", "#c2201c", "#fff2d0");
  board("yakitori", "yaki", "#1c0c10", "#ff9a3a");
  board("fruit", "ichiba", "#1f7a34", "#fff6c8", 76);
  board("papers", "matsuri", "#ffcf2a", "#c81e2a");
  inCut("hotel", (w, h) => {
    fill("#1c0820", w, h);
    // Down it: a character over the other.
    [[8, 61], [73, 138], [144, 189], [200, 239], [252, 290]].forEach(([a, b], i) => {
      const k = 0.62;
      const half = ((b - a) / 2) * k + 3;
      c.save();
      c.beginPath();
      c.rect(w / 2 - half, 14 + i * 58, half * 2, 58);
      c.clip();
      say("hotel", w / 2 - ((a + b) / 2) * k, 66 + i * 58, 62, "#ff8df2", { edge: "#d02bd0", thick: 5 });
      c.restore();
    });
    for (let i = 0; i < 3; i++) {
      c.save();
      c.beginPath();
      c.rect(40, 310 + i * 40, 40, 40);
      c.clip();
      say("hotelj", 40 - i * 40, 344 + i * 40, 40, "#8df4ff");
      c.restore();
    }
    frame("#ff8df2", w, h, 6, 4);
  });
  inCut("lantern", (w, h) => {
    // On paper: a ring with a knot in it, and a band over and under.
    fill("#ffffff", w, h);
    c.fillStyle = "#000";
    c.fillRect(0, 6, w, 9);
    c.fillRect(0, h - 15, w, 9);
    for (const x of [0, 75, 150]) {
      c.lineWidth = 8;
      c.strokeStyle = "#000";
      c.strokeRect(x - 20, 55, 40, 40);
      c.beginPath();
      for (const [a, b] of [[x, 40], [x + 35, 75], [x, 110], [x - 35, 75]]) c.lineTo(a, b);
      c.closePath();
      c.stroke();
    }
  });

  // The counters. Each a dark cloth or tray, and rows of things on it.
  const rows = (name, ground, each, n, m) => inCut(name, (w, h) => {
    fill(ground, w, h);
    for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) { c.save(); c.translate(((i + 0.5) * w) / n, ((j + 0.5) * h) / m); each(i + j * n, w / n, h / m); c.restore(); }
  });
  const pick = (list, i) => list[(i * 7 + ((i * i) % 5)) % list.length];
  rows("gKnj", "#8a5a34", (i, w) => { disc("#e8a856", 0, 3, w * 0.42, 11); disc("#b8391e", 0, -1, w * 0.46, 7); line(i % 3 ? "#ffd62e" : "#ff5a3a", 3, Array.from({ length: 9 }, (_, k) => [-w * 0.36 + k * w * 0.09, k % 2 ? 1 : -4])); }, 4, 2);
  rows("gEdge", "#15161f", (i, w, h) => { poly("#2c3040", [[-w * 0.42, -h * 0.4], [w * 0.42, -h * 0.4], [w * 0.42, h * 0.38], [-w * 0.42, h * 0.38]]); c.fillStyle = C(pick(["#39ffc0", "#ff7a3a", "#5fd8ff"], i)); c.fillRect(-w * 0.34, -h * 0.3, w * 0.4, h * 0.36); for (let k = 0; k < 4; k++) c.fillRect(w * 0.14 + (k % 2) * w * 0.12, -h * 0.28 + Math.floor(k / 2) * h * 0.24, w * 0.08, h * 0.12); }, 4, 2);
  rows("gGun", "#3a1218", (i, w) => { const s = w / 62; poly(i % 2 ? "#aeb8c8" : "#5a6274", [[-26, -9], [24, -9], [26, -5], [26, 1], [-6, 1], [-8, 5], [-12, 5], [-16, 15], [-25, 15], [-20, 0], [-27, -2]].map(([a, b]) => [a * s, b * s])); }, 3, 2);
  rows("gBuck", "#8a5a34", (i, w) => { disc("#c8762c", 0, 0, w * 0.46, 33); disc("#ffcf4a", 0, 0, w * 0.4, 28); for (let k = 0; k < 6; k++) disc(k % 3 ? "#d8281c" : "#3f8a34", Math.cos(k * 1.05) * w * 0.24, Math.sin(k * 1.05) * 16, 6, 5); line("#a85a1c", 2, [[-w * 0.4, 0], [w * 0.4, 0]]); line("#a85a1c", 2, [[0, -28], [0, 28]]); }, 3, 1);
  rows("gCoffee", "#4a2c20", (i, w, h) => { poly("#f2ead8", [[-w * 0.26, -h * 0.36], [w * 0.26, -h * 0.36], [w * 0.19, h * 0.4], [-w * 0.19, h * 0.4]]); c.fillStyle = C("#5a1c14"); c.fillRect(-w * 0.23, -h * 0.1, w * 0.46, h * 0.22); disc("#2a1410", 0, -h * 0.36, w * 0.26, 4); }, 6, 2);
  rows("gFish", "#bfe6f2", (i, w, h) => { const hex = pick(["#ff6a4a", "#7f9ac0", "#e8c04a", "#d8dfe8"], i); disc(hex, 2, 0, w * 0.34, h * 0.26); poly(hex, [[-w * 0.26, 0], [-w * 0.46, -h * 0.26], [-w * 0.46, h * 0.26]]); disc("#10131f", w * 0.24, -h * 0.05, 2.4); line("#ffffff", 2, [[-w * 0.1, h * 0.1], [w * 0.2, h * 0.12]]); }, 4, 2);
  rows("gNoodles", "#6a3a24", (i, w) => { disc("#c8201c", 0, 2, w * 0.42, 27); disc("#fff0cc", 0, -2, w * 0.36, 21); disc("#e8a83a", 0, -1, w * 0.32, 18); for (let k = 0; k < 5; k++) line("#fff2b8", 3, [[-w * 0.24, -10 + k * 5], [0, -13 + k * 5], [w * 0.24, -9 + k * 5]]); disc("#ffffff", w * 0.1, -6, 9, 7); disc("#ffb21c", w * 0.1, -6, 4, 3.4); poly("#1f5a34", [[-w * 0.3, -12], [-w * 0.08, -16], [-w * 0.1, 2]]); }, 3, 1);
  rows("gYaki", "#22161a", (i, w, h) => { line("#e8c88a", 2.5, [[0, -h * 0.5], [0, h * 0.5]]); for (let k = -1; k <= 1; k++) disc(k ? "#c8641c" : "#e89a3a", 0, k * h * 0.27, w * 0.34, h * 0.13); }, 14, 2);
  rows("gFruit", "#7a5230", (i, w, h) => { const hex = pick(["#ff4a34", "#ffb01c", "#8fd03a", "#ff7ab0", "#ffe14a"], Math.floor((i % 10) / 2) + (i > 19 ? 2 : i > 9 ? 1 : 0)); disc(hex, 0, 0, w * 0.46, h * 0.46); disc("#ffffff", -w * 0.14, -h * 0.16, w * 0.09, h * 0.09); }, 10, 3);
  rows("gWreath", "#1c0c2a", (i, w, h) => { c.lineWidth = 6; c.strokeStyle = C(pick(["#e8ecf8", "#ff7ae0", "#7df0ff"], i)); c.beginPath(); c.ellipse(0, 2, w * 0.34, h * 0.24, 0, 0.35, Math.PI - 0.35, true); c.stroke(); disc("#ff3f8e", -w * 0.33, 4, 6); disc("#ff3f8e", w * 0.33, 4, 6); }, 5, 2);
  rows("gArms", "#2c1020", (i, w, h) => { line("#c8d2e4", 11, [[-w * 0.36, h * 0.1], [w * 0.06, -h * 0.02]]); line("#7e8aa8", 7, [[w * 0.06, -h * 0.02], [w * 0.2, h * 0.02]]); for (let k = 0; k < 4; k++) line("#c8d2e4", 4, [[w * 0.2, h * 0.02], [w * 0.4, -h * 0.2 + k * h * 0.14]]); disc("#ff7a2a", -w * 0.1, h * 0.03, 4); }, 3, 2);
  rows("gPapers", "#20222e", (i, w, h) => { c.fillStyle = C(pick(["#ff5a4a", "#ffd23a", "#4ad8ff", "#ff8ad0", "#8fe05a", "#f2ead8"], i)); c.fillRect(-w * 0.42, -h * 0.44, w * 0.84, h * 0.88); c.fillStyle = C("#14121c"); c.fillRect(-w * 0.34, -h * 0.36, w * 0.68, h * 0.15); disc("#f6d8b8", 0, h * 0.12, w * 0.2, h * 0.2); }, 9, 2);
  return canvas;
}
