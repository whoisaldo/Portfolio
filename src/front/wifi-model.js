// src/front/wifi-model.js: what one iPad in "Break the Wi-Fi" (the figure on
// the Eternal Monitor page, src/front/WifiFigure.jsx) shows and counts, from
// the frames its engine reports. Kept apart from the drawing so it can be
// tested without a browser, and so the test that holds the two receivers
// against each other counts exactly what the figure shows.
//
// Times are microseconds of simulated time. The engine (scripts/wifi-sim)
// reports each frame once its fate is known, in the order fates became known:
// [seq, keyframe, captured at, known at, shown], five numbers a frame.

/** A gap between two pictures a side shows longer than this is a freeze. */
export const FREEZE = 100_000;
/** The middle number counts freezes longer than this. */
export const LONG_FREEZE = 1_000_000;
/** With nothing new shown for longer than this, the iPad says it is
 *  restoring: the moment the open gap counts as a freeze over a second. */
export const RESTORING_AFTER = LONG_FREEZE;
/** The window glides across the screen and back once in this long. */
export const GLIDE = 4_000_000;

export const PRESETS = [
  { name: "Clean", loss: 0, held: 0 },
  { name: "Home Wi-Fi", loss: 1, held: 30 },
  { name: "Bad Wi-Fi", loss: 10, held: 30 },
  { name: "Worst", loss: 20, held: 60 },
];
export const START = PRESETS[2];

/** A side before its first frame: the screen shows the moment it started,
 *  and `shownAt`, when the picture on it was shown, is null until one is. */
export function newSide(now = 0) {
  return { now, captured: now, shownAt: null, frames: [], tally: newTally(now) };
}

/**
 * The three numbers, counted from `since`: the longest freeze, how many
 * freezes passed a second, keyframes captured and how many were shown.
 * `counted` says whether the gap open now has been counted as one past a
 * second.
 */
export function newTally(since) {
  return { since, longest: 0, over: 0, counted: false, keyframes: 0, whole: 0 };
}

/**
 * Moves `side` to `until`, through the frames whose fates became known on the
 * way (`settled`, the engine's numbers, in order). A freeze is the gap
 * between two pictures shown one after the other, in the simulated time they
 * were shown, when it is longer than 100 ms; the gap still open counts at its
 * length so far. The wait for the first picture is not a gap. Gaps are
 * measured exactly at the moments frames arrive, so the numbers do not
 * depend on how often the page draws. A gap open when the tally started
 * counts from then, and frames captured before it are not counted in it.
 * Frames older than `keep` are let go.
 */
export function advanceSide(side, settled, until, keep = 6_000_000) {
  for (let i = 0; i + 4 < settled.length; i += 5) {
    const [, keyframe, captured, known, shown] = settled.slice(i, i + 5);
    pass(side, known);
    side.frames.push({ captured, keyframe: keyframe === 1, shown: shown === 1 });
    if (captured >= side.tally.since) {
      side.tally.keyframes += keyframe;
      side.tally.whole += keyframe & shown;
    }
    if (shown && (side.shownAt === null || captured >= side.captured)) {
      // A new picture: the gap before it closes.
      side.captured = captured;
      side.shownAt = known;
      side.tally.counted = false;
    }
  }
  pass(side, until);
  const from = until - keep;
  let drop = 0;
  while (drop < side.frames.length && side.frames[drop].captured < from) drop++;
  if (drop) side.frames.splice(0, drop);
  return side;
}

/** Moves `side.now` to `t` with the picture unchanged: the open gap grows. */
function pass(side, t) {
  if (t <= side.now) return;
  side.now = t;
  const { tally } = side;
  const gap = openGap(side);
  if (gap > FREEZE) tally.longest = Math.max(tally.longest, gap);
  if (gap > LONG_FREEZE && !tally.counted) {
    tally.over += 1;
    tally.counted = true;
  }
}

/** How long the gap open now is, counted since the tally started: from the
 *  last picture shown, or from the change of settings if that came later.
 *  Nothing before the first picture. */
export function openGap(side) {
  return side.shownAt === null ? 0 : side.now - Math.max(side.shownAt, side.tally.since);
}

/** True once the open gap is longer than a second, as long as it is counted
 *  as a freeze over a second. */
export function isRestoring(side) {
  return openGap(side) > RESTORING_AFTER;
}

/** The three numbers as the figure writes them. The longest freeze is cut
 *  to tenths, not rounded, so it reads 1.0 s or more only once a freeze has
 *  passed a second and the middle number has counted it. */
export function numbersOf(side) {
  const { tally } = side;
  return {
    longest: `${(Math.floor(tally.longest / 1e5) / 10).toFixed(1)} s`,
    over: String(tally.over),
    keyframes: `${tally.whole} of ${tally.keyframes}`,
  };
}

/** The clock in the screen's corner at capture time `t`: minutes, seconds
 *  and hundredths. */
export function clockText(t) {
  const hundredths = Math.floor(t / 10_000);
  const pad = (n) => String(n).padStart(2, "0");
  return `${pad(Math.floor(hundredths / 6000) % 60)}:${pad(Math.floor(hundredths / 100) % 60)}.${pad(hundredths % 100)}`;
}

/** Where the window is at capture time `t`, from 0 (left) to 1 (right):
 *  a smooth swing that starts at the left. */
export function glideAt(t) {
  return 0.5 - 0.5 * Math.cos((2 * Math.PI * (t % GLIDE)) / GLIDE);
}

/** The preset the sliders are at, if one was chosen and not moved off. */
export function presetNamed(name) {
  return PRESETS.find((p) => p.name === name) ?? null;
}
