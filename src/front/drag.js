// src/front/drag.js: the arithmetic behind the homepage's stickers and
// photos that can be picked up and put down (src/front/Pickup.jsx). Pure, so
// it is tested on its own: which layout a width is, where a dragged item may
// go, how far a throw carries it, how far it leans, what the visit
// remembers and how it is fitted to the page, how much of one item lies on
// another, and the rule of one gesture at a time.

// The widths at which the scattered items change place: below sm the photos
// sit in a row in the column, from sm they are larger, and from xl they hang
// in the margins with the stickers. An item moved in one layout means
// nothing in another, so crossing one of these puts everything back.
export function layoutOf(width) {
  if (width >= 1280) return "xl";
  if (width >= 640) return "sm";
  return "base";
}

/**
 * The nearest offset to `want` that keeps the item inside the page.
 * `rect` is the item's box on the page (document coordinates) when it sat at
 * offset `at`; `page` is the page's { width, height }; `pad` the room kept
 * free at every edge, for the lean and the lift. An item bigger than the
 * room is held at the top left.
 */
export function clampOffset(want, at, rect, page, pad = 0) {
  const axis = (w, a, lo, hi, size) => {
    const min = a + pad - lo;
    const max = a + (size - pad) - hi;
    return max < min ? min : Math.min(max, Math.max(min, w));
  };
  return {
    x: axis(want.x, at.x, rect.left, rect.right, page.width),
    y: axis(want.y, at.y, rect.top, rect.bottom, page.height),
  };
}

/** The pointer's velocity in px/ms from its recent { t, x, y } samples, the
 *  last `window` ms of them; zero with fewer than two. */
export function velocityOf(samples, window = 80) {
  if (samples.length < 2) return { x: 0, y: 0 };
  const last = samples.at(-1);
  const first = samples.find((s) => last.t - s.t <= window) ?? samples.at(-2);
  const dt = last.t - first.t;
  if (dt <= 0) return { x: 0, y: 0 };
  return { x: (last.x - first.x) / dt, y: (last.y - first.y) / dt };
}

// A throw: below MIN_SPEED (px/ms) a release is a put-down, not a throw.
// Above it the item carries on for CARRY ms at the speed it left with, and
// never more than MAX_CARRY px, so a flick moves it a short way, not off
// across the page.
const MIN_SPEED = 0.35;
const CARRY = 120;
const MAX_CARRY = 160;

/** How much further a release at `velocity` carries the item, or nothing
 *  with reduced motion. */
export function throwOf(velocity, reduced = false) {
  const speed = Math.hypot(velocity.x, velocity.y);
  if (reduced || speed < MIN_SPEED) return { x: 0, y: 0 };
  const distance = Math.min(MAX_CARRY, speed * CARRY);
  return { x: (velocity.x / speed) * distance, y: (velocity.y / speed) * distance };
}

/** The lean, in degrees, for a sideways speed in px/ms: toward the travel,
 *  never more than 8 degrees, none with reduced motion. */
export function leanOf(vx, reduced = false) {
  if (reduced) return 0;
  return Math.max(-8, Math.min(8, vx * 6));
}

const ID = /^[a-z0-9:-]{1,48}$/;
const finite = (n) => typeof n === "number" && Number.isFinite(n) && Math.abs(n) < 20000;

/** What the visit remembers, from sessionStorage's text: each moved item's
 *  offset, if it was saved in this layout; anything else is nothing. */
export function readMoved(text, layout) {
  try {
    const saved = JSON.parse(text);
    if (!saved || saved.layout !== layout || typeof saved.items !== "object" || saved.items === null) return {};
    const out = {};
    for (const [id, at] of Object.entries(saved.items)) {
      if (ID.test(id) && Array.isArray(at) && at.length === 2 && at.every(finite)) out[id] = [at[0], at[1]];
    }
    return out;
  } catch {
    return {};
  }
}

/** sessionStorage's text for the moved items in a layout. */
export function writeMoved(items, layout) {
  const rounded = Object.fromEntries(Object.entries(items).map(([id, [x, y]]) => [id, [Math.round(x), Math.round(y)]]));
  return JSON.stringify({ layout, items: rounded });
}

/** How much of the smaller of two boxes the other covers, 0 to 1. */
export function overlapShare(a, b) {
  const w = Math.min(a.right, b.right) - Math.max(a.left, b.left);
  const h = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
  if (w <= 0 || h <= 0) return 0;
  const area = (r) => (r.right - r.left) * (r.bottom - r.top);
  const smaller = Math.min(area(a), area(b));
  return smaller > 0 ? (w * h) / smaller : 0;
}

/** Reads a computed `translate` ("none", "4px", "4px -2px") as { x, y }. */
export function readTranslate(value) {
  if (!value || value === "none") return { x: 0, y: 0 };
  const [x = 0, y = 0] = value.split(/\s+/).map((v) => parseFloat(v) || 0);
  return { x, y };
}

/**
 * The moved items fitted to the page as it is now. `fit(id, at)` answers an
 * item's offset brought inside the page, or null for an item the layout
 * does not show (or that is not on the page at all), which is dropped.
 * Answers `moved` itself when nothing changes, so nothing renders again.
 */
export function refit(moved, fit) {
  let changed = false;
  const next = {};
  for (const [id, at] of Object.entries(moved)) {
    const to = fit(id, at);
    if (!to) {
      changed = true;
      continue;
    }
    if (to[0] !== at[0] || to[1] !== at[1]) changed = true;
    next[id] = to;
  }
  return changed ? next : moved;
}

/**
 * One gesture at a time for the whole board. `begin(end)` answers a token
 * for a new gesture, or null while another is on; `end(why)` is how that
 * gesture is ended from outside. `release(token)` frees the board once the
 * gesture is over; `abort()` ends the gesture that is on, if any, as
 * "abort", for a change the gesture cannot outlive.
 */
export function gestureLock() {
  let current = null;
  return {
    begin(end) {
      if (current) return null;
      current = { end };
      return current;
    },
    release(token) {
      if (current === token) current = null;
    },
    abort() {
      const gesture = current;
      current = null;
      gesture?.end("abort");
    },
    get busy() {
      return current !== null;
    },
  };
}
