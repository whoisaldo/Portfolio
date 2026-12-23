// Everybody else, a beat each: Maine and Dorio, Rebecca, Kiwi and Pilar; then
// three quarters of one for Faraday, Adam Smasher, Talia, and
// D with Capri behind; and D's eye is what the city comes in through.
//
// One painting a person, cut out, over a flat ground of their own: what moves
// is where they are put. They land too big, with their own colour smeared
// after them, are right by the third drawing, and go on coming.
import { CITY_IN, EYE_SLASH } from "../../lib/cues.js";
import { CUT } from "../../lib/intro-cut.js";
import { POSES, TILE, drawCapri } from "../../braindance/roam/capri-art.js";
import { openStreet } from "./eyeline.js";
import { BLACK, WHITE, flare, focus, glow, out, poly, put, ramp, ready, seed } from "./ink.js";
import { callsign } from "./lettering.js";
import { flecks, rake, screen } from "./print.js";

const { crew: AT } = CUT;
const HALF = 627; // a quarter of a sheet
// Whose, from which sheet and corner; the ground, what is cut across it, its
// edge; the side they stand on (-1 left); how much nearer than whole they are,
// where in the painting the eyes are, and how
// far off the middle that is put, if not where everybody's is. How near the
// eyes are in its depth, which is what holds still; and the light on them:
// where, its colour, how squarely a face must meet it.
const CARDS = [
  { word: "MAINE", from: AT.maine, sheet: "crew", cell: [0, 0], ground: "#ffb81c", slab: BLACK, edge: "#ff2f43", side: -1, near: 1.02, eyes: [292, 228], glint: "#ff3a4a", deep: 0.5, light: [[1.25, 0.1, 0.95], "#ffe9c4", 0.42] },
  { word: "DORIO", from: AT.dorio, sheet: "crew", cell: [1, 0], ground: "#ff5fa2", slab: "#3a0f2c", edge: WHITE, side: 1, near: 0.98, eyes: [332, 190], glint: WHITE, deep: 0.33, light: [[-0.3, 0.05, 1.0], "#fff2f6", 0.5] },
  { word: "REBECCA", from: AT.rebecca, sheet: "crew", cell: [0, 1], ground: "#c6f52b", slab: BLACK, edge: "#ff4fae", side: -1, near: 0.94, eyes: [330, 218], glint: "#ff5a3c", deep: 0.44, light: [[0.2, 0.3, 0.8], "#fff1ec", 0.4] },
  { word: "KIWI", from: AT.kiwi, sheet: "crew", cell: [1, 1], ground: "#e8391f", slab: "#1a0820", edge: "#7df0ff", side: 1, near: 1.0, eyes: [318, 226], glint: "#7df0ff", deep: 0.53, light: [[-0.25, 0.3, 0.95], "#fff4dc", 0.46] },
  { word: "PILAR", from: AT.pilar, sheet: "crewTwo", cell: [0, 0], ground: "#ff8a1e", slab: "#23160f", edge: "#ffe23a", side: -1, near: 0.91, eyes: [285, 188], glint: "#ffcf3a", deep: 0.52, light: [[1.15, 0.1, 0.9], "#ffeab0", 0.44] },
  { word: "FARADAY", from: AT.faraday, sheet: "crewTwo", cell: [1, 0], ground: "#8a2be2", slab: "#1c0630", edge: "#ffd93a", side: 1, near: 1.62, eyes: [325, 222], glint: "#ffd93a", deep: 0.53, light: [[-0.2, 0.05, 0.95], "#ffeecb", 0.5] },
  { word: "SMASHER", from: AT.smasher, sheet: "crewTwo", cell: [0, 1], ground: "#8f0f1c", slab: BLACK, edge: "#ff2a2a", side: -1, near: 1.95, at: -0.045, eyes: [283, 280], glint: "#ff2a2a", deep: 0.75, light: [[0.45, 0.42, 0.95], "#ff6a5e", 0.34] },
  { word: "TALIA", from: AT.talia, sheet: "crewTwo", cell: [1, 1], ground: "#12a99c", slab: "#0c0a18", edge: "#ff9ec0", side: 1, near: 1.5, eyes: [322, 272], glint: "#ffd23a", deep: 0.7, light: [[-0.2, 0.25, 0.95], "#f2fff9", 0.46] },
  { word: "D", from: AT.d, sheet: "crewD", cell: null, ground: "#ff2f8e", slab: "#12060f", edge: "#05f562", side: -1, near: 1.42, at: -0.15, eyes: [476, 431], glint: "#63e23c", deep: 0.71, light: [[1.1, 0.3, 0.95], "#e6ffd9", 0.42] },
];
export const cardAt = (s) => CARDS.findLastIndex((c) => s >= c.from);

/** The cut-outs and each one's smear, made a person a frame before they are
 *  wanted. */
export function company(film) {
  const people = [];
  const make = (i) => {
    if (people[i]) return people[i];
    const card = CARDS[i];
    const image = film.images[card.sheet];
    if (!ready(image)) return null;
    const size = card.cell ? HALF : 900;
    const cut = (tint) => {
      const c = document.createElement("canvas");
      c.width = c.height = size;
      const g = c.getContext("2d");
      const [cx, cy] = card.cell ?? [0, 0];
      g.drawImage(image, cx * size, cy * size, size, size, 0, 0, size, size);
      if (tint) {
        g.globalCompositeOperation = "source-in";
        g.fillStyle = tint;
        g.fillRect(0, 0, size, size);
      }
      return c;
    };
    return (people[i] = { size, body: cut(), smear: cut(card.edge), dark: cut(card.slab) });
  };
  let capri = null;
  return {
    get: make,
    capri: () => (capri ??= drawCapri()),
    warm() {
      const i = CARDS.findIndex((_, n) => !people[n]);
      if (i >= 0) make(i);
      else this.capri();
    },
  };
}

function ground(g, w, h, card, t, k, s) {
  const { side } = card;
  g.fillStyle = card.ground;
  g.fillRect(0, 0, w, h);
  // A slab across it from their side, sliding on, and its bright edge.
  const lean = 0.34 * side;
  const y = h * (0.52 - 0.05 * k);
  const over = out(ramp(0, 0.1, t));
  const wide = h * 0.56 * over;
  g.save();
  g.translate(w / 2, y);
  g.rotate(-Math.atan(lean * 0.62));
  poly(g, card.edge, [-w, -wide * 0.62, w, -wide * 0.5, w, wide * 0.6, -w, wide * 0.5]);
  poly(g, card.slab, [-w, -wide * 0.56, w, -wide * 0.46, w, wide * 0.54, -w, wide * 0.44]);
  rake(g, -w * 0.62, -wide * 0.5, w * 1.24, h * 0.3, 0.01, card.slab, 3 + side);
  rake(g, -w * 0.62, wide * 0.5, w * 1.24, h * 0.24, -0.01, card.edge, 9 - side);
  g.restore();
  screen(g, 0, 0, w, h, 0.2, Math.max(w, h) / 92);
  focus(g, w * (0.5 + 0.17 * side), h * 0.46, w, h, s, 0.46, BLACK, 1.5, 66);
  flecks(g, w * (0.5 + 0.17 * side), h * 0.5, h * 0.92, k * 0.6, 120, card.edge);
}

/** Capri, thrown open over D's shoulder, the face at (x, y), torn into bars
 *  that slide. */
function capriBehind(film, h, x, y, t) {
  const { g } = film;
  const art = film.company.capri();
  const drawing = Math.floor(t * 12);
  const col = POSES.indexOf("burst") * TILE;
  const row = (drawing % 2) * TILE;
  const size = h * 1.72;
  const [left, top] = [x - size * 0.415, y - size * 0.367];
  const bars = 26;
  for (let i = 0; i < bars; i++) {
    const torn = Math.max(0, 1 - t / 0.1);
    const slip = (seed(i + drawing * 31) - 0.5) * size * (0.4 * torn + (seed(i * 3 + drawing) > 0.9 ? 0.1 : 0));
    if (seed(i + drawing * 7) < torn * 0.4) continue;
    g.drawImage(art, col, row + (TILE * i) / bars, TILE, TILE / bars, left + slip, top + (size * i) / bars, size, size / bars + 1);
  }
}

export function crew(film, s) {
  const { g, w, h, bleed } = film;
  film.company ??= company(film);
  const n = Math.max(0, cardAt(s));
  const card = CARDS[n];
  const person = film.company.get(n);
  if (!person) return;
  const until = CARDS[n + 1]?.from ?? CITY_IN;
  const t = s - card.from;
  const k = ramp(card.from, until, s);
  const { side } = card;
  const tall = w < h * 1.05;
  ground(g, w, h, card, t, k, s);

  // Where they stand: whole, their foot on the frame's; nearer, by the eyes.
  const land = out(ramp(0, 0.085, t));
  const u = ((h * 1.08) / person.size) * card.near * (1.3 - 0.3 * land + 0.06 * k);
  const cx = w * (tall ? 0.5 : 0.5 + (card.at === undefined ? 0.2 * side : card.at)) + side * w * (0.34 * (1 - land) - 0.012 * k);
  const x = cx - card.eyes[0] * u;
  const y = card.near > 1.3 ? h * 0.43 - card.eyes[1] * u : h + bleed * 0.2 - person.size * u;
  if (card.word === "D") capriBehind(film, h, cx + h * 0.62, h * 0.46, t);
  const draw = (picture, dx, dy = 0) => g.drawImage(picture, x + dx, y + dy, person.size * u, person.size * u);
  // Their own colour, after them; and a shade of the slab, always.
  const late = 1 - land;
  g.globalAlpha = 0.5;
  for (const far of [0.3, 0.17, 0.07]) if (late > 0.02) draw(person.smear, side * w * far * late);
  g.globalAlpha = 1;
  draw(person.dark, side * h * 0.02, h * 0.012);
  draw(person.smear, -side * h * (0.007 + 0.03 * late));
  // Themselves: the lens comes round to them as they land, their fists still on
  // their way to it; one hard light goes over them, and then theirs stays.
  const whole = person.size;
  const [col, row] = card.cell ?? [0, 0];
  const [at, ink, step] = card.light;
  const over = ramp(0.03, 0.26, t);
  const cel = film.cel(card.sheet, {
    cell: [col * whole, row * whole, whole, whole],
    move: [side * (0.13 * (1 - land) + 0.07 * (1 - 2 * k)), 0.02 * (1 - land), 0.75 * (1 - land) + 0.12 + 0.12 * k],
    still: card.deep,
    centre: [card.eyes[0] / whole, card.eyes[1] / whole],
    room: 0.1,
    lamp: over < 1
      ? { at: [...at.slice(0, 2), 1.3], ink: WHITE, power: 0.9, step: 0.3, band: [side * (0.75 - 1.5 * over) * -1, 0.16, 0.5] }
      : { at, ink, power: 0.85, step },
    shade: { ink: "#8a78c8", power: 0.3 },
  });
  if (cel.canvas) put(g, cel, x, y, whole * u, whole * u);
  else draw(person.body, 0);

  // What catches the light, once.
  const lit = Math.sin(Math.PI * ramp(0.06, 0.34, t));
  const ex = cx;
  const ey = y + card.eyes[1] * u;
  if (lit > 0) {
    glow(g, ex, ey, h * 0.16, card.glint, 0.55 * lit);
    flare(g, ex, ey, h * (card.word === "SMASHER" ? 0.42 : 0.17) * lit ** 3, card.glint, card.word === "SMASHER" ? 0 : -0.2);
  }
  if (card.word === "KIWI") {
    // What she is reading goes by.
    for (let i = 0; i < 13; i++) {
      const by = h * seed(i + Math.floor(t * 15) * 13);
      g.fillStyle = i % 3 ? "#7df0ffb0" : WHITE;
      g.fillRect(w * seed(i + 5) * 0.55, by, w * 0.02 + w * 0.16 * seed(i + 71), h * 0.006);
    }
  }

  // The name, on the other side of the frame, big enough to run off it.
  const letters = card.word.length;
  const size = tall ? w * 0.9 : Math.min(w * 0.47, h * 0.26 * letters);
  if (card.word === "D") {
    if (s < EYE_SLASH) callsign(g, "D", w * 0.125, h * 0.66, h * 0.36, ramp(0, 0.24, t), card.edge);
  } else callsign(g, card.word, tall ? w * 0.5 : w * (0.5 - 0.225 * side), h * (tall ? 0.8 : 0.63), size, ramp(0, until - card.from, t), card.edge);

  if (s > EYE_SLASH) openStreet(film, { x: x + 506 * u, y: y + 431 * u }, ramp(EYE_SLASH, CITY_IN, s));
}
