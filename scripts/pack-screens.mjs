// The street screens' pictures (src/world/street-screens.js), from the paintings.
//
//   node scripts/pack-screens.mjs <folder of paintings>
//
// Reads arms, water, medics, eye, tales, mil and moon (one flat posterised
// picture each, no words), brings every one down to the few colours given
// here, and writes
//
//   public/scenes/world/street-screens.webp   one atlas
//   src/data/world-screens.js   its URL, each picture's place in it, and the
//                      inks the signs, the walls and the lettering are drawn in
//
// Every colour is worked back through the tone map and the grade
// (src/world/post.js), so what is written here is what lands on screen: run
// this again if either changes. The paintings are not in the repository.
import { createHash } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const from = process.argv[2];
if (!from) throw new Error("node scripts/pack-screens.mjs <folder of paintings>");
const FILE = "public/scenes/world/street-screens.webp";
const SIZE = 2048;
const BUDGET = 700e3;

// `crop`: the part of the painting used, 0..1 (x0, y0, x1, y1). Past its
// right edge (x1 over 1) the painting's own flat background carries on, for
// the title. `inks`: what it is painted in on screen; a pair takes a
// painted colour to another.
const PICTURES = {
  arms: { at: [0, 0, 1400, 448], crop: [0, 0.07, 1.4, 0.867], inks: ["#a3090c", "#5a1a06", ["#d56a05", "#e08a08"], ["#ffc80a", "#fbe214"], "#fff27a"] },
  water: { at: [0, 452, 1400, 448], crop: [0, 0.232, 1.366, 1], inks: [["#dff9e8", "#cdeed6"], "#f4f6e6", "#8f8a9c", "#5d596b", "#28262f", "#b9bcc0"] },
  eye: { at: [0, 904, 860, 462], crop: [0.02, 0.02, 1, 0.812], inks: [["#030e2e", "#0d2444"], ["#123164", "#143a63"], ["#4a7db5", "#3f7099"], ["#a9cff0", "#8fb7cf"]] },
  tales: { at: [0, 1370, 1010, 366], crop: [0, 0, 1.553, 1], inks: [["#ff0a86", "#e81a66"], ["#c4006e", "#e81a66"], "#7a0820", ["#f01822", "#d81a3a"], "#f79ab8", "#fff4f4"] },
  medics: { at: [1404, 0, 600, 900], crop: [0, 0, 1, 1], inks: [["#02243a", "#10304a"], ["#04141f", "#0a1c30"], ["#1a7f88", "#1f7f86"], ["#d9dfe0", "#cfe6df"], ["#ea2a2e", "#d8243e"], ["#28d6e6", "#2fd3dc"], ["#8a5426", "#a0603a"], ["#efb58a", "#e8b08a"], ["#8fa3aa", "#7fa6a8"]] },
  mil: { at: [1404, 904, 500, 750], crop: [0, 0, 1, 1], inks: [["#023f47", "#164a5c"], ["#2f8e87", "#3b8f94"], ["#8fd3c6", "#9fd6cc"], ["#fde79a", "#eef0a0"], ["#fdf6e0", "#f6f8dc"]] },
  moon: { at: [864, 904, 462, 462], crop: [0, 0, 1, 1], inks: [["#020a4a", "#0a1c46"], ["#0626a0", "#12408e"], ["#8fd8ff", "#8ccdf0"], "#ffffff"] },
};

const INKS = {
  // The frames, the walls and the ceiling under the deck.
  ink: "#0b0d18", frame: "#2e2438", frameLit: "#5e4e68", frameDark: "#15101c",
  wall: "#3c414c", wallLit: "#5b6272", wallDark: "#22262f",
  planter: "#6d6f86", planterDark: "#454860",
  bench: "#a8541c", benchLit: "#d88a2c", benchDark: "#4e2410",
  leaf: "#2f5a34", leafLit: "#7f9a48", leafDark: "#10261c",
  pole: "#9aa0a6", poleLit: "#cfd4d2", poleDark: "#4b5260",
  deck: "#2a3646", deckLit: "#3a4a5e", deckDark: "#141b28",
  yellow: "#d8b018", yellowLit: "#f0d02a", ochre: "#8e6c10", rust: "#4a3a12",
  // The corner bar.
  plaster: "#8d9093", plasterLit: "#a9aaa6", plasterDark: "#565a66", base: "#0e1024", baseLit: "#1c2038",
  orange: "#b8431a", orangeLit: "#d8602a", orangeDark: "#6a220e",
  metal: "#a89a84", metalDark: "#57504a", brass: "#c8a02c", post: "#4a4038", postDark: "#221e20",
  glass: "#3c4a44", glassLit: "#7f9a86", doorway: "#2b6a3a", doorLit: "#8fe08a", doorGreen: "#4fd05a",
  // Tubes, lamps, and the light they throw.
  tube: "#fff6a0", tubeEdge: "#ffe93a", pink: "#ff2f9e", pinkCore: "#ffc0e4",
  strip: "#fff4dc", green: "#5cf0a8", amber: "#ff9a4a", cyan: "#22e0ff", cyanCore: "#c8fbff",
  neonOrange: "#ff6a2a", neonOrangeCore: "#ffe08a", red: "#e0283c", white: "#f8fff4",
  titleYellow: "#ffee2e", titleGold: "#e8a80a", mint: "#9fdcb4", ice: "#bfe0ee", pale: "#e6f2ff", lemon: "#e6f03c",
};

const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** post.js's last two effects for one colour (as scripts/pack-sky.mjs). */
function screen(linear) {
  const START = 0.8 - 0.04;
  let c = [...linear];
  const x = Math.min(...c);
  const offset = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c = c.map((v) => v - offset);
  const peak = Math.max(...c);
  if (peak >= START) {
    const d = 1 - START;
    const now = 1 - (d * d) / (peak + d - START);
    const g = 1 - 1 / (0.15 * (peak - now) + 1);
    c = c.map((v) => ((v * now) / peak) * (1 - g) + now * g);
  }
  c = c.map((v) => Math.max(v * 0.98, 0) ** (1 / 2.2));
  const l = lum(c);
  const mid = 1 - Math.abs(l * 2 - 1) ** 2;
  c = c.map((v) => l + (v - l) * (1 + 0.3 * mid));
  const [dark, high] = [1 - smooth(0, 0.42, l), smooth(0.55, 1, l)];
  c = c.map((v, i) => v + [-0.008, 0.006, 0.016][i] * dark + [0.024, 0.006, 0.004][i] * high);
  c = c.map((v) => v + (v * v * (3 - 2 * v) - v) * 0.35);
  c = c.map((v, i) => [0.008, 0.012, 0.021][i] + Math.max(v, 0) * (1 - [0.008, 0.012, 0.021][i]));
  return c.map((v) => {
    const n = Math.min(1, Math.max(v, 0) ** 2.2);
    return n <= 0.0031308 ? n * 12.92 : 1.055 * n ** (1 / 2.4) - 0.055;
  });
}
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
/** The linear colour, no part of it over 1, that lands on `hex`. */
function ink(hex) {
  const want = rgb(hex).map((v) => v / 255);
  const off = (c) => screen(c).reduce((s, v, i) => s + (v - want[i]) ** 2, 0);
  let best = want.map((v) => Math.min(1, v ** 2.2 + 0.02));
  let error = off(best);
  for (let step = 0.5; step > 1e-4;) {
    let moved = false;
    for (let i = 0; i < 27; i++) {
      const k = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map((d) => 1 + (d - 1) * step);
      const next = best.map((v, j) => Math.min(1, Math.max(1e-5, v * k[j])));
      const e = off(next);
      if (e < error) [best, error, moved] = [next, e, true];
    }
    if (!moved) step *= 0.6;
  }
  return best;
}
const encode = (v) => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055));
const drawn = (hex) => ink(hex).map(encode);

const layers = await Promise.all(Object.entries(PICTURES).map(async ([name, { at: [left, top, w, h], crop: [x0, y0, x1, y1], inks }]) => {
  const { width: W, height: H } = await sharp(join(from, `${name}.png`)).metadata();
  const cut = { left: Math.round(x0 * W), top: Math.round(y0 * H), width: Math.round((Math.min(x1, 1) - x0) * W), height: Math.round((y1 - y0) * H) };
  const beyond = Math.round(Math.max(0, x1 - 1) * W);
  // (A hair in from the edge, where a painting may end on a stray line.)
  cut.width -= 4;
  const wide = await sharp(join(from, `${name}.png`)).removeAlpha().extract(cut).extend({ right: beyond + 4, extendWith: "copy" }).png().toBuffer();
  // Told apart at twice the size and brought down after, so an edge between
  // two inks is one soft pixel wide and nothing else is.
  const { data } = await sharp(wide).resize(w * 2, h * 2, { fit: "fill", kernel: "lanczos3" }).median(5).raw().toBuffer({ resolveWithObject: true });
  const table = inks.map((k) => (Array.isArray(k) ? [rgb(k[0]), drawn(k[1])] : [rgb(k), drawn(k)]));
  const out = Buffer.alloc(w * h * 12);
  for (let i = 0; i < data.length; i += 3) {
    let best = 0;
    let least = Infinity;
    for (let k = 0; k < table.length; k++) {
      const [r, g, b] = table[k][0];
      const d = (r - data[i]) ** 2 + (g - data[i + 1]) ** 2 + (b - data[i + 2]) ** 2;
      if (d < least) [least, best] = [d, k];
    }
    out.set(table[best][1], i);
  }
  const flat = await sharp(out, { raw: { width: w * 2, height: h * 2, channels: 3 } }).median(5).png().toBuffer();
  return { input: await sharp(flat).resize(w, h, { kernel: "cubic" }).png().toBuffer(), left, top };
}));
const atlas = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: "#000" } }).composite(layers).png().toBuffer();
const packed = await sharp(atlas).webp({ quality: 90, smartSubsample: true, effort: 6 }).toBuffer();
if (packed.length > BUDGET) throw new Error(`${FILE} is ${packed.length} bytes, over its ${BUDGET / 1e3} KB budget.`);
await writeFile(FILE, packed);
const hash = createHash("sha256").update(packed).digest("hex").slice(0, 12);
const rects = Object.entries(PICTURES).map(([name, { at }]) => `    ${name}: [${at.map((v) => +(v / SIZE).toFixed(6)).join(", ")}],`);
const inks = Object.entries(INKS).map(([name, hex]) => `    ${name}: "#${drawn(hex).map((v) => v.toString(16).padStart(2, "0")).join("")}", // ${hex}`);
await writeFile("src/data/world-screens.js", `// Generated by scripts/pack-screens.mjs. Do not edit.
export const worldScreens = {
  url: "/scenes/world/street-screens.webp?v=${hash}",
  // Each picture's place in the atlas (u, v, width, height, 0..1, v down).
  pictures: {
${rects.join("\n")}
  },
  // Each ink as it is mixed, and what it is once it is on screen.
  inks: {
${inks.join("\n")}
  },
};
`);
console.log(`${FILE}: ${(packed.length / 1e3).toFixed(0)} KB`);
if (process.argv[3]) await writeFile(process.argv[3], atlas);
