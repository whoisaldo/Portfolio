// src/lib/engine-grains.js: a real engine at any speed, out of a few seconds
// of recording.
//
// src/assets/audio/s5-v6.m4a is an Audi's 3.0 V6 flat out from a thousand turns
// to six, and then let off ("2018 Audi S5 B9 X FI Exhaust" by FiExhaust, CC BY
// 3.0: README.md, and the page's footer). To have it at some other speed, or
// going up faster than it did, it is taken apart: a few turns of the engine at
// a time, from where the recording was going at that speed, each laid over the
// last just where the two of them agree. What is heard is never a wave that
// repeats, and never a thing that was drawn.

/** Where each part of the recording is, and what the engine was doing: turns a
 *  minute at even steps through it (read off its firing note, 20 rpm to a
 *  hertz). */
export const RECORDED = {
  pull: { at: 0.0, long: 3.24, rpm: [972, 1459, 1796, 2105, 2457, 2885, 3388, 3945, 4516, 5055, 5517, 5865, 6081] },
  over: { at: 3.29, long: 1.9, rpm: [2767, 2619, 2468, 2315, 2163, 2013, 1866, 1724, 1589, 1463, 1346, 1242, 1151] },
  // What goes off in the pipe when it is let off, and when it is on again.
  cracks: [[5.24, 0.38], [5.65, 0.36], [6.04, 0.38]],
};

const along = (points, t, i = 1) => {
  if (t <= points[0][0]) return points[0][i];
  for (let n = 1; n < points.length; n++) {
    if (t > points[n][0]) continue;
    const [a, b] = [points[n - 1], points[n]];
    return a[i] + ((b[i] - a[i]) * (t - a[0])) / Math.max(b[0] - a[0], 1e-6);
  }
  return points.at(-1)[i];
};
const LOUD = 4.2;
const dice = (seed) => {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

/** When, in a part, it was going at `rpm` (or as near as it ever was), and how
 *  fast it was going then. */
function whenAt(part, rpm) {
  const { rpm: list, long } = part;
  const step = long / (list.length - 1);
  const up = list.at(-1) > list[0];
  for (let i = 1; i < list.length; i++) {
    const [a, b] = [list[i - 1], list[i]];
    if (up ? rpm <= b : rpm >= b) return Math.max(0, i - 1 + Math.max(0, (rpm - a) / (b - a || 1))) * step;
  }
  return long;
}
const speedAt = (part, t) => {
  const { rpm: list, long } = part;
  const u = Math.min(list.length - 1.001, Math.max(0, (t / long) * (list.length - 1)));
  const i = Math.floor(u);
  return list[i] + (list[i + 1] - list[i]) * (u - i);
};

/**
 * The engine for as long as `points` run: [[seconds, rpm, throttle, level]...];
 * `bend` as in intro-engine.js. `tape` is the recording, `rate` its samples a
 * second.
 */
export function grainSamples(sr, tape, rate, points, { bend = null, seed = 7 } = {}) {
  const t0 = points[0][0];
  const n = Math.max(1, Math.floor((points.at(-1)[0] - t0) * sr));
  const out = new Float32Array(n);
  const weight = new Float32Array(n);
  const roll = dice(seed);
  let start = -0.03 * sr;
  while (start < n) {
    const middle = t0 + Math.max(0, start) / sr;
    const rpm = Math.max(500, along(points, middle, 1));
    const on = along(points, middle, 2) > 0.35;
    // Three times through all six cylinders, and half of the last under it.
    const span = Math.min(0.2, Math.max(0.05, (3 * 120) / rpm));
    const hop = span * (0.42 + 0.12 * roll());
    const centre = middle + span / 2;
    const want = Math.max(500, along(points, centre, 1));
    // (It was let off from under three thousand. Above that it is the pull,
    // dulled below: the other at twice its speed was a siren.)
    const part = on || want > RECORDED.over.rpm[0] * 1.02 ? RECORDED.pull : RECORDED.over;
    const lump = on ? 1 : 0.62 + 0.38 * roll();
    // Not twice from the same place: a little before or after it.
    const near = whenAt(part, want) + (roll() - 0.5) * 0.16;
    const heard = want * (bend ? along(bend, centre) : 1);
    const half = Math.min(0.24 * part.long, (span / 2) * Math.max(1, heard / speedAt(part, near)) + 0.03);
    const from = Math.min(part.long - half, Math.max(half, near));
    const ratio = (heard / speedAt(part, from)) * (rate / sr);
    const length = Math.floor(span * sr);
    const first = (part.at + from) * rate - (length / 2) * ratio;
    // Slid by up to a cylinder and a half either way to where it agrees with
    // what is there.
    const reach = Math.floor(((60 / rpm) * sr) / 2);
    let best = 0;
    let most = -Infinity;
    const lap = Math.min(length, Math.floor(span * sr * 0.55));
    if (start > 0) {
      const alike = (d, skip) => {
        let sum = 0;
        let power = 1e-6;
        for (let i = 0; i < lap; i += skip) {
          const b = tape[(first + (i + d) * ratio) | 0] || 0;
          sum += out[Math.floor(start) + i] * b;
          power += b * b;
        }
        return sum / Math.sqrt(power);
      };
      // (Roughly first, and then to a sample or two.)
      const step = Math.max(4, Math.round(reach / 70));
      for (let d = -reach; d <= reach; d += step) {
        const score = alike(d, Math.max(5, Math.round(lap / 260)));
        if (score > most) [most, best] = [score, d];
      }
      const rough = best;
      most = -Infinity;
      for (let d = rough - step; d <= rough + step; d += Math.max(1, step >> 3)) {
        const score = alike(d, Math.max(3, Math.round(lap / 500)));
        if (score > most) [most, best] = [score, d];
      }
    }
    for (let i = 0; i < length; i++) {
      const o = Math.floor(start) + i;
      if (o < 0 || o >= n) continue;
      const w = Math.sin((Math.PI * (i + 0.5)) / length) ** 2;
      const loud = w * lump;
      const p = first + (i + best) * ratio;
      const k = p | 0;
      const f = p - k;
      out[o] = out[o] + loud * ((tape[k] || 0) * (1 - f) + (tape[k + 1] || 0) * f);
      weight[o] += w;
    }
    start += hop * sr;
  }
  // A shut throttle is a dull one.
  let [level, dull, a, b] = [0, 1, 0, 0];
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) {
      const t = t0 + i / sr;
      level = along(points, t, 3);
      const fast = Math.max(0, along(points, t, 1) - 2500) / 3500;
      dull = 1 - Math.exp((-2 * Math.PI * (900 - 480 * Math.min(1, fast) + 16000 * along(points, t, 2) ** 2)) / sr);
    }
    const v = (out[i] / Math.max(weight[i], 0.25)) * level;
    a += (v - a) * dull;
    b += (a - b) * dull;
    out[i] = b;
  }
  // A change of gear: a crack as it is let off, a harder one as it is on again.
  let which = Math.floor(roll() * RECORDED.cracks.length);
  for (let p = 1; p < points.length; p++) {
    const [t, rpm, throttle, loud] = points[p];
    const before = points[p - 1];
    const off = before[2] > 0.6 && throttle < 0.35 && rpm > 3000;
    const again = before[2] < 0.35 && throttle > 0.6;
    if (!off && !again) continue;
    const [at, long] = RECORDED.cracks[which++ % RECORDED.cracks.length];
    const from = Math.floor((t - t0 + (off ? 0.012 : 0)) * sr);
    const gain = (off ? 0.5 : 0.85) * Math.max(loud, before[3]) * 0.4;
    for (let i = 0; i < long * sr && from + i < n; i++) if (from + i >= 0) out[from + i] += (tape[((at + i / sr) * rate) | 0] || 0) * gain;
  }
  // As loud as what was drawn before it, and no louder than there is room for.
  for (let i = 0; i < n; i++) out[i] = Math.tanh(out[i] * LOUD);
  const edge = Math.min(Math.floor(sr * 0.006), n >> 1);
  for (let i = 0; i < edge; i++) {
    out[i] *= i / edge;
    out[n - 1 - i] *= i / edge;
  }
  return out;
}
