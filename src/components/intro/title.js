// The name of the place, on the song's first kick: the whole screen, a beat.
// Then the paper goes black and the S4 comes across it out of its own colours,
// and what is left is torn away in strips from the street it is sliding down.
import { BEAT, CUT } from "../../lib/intro-cut.js";
import { DROP, LIVE_S4 } from "../../lib/cues.js";
import { BLACK, MINT, PINK, WHITE, YELLOW, out, poly, ramp, ready, seed, smooth } from "./ink.js";
import { flecks, rake, screen } from "./print.js";
import { rush } from "./chase.js";

export const TURNS = BEAT; // seconds in, the paper goes black
export const TEARS = BEAT * 1.5; // and it is torn

/** The lettering in one flat colour, for the plates that are printed off. */
function plate(film, color) {
  const all = (film.plates ??= {});
  if (all[color]) return all[color];
  const c = document.createElement("canvas");
  c.width = 1200;
  c.height = 466;
  const g = c.getContext("2d");
  g.drawImage(film.images.lettering, 0, 0, 1200, 466);
  g.globalCompositeOperation = "source-in";
  g.fillStyle = color;
  g.fillRect(0, 0, 1200, 466);
  return (all[color] = c);
}

function paper(film, t) {
  const { g, w, h, images } = film;
  const black = t >= TURNS;
  g.fillStyle = black ? BLACK : YELLOW;
  g.fillRect(0, -film.bleed, w, h + 2 * film.bleed);
  const u = Math.max(w, h);
  // Everything in it points at the middle of the word.
  const drawn = Math.floor(t * 14);
  for (let i = 0; i < 46; i++) {
    const a = (i / 46) * Math.PI * 2 + (seed(i + drawn * 7) - 0.5) * 0.1;
    const near = u * (0.36 + 0.24 * seed(i + 31 + drawn));
    const wide = 0.006 + 0.022 * seed(i + 90) ** 2;
    const [cx, cy] = [w / 2, h * 0.5];
    poly(g, black ? (i % 5 ? "#1d1b45" : i % 2 ? PINK : MINT) : BLACK, [cx + Math.cos(a) * near, cy + Math.sin(a) * near * 0.72, cx + Math.cos(a - wide) * u * 1.3, cy + Math.sin(a - wide) * u * 1.3, cx + Math.cos(a + wide) * u * 1.3, cy + Math.sin(a + wide) * u * 1.3]);
  }
  if (!black) screen(g, 0, h * 0.62, w, h * 0.5, 0.16, h * 0.02);
  if (!ready(images.lettering)) return;
  // It lands: too big, then right, then still coming.
  const snap = out(ramp(0, 0.085, t));
  const wide = Math.min(w * 1.02, h * 2.35) * (1.5 - 0.5 * snap + 0.05 * t);
  const tall = wide * 0.388;
  const hop = [seed(drawn) - 0.5, seed(drawn + 40) - 0.5];
  g.save();
  g.translate(w / 2 + hop[0] * w * 0.004, h * 0.49 + hop[1] * h * 0.006);
  g.rotate(-0.045 + 0.012 * t);
  if (!black) rake(g, -wide * 0.56, tall * 0.1, wide * 1.12, tall * 0.95, -0.05, WHITE, drawn);
  // The plates are out of register for as long as it is still ringing.
  const off = wide * (0.016 * Math.exp(-7 * t) + (black ? 0.006 : 0));
  g.globalAlpha = 0.92;
  g.drawImage(plate(film, "#ff1257"), -wide / 2 - off, -tall / 2 + off * 0.4, wide, tall);
  g.drawImage(plate(film, "#00e5ff"), -wide / 2 + off, -tall / 2 - off * 0.4, wide, tall);
  g.globalAlpha = 1;
  g.drawImage(images.lettering, -wide / 2, -tall / 2, wide, tall);
  g.restore();
  flecks(g, w * 0.5, h * 0.5, u * 0.62, t * 1.2, 90, black ? YELLOW : BLACK);
}

/** One picture of it, whole. */
function sheet(film, t) {
  const { g, w, h } = film;
  paper(film, t);
  if (t < TURNS) return;
  // Across the word, from the right, in a slot cut for it.
  const k = out(ramp(0, 0.17, t - TURNS));
  const [a, b] = [h * (0.5 - 0.62 * k), h * (0.5 + 0.62 * k)];
  g.save();
  g.beginPath();
  g.moveTo(-w * 0.02, a + h * 0.13);
  g.lineTo(w * 1.02, a - h * 0.05);
  g.lineTo(w * 1.02, b - h * 0.09);
  g.lineTo(-w * 0.02, b + h * 0.09);
  g.closePath();
  g.lineWidth = h * 0.03;
  g.strokeStyle = YELLOW;
  g.stroke();
  g.clip();
  // (It comes in from the right, its front edge cut on a slant.)
  if (k < 1) {
    g.beginPath();
    g.moveTo(w * 0.62 * (1 - k) ** 1.5 - w * 0.02, -h);
    g.lineTo(w * 1.1, -h);
    g.lineTo(w * 1.1, h * 2);
    g.lineTo(w * 0.62 * (1 - k) ** 1.5 - h * 0.9 * (1 - k) - w * 0.02, h * 2);
    g.closePath();
    g.clip();
  }
  rush(film, DROP + (LIVE_S4 - DROP) * ramp(0, TEARS, t - TURNS));
  g.restore();
}

/** Strips of it: where each is cut, how far along, and which way it goes. */
const STRIPS = 7;

export function name(film, s) {
  const { g, w, h } = film;
  const t = s - CUT.title;
  if (t < TEARS) return sheet(film, t);
  // Torn: what was last drawn, in strips, each away along its own cut.
  if (!film.torn) {
    sheet(film, TEARS);
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    c.getContext("2d").drawImage(g.canvas, 0, 0);
    film.torn = c;
    g.clearRect(0, 0, w, h);
  }
  const k = ramp(TEARS, CUT.slide - CUT.title, t);
  const lean = h * 0.2;
  for (let i = 0; i < STRIPS; i++) {
    const own = smooth(ramp(0.06 * ((i * 3) % STRIPS), 0.52 + 0.075 * ((i * 3) % STRIPS), k));
    if (own >= 1) continue;
    const [y0, y1] = [(h * i) / STRIPS - lean * 0.5, (h * (i + 1)) / STRIPS - lean * 0.5];
    const thin = (y1 - y0) * 0.5 * own ** 2;
    g.save();
    g.translate((i % 2 ? 1 : -1) * w * 1.25 * own ** 1.6, 0);
    g.beginPath();
    // (Its ends are torn to a point, well off the frame until it goes.)
    g.lineTo(-w * 0.34, (y0 + y1) / 2 + lean * 1.3);
    for (let n = 0; n <= 18; n++) g.lineTo((w * 1.1 * n) / 18 - w * 0.05, y0 + thin + lean * (1 - n / 18) + (seed(n + i * 41) - 0.5) * h * 0.022);
    g.lineTo(w * 1.34, (y0 + y1) / 2 - lean * 0.3);
    for (let n = 18; n >= 0; n--) g.lineTo((w * 1.1 * n) / 18 - w * 0.05, y1 - thin + lean * (1 - n / 18) + (seed(n + (i + 1) * 41) - 0.5) * h * 0.022);
    g.closePath();
    g.strokeStyle = i % 2 ? YELLOW : MINT;
    g.lineWidth = h * 0.012;
    g.stroke();
    g.clip();
    // (The picture is as wide as the frame: past it, its edge goes on.)
    g.drawImage(film.torn, 0, 0, 1, h, -w * 0.36, 0, w * 0.37, h);
    g.drawImage(film.torn, w - 1, 0, 1, h, w * 0.99, 0, w * 0.37, h);
    g.drawImage(film.torn, 0, 0);
    g.restore();
  }
}
