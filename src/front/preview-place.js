// src/front/preview-place.js: where the homepage's product preview goes and
// what it shows (src/front/ProductPreview.jsx). Kept apart from the
// component so it can be tested without a browser.

// The pane's left edge is this far right of the column's right edge.
export const GAP = 32;
// It stays this far inside the top and bottom of the window.
export const EDGE = 16;

/** The pane's size, 16:10, at a window this wide. */
export function paneSize(windowWidth) {
  return windowWidth >= 1440 ? { width: 368, height: 230 } : { width: 288, height: 180 };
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
