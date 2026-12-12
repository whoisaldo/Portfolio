import { mix, out, ramp, ready, smooth } from "./ink.js";

// The tall drawing has more road above and below the tyres. A tablet can
// crop that space without losing the nose and tail on the sides.
export const tallRush = (w, h) => w / h <= 1.24;

export function rushDrawing({ w, h, images }) {
  const tall = (tallRush(w, h) && ready(images.rushTall)) || !ready(images.rush);
  return { tall, photo: tall ? images.rushTall : images.rush };
}

// Register the drawn LED to the physical lamp as the camera picks up the
// S4. Clamp the pan to the boundaries of the drawing for every aperture.
export function rushFrame({ w, h, marks, bleed }, photo, tall, t) {
  const px = tall ? 0.452 : 0.407;
  const py = tall ? 0.546 : 0.53;
  const aperture = w / h;
  const push =
    1 - smooth(ramp(0.89, 1.19, aperture)) + smooth(ramp(1.28, 1.62, aperture)) - smooth(ramp(2.04, 2.72, aperture));
  const zoom = 1.1 - 0.1 * out(ramp(0, 0.58, t)) + 0.05 * push * t;
  const scale = Math.max(w / photo.naturalWidth, h / photo.naturalHeight) * zoom;
  const width = photo.naturalWidth * scale;
  const height = photo.naturalHeight * scale;
  const light = marks?.lights[marks.eye.x > 0 ? 0 : 1];
  const aim = light ? smooth(ramp(0.55, 1, t)) : 0;
  const ax = light ? w * (0.5 + light.x / 2) : 0;
  const ay = light ? h / 2 - light.y * (h / 2 + bleed) : 0;
  const left = Math.min(0, Math.max(w - width, mix((w - width) * px, ax - width * px, aim)));
  const top = Math.min(0, Math.max(h - height, mix((h - height) * py, ay - height * py, aim)));
  return { left, top, width, height, x: left + width * px, y: top + height * py };
}

// With no WebGL the second drawing is a side view. The LED and the
// wheel hub define the scale and roll of the pan into that drawing.
// Resolve back onto its own ground plane as the camera eases away.
export function matchProfile(film, photo, tall, elapsed, x, y, scale) {
  const t = smooth(ramp(0, 0.62, elapsed));
  const target = { x: x + 200 * scale, y: y + 246 * scale, scale, roll: 0 };
  if (t >= 1 || !photo?.naturalWidth) return target;
  const shot = rushFrame(film, photo, tall, 1);
  const dx = shot.left + shot.width * (tall ? 0.581 : 0.523) - shot.x;
  const dy = shot.top + shot.height * (tall ? 0.595 : 0.685) - shot.y;
  const ratio = Math.hypot(dx, dy) / Math.hypot(180, 97);
  const roll = Math.atan2(dy, dx) - Math.atan2(97, 180);
  return {
    x: mix(shot.x, target.x, t),
    y: mix(shot.y, target.y, t),
    scale: mix(ratio, scale, t),
    roll: Math.min(0.115, roll) * (1 - t),
  };
}

// Locate the enamel inside the three cover frames. Columns are the
// top left corner and the two edge vectors in the drawing's own pixels.
// Keeping lettering independent of the painting keeps it sharp at any DPR.
const frames = {
  1672: [1382, 638, 94, 2, 4, 45],
  1254: [952, 784, 102, 2, 3, 47],
  852: [607, 1064, 82, 2, 4, 38],
};

export function coverRegistration(picture, layout) {
  const { clientWidth: w, clientHeight: h } = picture;
  const width = picture.naturalWidth || layout.width;
  const height = picture.naturalHeight || layout.height;
  if (!frames[width]) return;
  const [ax, ay] = getComputedStyle(picture)
    .objectPosition.split(" ")
    .map((v) => parseFloat(v) / 100);
  const scale = Math.max(w / width, h / height);
  const [x, y, ux, uy, vx, vy] = frames[width];
  return [
    (ux * scale) / 360,
    (uy * scale) / 360,
    (vx * scale) / 172,
    (vy * scale) / 172,
    picture.offsetLeft + (w - width * scale) * ax + x * scale,
    picture.offsetTop + (h - height * scale) * ay + y * scale,
  ];
}

export function rearRegistration(g, plate) {
  g.save();
  g.transform(1, 0.07, 0.09, 1, 870, 247);
  g.drawImage(plate, 0, 0, 166, 87);
  g.restore();
}
