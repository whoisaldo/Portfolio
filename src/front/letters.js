// src/front/letters.js: how wide a name is in the display face, so a page can
// set it across the whole window without measuring anything as it draws.
//
// Chakra Petch 700's own advance widths, in ems, capitals only: the giant
// names are set in capitals (`.pg-name`, pages.css).
const WIDTHS = {
  " ": 0.272, "&": 0.662, "-": 0.432, ".": 0.238, 0: 0.652, 1: 0.382, 2: 0.574, 3: 0.603, 4: 0.579, 5: 0.606, 6: 0.622, 7: 0.522, 8: 0.638, 9: 0.627,
  A: 0.646, B: 0.67, C: 0.655, D: 0.688, E: 0.606, F: 0.576, G: 0.676, H: 0.698, I: 0.276, J: 0.58, K: 0.651, L: 0.561, M: 0.801, N: 0.697, O: 0.7,
  P: 0.646, Q: 0.7, R: 0.675, S: 0.637, T: 0.584, U: 0.7, V: 0.65, W: 0.879, X: 0.652, Y: 0.634, Z: 0.592,
};
const TRACKING = -0.045;

/** The width of `text` in capitals, in ems. */
export const emsOf = (text) => [...text.toUpperCase()].reduce((sum, c) => sum + (WIDTHS[c] ?? 0.7) + TRACKING, 0);

/**
 * A name in the pieces it breaks into on a phone, each with the space, if
 * any, before it: at its spaces, and where two words were run together
 * (EternalExchange), but not inside a surname (DeFalco).
 */
export const piecesOf = (name) =>
  name.split(" ").flatMap((word, i) => word.split(/(?<=[a-z]{2})(?=[A-Z])/).map((text, j) => ({ text, space: i > 0 && j === 0 })));

/** What pages.css sizes a name by, on the name and on whatever is laid out
 *  against it. */
export const sizeOf = (name) => ({
  "--wide": emsOf(name).toFixed(3),
  "--word": Math.max(...piecesOf(name).map((p) => emsOf(p.text))).toFixed(3),
});
