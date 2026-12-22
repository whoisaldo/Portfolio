// src/world/letters.js: square-cut capitals, drawn as strokes on a canvas:
// what the NCPD letters its cars with and Arasaka its front door. No font has
// to be in for them.

// Each on a grid 4 wide and 6 tall, y up from its foot: lines to draw.
const o = [[1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5], [4, 1], [3, 0], [1, 0]];
const GLYPHS = {
  A: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]], [[0, 2.3], [4, 2.3]]],
  C: [[[4, 6], [1, 6], [0, 5], [0, 1], [1, 0], [4, 0]]],
  D: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 1], [3, 0], [0, 0], [0, 1]]],
  E: [[[4, 6], [0, 6], [0, 0], [4, 0]], [[0, 3], [3.5, 3]]],
  G: [[[4, 6], [1, 6], [0, 5], [0, 1], [1, 0], [4, 0], [4, 3], [2.2, 3]]],
  H: [[[0, 0], [0, 6]], [[4, 0], [4, 6]], [[0, 3], [4, 3]]],
  I: [[[0, 0], [0, 6]]],
  K: [[[0, 0], [0, 6]], [[4, 6], [0.8, 3], [4, 0]]],
  L: [[[0, 6], [0, 0], [4, 0]]],
  M: [[[0, 0], [0, 6], [2.3, 2.4], [4.6, 6], [4.6, 0]]],
  N: [[[0, 0], [0, 6], [4, 0], [4, 6]]],
  O: [[...o, [0, 1]]],
  P: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 3.4], [3, 2.4], [0, 2.4]]],
  R: [[[0, 0], [0, 6], [3, 6], [4, 5], [4, 3.4], [3, 2.4], [0, 2.4]], [[2, 2.4], [4, 0]]],
  S: [[[4, 6], [1, 6], [0, 5], [0, 4], [1, 3], [3, 3], [4, 2], [4, 1], [3, 0], [0, 0]]],
  T: [[[0, 6], [4, 6]], [[2, 6], [2, 0]]],
  Z: [[[0, 6], [4, 6], [0, 0], [4, 0]]],
  Y: [[[0, 6], [2, 3], [4, 6]], [[2, 3.2], [2, 0]]],
  " ": [],
};
const wideOf = (ch) => (ch === "I" ? 0 : ch === " " ? 1.6 : ch === "M" ? 4.6 : 4);

/** `text` centred on (x, y), its letters `tall` pixels high and the whole of
 *  it `wide`, drawn in `c`'s strokeStyle; `heavy` is a stroke in sixths of
 *  the height, and `line` what is drawn of it, if that is not all. */
export function letter(c, text, x, y, wide, tall, heavy = 1.15, line_ = heavy) {
  const gap = heavy + 0.75;
  const total = [...text].reduce((s, ch) => s + wideOf(ch) + gap, -gap) + heavy;
  const [sx, sy] = [wide / total, tall / (6 + heavy)];
  c.save();
  c.translate(x - wide / 2 + (heavy / 2) * sx, y + (3 * sy));
  c.scale(sx, -sy);
  c.lineWidth = line_;
  c.lineJoin = "miter";
  c.miterLimit = 3;
  c.lineCap = "square";
  let at = 0;
  for (const ch of text) {
    for (const line of GLYPHS[ch]) {
      c.beginPath();
      line.forEach(([px, py], i) => (i ? c.lineTo(at + px, py) : c.moveTo(at + px, py)));
      c.stroke();
    }
    at += wideOf(ch) + gap;
  }
  c.restore();
}
