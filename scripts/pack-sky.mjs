// The painted sky's pictures (src/world/painted-sky.js), from the paintings.
//
//   node scripts/pack-sky.mjs <folder of paintings>
//
// Reads near1, near2, mid1, mid2, far1, far2 (a strip of skyline each, on
// flat magenta: black fronts, grey side planes, amber and cyan windows, red
// lamps) and cloud1, cloud2 (black clouds, grey undersides, on white), and
// writes
//
//   public/scenes/world/painted-sky.webp   one atlas of masks: red is where
//                      there is a shape at all, green its second tone (a
//                      tower's side, a cloud's lit underside, and under a
//                      window that it is cyan and not amber), blue a window
//   src/data/world-sky.js   its URL, each picture's place in it, where the
//                      mast lamps are, and the inks
//
// Masks and not colours, so an edge is cut in the shader and stays hard at
// any size. The paintings themselves are not in the repository.
import { createHash } from "node:crypto";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import sharp from "sharp";

const from = process.argv[2];
if (!from) throw new Error("node scripts/pack-sky.mjs <folder of paintings>");
const SIZE = 2048;
const GAP = 4;
const FILE = "public/scenes/world/painted-sky.webp";
const BUDGET = 350e3;

// What the colours are on screen. The shader works before the tone map and
// the grade (src/world/post.js), so each is worked back through both: run
// this again if either changes.
const INKS = {
  bands: ["#0f4a6b", "#08294f", "#07244a", "#051e42", "#031839", "#021230"],
  pool: "#0b316d",
  halo: ["#5b86c9", "#27579f"],
  moon: "#e6f0ff",
  marks: "#b9cbe8",
  star: "#a9c4ee",
  cloud: "#2a1a52",
  under: "#6b2a7a",
  underFar: "#123a5c",
  flash: "#c9d2f2",
  // Nearest first: a layer's front, and its side turned to the moon.
  city: ["#0a1a38", "#0e2a4c", "#13395c"],
  side: ["#10264a", "#13345a", "#13395c"],
  amber: "#ffb000",
  cyan: "#19e6ff",
  lamp: "#ff3a2a",
  ground: "#071329",
  road: "#0a1830",
};

const lum = (c) => c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
const smooth = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
/** post.js's last two effects, Khronos Neutral and GRADE, for one colour. */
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
/** The linear colour that lands on `hex`: coordinate steps, ever smaller.
 *  (No brighter than 1.3: past that the moon would only burn in the bloom,
 *  which brings its white the rest of the way.) */
function ink(hex) {
  const want = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
  const off = (c) => screen(c).reduce((s, v, i) => s + (v - want[i]) ** 2, 0);
  let best = want.map((v) => v ** 2.2 + 0.02);
  let error = off(best);
  for (let step = 0.5; step > 1e-5;) {
    let moved = false;
    for (let i = 0; i < 27; i++) {
      const k = [i % 3, Math.floor(i / 3) % 3, Math.floor(i / 9)].map((d) => 1 + (d - 1) * step);
      const next = best.map((v, j) => Math.min(1.3, Math.max(1e-5, v * k[j])));
      const e = off(next);
      if (e < error) [best, error, moved] = [next, e, true];
    }
    if (!moved) step *= 0.6;
  }
  const got = screen(best).map((v) => Math.round(v * 255));
  const miss = Math.max(...got.map((v, i) => Math.abs(v - want[i] * 255)));
  if (miss > 2.5) console.warn(`${hex} lands on ${got} (the grade cannot reach it)`);
  return best.map((v) => +v.toFixed(5));
}

const clamp = (v) => Math.min(1, Math.max(0, v));
const open = async (name) => {
  const { data, info } = await sharp(join(from, `${name}.png`)).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  return { data, w: info.width, h: info.height };
};

/** Connected pixels where `on`, as lists of indices. */
function parts(on, w, h) {
  const seen = new Uint8Array(w * h);
  const found = [];
  for (let s = 0; s < w * h; s++) {
    if (!on[s] || seen[s]) continue;
    const list = [s];
    seen[s] = 1;
    for (let k = 0; k < list.length; k++) {
      const [x, y] = [list[k] % w, Math.floor(list[k] / w)];
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [x + dx, y + dy];
        const n = ny * w + nx;
        if (nx < 0 || ny < 0 || nx >= w || ny >= h || seen[n] || !on[n]) continue;
        seen[n] = 1;
        list.push(n);
      }
    }
    found.push(list);
  }
  return found;
}
const boxOf = (list, w) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -1, -1];
  for (const i of list) {
    const [x, y] = [i % w, Math.floor(i / w)];
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  }
  return [x0, y0, x1 + 1, y1 + 1];
};

// A strip: which rows of the painting are kept (fractions: the empty sky and
// the solid ground go), and which windows are dropped (their middles, as
// fractions of the painting), where it lit more of a tower than a night has.
const STRIPS = {
  near1: { top: 0, foot: 0.82, dark: [[0.363, 0.306], [0.363, 0.281], [0.843, 0.445], [0.843, 0.413], [0.202, 0.717], [0.614, 0.473]] },
  near2: { top: 0.1, foot: 0.84, dark: [[0.032, 0.698], [0.032, 0.784], [0.137, 0.293], [0.565, 0.52], [0.565, 0.635], [0.565, 0.695], [0.503, 0.6], [0.503, 0.66], [0.503, 0.71], [0.732, 0.74], [0.732, 0.785], [0.418, 0.733], [0.962, 0.74], [0.306, 0.363], [0.292, 0.542]] },
  mid1: { top: 0, foot: 0.8, dark: [] },
  mid2: { top: 0, foot: 0.84, dark: [] },
  far1: { top: 0.2, foot: 0.86, dark: [] },
  far2: { top: 0.26, foot: 0.86, dark: [] },
};
const WIDE = 1024 - GAP;

const cells = [];
let worst = 0;
for (const [name, strip] of Object.entries(STRIPS)) {
  const { data, w, h } = await open(name);
  const mask = Buffer.alloc(w * h * 3);
  const red = new Uint8Array(w * h);
  const lit = new Uint8Array(w * h);
  const cyan = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) {
    const [r, g, b] = [data[i * 3], data[i * 3 + 1], data[i * 3 + 2]];
    const amberK = clamp((Math.min(r, g) - b) / 176);
    const cyanK = clamp((Math.min(g, b) - r) / 205);
    red[i] = r - Math.max(g, b) > 140 ? 1 : 0;
    lit[i] = Math.max(amberK, cyanK) > 0.5 ? 1 : 0;
    cyan[i] = cyanK > 0.5 ? 1 : 0;
    mask[i * 3] = 255 * (1 - clamp((Math.min(r, b) - g) / 255));
    mask[i * 3 + 1] = lit[i] || cyanK > 0.1 ? 0 : 255 * clamp((Math.min(r, g, b) - 12) / 112);
  }
  // Windows: a band keeps the upper half of its height, so it is a line of
  // light and not a slab, and the dropped ones go dark.
  const windows = parts(lit, w, h).filter((p) => p.length > 30).map((p) => ({ p, box: boxOf(p, w) }))
    .filter(({ box: [x0, y0, x1, y1] }) => !strip.dark.some(([dx, dy]) => Math.abs((x0 + x1) / 2 / w - dx) < 0.05 && Math.abs((y0 + y1) / 2 / h - dy) < 0.012));
  const drawn = [];
  for (const { p, box: [x0, y0, x1, y1] } of windows) {
    const flat = x1 - x0 > y1 - y0;
    const keep = [];
    if (flat) {
      const top = new Map();
      for (const i of p) top.set(i % w, Math.min(top.get(i % w) ?? Infinity, Math.floor(i / w)));
      for (const i of p) if (Math.floor(i / w) - top.get(i % w) < Math.max(6, (y1 - y0) * 0.5) && Math.floor(i / w) - top.get(i % w) < 8) keep.push(i);
    } else for (const i of p) if ((i % w) - x0 < Math.max(6, (x1 - x0) * 0.5)) keep.push(i);
    for (const i of keep) {
      mask[i * 3 + 2] = 255;
      if (cyan[i]) mask[i * 3 + 1] = 255;
    }
    const row = Math.round((y0 + y1) / 2) * w;
    const front = (x) => x >= 0 && x < w && (lit[row + x] || (mask[(row + x) * 3] > 200 && mask[(row + x) * 3 + 1] < 60));
    let [a, b] = [x0, x1];
    while (front(a - 1)) a--;
    while (front(b)) b++;
    drawn.push({ x0: a, x1: b, n: keep.length, at: [x0, y0] });
  }
  // How much of a face is lit: the windows that share its columns over the
  // face's own width (its front, as far as it runs either side of them) and
  // height, from the roof to the strip's foot.
  const foot = Math.round(strip.foot * h);
  for (const a of drawn) {
    const share = drawn.filter((b) => b.x0 < a.x1 && b.x1 > a.x0).reduce((s, b) => s + (b.n * (Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0))) / (b.x1 - b.x0), 0);
    let face = 0;
    for (let x = a.x0; x < a.x1; x++) for (let y = 0; y < foot; y++) if (mask[(y * w + x) * 3] > 128) { face += foot - y; break; }
    if (share / face > 0.08) console.warn(`${name}: a face ${(100 * share / face).toFixed(1)} % lit at ${a.at}`);
    worst = Math.max(worst, share / face);
  }
  const top = Math.round(strip.top * h);
  const tall = Math.round((WIDE * (foot - top)) / w);
  const lamps = parts(red, w, h).filter((p) => p.length > 12).map((p) => boxOf(p, w)).map(([x0, y0, x1, y1]) => [(x0 + x1) / 2 / w, 1 - ((y0 + y1) / 2 - top) / (foot - top)]).filter(([, v]) => v > 0.2);
  const buffer = await sharp(mask, { raw: { width: w, height: h, channels: 3 } }).extract({ left: 0, top, width: w, height: foot - top }).resize(WIDE, tall, { kernel: "mitchell", fit: "fill" }).raw().toBuffer();
  cells.push({ name, w: WIDE, h: tall, buffer, lamps });
}

// The clouds: each on its own, so it can drift and light up by itself. What
// is within a few pixels of a cloud (its torn wisps) goes with it.
for (const name of ["cloud1", "cloud2"]) {
  const { data, w, h } = await open(name);
  const near = new Uint8Array(w * h);
  const REACH = 7;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    if (data[(y * w + x) * 3 + 1] > 200) continue;
    for (let dy = -REACH; dy <= REACH; dy++) for (let dx = -REACH; dx <= REACH; dx++) {
      if (x + dx >= 0 && x + dx < w && y + dy >= 0 && y + dy < h) near[(y + dy) * w + x + dx] = 1;
    }
  }
  const clouds = parts(near, w, h).filter((p) => p.length > 4000);
  for (const [i, p] of clouds.entries()) {
    const [x0, y0, x1, y1] = boxOf(p, w);
    const [cw, ch] = [x1 - x0, y1 - y0];
    const mask = Buffer.alloc(cw * ch * 3);
    for (const k of p) {
      const v = data[k * 3 + 1];
      const o = ((Math.floor(k / w) - y0) * cw + (k % w) - x0) * 3;
      mask[o] = 255 * clamp((255 - v) / 127);
      // (Past the cloud's edge, whatever the nearest of it is, so the edge
      // has no rim of the other tone.)
      let tone = v;
      for (let r = 1; tone > 190 && r <= REACH; r++) for (const [dx, dy] of [[0, r], [0, -r], [r, 0], [-r, 0]]) {
        const [nx, ny] = [(k % w) + dx, Math.floor(k / w) + dy];
        if (tone > 190 && nx >= 0 && nx < w && ny >= 0 && ny < h) tone = data[(ny * w + nx) * 3 + 1];
      }
      mask[o + 1] = 255 * clamp((tone - 10) / 108);
    }
    const [tw, th] = [Math.round(cw * 0.64), Math.round(ch * 0.64)];
    cells.push({ name: `${name}-${i}`, cloud: true, w: tw, h: th, buffer: await sharp(mask, { raw: { width: cw, height: ch, channels: 3 } }).resize(tw, th, { kernel: "mitchell", fit: "fill" }).raw().toBuffer() });
  }
}

// What is nearly nothing or nearly whole is, and an edge is one of a few
// steps: the shader cuts it at the middle, and flat runs pack to nothing.
for (const c of cells) for (let i = 0; i < c.buffer.length; i++) {
  c.buffer[i] = Math.round(clamp((c.buffer[i] - 32) / 191) * 6) * 42.5;
}

// Shelves, tallest first.
let [x, y, shelf] = [0, 0, 0];
for (const c of [...cells].sort((a, b) => b.h - a.h)) {
  if (x + c.w > SIZE) [x, y, shelf] = [0, y + shelf + GAP, 0];
  c.at = [x, y];
  x += c.w + GAP;
  shelf = Math.max(shelf, c.h);
}
const height = y + shelf;
if (height > SIZE) throw new Error(`The atlas is ${height} px tall, over ${SIZE}.`);
const atlas = await sharp({ create: { width: SIZE, height: SIZE, channels: 3, background: "#000" } })
  .composite(cells.map((c) => ({ input: c.buffer, raw: { width: c.w, height: c.h, channels: 3 }, left: c.at[0], top: c.at[1] })))
  .webp({ lossless: true, effort: 5 }).toBuffer();
if (atlas.length > BUDGET) throw new Error(`${FILE} is ${atlas.length} bytes, over ${BUDGET}.`);
await writeFile(FILE, atlas);

const round = (v) => +v.toFixed(5);
const rect = (c) => [c.at[0] / SIZE, 1 - (c.at[1] + c.h) / SIZE, c.w / SIZE, c.h / SIZE].map(round);
const revision = createHash("sha256").update(await readFile(FILE)).digest("hex").slice(0, 12);
await writeFile("src/data/world-sky.js", `// Generated by scripts/pack-sky.mjs. Do not edit.
//
// Not in world-assets.js: nothing the page loads by default is here. Only
// src/world/painted-sky.js reads this, where the city is drawn as cel
// animation (uCel 1) and not on a phone.
export const worldPaintedSkyUrl = "/scenes/world/painted-sky.webp?v=${revision}";
// Each strip of skyline and each cloud: its place in the atlas (u, v, width,
// height, v up), its width over its height, and a strip's mast lamps (across
// and up it).
export const STRIPS = {
${cells.filter((c) => !c.cloud).map((c) => `  ${c.name}: { rect: ${JSON.stringify(rect(c))}, aspect: ${round(c.w / c.h)}, lamps: ${JSON.stringify(c.lamps.map((l) => l.map((v) => +v.toFixed(4))))} },`).join("\n")}
};
export const CLOUDS = [
${cells.filter((c) => c.cloud).sort((a, b) => b.w - a.w).map((c) => `  { rect: ${JSON.stringify(rect(c))}, aspect: ${round(c.w / c.h)} },`).join("\n")}
];
// The colours, worked back through the tone map and the grade to the linear
// values that land on them.
export const INKS = {
${Object.entries(INKS).map(([k, v]) => `  // ${[].concat(v).join(" ")}\n  ${k}: ${JSON.stringify(Array.isArray(v) ? v.map(ink) : ink(v))},`).join("\n")}
};
`);
console.log(`${FILE}: ${(atlas.length / 1e3).toFixed(0)} KB, ${height} of ${SIZE} rows; ${cells.filter((c) => c.cloud).length} clouds; most lit face ${(worst * 100).toFixed(1)} %`);
