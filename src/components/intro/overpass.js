import { flare, fract, glow, mix, poly, seed } from "./ink.js";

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
  return (g, time, brake) => {
    g.save();
    g.translate(left, top);
    g.scale(size, size);
    flight(g, art.sky, time);
    train(g, art.rail, time, k);
    const pulse = Math.sin(time * 1.62) * 0.09 + 0.21;
    for (const [x, y] of art.lamps) {
      glow(g, x, y, 61 * k, "#ff1637", pulse + 0.57 * brake);
      glow(g, x, y, 25 * k, "#ff5022", 0.72 * brake);
      flare(g, x, y, k * (6 + 26 * brake), "#ff5475");
      g.save();
      g.translate(x, art.road + 40 * k);
      g.scale(1, 1.93);
      glow(g, 0, 0, 58 * k, "#ff1242", brake * 0.34);
      g.restore();
    }
    const [x, y] = art.roof;
    glow(g, x, y + mix(21, -18, fract(time * 0.5)) * k, k * 18, "#51ff97", 0.8 * brake);
    g.restore();
  };
}
