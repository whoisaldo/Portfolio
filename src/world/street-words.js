// src/world/street-words.js: every word on the street's screens, posters and
// tube signs, drawn once into one sheet (street-screens.js).
//
// WORDS says where each advert's words are in the sheet (`cell`, 0..1, v
// down) and over which part of its picture they lie (`on`); a tube sign has
// its size in the sheet instead. Tubes are drawn as the show draws them: one
// flat colour, a pale core where the glass is bare, a tight halo.
import * as THREE from "three";
import { FONT } from "./signs.js";
import { worldScreens } from "../data/world-screens.js";

const SHEET = 2048;
const ink = worldScreens.inks;

const PLACE = {
  arms: { at: [0, 0, 1400, 448], on: [0, 0, 1, 1] },
  water: { at: [0, 452, 1400, 448], on: [0, 0, 1, 1] },
  eye: { at: [0, 904, 860, 462], on: [0, 0, 1, 1] },
  tales: { at: [864, 904, 536, 300], on: [0.36, 0, 0.64, 1] },
  medics: { at: [1404, 0, 600, 180], on: [0, 0.8, 1, 0.2] },
  mil: { at: [1404, 184, 600, 226], on: [0, 0.75, 1, 0.25] },
  moon: { at: [1404, 414, 600, 162], on: [0, 0.73, 1, 0.27] },
  kiroshi: { at: [1104, 1370, 940, 236] },
  hotel: { at: [1104, 1610, 940, 330] },
  jacked: { at: [0, 1370, 1100, 678] },
};
export const WORDS = Object.fromEntries(Object.entries(PLACE).map(([name, { at, on }]) => [name, { cell: at.map((v) => v / SHEET), on, size: [at[2], at[3]] }]));

/** Lines through points, each a list of [x, y]; a corner may be cut by `cut`. */
function trace(c, lines, cut = 0) {
  c.beginPath();
  for (const pts of lines) {
    const shut = pts.length > 2 && pts[0] === pts.at(-1);
    const list = shut ? pts.slice(0, -1) : pts;
    const n = list.length;
    list.forEach((p, i) => {
      const before = list[(i - 1 + n) % n];
      const after = list[(i + 1) % n];
      const end = !shut && (i === 0 || i === n - 1);
      const toward = (q) => {
        const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
        const t = Math.min(0.5, cut / l);
        return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
      };
      if (end || !cut) return i ? c.lineTo(...p) : c.moveTo(...p);
      const [a, b] = [toward(before), toward(after)];
      if (i) c.lineTo(...a);
      else c.moveTo(...a);
      c.lineTo(...b);
    });
    if (shut) c.closePath();
  }
}
/** A run of tube: its halo, its colour, its core. */
function neon(c, draw, { edge, core, wide, halo = 1 }) {
  c.lineJoin = c.lineCap = "round";
  for (const [blur, alpha] of [[wide * 2.6, 0.55], [wide * 0.9, 0.9]]) {
    c.globalAlpha = alpha * halo;
    c.shadowColor = edge;
    c.shadowBlur = blur;
    c.strokeStyle = edge;
    c.lineWidth = wide;
    draw();
    c.stroke();
  }
  c.globalAlpha = 1;
  c.shadowBlur = 0;
  c.strokeStyle = edge;
  c.lineWidth = wide;
  draw();
  c.stroke();
  c.strokeStyle = core;
  c.lineWidth = wide * 0.42;
  draw();
  c.stroke();
}
/** Words in the page's own angular face, stretched to `wide` px. */
function words(c, text, x, y, px, { wide = 0, weight = 700, lean = 0, fill, edge = 0, align = "left", gap = 0 }) {
  c.save();
  c.translate(x, y);
  c.transform(1, 0, -lean, 1, 0, 0);
  c.font = FONT(weight, px);
  c.letterSpacing = `${gap}px`;
  c.textBaseline = "alphabetic";
  const own = c.measureText(text).width - gap;
  const k = wide ? wide / own : 1;
  c.scale(k, 1);
  const from = align === "center" ? -own / 2 : align === "right" ? -own : 0;
  c.fillStyle = c.strokeStyle = fill;
  c.lineJoin = "miter";
  if (edge) {
    c.lineWidth = edge;
    c.strokeText(text, from, 0);
  }
  c.fillText(text, from, 0);
  c.restore();
}

// Block capitals on a grid three wide and five high, as strokes.
const LOOP = (pts) => [...pts, pts[0]];
const BLOCK = {
  A: [[[0, 5], [0, 0.9], [0.9, 0], [3, 0], [3, 5]], [[0, 3.1], [3, 3.1]]],
  C: [[[3, 0], [0, 0], [0, 5], [3, 5]]],
  D: [LOOP([[0, 0], [2.3, 0], [3, 0.8], [3, 4.2], [2.3, 5], [0, 5]])],
  E: [[[3, 0], [0, 0], [0, 5], [3, 5]], [[0, 2.5], [2.5, 2.5]]],
  J: [[[1.2, 0], [3, 0], [3, 5], [0, 5], [0, 3.6]]],
  K: [[[0, 0], [0, 5]], [[3, 0], [3, 1.4], [1.7, 2.5], [3, 3.6], [3, 5]], [[0, 2.5], [1.7, 2.5]]],
  N: [[[0, 5], [0, 0], [0.8, 0], [2.4, 5], [3, 5], [3, 0]]],
  O: [LOOP([[0, 0], [3, 0], [3, 5], [0, 5]])],
};

const DRAW = {
  arms(c, w, h) {
    // Two rows leaning into the blow, over their own dark; the O is a stop
    // sign with a fist in it.
    const px = h * 0.25;
    const rows = [["STR", 0.5, 0.29, 0.205], ["NG", 0.78, 0.29, 0.165], ["ARMS", 0.655, 0.545, 0.29]];
    for (const [off, fill, edge] of [[7, ink.orangeDark, 16], [0, ink.titleYellow, 9]]) {
      for (const [text, x, y, wide] of rows) words(c, text, w * x + off, h * y + off, px, { wide: w * wide, lean: 0.24, fill, edge });
    }
    c.save();
    c.translate(w * 0.756, h * 0.2);
    const eight = Array.from({ length: 8 }, (_, i) => [54 * Math.cos(((i + 0.5) * Math.PI) / 4), 54 * Math.sin(((i + 0.5) * Math.PI) / 4)]);
    trace(c, [LOOP(eight)]);
    c.fillStyle = ink.red;
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = ink.titleYellow;
    c.stroke();
    c.fillStyle = ink.titleYellow;
    for (let i = 0; i < 4; i++) c.fillRect(-27 + i * 14, -26 + (i === 3 ? 6 : 0), 11.5, 30);
    c.fillRect(-27, 7, 53.5, 17);
    c.restore();
    words(c, "BECOME UNSTOPPABLE", w * 0.735, h * 0.8, h * 0.075, { fill: ink.titleYellow, weight: 600, gap: 4, wide: w * 0.225 });
    words(c, "ストロング・アームズ", w * 0.735, h * 0.9, h * 0.07, { fill: ink.titleGold, weight: 600, gap: 3, wide: w * 0.225 });
  },
  water(c, w, h) {
    words(c, "REAL", w * 0.6, h * 0.3, h * 0.2, { wide: w * 0.215, fill: ink.white, edge: 4 });
    words(c, "WATER", w * 0.6, h * 0.53, h * 0.2, { wide: w * 0.265, fill: ink.white, edge: 4 });
    for (const [i, s] of ["本", "水"].entries()) words(c, s, w * 0.93, h * (0.36 + i * 0.36), h * 0.32, { fill: ink.white, align: "center" });
    words(c, "REAL WATER", w * 0.6, h * 0.79, h * 0.075, { fill: ink.poleDark, weight: 600, gap: 8 });
    words(c, "FROM A REAL SPRING. ONE BOTTLE A DAY.", w * 0.6, h * 0.87, h * 0.042, { fill: ink.planter, weight: 600, gap: 3 });
  },
  eye(c, w, h) {
    words(c, "KIROSHI", w * 0.04, h * 0.17, h * 0.13, { wide: w * 0.33, fill: ink.pale, edge: 2 });
    words(c, "OPTICALS", w * 0.043, h * 0.245, h * 0.062, { wide: w * 0.325, fill: ink.ice, weight: 600, gap: 9 });
    c.fillStyle = ink.deckDark;
    c.fillRect(0, h * 0.86, w, h * 0.14);
    words(c, "WHEN EVERY SHOT COUNTS", w * 0.5, h * 0.95, h * 0.062, { wide: w * 0.72, fill: ink.pale, weight: 600, gap: 10, align: "center" });
  },
  tales(c, w, h) {
    // Lettered with a loaded brush: heavy strokes and a few runs from them.
    words(c, "TALES OF", w * 0.06, h * 0.4, h * 0.27, { wide: w * 0.7, fill: ink.white, edge: 7, lean: 0.06 });
    words(c, "TRAUMA", w * 0.06, h * 0.7, h * 0.33, { wide: w * 0.86, fill: ink.white, edge: 10, lean: 0.06 });
    c.fillStyle = ink.white;
    for (const [x, y, l, t] of [[0.13, 0.69, 0.13, 6], [0.29, 0.69, 0.08, 5], [0.43, 0.69, 0.16, 6], [0.62, 0.69, 0.07, 5], [0.7, 0.69, 0.12, 6], [0.86, 0.69, 0.17, 6]]) {
      c.beginPath();
      c.roundRect(w * x, h * y, t, h * l, t / 2);
      c.fill();
    }
    words(c, "BRAINDANCE", w * 0.4, h * 0.93, h * 0.085, { fill: ink.white, weight: 600, gap: 8 });
  },
  medics(c, w, h) {
    // The mark: three bars crossed, a gap where one passes over another.
    c.save();
    c.translate(w * 0.13, h * 0.46);
    c.scale(0.42, 0.42);
    c.fillStyle = ink.red;
    c.fillRect(-24, -114, 48, 228);
    for (const s of [1, -1]) {
      const bar = LOOP([[-112, 100 * s], [-112, 46 * s], [112, -100 * s], [112, -46 * s]]);
      c.globalCompositeOperation = "destination-out";
      c.lineWidth = 16;
      trace(c, [bar]);
      c.stroke();
      c.globalCompositeOperation = "source-over";
      trace(c, [bar]);
      c.fill();
    }
    c.restore();
    words(c, "TRAUMA TEAM", w * 0.25, h * 0.62, h * 0.4, { wide: w * 0.69, fill: ink.red, edge: 2 });
  },
  mil(c, w, h) {
    words(c, "MILITECH", w * 0.5, h * 0.52, h * 0.34, { wide: w * 0.8, fill: ink.lemon, edge: 8, align: "center" });
    words(c, "PROUDLY MADE IN NUSA", w * 0.5, h * 0.75, h * 0.11, { wide: w * 0.8, fill: ink.lemon, weight: 600, gap: 7, align: "center" });
  },
  moon(c, w, h) {
    c.lineWidth = 7;
    c.strokeStyle = ink.white;
    c.beginPath();
    c.roundRect(w * 0.06, h * 0.16, w * 0.88, h * 0.66, 14);
    c.stroke();
    words(c, "M", w * 0.1, h * 0.68, h * 0.5, { wide: w * 0.11, fill: ink.white, edge: 3 });
    words(c, "NCHIES", w * 0.44, h * 0.68, h * 0.5, { wide: w * 0.46, fill: ink.white, edge: 3 });
    // Its two O are a moon waning and a moon waxing.
    c.lineWidth = 11;
    for (const [x, from] of [[0.275, 0.7], [0.38, -2.44]]) {
      c.beginPath();
      c.arc(w * x, h * 0.505, h * 0.165, from, from + 4.9);
      c.stroke();
    }
  },
  kiroshi(c, w, h) {
    const [t, b] = [h * 0.17, h * 0.83];
    const m = (t + b) / 2;
    const r = (b - t) / 2;
    const u = (x) => 40 + x * ((w - 80) / 740);
    const draw = () => {
      c.beginPath();
      const run = (...pts) => pts.forEach(([x, y], i) => (i ? c.lineTo(u(x), y) : c.moveTo(u(x), y)));
      run([0, t], [0, b]);
      run([84, t], [0, m]);
      run([20, m - 14], [92, b]);
      run([130, t], [130, b]);
      run([180, b], [180, t], [225, t]);
      c.arc(u(225), t + r * 0.52, r * 0.52, -Math.PI / 2, Math.PI / 2);
      c.lineTo(u(180), t + r * 1.04);
      run([222, t + r * 1.04], [262, b]);
      c.moveTo(u(368) + r, m);
      c.arc(u(368), m, r, 0, Math.PI * 2);
      c.moveTo(u(540), t + 14);
      c.bezierCurveTo(u(520), t - 14, u(462), t - 6, u(466), t + r * 0.5);
      c.bezierCurveTo(u(470), m + 8, u(548), m - 14, u(548), b - r * 0.5);
      c.bezierCurveTo(u(550), b + 10, u(474), b + 10, u(460), b - 20);
      run([600, t], [600, b]);
      run([600, m], [682, m]);
      run([682, t], [682, b]);
      run([740, t], [740, b]);
    };
    neon(c, draw, { edge: ink.neonOrange, core: ink.neonOrangeCore, wide: 21 });
  },
  hotel(c, w, h) {
    const [t, b] = [h * 0.15, h * 0.85];
    const m = (t + b) / 2;
    neon(c, () => {
      c.beginPath();
      for (const [x0, y0, x1, y1] of [[60, t, 60, b], [220, t, 220, b], [60, m, 220, m]]) {
        c.moveTo(x0, y0);
        c.lineTo(x1, y1);
      }
      c.moveTo(385 + (b - t) / 2, m);
      c.arc(385, m, (b - t) / 2, 0, Math.PI * 2);
    }, { edge: ink.cyan, core: ink.cyanCore, wide: 25 });
    // The two kana are each stroke three tubes side by side.
    const kana = () => {
      c.beginPath();
      c.moveTo(565, t + 6);
      c.lineTo(690, t + 6);
      c.moveTo(540, t + 84);
      c.lineTo(716, t + 84);
      c.moveTo(640, t + 88);
      c.bezierCurveTo(640, b - 60, 610, b - 22, 566, b);
      c.moveTo(778, t);
      c.bezierCurveTo(778, b - 90, 776, b - 40, 744, b);
      c.moveTo(838, t);
      c.lineTo(838, b - 4);
      c.bezierCurveTo(868, b - 14, 890, b - 60, 896, m + 10);
    };
    c.lineCap = c.lineJoin = "round";
    c.shadowColor = ink.pink;
    c.shadowBlur = 26;
    c.strokeStyle = ink.pink;
    c.lineWidth = 40;
    kana();
    c.stroke();
    c.shadowBlur = 0;
    for (const [wide, hue] of [[33, ink.pinkCore], [25, ink.pink], [9, ink.pinkCore]]) {
      c.strokeStyle = hue;
      c.lineWidth = wide;
      kana();
      c.stroke();
    }
  },
  jacked(c, w, h) {
    // Two rows of block capitals climbing to the right, and one line of tube
    // stepped round them, corners cut.
    c.translate(w * 0.5, h * 0.52);
    c.transform(1, -0.2, 0.04, 1, 0, 0);
    const size = 31;
    const row = (text, x0, y0, space) => {
      const lines = [];
      let x = x0;
      for (const ch of text) {
        if (ch === " ") {
          x += size * 1.5;
          continue;
        }
        for (const line of BLOCK[ch]) {
          const pts = line.map(([a, b]) => [x + a * size, y0 + b * size]);
          if (line[0] === line.at(-1)) pts[pts.length - 1] = pts[0];
          lines.push(pts);
        }
        x += size * 3 + space;
      }
      return { lines, end: x - space };
    };
    const top = row("JACKED", -352, -198, 34);
    const foot = row("AND COKE", -442, 24, 32);
    const [a0, a1, b0, b1] = [-352 - 48, top.end + 48, -442 - 46, foot.end + 48];
    const [y0, y1, y2] = [-198 - 48, -10, 24 + size * 5 + 48];
    const round = LOOP([[a0, y0], [a1, y0], [a1, y1 - 6], [b1, y1 - 6], [b1, y2 - 34], [b1 - 96, y2 - 34], [b1 - 96, y2], [b0, y2], [b0, y1 + 14], [a0, y1 + 14]]);
    // (The board they are fixed to, dark, inside the line.)
    trace(c, [round], 26);
    c.fillStyle = ink.orangeDark;
    c.fill();
    neon(c, () => trace(c, [round], 26), { edge: ink.pink, core: ink.pinkCore, wide: 15, halo: 1.1 });
    c.lineCap = "butt";
    c.lineJoin = "miter";
    c.shadowColor = ink.neonOrange;
    c.shadowBlur = 20;
    for (const [wide, hue] of [[34, ink.titleGold], [29, ink.tubeEdge], [17, ink.tube]]) {
      c.strokeStyle = hue;
      c.lineWidth = wide;
      trace(c, [...top.lines, ...foot.lines]);
      c.stroke();
      c.shadowBlur = 0;
    }
  },
};

/** The sheet, painted now and again once the page's face has come. */
export function lettering(anisotropy = 8) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = SHEET;
  const c = canvas.getContext("2d");
  const map = new THREE.CanvasTexture(canvas);
  map.flipY = false;
  map.premultiplyAlpha = true;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = anisotropy;
  const paint = () => {
    c.clearRect(0, 0, SHEET, SHEET);
    for (const [name, { at: [x, y, w, h] }] of Object.entries(PLACE)) {
      c.save();
      c.beginPath();
      c.rect(x, y, w, h);
      c.clip();
      c.translate(x, y);
      DRAW[name](c, w, h);
      c.restore();
    }
    map.needsUpdate = true;
  };
  paint();
  if (document.fonts && !document.fonts.check(FONT(700, 40), "STRONG")) document.fonts.load(FONT(700, 40), "STRONG").then(paint).catch(() => {});
  return map;
}
