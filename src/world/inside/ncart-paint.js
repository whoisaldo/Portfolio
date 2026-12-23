// src/world/inside/ncart-paint.js: what is stuck up in an NCART carriage: the
// line's map, the boards over the windows, its number, and what people wrote.
import { LETTERS } from "./ncart-letters.js";
import { painter } from "./sheet.js";

export const CUTS = {
  nicola: [0, 0, 512, 96], kiroshi: [512, 0, 512, 96], moon: [0, 100, 512, 256], map: [0, 360, 1000, 120], mark: [516, 100, 250, 120], mind: [516, 224, 400, 40], number: [770, 100, 160, 70],
  tag: [516, 268, 230, 90], tag2: [750, 268, 270, 90], city: [0, 484, 1024, 256], near: [0, 744, 1024, 256],
};

export function drawNcart() {
  const { canvas, cut, fill, poly, line, disc, ring, say } = painter(CUTS, LETTERS);
  const roll = (n) => { const v = Math.sin(n * 127.1) * 43758.5453; return v - Math.floor(v); };
  cut("nicola", (w, h) => {
    fill("#d8162a", 0, 0, w, h);
    poly("#ff5a3c", [[0, h], [160, 0], [250, 0], [90, h]]);
    say("nicola", 270, 66, 66, "#fff4ea", { edge: "#7a0a18", thick: 8 });
    fill("#fff4ea", 40, 14, 40, 68);
    fill("#d8162a", 40, 34, 40, 26);
    say("taste", 366, 88, 17, "#fff4ea", { mid: true });
  });
  cut("kiroshi", (w, h) => {
    fill("#0c2c6a", 0, 0, w, h);
    disc("#e8f6ff", 78, h / 2, 62, 32);
    disc("#26b8ff", 78, h / 2, 29);
    disc("#08142e", 78, h / 2, 13);
    disc("#ffffff", 88, h / 2 - 10, 6);
    say("kiroshi", 170, 52, 50, "#e8f6ff");
    say("see", 172, 80, 20, "#5fd8ff");
  });
  cut("moon", (w, h) => {
    fill("#080c26", 0, 0, w, h);
    for (let i = 0; i < 60; i++) disc("#c8d4ff", roll(i) * w, roll(i + 99) * h, 1.2 + roll(i + 7) * 1.2);
    disc("#f2f1e4", 392, 126, 92);
    for (const [x, y, r] of [[360, 96, 18], [416, 150, 25], [420, 86, 11], [366, 166, 12], [440, 118, 8]]) disc("#c6cad8", x, y, r);
    poly("#ff8a2e", [[210, 208], [286, 172], [296, 182], [224, 220]]);
    poly("#ffe2a8", [[286, 172], [310, 162], [296, 182]]);
    line("#ffb86a", 5, [[214, 212], [120, 252]]);
    say("moon", 22, 78, 42, "#f2f1e4");
    say("oneway", 24, 116, 27, "#7dff2e");
  });
  cut("map", (w, h) => {
    fill("#e6e2f2", 0, 0, w, h);
    line("#e8a01c", 11, [[60, 70], [940, 70]]);
    line("#2fb8c8", 7, [[330, 70], [420, 30], [700, 30]]);
    ["h4", "arroyo", "plaza", "kabuki", "japan"].forEach((k, i) => {
      const x = 60 + i * 220;
      disc("#1c1830", x, 70, 14);
      disc(i === 3 ? "#ff3148" : "#ffffff", x, 70, 8);
      say(k, Math.min(Math.max(x, 80), 900), 106, 19, "#1c1830", { mid: true });
    });
    say("line", 24, 34, 24, "#1c1830");
  });
  cut("mark", (w, h) => {
    fill("#f0a61e", 0, 0, w, h);
    say("ncart", w / 2, 64, 48, "#1c1420", { mid: true });
    say("rail", w / 2, 98, 25, "#1c1420", { mid: true });
  });
  cut("mind", (w, h) => {
    fill("#e8c22a", 0, 0, w, h);
    say("mind", w / 2, 29, 26, "#1c1420", { mid: true });
  });
  cut("number", (w, h) => {
    fill("#1c1830", 0, 0, w, h);
    say("no", w / 2, 50, 44, "#f0a61e", { mid: true });
  });
  for (const [name, key, hex] of [["tag", "tag", "#ff3f9e"], ["tag2", "tag2", "#3fe8d8"]]) cut(name, (w, h) => {
    fill("#000000", 0, 0, w, h);
    say(key, w / 2, 64, key === "tag" ? 58 : 42, hex, { mid: true });
  });
  // The city out there, twice: far off, and what goes by close.
  const towers = (sky, body, lights, seed, wide, low, tall, every, full) => (w, h) => {
    if (sky) sky(w, h);
    else fill("#000000", 0, 0, w, h);
    let x = 0;
    for (let i = 0; x < w; i++) {
      const bw = wide * (0.55 + roll(seed + i) * 0.9);
      const bh = low + tall * roll(seed + i * 3 + 1);
      const x1 = Math.min(x + bw, w);
      fill(body[i % body.length], x, h - bh, x1 - x, bh);
      for (let yy = h - bh + 9; yy < h; yy += every) for (let xx = x + 6; xx < x1 - 7; xx += every * 0.9) if (roll(xx * 3.1 + yy * 1.7 + seed) > full) fill(lights[Math.floor(roll(xx + yy * 5) * lights.length)], xx, yy, every * 0.42, every * 0.46);
      if (roll(seed + i * 7) > 0.66) fill(["#ff3f9e", "#2fe0ff", "#ffb02e", "#7dff4a"][i % 4], x + bw * 0.3, h - bh + 12, every * 0.9, bh * 0.45);
      x += bw + 3 + roll(i + seed) * 14;
    }
  };
  cut("city", towers((w, h) => {
    fill("#26246e", 0, 0, w, h);
    fill("#4a349a", 0, 70, w, h);
    fill("#8a42a8", 0, 128, w, h);
    fill("#d8569c", 0, 186, w, h);
    disc("#ece6f6", 700, 62, 34);
    ring("#6a4ab0", 700, 62, 46, 4);
  }, ["#2c2874", "#3a2f86", "#241f60"], ["#a08cff", "#ffcf7a", "#ff7ab8", "#6fe0ff"], 3, 54, 50, 140, 9, 0.5));
  // (Black is nothing there: the shader sees through it.)
  cut("near", towers(null, ["#120f30", "#171340", "#0e0c26"], ["#ffc25a", "#ff5aa0", "#4fe0ff", "#ffe6a8"], 21, 120, 60, 150, 14, 0.52));
  return canvas;
}
