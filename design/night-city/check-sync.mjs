// Compare the captured mix (song plus synthesized effects) to the local
// song in two passes. Locate the music with a coarse scan, then compare
// at the file sample rate to resolve individual periods of repeated notes.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import {
  CITY_IN,
  DAVID,
  DROP,
  EXTEND,
  EYE_SLASH,
  HANDOFF,
  IGNITION,
  KICK,
  LIVE_S4,
  PLANT,
  RELAYS,
  SHORT_START,
  SONG_START,
  SPRINT,
  WIPE_START,
} from "../../src/lib/cues.js";

import { illustratedTime } from "../../src/lib/intro-clock.js";

const rate = 48000;
function audio(file) {
  const data = execFileSync(
    "ffmpeg",
    ["-v", "error", "-nostdin", "-i", file, "-t", "52", "-vn", "-ac", "1", "-ar", String(rate), "-f", "f32le", "-"],
    { maxBuffer: 2 ** 24 },
  );
  return new Float32Array(data.buffer, data.byteOffset, data.length / 4);
}
function correlate(song, capture, at, hint, radius, step = 1) {
  let best = -Infinity,
    match;
  const first = Math.round(at * rate);
  const length = Math.min(capture.length - first, Math.round(1.1 * rate));
  if (length < rate * 0.3) return null;
  const center = Math.round(hint * rate),
    margin = Math.ceil(radius * rate);
  const lo = Math.max(center - margin, -first);
  const hi = Math.min(center + margin, song.length - first - length);
  for (let offset = lo; offset <= hi; offset += step) {
    let xy = 0,
      xx = 0,
      yy = 0;
    for (let k = first; k < first + length; k += 11) {
      const a = capture[k],
        b = song[k + offset];
      xy += a * b;
      xx += a * a;
      yy += b * b;
    }
    const score = xy / Math.sqrt(xx * yy);
    if (score > best) {
      best = score;
      match = offset / rate;
    }
  }
  return { at, match, r: +best.toFixed(3) };
}
function measure(file, expected, radius) {
  const song = audio("public/audio/ambient.m4a"),
    mix = audio(file);
  const duration = mix.length / rate;
  const step = duration <= 12 ? 0.9 : 2.6;
  const rough = [1.68, 3.4, 6.6, 8.24]
    .map((t) => correlate(song, mix, t, expected, radius, 12))
    .filter(Boolean)
    .sort((a, b) => b.r - a.r)[0];
  if (!rough?.match && rough?.match !== 0) throw Error("Recording too short to match");
  const windows = [];
  for (let t = 0.25; t < duration - 0.35; t += step) windows.push(correlate(song, mix, +t.toFixed(3), rough.match, 0.018));
  const valid = windows
    .filter((w) => w && w.r >= 0.56 && Number.isFinite(w.match))
    .map((w) => w.match)
    .sort((a, b) => a - b);
  if (valid.length < 3) throw Error("No reliable match. Check the source audio and estimated offset.");
  const offset = valid[Math.floor(valid.length / 2)];
  const spreadMs = (valid.at(-1) - valid[0]) * 1000;
  return {
    file,
    duration,
    expected,
    offset,
    errorMs: +((offset - expected) * 1000).toFixed(3),
    spreadMs: +spreadMs.toFixed(3),
    matched: valid.length,
    windows,
  };
}

function summarize(take) {
  const rows = take.rows.filter((r) => r[2] != null);
  const ms = (s) => (s === null ? null : Math.round(s * 100000) / 100);
  const median = (values) => {
    const sorted = values.slice().sort((a, b) => a - b);
    const n = sorted.length;
    return n ? (sorted[Math.floor(n / 2)] + sorted[Math.floor((n - 1) / 2)]) / 2 : NaN;
  };
  const range = (index) => {
    const d = rows.filter((r) => r[index] != null).map((r) => r[1] - r[index]);
    const abs = d.map(Math.abs).sort((a, b) => a - b);
    return { n: d.length, median: ms(median(d)), p95Abs: ms(abs[Math.floor(abs.length * 0.95)]), maxAbs: ms(abs.at(-1)) };
  };
  const labels = [
    ["foot", PLANT + 0.08],
    ...RELAYS.map((t, i) => ["relay " + (i + 1), t]),
    ["sprint", SPRINT],
    ["yellow", EXTEND],
    ["tear", EYE_SLASH],
    ["avenue", CITY_IN],
    ["starter", IGNITION],
    ["David", DAVID],
    ["drop", DROP],
    ["S4", LIVE_S4],
    ["kick", KICK],
    ["exit", WIPE_START],
    ["tag", HANDOFF - 1.38],
  ];
  // On the drawn encore, the final bars retime the relays, sprint
  // and David's close-up, then finish on the impact drawing.
  const shortInk = take.start === SHORT_START && rows.some((r) => r[4] === "sprint");
  const used = shortInk
    ? labels
        .filter(([, s]) => s <= EXTEND || s === DAVID || s === DROP)
        .map(([name, s]) => [name, illustratedTime(s, true)])
    : labels;
  const events = used
    .filter(([, t]) => t >= take.start)
    .map(([name, t]) => {
      const row = rows.find((r, i) => r[1] >= t && (r[5] == null || r[5] !== rows[i - 1]?.[5]));
      const min = take.cues.reduce((a, [, v]) => (Math.abs(v - t) < Math.abs(a - t) ? v : a), Infinity);
      return {
        name,
        t,
        shot: row?.[4],
        scheduledMs: Math.abs(min - t) < 0.01 ? ms(min - t) : null,
        firstPaintClockMs: row ? ms(row[2] - t) : null,
        firstPaintOutputMs: row?.[3] != null ? ms(row[3] - t) : null,
      };
    });
  const gaps = take.rows
    .slice(1)
    .map((r, i) => r[0] - take.rows[i][0])
    .sort((a, b) => a - b);
  return {
    durationMs: take.times.end - take.times.click,
    n: take.rows.length,
    updates: {
      p95: +gaps[Math.floor(gaps.length * 0.95)]?.toFixed(1),
      max: +gaps.at(-1)?.toFixed(1),
      over75: gaps.filter((t) => t > 75).length,
    },
    pictureMinusContextMs: range(2),
    pictureMinusOutputMs: range(3),
    events,
  };
}
const [file, at, range] = process.argv.slice(2);
if (!file) throw Error("Pass an interaction .json or a media file and its expected initial song second");
const report = file.endsWith(".json")
  ? summarize(JSON.parse(readFileSync(file, "utf8")))
  : measure(file, Number(at ?? SONG_START), Number(range ?? 0.1));
console.log(JSON.stringify(report, null, 2));
