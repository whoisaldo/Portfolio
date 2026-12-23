// src/world/inside/totentanz-paint.js: the pictures in the Totentanz: its name
// in red tube and the gang's mark, as they are outside (maelstrom.js), what they
// have sprayed on the walls, the names, the hotel's own signs, and their bills.
//
// What is sprayed or in tube is drawn on black, and the black is not laid
// (totentanz.js, SPRAY and NEON).
import { letter } from "../letters.js";
import { LETTERS } from "./totentanz-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  name: [0, 0, 1024, 214], mark: [0, 218, 250, 250], tag: [254, 218, 520, 200], names: [778, 218, 246, 330], desk: [0, 472, 420, 70], hotel: [424, 422, 350, 126],
  screen: [0, 546, 200, 126], rent: [204, 552, 380, 130], skin: [0, 686, 420, 114], tanz: [588, 552, 430, 248],
  arm: [0, 804, 150, 214], free: [154, 804, 150, 214], skull: [308, 804, 150, 214], label: [462, 804, 60, 90], crate: [526, 804, 130, 90], ribs: [660, 804, 200, 214], hazard: [864, 804, 156, 60],
};

export function drawTotentanz() {
  const { canvas, c, C, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS);
  let seed = 77;
  const roll = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  // Red tube: what glows round it, the tube, its hot middle.
  const tube = (draw) => {
    for (const [w, hex] of [[2.1, "#4a0a14"], [1.5, "#8a1018"], [1, "#ff2a24"], [0.34, "#ffd0b4"]]) {
      c.strokeStyle = C(hex);
      draw(w);
    }
  };
  /** What paint does that was put on a wall in a hurry. */
  const runs = (hex, w, y, n, long, wide = 3) => {
    for (let i = 0; i < n; i++) {
      const [x, l, r] = [w * (0.08 + 0.84 * roll()), long * (0.25 + 0.75 * roll()), wide * (0.5 + 0.6 * roll())];
      line(hex, r, [[x, y], [x, y + l]]);
      disc(hex, x, y + l, r * 0.75);
    }
  };
  const spits = (hex, w, h, n) => { for (let i = 0; i < n; i++) disc(hex, w * roll(), h * roll(), 0.6 + 2 * roll()); };
  cut("name", (w, h) => {
    fill("#000000", 0, 0, w, h);
    tube((k) => letter(c, "TOTENTANZ", w / 2, h / 2, w - 44, h - 52, 1.1, 1.1 * k));
  });
  cut("mark", (w, h) => {
    // A ring torn round into itself, lenses in the eye of it, teeth.
    fill("#000000", 0, 0, w, h);
    c.save();
    c.translate(w / 2, h / 2);
    c.scale(0.72, 0.72);
    tube((k) => {
      c.lineJoin = "miter";
      c.lineWidth = k * 15;
      for (let arm = 0; arm < 3; arm++) {
        c.beginPath();
        for (let i = 0; i <= 9; i++) {
          const a = arm * 2.0944 + i * 0.3;
          const r = 148 - i * 7.5 + (i % 2 ? 9 : -5);
          c[i ? "lineTo" : "moveTo"](Math.cos(a) * r, Math.sin(a) * r);
        }
        c.stroke();
      }
      c.lineWidth = k * 10;
      for (const [x, y, r] of [[-30, -22, 21], [30, -22, 21], [0, 20, 14]]) {
        c.beginPath();
        c.arc(x, y, r, 0, 7);
        c.stroke();
      }
      c.beginPath();
      for (let i = 0; i <= 8; i++) c[i ? "lineTo" : "moveTo"](-44 + i * 11, i % 2 ? 48 : 64);
      c.stroke();
    });
    c.restore();
  });
  cut("tag", (w, h) => {
    fill("#000000", 0, 0, w, h);
    c.save();
    c.translate(w / 2, h * 0.4);
    c.rotate(-0.045);
    c.strokeStyle = C("#e01c22");
    letter(c, "MAELSTROM", 0, 0, w * 0.93, h * 0.5, 1.35, 1.3);
    c.restore();
    runs("#e01c22", w, h * 0.56, 15, h * 0.4, 4);
    spits("#e01c22", w, h, 90);
  });
  cut("rent", (w, h) => {
    fill("#000000", 0, 0, w, h);
    c.save();
    c.translate(w / 2, 0);
    c.rotate(0.03);
    say("rent", 0, 78, 72, "#d8d0cc", { mid: true });
    c.restore();
    runs("#d8d0cc", w, 72, 12, 48, 3.4);
    spits("#d8d0cc", w, h * 0.85, 50);
  });
  cut("skin", (w, h) => {
    fill("#000000", 0, 0, w, h);
    say("skin", w / 2, 78, 88, "#ff3a2a", { mid: true });
    runs("#ff3a2a", w, 72, 9, 34, 3.4);
    line("#ff3a2a", 5, [[16, 96], [w - 22, 88]]);
  });
  cut("tanz", (w, h) => {
    fill("#000000", 0, 0, w, h);
    say("tanz", w / 2, 172, 208, "#b8141e", { mid: true });
    runs("#b8141e", w, 160, 13, 84, 5);
    spits("#b8141e", w, h, 70);
  });
  cut("names", (w, h) => {
    // Black plate, and what they were called: every one of them struck out.
    fill("#160a10", 0, 0, w, h);
    for (let i = 0; i < 60; i++) { const [x, y] = [w * roll(), h * roll()]; line("#2a141c", 1.2, [[x, y], [x + 30 * roll() - 8, y + 16 * roll()]]); }
    [["n1", 20, 34, 30], ["n2", 160, 40, 27], ["n3", 26, 74, 28], ["n4", 138, 80, 28], ["n5", 16, 116, 31], ["n6", 168, 118, 25], ["n7", 30, 156, 30], ["n8", 100, 160, 21], ["n9", 24, 196, 28]].forEach(([key, x, y, tall], i) => {
      say(key, x, y, tall, i % 4 === 2 ? "#ff4a3a" : "#dccfd0");
      const wide = (LETTERS[key][0] * tall) / 100;
      line("#e01c22", 4, [[x - 7, y - tall * (0.2 + 0.2 * roll())], [x + wide + 7, y - tall * (0.3 + 0.24 * roll())]]);
    });
    // The days of somebody who has not gone yet.
    for (let i = 0; i < 11; i++) line("#dccfd0", 2.6, [[128 + i * 8, 180], [126 + i * 8, 201]]);
    for (const x of [126, 166]) line("#dccfd0", 2.6, [[x - 4, 199], [x + 38, 183]]);
    line("#5a2028", 2, [[14, 214], [w - 14, 212]]);
  });
  cut("desk", (w, h) => {
    // The hotel's, in brass; somebody has been at it.
    fill("#1c0c10", 0, 0, w, h);
    line("#c8884a", 3, [[5, 5], [w - 5, 5], [w - 5, h - 5], [5, h - 5]], true);
    say("desk", w / 2, 52, 56, "#f0b468", { mid: true });
    line("#e01c22", 8, [[30, 50], [w - 40, 20]]);
  });
  cut("hotel", (w, h) => {
    fill("#000000", 0, 0, w, h);
    say("hotel", w / 2, 98, 100, "#ff3626", { mid: true, edge: "#4a0a14", thick: 14 });
  });
  cut("screen", (w, h) => {
    fill("#1a0408", 0, 0, w, h);
    say("beats", 12, 46, 46, "#ff4a34");
    for (let i = 0; i < 38; i++) { const l = 6 + 26 * Math.abs(Math.sin(i * 1.7) * Math.cos(i * 0.63)); fill(i % 8 ? "#c01a20" : "#ffb8a0", 12 + i * 4.7, 88 - l, 3, l * 2 - 2); }
    line("#ffe8e0", 2, [[100, 54], [100, 120]]);
    disc("#ff2a24", 174, 30, 12);
  });
  cut("arm", (w, h) => {
    fill("#c01a20", 0, 0, w, h);
    poly("#8a0e18", [[0, 120], [w, 60], [w, h], [0, h]]);
    // A forearm, its fingers up.
    poly("#180a10", [[56, 176], [50, 110], [60, 84], [96, 84], [102, 112], [92, 176]]);
    for (const [x, y] of [[58, 40], [69, 30], [80, 32], [91, 44]]) line("#180a10", 8, [[x + 3, 86], [x, y]]);
    line("#180a10", 8, [[56, 98], [38, 74]]);
    for (const y of [104, 124, 144]) line("#f0d8d0", 2.5, [[56, y], [94, y - 3]]);
    say("arm", w / 2, 204, 27, "#fbe8dc", { mid: true });
  });
  cut("free", (w, h) => {
    fill("#e8d8cc", 0, 0, w, h);
    disc("#c01a20", w / 2, 84, 60);
    disc("#180a10", w / 2, 84, 40, 26);
    disc("#ff3a2a", w / 2, 84, 19);
    disc("#fbe8dc", w / 2 + 6, 77, 5);
    line("#180a10", 5, [[14, 154], [w - 14, 154]]);
    say("free", w / 2, 190, 23, "#180a10", { mid: true });
  });
  cut("skull", (w, h) => {
    fill("#120810", 0, 0, w, h);
    disc("#e01c22", 75, 82, 50, 54);
    fill("#e01c22", 48, 118, 54, 38);
    for (const [x, y, r] of [[55, 84, 16], [94, 84, 13], [76, 60, 7]]) { disc("#120810", x, y, r); disc("#ffd0b4", x, y, r * 0.42); }
    for (let i = 0; i < 6; i++) fill("#120810", 53 + i * 9, 134, 3, 22);
    say("parts", w / 2, 202, 34, "#fbe8dc", { mid: true });
  });
  cut("label", (w, h) => {
    fill("#fbe8dc", 0, 0, w, h);
    fill("#c01a20", 0, 26, w, 40);
    say("red", w / 2, 60, 33, "#fbe8dc", { mid: true });
  });
  cut("crate", (w, h) => {
    fill("#3a1018", 0, 0, w, h);
    line("#c8a090", 3, [[6, 6], [w - 6, 6], [w - 6, h - 6], [6, h - 6]], true);
    say("parts", w / 2, 62, 42, "#e8c8b8", { mid: true });
  });
  cut("ribs", (w, h) => {
    // Somebody on the box for looking through people: ribs, and what is new.
    fill("#ff5a44", 0, 0, w, h);
    fill("#7a0c18", 6, 6, w - 12, h - 12);
    line("#ffc0a8", 9, [[100, 20], [100, 196]]);
    for (let i = 0; i < 7; i++) for (const s of [1, -1]) line("#ff8a70", 6, [[100, 38 + i * 19], [100 + s * 44, 34 + i * 20], [100 + s * (62 - i * 2), 56 + i * 20]]);
    ring("#fff4ec", 122, 82, 17, 7);
    disc("#fff4ec", 122, 82, 6);
    line("#fff4ec", 5, [[122, 99], [130, 150], [150, 190]]);
    for (let i = 0; i < 4; i++) fill("#fff4ec", 70, 120 + i * 17, 18, 5);
  });
  cut("hazard", (w, h) => {
    fill("#1a0a0e", 0, 0, w, h);
    for (let i = -1; i < 7; i++) poly("#c01a20", [[i * 30, h], [i * 30 + 15, h], [i * 30 + 45, 0], [i * 30 + 30, 0]]);
  });
  return canvas;
}
