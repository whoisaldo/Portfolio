import { abyss } from "./fall.js";
import { BLACK, MINT, PINK, WHITE, flare, glow, mix, out, poly, ramp, seed, smooth } from "./ink.js";

// The stroke leaves the green iris on the same angle as its catchlight.
// Open the pair of ink edges at different speeds. Keep their fibres
// fixed to the drawing as the boulevard comes through.
export function openStreet(film, iris, t) {
  const { g, w, h, illustrated } = film;
  const d = Math.hypot(w, h);
  const span = d * out(ramp(0, 0.62, t));
  const cut = (dy, color) => {
    g.beginPath();
    for (const side of [-1, 1]) {
      for (let i = -21; i <= 21; i++) {
        const x = (i * side) / 21;
        const rough = 0.94 + 0.22 * seed(i + 58 * side) - 0.12 * x;
        const y = side * (dy + (h + w * 0.22) * t ** (side > 0 ? 2.45 : 1.63) * rough);
        g.lineTo(span * x, y * (1 - (1 - t) ** 4 * Math.abs(x) ** 3));
      }
    }
    g.closePath();
    g.fillStyle = color;
    g.fill();
  };
  g.save();
  g.translate(iris.x, iris.y);
  g.rotate(-0.241);
  cut(h * 0.038, BLACK);
  cut(h * 0.022, MINT);
  cut(h * 0.013, WHITE);
  g.globalCompositeOperation = "destination-out";
  cut(h * 0.008, BLACK);
  if (illustrated) {
    g.clip();
    g.resetTransform();
    g.globalCompositeOperation = "source-over";
    abyss(film, 0, 0.64, true);
  }
  g.restore();

  const [x, y] = lane(w, h, 0);
  const pull = smooth(ramp(0.04, 0.94, t));
  const a = mix(iris.x, x, pull);
  const b = mix(iris.y, y, pull);
  const r = Math.min(w, h) * (0.13 - 0.085 * t);
  const tail = (1 - t) * r;
  poly(g, MINT, [iris.x + tail * 3, iris.y - tail * 0.7, iris.x, iris.y + tail * 0.19, a, b, iris.x, iris.y - tail * 0.1]);
  poly(g, WHITE, [iris.x, iris.y, a - tail * 0.17, b, a, b - tail * 0.14, iris.x + tail, iris.y - tail * 0.25]);
  glow(g, a, b, r * 2, MINT, 0.73);
  flare(g, a, b, r, WHITE, -0.241);
}

// Land just below the street's vanishing point. The centre line swings
// left during the dive. Follow it, then bank into the near brake light.
function lane(w, h, t) {
  const k = smooth(ramp(0.08, 0.84, t));
  const turn = ramp(0.68, 1, t) ** 2;
  const bend = Math.sin(14.3 * t) * (0.004 + 0.015 * t);
  const x = w * 0.5 + h * (0.076 - 0.092 * k + bend);
  const y = h * (0.213 + 0.23 * t + 0.52 * t ** 2);
  return [mix(x, 0.5 * w - 0.094 * h, turn), mix(y, 0.48 * h, turn)];
}

export function tracer(g, w, h, t) {
  const u = Math.min(w, h);
  const size = u * (0.022 + 0.04 * t + 0.023 * (1 - ramp(0, 0.086, t)));
  const [x, y] = lane(w, h, t);
  const reach = 0.15 + t * 0.072;
  const power = 1 - smooth(ramp(0.83, 0.99, t));
  if (power <= 0) return;
  g.save();
  g.globalAlpha = power;
  for (const [color, offset, width] of [
    [PINK, -0.27, 0.06],
    [MINT, 0, 0.35],
    [WHITE, 0, 0.13],
  ]) {
    let a = x,
      b = y;
    for (let i = 1; i <= 12; i++) {
      const f = i / 12;
      const time = t - f * reach;
      const [p, q] = lane(w, h, Math.max(time, 0));
      const dx = size * (offset + 0.046 * (seed(i + Math.floor(t * 32)) - 0.5));
      const x1 = p + dx + Math.max(0, -time) * 0.52 * h;
      const y1 = q + Math.max(0, -time) * 1.02 * h;
      const r = width * size * (1 - f);
      poly(g, color, [a - r, b, x1 - r, y1, x1 + r, y1, a + r, b]);
      a = x1;
      b = y1;
    }
  }
  glow(g, x, y, size * 2.14, MINT, 0.72);
  flare(g, x, y, size, WHITE, -0.24 + t * 0.3);
  g.restore();
}
