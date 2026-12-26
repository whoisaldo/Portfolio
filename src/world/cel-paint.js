// src/world/cel-paint.js: a painter's pot for the city drawn as cel
// animation (uCel 1, glsl.js): the colour a flat shape should land on the
// screen as, and the linear colour a shader has to write for the tone map
// and the grade (post.js) to bring it out as that.
//
// No three.js in here: hex in, plain numbers out.

const clamp = (v) => Math.min(1, Math.max(0, v));
const smooth = (a, b, v) => {
  const u = clamp((v - a) / (b - a));
  return u * u * (3 - 2 * u);
};
const mix = (a, b, k) => a + (b - a) * k;
const encode = (v) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

const LIFT = [0.008, 0.012, 0.021];
const COOL = [-0.008, 0.006, 0.016];
const HOT = [0.024, 0.006, 0.004];
const got = [0, 0, 0];
// `landed`, into `got`. (Written out, with nothing made on the way: the city's
// paints ask a hundred thousand times while its code is being read.)
const land = (r, g, b) => {
  const low = Math.min(r, g, b);
  const under = low < 0.08 ? low - 6.25 * low * low : 0.04;
  r -= under;
  g -= under;
  b -= under;
  const peak = Math.max(r, g, b);
  if (peak >= 0.76) {
    const top = 1 - 0.24 ** 2 / (peak + 0.24 - 0.76);
    const pale = 1 - 1 / (0.15 * (peak - top) + 1);
    r = mix((r * top) / peak, top, pale);
    g = mix((g * top) / peak, top, pale);
    b = mix((b * top) / peak, top, pale);
  }
  got[0] = Math.max(r * 0.98, 0) ** (1 / 2.2);
  got[1] = Math.max(g * 0.98, 0) ** (1 / 2.2);
  got[2] = Math.max(b * 0.98, 0) ** (1 / 2.2);
  const l = got[0] * 0.2126 + got[1] * 0.7152 + got[2] * 0.0722;
  const mid = 1 - (l * 2 - 1) ** 2;
  const dark = 1 - smooth(0, 0.42, l);
  const high = smooth(0.55, 1, l);
  for (let i = 0; i < 3; i++) {
    let v = mix(l, got[i], 1 + 0.3 * mid) + COOL[i] * dark + HOT[i] * high;
    v = mix(v, v * v * (3 - 2 * v), 0.35);
    got[i] = clamp(encode(Math.max(LIFT[i] + Math.max(v, 0) * (1 - LIFT[i]), 0) ** 2.2));
  }
};

/** What post.js makes of a linear colour, at rest: Khronos PBR Neutral, then
 *  its grade. In sRGB, 0 to 1. */
export function landed(rgb) {
  land(...rgb);
  return [...got];
}

const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** The linear colour to write for `want` (sRGB, 0 to 1, or a hex) to land. */
export function pot(want) {
  if (typeof want === "string") want = parse(want);
  const g = [...want];
  for (let k = 0, moved = true; k < 80 && moved; k++) {
    land(g[0] ** 2.2, g[1] ** 2.2, g[2] ** 2.2);
    moved = false;
    for (let i = 0; i < 3; i++) {
      const to = clamp(g[i] + 0.6 * (want[i] - got[i]));
      moved ||= to !== g[i];
      g[i] = to;
    }
  }
  return g.map((v) => v ** 2.2);
}

/** A colour's flat shadow: 45 % of its brightness, 15 % of the way to the
 *  night's blue. In sRGB. */
const NIGHT = parse("#141a40");
export const shadowOf = (hex) => parse(hex).map((v, i) => mix(v * 0.45, NIGHT[i], 0.15));
