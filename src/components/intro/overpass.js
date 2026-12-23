import { flare, fract, glow, mix, poly, ramp, seed, smooth } from "./ink.js";
import { seen } from "./relief.js";

// Anchor the small moving details to each painting, not to the viewport.
// The track starts behind Lucy and disappears beyond the right-hand edge.
const wide = {
  width: 1000,
  sky: [710, 81, 69],
  lamps: [
    [762, 376],
    [929, 385],
  ],
  roof: [697, 249],
  road: 497,
  rail: [824, 225, 1000, 183],
};
const square = {
  width: 620,
  sky: [430, 120, 60],
  lamps: [
    [413, 381],
    [556, 389],
  ],
  roof: [360, 270],
  road: 495,
  rail: [468, 263, 620, 228],
};
const tall = {
  width: 374,
  sky: [235, 261, 43],
  lamps: [
    [226, 464],
    [329, 470],
  ],
  roof: [187, 387],
  road: 545,
  rail: [258, 376, 374, 344],
};

function train(g, [x, y, end, level], t, scale) {
  const length = end - x;
  const progress = fract(t / 9 + 0.12);
  if (progress > 0.59) return;
  g.save();
  g.beginPath();
  g.rect(x, level - 36, length, y - level + 38);
  g.clip();
  g.translate(x, y);
  g.transform(1, (level - y) / length, 0, 1, 0, 0);
  g.translate(length * (progress * 5.7 - 2.28), -1);
  g.scale(scale, scale);
  for (let i = 0; i < 4; i++) {
    g.save();
    g.translate(i * 74, 0);
    g.fillStyle = "#070b23";
    g.fillRect(0, -11, 77, 10);
    poly(g, "#101939", [0, 0, 0, -14, 4, -16, 64, -16, 71, -12, 72, -2]);
    poly(g, "#407fa7", [0, -14, 6, -17, 65, -17, 70, -13, 63, -15, 6, -15]);
    g.fillStyle = "#cf3854";
    g.fillRect(0, -4, 70, 2);
    for (let j = 0; j < 10; j++) {
      const k = seed(j + 13 * i);
      g.fillStyle = k < 0.1 ? "#015396" : k < 0.36 ? "#ffd988" : "#8defff";
      g.fillRect(4 + 6.5 * j, -12, 5, 4 + (j % 4 === 0 ? 2 : 0));
      g.fillStyle = "#142341";
      if (k > 0.21) g.fillRect(5 + 6.5 * j, -9.5, 1.4, 1.5);
    }
    g.restore();
  }
  glow(g, 3, -5, 10, "#ff2352", 0.93);
  glow(g, 295, -6, 15, "#80e5ff", 0.97);
  g.restore();
}

// The NCART on the long viaduct behind David, in the wide painting's own
// pixels. It comes out from behind him, small, and goes by to the left under
// the road overhead. Metres along the line, from where that road hides it.
const LINE = { from: 215, to: -95, seconds: 6.2, every: 15, first: 3 };
const CARS = 5;
const CAR = 19.4;
const railAt = (x) => 352 + 0.3 * (x - 500) - 0.0001 * (x - 500) ** 2;
/** A point of the line `along` metres out and `up` over its rail. */
function onLine(along, up) {
  const s = 1 / (1 + along / 110);
  const x = 500 + 1000 * (1 - s);
  return [x, railAt(x) - up * 15.3 * s, s];
}
/** Its lamp: where, how near (1 at the road overhead), how bright; or null. */
export function ncartAt(time) {
  const t = (time - LINE.first) % LINE.every;
  if (t < 0 || t > LINE.seconds) return null;
  const nose = mix(LINE.from, LINE.to, t / LINE.seconds);
  const [x, y, size] = onLine(Math.max(nose, -28), 1.1);
  // (Its windows go on lighting them after the lamp has gone by.)
  return { nose, x, y, size: Math.min(size, 1.3), power: smooth(ramp(150, 90, nose)) * smooth(ramp(-95, -70, nose)) };
}

// What stands before the viaduct: the road overhead, and David.
const BEFORE = [[440, 383, 0.2], [600, 272, 0.25], [980, 0, 0.3], [1125, 0, 0], [1137, 372, 0.26], [1121, 395, 0.26], [1112, 427, 0.26], [1122, 445, 0.26], [1101, 452, 0.26], [1093, 480, 0.26], [1086, 500, 0.3]];

function ncart(g, time, at) {
  const now = ncartAt(time);
  if (!now) return;
  const put = (along, up) => { const [x, y] = onLine(along, up); return at(x, y, 0.09); };
  const side = (ink, a, b, low, high) => poly(g, ink, [...put(a, low), ...put(b, low), ...put(b, high), ...put(a, high)]);
  g.save();
  g.beginPath();
  for (const [x, y, z] of BEFORE) g.lineTo(...at(x, y, z));
  for (let x = 1080; x >= 440; x -= 40) g.lineTo(...at(x, railAt(x) + 1, 0.09));
  g.closePath();
  g.clip();
  for (let n = CARS - 1; n >= 0; n--) {
    const a = now.nose + n * CAR;
    const b = a + CAR - 0.7;
    if (a > 170 || b < -30) continue;
    const from = Math.max(a, -34);
    side("#0a0d22", from, b + 0.8, -0.2, 2.5);
    side("#cf9c10", from, b, 0, 0.72);
    side("#a81f43", from, b, 0, 0.12);
    if (n % 2 === 0 && a > -24) {
      // Whose it is, along the side of it.
      const [x, y] = put(a + 6.6, 0.18);
      const [x2, y2] = put(a + 12.4, 0.18);
      const [, top] = put(a + 6.6, 0.66);
      const u = (x2 - x) / 300;
      g.save();
      g.transform(u, (y2 - y) / 300, 0, (y - top) / 72, x, y);
      g.font = "italic 700 100px 'Chakra Petch', sans-serif";
      g.fillStyle = "#1a1330";
      g.fillText("NCART", 0, 0, 300);
      g.restore();
    }
    side("#12162f", from, b, 0.72, 1.95);
    side("#d9a816", from, b, 1.95, 2.3);
    side("#ffe27a", from, b, 2.24, 2.34);
    side("#43341c", from, b, 2.34, 2.62);
    for (let i = 0; i < 8; i++) {
      const u = a + 0.9 + i * 2.24;
      if (u < -30) continue;
      const door = i === 2 || i === 5;
      const k = seed(i + 17 * n + 3);
      side(door ? "#f2c02a" : k < 0.14 ? "#2c6f96" : k < 0.4 ? "#ffe2a0" : "#b4f4ff", u, u + (door ? 1.5 : 1.86), door ? 0.1 : 0.84, door ? 2.0 : 1.84);
      if (door) side("#a8f0ff", u + 0.25, u + 1.25, 0.95, 1.8);
      else if (k > 0.45) side("#16244a", u + 0.5 + k * 0.6, u + 0.95 + k * 0.6, 0.84, 1.36); // somebody, sitting
    }
  }
  if (now.nose > -30 && now.nose < 170) {
    const [x, y] = put(now.nose, 0.6);
    const r = 15 * now.size;
    glow(g, x, y, r * 7, "#fff0b8", 0.5);
    glow(g, x, y, r * 2.4, "#ffffff", 0.9);
    flare(g, x, y, r * 2.6, "#fff3c4");
  }
  g.restore();
}

function flight(g, [x, y, r], t) {
  const progress = fract(t / 13 + 0.032) * 2.54;
  if (progress > 1) return;
  g.save();
  g.translate(x + (1.88 - 3.27 * progress) * r, y + (0.56 - progress * 0.88) * r);
  const scale = (r / 84) * (0.65 + progress * 0.53);
  g.scale(scale, scale);
  g.globalAlpha = Math.min(1, progress * 8, 9 * (1 - progress));
  g.rotate(0.25);
  poly(g, "#0b1031", [-16, 1, -11, -4, -2, -4, 3, -7, 11, -6, 9, -3, 17, -2, 13, 2, 7, 3, 2, 6, -2, 6, 0, 4, -13, 4]);
  poly(g, "#305376", [-14, 0, -11, -3, -5, -3, -6, 0]);
  poly(g, "#4f86ba", [-3, -2, 3, -7, 11, -6, 2, -5]);
  poly(g, "#e5367e", [12, -2, 68, -1, 12, 0]);
  glow(g, 12, 0, 7, "#ff3385", 0.85);
  glow(g, -11, 2, 6, "#95e9ff", 0.6);
  flare(g, 8, -4, 5 * Math.max(0, Math.cos(4.3 * t)) ** 12, "#ff2463");
  g.restore();
}

export function overpass(img) {
  if (!img?.naturalWidth) return null;
  const art = img.naturalWidth === 852 ? tall : img.naturalWidth === 1254 ? square : wide;
  const [px, py] = getComputedStyle(img)
    .objectPosition.split(" ")
    .map((n) => parseFloat(n) / 100);
  const w = img.clientWidth,
    h = img.clientHeight;
  const width = Math.max(w, (h * img.naturalWidth) / img.naturalHeight);
  const size = width / art.width;
  const left = img.offsetLeft + px * (w - width);
  const top = img.offsetTop + py * (h - (width * img.naturalHeight) / img.naturalWidth);
  const k = art.sky[2] / 69;
  return (g, time, brake, view = null) => {
    g.save();
    g.translate(left, top);
    g.scale(size, size);
    // Where a point of the painting is now, if it is seen in depth.
    const tall = (art.width * img.naturalHeight) / img.naturalWidth;
    const at = (x, y, near) => { if (!view) return [x, y]; const [u, v] = seen(view, [x / art.width, y / tall], near); return [u * art.width, v * tall]; };
    const by = (x, y, near) => { const [u, v] = at(x, y, near); return [u - x, v - y]; };
    const held = (x, y, near, draw) => { g.save(); g.translate(...by(x, y, near)); draw(); g.restore(); };
    held(art.sky[0], art.sky[1], 0, () => flight(g, art.sky, time));
    held(art.rail[0], art.rail[1], 0.05, () => train(g, art.rail, time, k));
    if (view) {
      const u = art.width / 1672;
      g.save();
      g.scale(u, u);
      ncart(g, time, (x, y, near) => at(x * u, y * u, near).map((n) => n / u));
      g.restore();
    }
    const pulse = Math.sin(time * 1.62) * 0.09 + 0.21;
    for (const lamp of art.lamps) {
      const [x, y] = at(...lamp, 0.57);
      glow(g, x, y, 61 * k, "#ff1637", pulse + 0.57 * brake);
      glow(g, x, y, 25 * k, "#ff5022", 0.72 * brake);
      flare(g, x, y, k * (6 + 26 * brake), "#ff5475");
      g.save();
      g.translate(x, art.road + 40 * k);
      g.scale(1, 1.93);
      glow(g, 0, 0, 58 * k, "#ff1242", brake * 0.34);
      g.restore();
    }
    const [x, y] = at(...art.roof, 0.31);
    glow(g, x, y + mix(21, -18, fract(time * 0.5)) * k, k * 18, "#51ff97", 0.8 * brake);
    g.restore();
  };
}
