// src/three/teardown/governor.js: how sharp the canvas is, by how the frames
// are running.
//
// A screen has more pixels than some machines can fill, and nothing says
// which until it is drawing. So the time from one frame to the next is
// watched while the page is moving, a window of frames at a time, and when
// they run long the canvas is drawn smaller, a step or two at once. When they
// have been quick for a while it goes back up one step to see; if that is too
// much it comes straight down and waits three times as long before it asks again,
// so it settles and does not flap.
//
// Two ways out. If the smallest canvas is no quicker than the largest, the
// pixels were not what was slow, and it is drawn sharp again and left alone
// for a while. If the smallest is still a slideshow, "off": the page has a
// layout with pictures and no car.
//
// Only numbers in and out: test/governor.test.mjs drives it with made-up
// machines.

/** The canvas's resolution at each level, as a share of the full one's. */
export const LEVELS = [1, 0.85, 0.7, 0.57, 0.45];
const FLOOR = LEVELS.length - 1;

const FRAME = 1000 / 60;
// Longer than this on average and it is not keeping up with 60 a second.
const SLOW = 19;
// Longer than this at the smallest and nobody would call it moving.
const HOPELESS = 55;
const HOPELESS_WINDOWS = 3;
// And longer than this at any size: no canvas is small enough to mend it.
const STOPPED = 220;
const STOPPED_WINDOWS = 2;
// A window: this many frames, or this long if they are very slow.
const FRAMES = 20;
const WINDOW_MS = 900;
const FEWEST = 6;
const LONG_WINDOW_MS = 2000;
const VERY_FEWEST = 3;
// How long it is quick before a step up is tried, and how long it is left
// alone after resolution turned out not to help. Both in time spent drawing.
const REST_MS = 4000;
const LEAVE_MS = 30000;
// How long a step up has to hold to have been right. A second is not enough:
// the frames after a change are quick whatever comes of it.
const HOLD_MS = 30000;

/** A 4K screen's worth: more than this is not drawn on any screen. */
export const MOST_PIXELS = 3840 * 2160;

/** The pixel ratio for a canvas `width` by `height` CSS pixels on a screen
 *  whose own is `ratio`, `most` the highest worth drawing. */
export function sharpness(width, height, ratio, most) {
  return Math.min(ratio || 1, most, Math.sqrt(MOST_PIXELS / Math.max(1, width * height)));
}

/** The mean of a window's frames without its longest two: one stall, a tab's
 *  own or another program's, is not a slow machine. */
function typical(frames) {
  const kept = [...frames].sort((a, b) => a - b).slice(0, -2);
  return kept.reduce((sum, ms) => sum + ms, 0) / kept.length;
}

export const start = { level: 0, frames: [], quick: 0, rest: REST_MS, since: Infinity, before: 0, hopeless: 0, stopped: 0, left: 0, off: false };

/** The state after a frame that came `ms` after the one before it. */
export function govern(state, ms) {
  if (state.off) return state;
  const frames = [...state.frames, ms];
  const spent = frames.reduce((a, b) => a + b, 0);
  const whole = frames.length >= FRAMES || (spent >= WINDOW_MS && frames.length >= FEWEST) || (spent >= LONG_WINDOW_MS && frames.length >= VERY_FEWEST);
  if (!whole) return { ...state, frames };

  const now = typical(frames);
  const next = { ...state, frames: [] };
  const { level } = state;
  next.stopped = now > STOPPED ? state.stopped + 1 : 0;
  if (next.stopped >= STOPPED_WINDOWS) return { ...next, off: true };

  if (now <= SLOW) {
    next.hopeless = 0;
    next.left = 0;
    next.quick = state.quick + spent;
    next.since = state.since + spent;
    // A step up that held: the next is asked for sooner again.
    if (next.since >= HOLD_MS && state.since < HOLD_MS) next.rest = Math.max(REST_MS, state.rest / 3);
    if (level > 0 && next.quick >= next.rest) Object.assign(next, { level: level - 1, quick: 0, since: 0 });
    return next;
  }

  next.quick = 0;
  next.since = Infinity;
  if (state.left > 0) {
    // Not the pixels, and past bearing all the same.
    next.left = Math.max(0, state.left - spent);
    next.hopeless = now > HOPELESS ? state.hopeless + 1 : 0;
    if (next.hopeless >= HOPELESS_WINDOWS) next.off = true;
    return next;
  }
  // The last step up was too much.
  if (state.since < HOLD_MS && level < FLOOR) return { ...next, level: level + 1, rest: state.rest * 3 };
  if (level < FLOOR) {
    if (level === 0) next.before = now;
    // As far down as the time says the pixels must go, two steps at most.
    const share = Math.sqrt(FRAME / now);
    next.level = level + 1;
    if (next.level < FLOOR && LEVELS[next.level] > LEVELS[level] * share) next.level++;
    return next;
  }
  next.hopeless = now > HOPELESS ? state.hopeless + 1 : 0;
  if (next.hopeless >= HOPELESS_WINDOWS) next.off = true;
  else if (now <= HOPELESS && state.before && now > state.before * 0.85) Object.assign(next, { level: 0, left: LEAVE_MS, before: 0 });
  return next;
}
