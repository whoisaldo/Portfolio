// src/world/inside/doc-paint.js: every picture there is at Doc's clinic, on
// one sheet: its signs, what its screens show, and what is stuck to its walls.
import { LETTERS } from "./doc-letters.js";
import { pot } from "../cel-paint.js";

export const SHEET = 1024;
const FINE = 2;
export const CUTS = {
  name: [0, 0, 760, 128], blade: [764, 0, 120, 380], panel: [888, 0, 136, 190], optic: [888, 194, 136, 136],
  spine: [0, 132, 300, 380], vitals: [304, 132, 226, 180], load: [534, 132, 226, 180], hand: [304, 316, 226, 196], reject: [534, 316, 226, 120],
  chrome: [0, 516, 300, 200], refunds: [304, 516, 300, 84], shards: [304, 604, 300, 112], poster: [608, 440, 150, 276], open24: [764, 384, 260, 90], tag: [764, 478, 260, 238],
};
const known = new Map();
/** A colour as the city's light and lens need it, for a canvas. */
const C = (hex) => {
  if (!known.has(hex)) known.set(hex, `rgb(${pot(hex).map((v) => Math.round(Math.min(1, Math.max(0, v)) ** (1 / 2.2) * 255)).join(",")})`);
  return known.get(hex);
};

export function drawDoc() {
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
  const fill = (hex, w, h, x = 0, y = 0) => { c.fillStyle = C(hex); c.fillRect(x, y, w, h); };
  const say = (key, x, y, tall, hex, { mid = false, edge = null, thick = 8 } = {}) => {
    const [w, d] = LETTERS[key];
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
  };
  const line = (hex, w, pts, shut = false) => {
    c.strokeStyle = C(hex);
    c.lineWidth = w;
    c.lineJoin = c.lineCap = "round";
    c.beginPath();
    pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
    if (shut) c.closePath();
    c.stroke();
  };
  const poly = (hex, pts) => { c.fillStyle = C(hex); c.beginPath(); pts.forEach(([x, y]) => c.lineTo(x, y)); c.closePath(); c.fill(); };
  const disc = (hex, x, y, r, ry = r) => { c.fillStyle = C(hex); c.beginPath(); c.ellipse(x, y, r, ry, 0, 0, Math.PI * 2); c.fill(); };
  const ring = (hex, x, y, r, w) => { c.strokeStyle = C(hex); c.lineWidth = w; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.stroke(); };
  const cross = (hex, x, y, r, w) => { c.fillStyle = C(hex); c.fillRect(x - r, y - w, r * 2, w * 2); c.fillRect(x - w, y - r, w * 2, r * 2); };

  inCut("name", (w, h) => {
    fill("#0a1a20", w, h);
    fill("#10303a", w - 16, h - 16, 8, 8);
    cross("#ff2f5e", 66, h / 2, 38, 13);
    say("ripper", 122, 96, 92, "#eafff8", { edge: "#1fd8b4", thick: 9 });
    say("gitai", 640, 92, 60, "#ff5f9a");
  });
  inCut("blade", (w, h) => {
    fill("#140a1e", w, h);
    line("#ff3f8e", 6, [[9, 9], [w - 9, 9], [w - 9, h - 9], [9, h - 9]], true);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, 130);
    c.clip();
    say("gitai", 16, 112, 88, "#ffd6e6", { edge: "#ff3f8e", thick: 7 });
    c.restore();
    c.save();
    c.beginPath();
    c.rect(16, 126, 88, 110);
    c.clip();
    say("gitai", 16 - 88, 210, 88, "#ffd6e6", { edge: "#ff3f8e", thick: 7 });
    c.restore();
    cross("#32f0c8", w / 2, 296, 40, 13);
  });
  inCut("panel", (w, h) => {
    fill("#fff4fa", w, h);
    line("#ff2f86", 9, [[7, 7], [w - 7, 7], [w - 7, h - 7], [7, h - 7]], true);
    say("med", w / 2, 128, 108, "#e0124a", { mid: true });
    fill("#e0124a", 92, 8, 22, 152);
  });
  inCut("optic", (w) => {
    fill("#0a141c", w, w);
    ring("#32f0c8", w / 2, w / 2, 56, 7);
    ring("#ff3f8e", w / 2, w / 2, 38, 6);
    disc("#eafff8", w / 2, w / 2, 15);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; line("#32f0c8", 5, [[w / 2 + Math.cos(a) * 45, w / 2 + Math.sin(a) * 45], [w / 2 + Math.cos(a) * 51, w / 2 + Math.sin(a) * 51]]); }
  });
  const screen = (hex, w, h) => {
    fill("#04161c", w, h);
    for (let y = 10; y < h; y += 20) fill("#06222a", w, 1.5, 0, y);
    line(hex, 3, [[5, 5], [w - 5, 5], [w - 5, h - 5], [5, h - 5]], true);
  };
  inCut("spine", (w, h) => {
    // A back, seen through: the ribs, the hips, and what is to go along it.
    screen("#1fd8c4", w, h);
    say("sand", 16, 38, 27, "#ff9a2e");
    say("spine", 16, 60, 15, "#6ff0dc");
    const x = 112;
    for (let i = 0; i < 9; i++) { const y = 98 + i * 17; const r = 58 - Math.abs(i - 3) * 6; line("#2a9c98", 4, [[x - r, y + 15], [x - r * 0.7, y - 1], [x, y + 3], [x + r * 0.7, y - 1], [x + r, y + 15]]); }
    line("#2a9c98", 5, [[x - 50, 300], [x - 30, 274], [x, 292], [x + 30, 274], [x + 50, 300], [x + 24, 334], [x, 310], [x - 24, 334]], true);
    ring("#2a9c98", x, 80, 15, 4);
    for (let i = 0; i < 14; i++) { const y = 100 + i * 14; poly("#ff9a2e", [[x - 14, y], [x + 14, y], [x + 9, y + 9], [x - 9, y + 9]]); poly("#fff0b8", [[x - 4, y + 2], [x + 4, y + 2], [x + 3, y + 7], [x - 3, y + 7]]); }
    for (let i = 0; i < 9; i++) { fill("#2a9c98", 60 + ((i * 37) % 44), 6, 186, 92 + i * 19); fill("#6ff0dc", 14, 6, 170, 92 + i * 19); }
    for (let i = 0; i < 4; i++) { ring("#1fd8c4", 214, 292, 12 + i * 10, 2); }
    line("#ff9a2e", 4, [[214, 292], [238, 268]]);
  });
  inCut("vitals", (w, h) => {
    screen("#1fd8c4", w, h);
    say("vitals", 14, 28, 17, "#6ff0dc");
    const beat = (y, hex) => line(hex, 4, Array.from({ length: 9 }, (_, i) => i).flatMap((i) => [[12 + i * 24, y], [18 + i * 24, y - (i % 3 === 1 ? 30 : 5)], [23 + i * 24, y + (i % 3 === 1 ? 14 : 2)], [28 + i * 24, y]]));
    beat(74, "#7dffb0");
    beat(118, "#ff5f7e");
    beat(156, "#5fd8ff");
  });
  inCut("load", (w, h) => {
    screen("#1fd8c4", w, h);
    say("neuro", 14, 28, 17, "#6ff0dc");
    for (let i = 0; i < 12; i++) { const v = 26 + ((i * 53) % 90); fill(v > 92 ? "#ff3b5c" : "#2fb8b0", 12, v, 16 + i * 17, h - 14 - v); }
    line("#ff9a2e", 3, [[12, 74], [w - 12, 74]]);
  });
  inCut("hand", (w, h) => {
    screen("#1fd8c4", w, h);
    poly("#1f6f78", [[76, 176], [70, 108], [92, 92], [138, 92], [150, 112], [146, 176]]);
    [[78, 96, 64, 44], [96, 90, 92, 24], [116, 90, 118, 20], [136, 96, 146, 36]].forEach(([a, b, x, y]) => { line("#1f6f78", 17, [[a, b], [x, y]]); line("#8ffff0", 3, [[a, b], [x, y]]); disc("#ff9a2e", (a + x) / 2, (b + y) / 2, 4); });
    line("#1f6f78", 17, [[146, 124], [178, 96]]);
    line("#8ffff0", 3, [[146, 124], [178, 96]]);
    line("#8ffff0", 3, [[84, 170], [86, 112], [140, 112], [140, 170]]);
  });
  inCut("reject", (w, h) => {
    fill("#2a0610", w, h);
    line("#ff2f4e", 5, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
    say("reject", w / 2, 50, 27, "#ff5f76", { mid: true });
    for (let i = 0; i < 8; i++) fill(i < 5 ? "#ff2f4e" : "#5a1424", 18, 30, 26 + i * 22, 70);
  });
  inCut("chrome", (w, h) => {
    fill("#ffd22e", w, h);
    poly("#ff5a2a", [[0, 128], [w, 96], [w, h], [0, h]]);
    say("chrome", w / 2, 66, 50, "#141020", { mid: true });
    say("bought", w / 2, 106, 30, "#141020", { mid: true });
    line("#141020", 15, [[70, 176], [130, 150], [186, 160]]);
    for (let i = 0; i < 4; i++) line("#141020", 7, [[186, 160], [226, 132 + i * 15]]);
    line("#dfe8f0", 7, [[72, 175], [130, 150], [184, 160]]);
  });
  inCut("refunds", (w, h) => {
    fill("#efe6cc", w, h);
    say("refunds", w / 2, 42, 34, "#c81e2e", { mid: true });
    say("cash", w / 2, 74, 26, "#1c1a24", { mid: true });
  });
  inCut("shards", (w, h) => {
    fill("#1a0e1e", w, h);
    for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const hex = ["#ff3f6e", "#ffb02e", "#32d8f0", "#b26aff", "#7dff6a"][(i * 3 + j * 2) % 5]; fill(hex, 24, 26, 10 + i * 32, 8 + j * 35); fill("#140a18", 24, 6, 10 + i * 32, 14 + j * 35); fill("#f6f0ff", 8, 8, 13 + i * 32, 23 + j * 35); }
  });
  inCut("poster", (w, h) => {
    fill("#5a1470", w, h);
    say("xbd", w / 2, 62, 52, "#7dff2e", { mid: true });
    disc("#ffb8d0", w / 2, 150, 44, 54);
    fill("#160a20", 108, 30, 21, 130);
    disc("#ff2f5e", 52, 145, 10);
    disc("#ff2f5e", 98, 145, 10);
    poly("#ffb8d0", [[30, 260], [48, 206], [102, 206], [120, 260]]);
    line("#160a20", 6, [[56, 184], [94, 180]]);
    line("#32f0c8", 5, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
  });
  inCut("open24", (w, h) => {
    fill("#0a141c", w, h);
    say("open24", w / 2, 66, 58, "#ffe27a", { mid: true, edge: "#ff7a1e", thick: 7 });
  });
  inCut("tag", (w, h) => {
    // What somebody sprayed on the shutter.
    fill("#7f8f92", w, h);
    say("doc", 22, 150, 88, "#ff3f8e", { edge: "#1a0c20", thick: 16 });
    line("#fcee0a", 12, [[24, 184], [96, 170], [170, 188], [238, 168]]);
    ring("#1a0c20", 218, 52, 22, 9);
    disc("#32f0c8", 218, 52, 8);
  });
  return canvas;
}
