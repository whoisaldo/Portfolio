import { GLANCE, SMILE, TOSS } from "../../lib/cues.js";
import { BLACK, MINT, PINK, YELLOW, WHITE, flare, focus, fract, glow, out, poly, put, ramp, ready, seed, smooth } from "./ink.js";
import { title } from "./lettering.js";
import { flecks, rake, screen } from "./print.js";
import { skyline } from "./rail.js";

// The glass is a separate plane. The skyline, pillars of the guideway,
// light inside the carriage and the two passengers move at different rates.
export function cabin({ g, images, w, h }, s, pan, zoom) {
  const img = images.cabin;
  if (!ready(img)) {
    skyline(g, images.rails, w, h, s, pan, 0.45, zoom);
    return;
  }
  const scale = Math.max(w / 1774, h / 887) * zoom;
  const x = (w - 1774 * scale) * pan;
  const y = (h - 887 * scale) * 0.5 + 3 * Math.sin(s * 23);
  g.save();
  g.translate(x, y);
  g.scale(scale, scale);
  g.drawImage(img, 0, 0, 1774, 887);
  glow(g, 1600, 48, 296, "#4dfeff", 0.24);
  glow(g, 185, 48, 357, PINK, 0.27);
  glow(g, 906, 78, 198, "#ff1821", 0.13);
  g.beginPath();
  g.roundRect(241, 180, 1291, 566, 63);
  g.clip();
  g.translate(241, 180);
  skyline(g, images.vista, 1291, 566, s * 0.8, ramp(GLANCE, TOSS, s), 0.32, 1.85);
  g.fillStyle = "#1a19486b";
  g.fillRect(0, 0, 1291, 566);
  for (let i = 0; i < 52; i++) {
    const z = seed(i + 52);
    const u = 0.18 + 0.48 * z;
    const px = fract(seed(i) - s * u) * 1880 - 440;
    const py = seed(i + 344) * 526;
    g.fillStyle = [BLACK, "#84f7f8", "#fe5b60", "#f6ffc8"][i % 4];
    g.fillRect(px, py, 91 + 220 * z, 0.5 + 4 * z ** 7);
  }
  for (let i = 0; i < 2; i++) {
    const dx = fract(i / 2 - s * 0.93) * 2630 - 620;
    poly(g, BLACK, [dx, 0, dx + 133, 0, dx + 579, 566, dx + 501, 566]);
    poly(g, "#aa3c75", [dx, 0, dx + 8, 0, dx + 517, 566, dx + 498, 566]);
  }
  poly(g, "#8ef6ff26", [38, 566, 610, 0, 763, 0, 584, 111, 619, 110, 163, 566]);
  poly(g, "#ff50953d", [640, 566, 1039, 0, 1130, 0, 774, 566]);
  poly(g, "#fff5f42a", [810, 566, 1181, 0, 1209, 0, 972, 449]);
  g.restore();
}

// Registration marks are the eyes, so the glint follows each new drawing.
// Crop inside the boundary of each drawing to avoid texture bleed.
const heads = {
  david: [
    [0, 0, 623, 619, 216, 332],
    [634, 0, 618, 619, 198, 247],
    [0, 628, 623, 617, 353, 272],
    [637, 628, 616, 617, 292, 269],
  ],
  lucy: [
    [0, 0, 622, 623, 402, 192],
    [633, 0, 618, 623, 327, 213],
    [0, 632, 623, 618, 282, 221],
    [629, 632, 624, 618, 205, 271],
  ],
};

function head(sheet, david, key) {
  const [x, y, w, h, px, py] = (david ? heads.david : heads.lucy)[key];
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const g = canvas.getContext("2d");
  g.drawImage(sheet, x, y, w, h, 0, 0, w, h);
  const rim = document.createElement("canvas");
  rim.width = w;
  rim.height = h;
  const ink = rim.getContext("2d");
  ink.drawImage(canvas, 0, 0);
  ink.globalCompositeOperation = "source-in";
  ink.fillStyle = david ? MINT : PINK;
  ink.fillRect(0, 0, w, h);
  return { canvas, rim, px, py, cell: [x, y, w, h] };
}

function wind(g, key, t) {
  // Loose locks swing several drawings behind the turn.
  if (key < 2) return;
  const a = smooth(ramp(0.5, 0.87, t));
  const neck = key === 2 ? 400 : 340;
  const angle = Math.sin(t * 15);
  for (let i = 0; i < 4; i++) {
    const x = neck + 5 * i;
    const y = 270 + i * 24;
    const dy = angle * 23 + i * 12;
    const end = 460 + 142 * a + 26 * i;
    g.beginPath();
    g.moveTo(x, y);
    g.bezierCurveTo(x + 12, 441 - i * 11, 525, 504 - dy, end, 369 + dy);
    g.bezierCurveTo(524, 494 - dy, x + 35, 452 - i * 11, x, y);
    g.fillStyle = ["#e5d8ff", "#9df0ff", "#fe9ecf", BLACK][i];
    g.fill();
  }
}

function actor(film, s, david, key, t, phase, burst, tall) {
  const { g, w, h, images } = film;
  const sheet = david ? images.turn : images.windowLight;
  if (!ready(sheet)) return;
  const cast = (film.cast ??= {});
  const { canvas, rim, px, py, cell } = (cast[+david * 4 + key] ??= head(sheet, david, key));
  const lean = david ? -1 : 1;
  const turn = smooth(ramp(0.32, 0.57, t));
  const center = w * (0.5 - lean * 0.055 * (1 - turn) + lean * (0.07 * turn + (tall ? -0.04 : 0.16) * burst));
  const span = Math.min(w * 1.16, h * 1.12);
  const size = Math.max(h * 0.8, span) * (0.94 + turn * 0.078 + burst * (tall ? 0.045 : 0.192) + t * 0.028);
  const u = size / 620;
  const float = Math.sin(t * 5.4) * 7 - 17 * Math.sin(turn * Math.PI);
  const y = Math.max(16, 24 + float) + 622 * (h / size - 1) - (tall ? (burst * 0.2 * h) / u : 0);
  g.save();
  g.translate(center, 0);
  g.scale(u, u);
  g.translate(-313, y);
  // A pair of displaced ink impressions fill the break between the keys.
  const change = Math.sin(Math.PI * ramp(0.402, 0.563, t));
  g.globalAlpha = 0.36 * change;
  if (change > 0) g.drawImage(rim, lean * 110 * change, 12);
  g.globalAlpha = Math.max(burst * 0.92, change);
  if (g.globalAlpha) g.drawImage(rim, lean * (7 + 51 * change), 5);
  g.globalAlpha = 1;
  // The lens goes round them a little, and the lamps of the line go over them
  // one after another; on their card one light stays, from the name's side.
  const pass = s * 1.7 + (david ? 0.32 : 0.05);
  const lamp = burst > 0
    ? { at: [0.5 - lean * (0.95 - 0.5 * phase), 0.1, 1.15], ink: david ? "#fff2a0" : "#ffd2f0", power: 0.5 * burst, step: 0.74 }
    : { at: [0.5 - lean * 0.9, 0.05, 1.5], ink: Math.floor(pass) % 2 ? "#ff7cc4" : "#8df0ff", power: 0.8, step: 0.5, band: [1.05 - 2.1 * fract(pass), 0.13, 0.55] };
  const cel = film.cel(david ? "turn" : "windowLight", {
    cell,
    move: [lean * (0.075 - 0.15 * t), 0.012 * Math.sin(t * 5.4), 0.05 + 0.1 * t],
    still: 0.42 + 0.4 * burst, // (on the card the jacket runs out of the frame: it stays there)
    lamp,
    shade: { ink: "#7468c4", power: 0.5 - 0.22 * burst },
  });
  if (cel.canvas) put(g, cel, 0, 0, canvas.width, canvas.height);
  else g.drawImage(canvas, 0, 0);
  if (!david) wind(g, key, t);
  if (david ? key > 0 : key !== 1) {
    const a = Math.sin(Math.PI * ramp(0.52, 0.91, t));
    glow(g, px, py, 55, david ? "#ffa827" : "#52e7ff", 0.4 * a);
    flare(g, px, py, 26 * a ** 5, david ? YELLOW : MINT, -0.18);
  }
  g.restore();
}

function splash(film, david, s, phase, burst) {
  const { g, w, h } = film;
  const accent = david ? YELLOW : "#ff5099";
  const edge = david ? MINT : "#3dffff";
  const pivot = david ? 0.25 : 0.75;
  g.save();
  if (burst < 1) {
    const y = h * (1.46 - 1.5 * burst);
    g.beginPath();
    g.moveTo(0, y);
    g.lineTo(w, y - 0.46 * h);
    g.lineTo(w, h);
    g.lineTo(0, h);
    g.clip();
  }
  g.fillStyle = accent;
  g.fillRect(0, 0, w, h);
  const a = h * (0.13 + 0.075 * phase);
  poly(g, BLACK, [0, a, w, -h * 0.24, w, 0, 0, a + h * 0.3]);
  poly(g, edge, [0, a - 0.025 * h, w, -h * 0.26, 0, a + h * 0.042]);
  rake(g, -w * 0.05, h * 0.91, 1.22 * w, 0.67 * h, -0.218, BLACK);
  rake(g, -w * 0.05, h * 0.95, 1.22 * w, 0.27 * h, -0.19, edge);
  screen(g, 0, 0, w, h, 0.24, Math.max(h, w) / 97);
  focus(g, w * pivot, 0.47 * h, w, h, s, 0.42, BLACK, 1.4, 72);
  flecks(g, w * pivot, h * 0.48, h * 0.87, phase * 0.5, 156, WHITE);
  g.restore();
}

function nameplate(film, david, phase, tall) {
  const { g, w, h } = film;
  const x = tall ? w * 0.5 : (david ? 0.737 : 0.256) * w;
  const y = tall ? h * 0.769 : h * (david ? 0.416 : 0.54);
  const unit = tall ? Math.min(w * 0.87, h * 0.72) : Math.min(h * 1.03, 0.44 * w);
  const tint = david ? "#23f6e6" : "#fc3885";
  if (tall) poly(g, BLACK, [0, y + 0.096 * h, w, y - 0.08 * h, w, h, 0, h]);
  g.save();
  const width = unit * out(ramp(0, 0.23, phase));
  rake(g, x - 0.55 * unit, y + unit * 0.096, width * 1.22, unit * 0.55, -0.107, WHITE, 9);
  title(g, david, x, y, unit, phase, tint);
  g.restore();
}

export function passengers(film, s, david) {
  const { g, w, h } = film;
  const t = david ? ramp(GLANCE, SMILE, s) : ramp(SMILE, TOSS, s);
  const phase = ramp(0.515, 1, t);
  const burst = out(ramp(0, 0.19, phase));
  const tall = w < 1.18 * h;
  const key = t < 0.267 ? 0 : t < 0.402 ? 1 : t < 0.535 ? 2 : 3;
  if (burst < 1) {
    cabin(film, s, david ? 0.9 - 0.3 * t : 0.1 + 0.39 * t, 1.02 + 0.1 * t);
  }
  if (burst > 0) splash(film, david, s, phase, burst);
  actor(film, s, david, key, t, phase, burst, tall);

  const light = ramp(0.095, 0.405, t);
  if (light < 1) {
    const x = w * (1.7 - 2.1 * light);
    const stripe = w * 0.28;
    g.fillStyle = "#15114145";
    g.fillRect(0, 0, w, h);
    poly(g, "#dfffff3b", [x - stripe, 0, x, 0, x - stripe, h, x - stripe * 1.87, h]);
    glow(g, x - stripe / 2, h * 0.5, h * 0.53, david ? "#26cfff" : PINK, 0.32);
  }
  if (phase > 0) nameplate(film, david, phase, tall);
}
