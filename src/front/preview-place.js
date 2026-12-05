// src/front/preview-place.js: where the homepage's product preview goes and
// what it shows (src/front/ProductPreview.jsx). Kept apart from the
// component so it can be tested without a browser.

// The pane's left edge is this far right of the column's right edge.
export const GAP = 32;
// Its right edge keeps this far from the window's.
export const RIGHT = 24;
// Its widest.
export const WIDEST = 368;
// It stays this far inside the top and bottom of the window.
export const EDGE = 16;

/** The pane's size, 16:10, in a margin this wide (from the column's right
 *  edge to the window's): as wide as the margin leaves after GAP and RIGHT,
 *  and never wider than WIDEST. */
export function paneSize(margin) {
  const width = Math.floor(Math.min(WIDEST, margin - GAP - RIGHT));
  return { width, height: Math.round(width / 1.6) };
}

/** The pane's top in the window: centred on the row (its top and height in
 *  the window), and kept EDGE inside the window's top and bottom. */
export function paneTop(rowTop, rowHeight, paneHeight, windowHeight) {
  const centred = rowTop + rowHeight / 2 - paneHeight / 2;
  return Math.max(EDGE, Math.min(centred, windowHeight - EDGE - paneHeight));
}

/** The smallest of a picture's variants ({ width: url }) that is at least
 *  `px` wide, or its largest when none is, as [width, url]; null for none. */
export function coverVariant(variants, px) {
  const sorted = Object.entries(variants ?? {})
    .map(([w, url]) => [Number(w), url])
    .sort((a, b) => a[0] - b[0]);
  return sorted.find(([w]) => w >= px) ?? sorted.at(-1) ?? null;
}

/** The row the pane follows: the one under the pointer or the one with
 *  keyboard focus, whichever acted last (`last`, "pointer" or "focus"), and
 *  the other when that one has none. */
export function followed({ last, pointed, focused }) {
  return last === "focus" ? focused ?? pointed ?? null : pointed ?? focused ?? null;
}

/** True for a box (in the window) that sits in the right margin beside a
 *  section: its middle right of the column's right edge, and between the
 *  section's top and bottom. */
export function inRightMargin(box, columnRight, section) {
  const x = (box.left + box.right) / 2;
  const y = (box.top + box.bottom) / 2;
  return box.right > box.left && x > columnRight && y >= section.top && y <= section.bottom;
}
