// src/front/reel-frames.js: which moments of the opening are filmed
// (scripts/film-reel.mjs), for the reel to be played by (reel.js).
//
// The first two chapters: both cars whole, to the S4 in pieces and its
// chapter held to the end. A place is story.js's.
export const NAMES = ["hero", "parts"];
export const STEPS = [{ kind: "enter", i: 1 }, { kind: "hold", i: 1 }];

// How many frames each stretch gets: closest where the most moves.
const STRETCHES = [[0, 1, 36], [1, 1.4, 16], [1.4, 2, 10]];

/** The place of each frame, first to last. */
export const PLACES = [0, ...STRETCHES.flatMap(([from, to, n]) => Array.from({ length: n }, (_, i) => from + ((to - from) * (i + 1)) / n))];

/** The widest window the film is wide enough for, to its height. */
export const WIDEST = 2.8;
/** The tallest a window is that has its chapters laid out another way
 *  (teardown.css, 34rem), and no film. */
export const SHORT = 544;

/** Which frame the page is at, at `place`, and how far on to the next. */
export function frameAt(place) {
  if (place <= 0) return 0;
  const next = PLACES.findIndex((p) => p > place);
  if (next < 0) return PLACES.length - 1;
  return next - 1 + (place - PLACES[next - 1]) / (PLACES[next] - PLACES[next - 1]);
}
