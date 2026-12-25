// Marks are a function of the drawing number. Replaying or seeking a
// frame puts each raindrop, hatch and piece of broken ink back in place.
export const BLACK = "#07071a";
export const WHITE = "#f4ffff";
export const MINT = "#39ffb7";
export const YELLOW = "#ffee21";
export const PINK = "#ff2587";
export const TAU = 2 * Math.PI;
export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (v) => Math.max(0, Math.min(1, v));
export const ramp = (a, b, t) => clamp((t - a) / (b - a));
export const smooth = (t) => t * t * (3 - 2 * t);
export const out = (t) => 1 - (1 - t) ** 3;
export const fract = (v) => v - Math.floor(v);
export const seed = (i) => fract(Math.sin(i * 71.345 + 29.225) * 41728.893);
export const ready = (img) => img?.complete && img.naturalWidth > 0;

export function poly(g, color, xy) {
  g.beginPath();
  g.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) g.lineTo(xy[i], xy[i + 1]);
  g.closePath();
  g.fillStyle = color;
  g.fill();
}

export function disc(g, x, y, radius, color) {
  g.fillStyle = color;
  g.beginPath();
  g.arc(x, y, radius, 0, TAU);
  g.fill();
}

// Place a cel in a panel. Return the transform so light and rain can be
// drawn in the original coordinates, even after a change of aspect ratio.
export function place(g, img, x, y, w, h, ax = 0.5, ay = 0.5, zoom = 1) {
  const scale = Math.max(w / img.naturalWidth, h / img.naturalHeight) * zoom;
  const width = img.naturalWidth * scale;
  const height = img.naturalHeight * scale;
  const left = x + (w - width) * ax;
  const top = y + (h - height) * ay;
  put(g, img, left, top, width, height);
  return { left, top, scale, width, height };
}

// A painting, or what relief.js made of one.
export function put(g, img, left, top, width, height) {
  if (img.canvas) {
    const [x, y] = [width * img.room, height * img.room]; // (what is outside of its frame)
    g.drawImage(img.canvas, 0, 0, img.sw, img.sh, left - x, top - y, width + 2 * x, height + 2 * y);
  }
  else g.drawImage(img, left, top, width, height);
}

export function glow(g, x, y, r, color, power = 1) {
  if (power <= 0 || r <= 0) return;
  const light = g.createRadialGradient(x, y, 0, x, y, r);
  light.addColorStop(0, color);
  light.addColorStop(1, color + "00");
  g.save();
  g.globalCompositeOperation = "lighter";
  g.globalAlpha *= clamp(power);
  g.fillStyle = light;
  g.fillRect(x - r, y - r, 2 * r, 2 * r);
  g.restore();
}

export function flare(g, x, y, size, color, rotation = 0) {
  if (size < 1) return;
  g.save();
  g.translate(x, y);
  g.rotate(rotation);
  g.scale(size, size);
  poly(g, color, [-1.9, 0, -0.12, -0.06, 0, -0.65, 0.09, -0.04, 2.1, 0, 0.08, 0.04, 0, 0.65, -0.1, 0.06]);
  poly(g, WHITE, [-1, 0, -0.04, -0.03, 0, -0.41, 0.03, -0.02, 1.6, 0, 0.05, 0.03, 0, 0.32, -0.04, 0.02]);
  g.restore();
}

// Tapered focus lines in a ring. Keep the subject in the negative space.
export function focus(g, x, y, w, h, t, radius, color, pressure, count = 90) {
  if (pressure <= 0) return;
  const frame = Math.floor(18 * t);
  g.save();
  g.translate(x, y);
  g.scale(w, h);
  g.beginPath();
  for (let i = 0; i < count; i++) {
    const angle = ((i + seed(i)) * TAU) / count;
    const a = Math.cos(angle),
      b = Math.sin(angle);
    const r = radius * (0.54 + 0.93 * seed(i + frame * 137));
    const thick = (0.0007 + seed(i + 66) ** 5 * 0.019) * pressure;
    g.moveTo(a * r, b * r);
    g.lineTo(a * 1.3 - b * thick, b * 1.3 + a * thick);
    g.lineTo(a * 1.3 + b * thick, b * 1.3 - a * thick);
  }
  g.fillStyle = color;
  g.fill();
  g.restore();
}

export function rain(g, w, h, t, strength = 1) {
  g.save();
  for (let layer = 0; layer < 2; layer++) {
    g.beginPath();
    for (let i = layer; i < 126; i += 2) {
      const z = seed(i + 28) * 0.7 + layer * 0.9;
      const u = t * (1.16 + z * 0.9);
      const y = fract(seed(i) + u) * h * 1.2;
      const x = fract(seed(i + 7) - (u * 0.38 * h) / w) * w;
      const len = (0.018 + z * 0.075) * h;
      g.moveTo(x, y);
      g.lineTo(x + len * 0.32, y - len);
      g.lineTo(x + 0.0019 * h, y - len * 0.06);
    }
    g.globalAlpha = (0.28 + layer * 0.14) * strength;
    g.fillStyle = layer ? WHITE : "#9ef4ff";
    g.fill();
  }
  g.restore();
}

// Broken ink and water thrown off a footfall. The further the droplet
// travels, the more it stretches along its ballistic path.
export function spray(g, x, y, r, life, count, direction = 0) {
  if (life < 0 || life >= 1) return;
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.globalAlpha *= 1 - life ** 2;
  const colors = [WHITE, "#6dfcff", MINT, WHITE, PINK];
  for (let i = 0; i < count; i++) {
    const side = direction || (i % 2 ? 1 : -1);
    const vx = (0.12 + seed(i) * 0.9) * side,
      vy = seed(i + 80) * 0.68;
    const u = life * (0.82 + seed(i + 19) * 0.46);
    const px = vx * u,
      py = (0.45 * u - vy) * u;
    if (py > 0.02) continue;
    const len = 0.012 + seed(i + 123) ** 4 * 0.15 * (1 - life);
    const dx = vx * len,
      dy = (0.9 * u - vy) * len;
    const size = 0.002 + 0.008 * seed(i + 12);
    poly(g, colors[i % 5], [px - dx, py - dy, px, py - size, px + dx * 0.14, py, px, py + size]);
  }
  g.restore();
}

// One low-resolution exposure per colour. Tint the cel itself so the
// inked folds and joints remain visible through the overlap.
export function exposures(palette) {
  const cache = [];
  return function expose(source, index) {
    if (cache[index]?.source === source) return cache[index].slot;
    const slot = cache[index]?.slot ?? document.createElement("canvas");
    const w = 416,
      h = Math.round((w * source.height) / source.width);
    if (slot.width !== w) slot.width = w;
    if (slot.height !== h) slot.height = h;
    const g = slot.getContext("2d");
    g.save();
    g.clearRect(0, 0, w, h);
    g.drawImage(source, 0, 0, w, h);
    g.fillStyle = palette[index];
    g.globalCompositeOperation = "source-in";
    g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = "multiply";
    g.globalAlpha = 0.8;
    g.drawImage(source, 3, 2, w - 6, h - 4);
    g.globalCompositeOperation = "destination-in";
    g.globalAlpha = 1;
    g.drawImage(source, 0, 0, w, h);
    g.restore();
    cache[index] = { slot, source };
    return slot;
  };
}
