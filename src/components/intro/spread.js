import { LINK, REACH } from "../../lib/cues.js";
import { BLACK, MINT, PINK, WHITE, flare, focus, glow, mix, out, poly, put, ramp, ready, smooth } from "./ink.js";
import { flecks, gutter, rake, screen } from "./print.js";
import { chip } from "./shard.js";

// Work in paper coordinates. David enters along the upper edge, Lucy
// along the lower one. The middle gutter opens to let their hands through.
function strip(film, david, t, fold) {
  const { g, w, h, images } = film;
  const top = david;
  const appear = top ? out(ramp(0, 0.17, t)) : out(ramp(0.115, 0.29, t));
  if (!appear) return;
  const angle = h * (0.14 - 0.041 * fold);
  const edge = h * mix(0.54, 0.252, fold);
  const y = top ? edge : h - edge;
  const x = w * (top ? appear : 1 - appear);
  const line = top
    ? [0, 0, x, 0, x, y - angle * 0.42, 0, y + angle * 0.58]
    : [x, y + angle * 0.52, w, y - angle * 0.48, w, h, x, h];
  const gap = Math.max(4, Math.min(w, h) * 0.019);
  gutter(g, line, gap * 2);
  // Never stretch the eyes when the paper rotates to portrait.
  const scale = Math.max(w / 1774, (edge + angle * 0.63) / 438) * (1.16 + t * 0.22);
  const eye = top ? 722 : 1084;
  const offset = top ? 240 : 196;
  const cx = w * (top ? 0.38 - 0.081 * fold : 0.61 + 0.079 * fold);
  const cy = top ? edge * 0.53 : h - edge * 0.59;
  const dx = Math.max(w - 1774 * scale, Math.min(0, cx - eye * scale));
  const dy = cy - offset * scale;
  if (ready(images.margins)) {
    // (Ink on paper: nothing lights it, but the lens goes in at the eye.)
    const cel = film.cel("margins", {
      cell: [0, top ? 0 : 446, 1774, 440],
      move: [(top ? 0.05 : -0.05) * (1 - 2 * t), 0, 0.05 + 0.3 * t],
      still: top ? 0.78 : 0.83,
      centre: [eye / 1774, offset / 440],
    });
    if (cel.canvas) put(g, cel, dx, dy, 1774 * scale, 440 * scale);
    else g.drawImage(images.margins, 0, top ? 0 : 446, 1774, 440, dx, dy, 1774 * scale, 440 * scale);
  }
  const c = top ? MINT : PINK;
  const power = Math.sin(Math.PI * ramp(top ? 0.15 : 0.31, 0.97, t));
  const px = dx + eye * scale;
  glow(g, px, cy, 0.56 * edge, c, 0.78 * power);
  flare(g, px, cy, 0.39 * edge * power ** 5, c, -0.15);
  focus(g, px, cy, w, h, t, 0.53, BLACK, 0.65, 51);
  g.restore();
  const a = y + angle * (top ? 0.58 : 0.52);
  const b = y - angle * (top ? 0.42 : 0.48);
  const r = top ? gap : -gap;
  poly(g, WHITE, [0, a + r, w, b + r, w, b + r * 1.44, 0, a + r * 1.44]);
}

// Hide the outer ends of the two drawings off the page at every aspect.
// Their fingertips stay registered to the centre even on a narrow phone.
function reach(film, t, fold) {
  const { g, w, h, images } = film;
  const slide = out(ramp(0.27, 0.61, t));
  const take = smooth(ramp(0.63, 1, t));
  const size = Math.min(w, h);
  const u = mix(Math.max(h / 1240, w / 1760), Math.max(h / 1030, w / 1550), take);
  const gap = 0.63 * w * (1 - slide) + size * (0.185 - 0.16 * take);
  const angle = -0.074 - 0.47 * ramp(1.37, 0.53, w / h);
  const x = w * 0.5;
  const y = h * 0.51;
  const hilt = size * 0.045;
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(u, u);
  const a = gap / u;
  const b = hilt / u;
  g.drawImage(images.hands, 0, 58, 1254, 510, -1204 - a, -165 - b, 1254, 510);
  g.drawImage(images.hands, 0, 715, 1254, 502, -89 + a, -222 + b, 1254, 502);
  g.restore();

  // Desaturate the ink while the shard keeps its red. One short wave of
  // colour travels across the paper just as the fingers meet.
  g.save();
  g.globalCompositeOperation = "saturation";
  g.globalAlpha = 1 - smooth(ramp(0.83, 0.977, t));
  g.fillStyle = "#888888";
  g.fillRect(0, 0, w, h);
  g.restore();
  screen(g, 0, 0, w, h, 0.18, size * 0.013);
  const scale = size * (0.215 + 0.096 * (1 - fold) + 0.046 * t);
  chip(g, x, y, scale, 6.1 * (1 - smooth(ramp(0, 0.78, t))), 0.17, mix(2.6, -0.29, slide), take);
  glow(g, x, y, size * 0.31, MINT, take * 0.47);
  flecks(g, x, y, h * 0.83, t, 88, WHITE);
}

export function spread(film, s) {
  const { g, w, h } = film;
  const t = ramp(REACH, LINK, s);
  const fold = smooth(ramp(0.27, 0.53, t));
  g.fillStyle = "#10101c";
  g.fillRect(0, 0, w, h);
  rake(g, -0.08 * w, 0.5 * h, w * 1.23, h * 0.71, -0.081, "#33323c");
  focus(g, w / 2, h / 2, w, h, t, 0.32, WHITE, 1.4);
  reach(film, t, fold);
  strip(film, true, t, fold);
  strip(film, false, t, fold);
  const light = ramp(0.86, 1, t) ** 3;
  glow(g, w / 2, h / 2, h * 0.82, MINT, light * 0.85);
  flare(g, w / 2, h / 2, light * 0.74 * h, WHITE, -0.094);
}
