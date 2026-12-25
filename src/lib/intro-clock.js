import {
  ALIGN, CHROME, CITY_IN, DAVID, DIVE, DROP, EXTEND, GLANCE, KICK, LINK,
  LUCY, LUNGE, PLANT, PURSUIT, RAIL, REACH, SHARD, SHORT_START, SMILE, SPRINT, TOSS, WIPE_START,
} from "./cues.js";
import { CUT } from "./intro-cut.js";

// Web Audio advances in render quanta. Use the frame timestamp for smooth
// motion and let the track trim the error. A suspended tab can skip ahead.
// A suspended context, failed download or missing track can't stop the film.
export function createIntroClock(offset, timestamp) {
  let last = timestamp;
  let time = offset;
  return (frame, song = null) => {
    const expected = time + Math.max(0, frame - last) / 1000;
    last = Math.max(frame, last);
    const gap = song === null ? 0 : song - expected;
    const correction = gap > 0.1 ? gap : gap < -0.1 ? 0 : gap * 0.04;
    time = Math.max(time, expected + correction);
    return time;
  };
}

/** The first of the crew (components/intro/crew.js). */
export const CREW = CUT.crew.maine;

// The illustrated encore packs the run into the last bar.
// The last relay resolves on the first kick. Keep the picture and its
// sound effects in sync by using the same edit in both directions.
const condensed = [
  [SHORT_START, LUCY - 0.3],
  [29.03, LUCY],
  [29.65, PLANT],
  [DROP, CHROME],
  [KICK, SPRINT],
  [32.5, EXTEND],
  [33.04, LUNGE],
  [33.54, CREW],
  [33.54, DAVID],
  [34.1, DROP],
];

export function illustratedTime(s, reverse = false) {
  const a = reverse ? 1 : 0;
  const b = 1 - a;
  for (let i = 1; i < condensed.length; i++) {
    const start = condensed[i - 1];
    const end = condensed[i];
    if (s < end[a]) return start[b] + (s - start[a]) * (end[b] - start[b]) / (end[a] - start[a]);
  }
  const last = condensed.at(-1);
  return last[b] + (s - last[a]);
}

export function frameFor(s, { illustrated, short }) {
  const condensed = illustrated && short;
  if (condensed) {
    if (s < 29.03) return "roof";
    s = illustratedTime(s);
  }
  if (s < RAIL) return "roof";
  if (s < GLANCE) return "rail";
  if (s < SMILE) return "glance";
  if (s < TOSS) return "smile";
  if (s < SHARD) return "toss";
  if (s < DIVE) return "shard";
  if (s < PURSUIT) return "dive";
  if (s < REACH) return "pursuit";
  if (s < LINK) return "reach";
  if (s < ALIGN) return "link";
  if (s < LUCY) return "align";
  if (s < PLANT) return "lucy";
  if (s < CHROME) return "plant";
  if (s < SPRINT) return "chrome";
  if (s < EXTEND) return "sprint";
  if (s < LUNGE) return "extend";
  if (s < CREW) return "lunge";
  if (s < CITY_IN) return "crew";
  if (s < DAVID) return illustrated ? "avenue" : "world";
  if (s < DROP) return "david";
  if (condensed) return "rush";
  // The drop is the live city's own; then the name, and through it.
  if (s < KICK) return illustrated ? "rush" : "world";
  if (s < WIPE_START) return "title";
  return illustrated ? "drift" : "world";
}

export function impactAt(s) {
  // A short, damped impulse as the street comes back from behind the name. Camera displacement is in
  // CSS pixels, independent of the renderer's quality tier.
  const t = s - WIPE_START;
  if (t < 0 || t > 0.42) return null;
  const magnitude = 9 * Math.exp(-9 * t);
  return { x: magnitude * Math.sin(68 * t), y: magnitude * Math.cos(87 * t) };
}
