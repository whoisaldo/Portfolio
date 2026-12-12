import { CITY_IN, DAVID, DROP, KICK, LUCY, LUNAR, SHORT_START, TILES_IN, TILES_OUT, WIPE_START } from "./cues.js";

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

// The illustrated cut needs no GPU. Both versions leave the page on the
// same bar, so falling back never means starting the song over.
export function frameFor(s, { illustrated, hasMoon, short }) {
  if (illustrated) {
    if (s < SHORT_START + 0.24) return "roof";
    if (s < DROP) return "lucy";
    if (s < WIPE_START) return "moon";
    if (s < WIPE_START + 0.72) return "david";
    return "rush";
  }
  if (!short && s < LUCY) return "roof";
  if (s < LUNAR) return "lucy";
  if (s < (hasMoon ? TILES_IN : CITY_IN)) return "moon";
  if (s < TILES_OUT) return "tiles";
  if (s >= DAVID && s < DROP) return "david";
  if (s >= DROP && s < DROP + 0.32) return "rush";
  return "world";
}

export function impactAt(s) {
  // A short, damped impulse on the bass drum. Camera displacement is in
  // CSS pixels, independent of the renderer's quality tier.
  const t = s - KICK;
  if (t < 0 || t > 0.42) return null;
  const magnitude = 9 * Math.exp(-9 * t);
  return { x: magnitude * Math.sin(68 * t), y: magnitude * Math.cos(87 * t) };
}

// Take the painting away in square steps from the sky down to the
// couple. Each column has a fixed stagger, so no pixel can flash back
// into view and a seek produces the same edge as normal playback.
export function moonEdge(s, aspect) {
  const progress = (s - TILES_IN) / (TILES_OUT - TILES_IN);
  const columns = Math.round(32 * Math.sqrt(aspect));
  const rows = Math.round(columns / aspect);
  const edge = ["0 100%"];
  for (let i = 0; i < columns; i++) {
    const stagger = ((i * 37 + i * i * 7) % 97) / 97;
    const row = Math.round((progress * 1.26 - stagger * 0.26) * rows);
    const y = Math.min(100, Math.max(0, 100 * row / rows)).toFixed(2) + "%";
    edge.push((100 * i / columns).toFixed(2) + "% " + y, (100 * (i + 1) / columns).toFixed(2) + "% " + y);
  }
  return "polygon(" + edge.join(",") + ",100% 100%)";
}
