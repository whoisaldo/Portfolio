// src/lib/intro-engine.js: the film's S4, its two pursuers and its tyres, made
// a firing at a time.
//
// A wave that repeats sings, however rough it is made: heard, the first S4 of
// the film was a voice and not a car. So nothing here repeats. Each cylinder
// goes off by itself, a little early or late, a little harder or softer than
// the last, into one of two pipes of its own length, open at the far end; the
// pipes meet, and are driven until they rasp. Air goes in with it, the blower
// whines over it, and when a gear is changed there is a hole where the pull
// was, and a crack out of the pipe at the far side of it. A tyre is rubber
// that sticks and lets go, some hundreds of times a second and never evenly.
//
// Drawn once into buffers, on the page's own time and not the film's.

const dice = (seed) => {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
};
/** The value at `t` along [[t, v], ...]. */
const along = (points, t, i = 1) => {
  if (t <= points[0][0]) return points[0][i];
  for (let n = 1; n < points.length; n++) {
    if (t <= points[n][0]) {
      const [a, b] = [points[n - 1], points[n]];
      return a[i] + ((b[i] - a[i]) * (t - a[0])) / Math.max(b[0] - a[0], 1e-6);
    }
  }
  return points.at(-1)[i];
};

const V6 = { cylinders: 6, pipes: [0.0063, 0.0071], uneven: [1.1, 0.6, 1.28, 0.74, 1.36, 0.66], skew: [0, 0.03, -0.018, 0.014, -0.032, 0.022], blower: 9.8, low: 1, drive: 2.2, soft: 0.34 };
const FOUR = { cylinders: 4, pipes: [0.0029, 0.0034], uneven: [1, 0.86, 1.1, 0.92], skew: [0, 0.01, -0.012, 0.005], blower: 0, low: 0.3, drive: 3.4, soft: 0.6 };

/**
 * An engine for as long as `points` run: [[seconds, rpm, throttle, level]...].
 * `bend` ([[seconds, times]...]) is how much its pitch is out as it goes by.
 */
export function engineBuffer(ac, points, { bend = null, kind = V6, seed = 11 } = {}) {
  const sr = ac.sampleRate;
  const t0 = points[0][0];
  const n = Math.max(1, Math.floor((points.at(-1)[0] - t0) * sr));
  const buffer = ac.createBuffer(1, n, sr);
  const out = buffer.getChannelData(0);
  const roll = dice(seed);
  const size = 2048;
  const pipes = kind.pipes.map((s) => ({ line: new Float32Array(size), long: Math.round(s * sr), low: 0 }));
  const { cylinders, uneven, skew } = kind;
  const env = new Float32Array(cylinders);
  const hiss = new Float32Array(cylinders);
  let phase = 0;
  let next = 0;
  let due = 0;
  let [rpm, throttle, level, bent] = [0, 0, 0, 1];
  let [intake, intakeB, dcIn, dcOut, body, whine, lagged] = [0, 0, 0, 0, 0, 0, 0];
  let crack = 0;
  let before = 1;
  for (let i = 0; i < n; i++) {
    if (i % 32 === 0) {
      const t = t0 + i / sr;
      rpm = along(points, t, 1);
      throttle = along(points, t, 2);
      level = along(points, t, 3);
      bent = bend ? along(bend, t) : 1;
      // Off the gas up high: what is left in the pipe goes off by itself. And
      // back on it: one crack.
      if (throttle < 0.35 && rpm > 3000 && roll() < 0.035) crack = 0.8 + roll() * 0.9;
      if (before < 0.4 && throttle > 0.6) crack = 1.5;
      before = throttle;
    }
    phase += (rpm * bent) / 120 / sr; // (one of these is two turns: every cylinder once)
    if (phase >= due) {
      const c = next % cylinders;
      env[c] = (0.16 + 0.84 * throttle) * uneven[c] * (0.5 + 1.0 * roll()) + crack;
      hiss[c] = env[c];
      crack = 0;
      next++;
      due = next / cylinders + skew[next % cylinders] / 2 + (roll() - 0.5) * 0.026;
    }
    // The bang: a push with a sharp front, and grit in it.
    const fall = 1 - 1 / (sr * (0.0019 - 0.0000001 * rpm));
    let [left, right, pressure] = [0, 0, 0];
    for (let c = 0; c < cylinders; c++) {
      const v = env[c] + hiss[c] * (roll() - 0.5) * 1.5;
      if (c % 2) right += v;
      else left += v;
      pressure += env[c];
      env[c] *= fall;
      hiss[c] *= 0.9965 - 0.002 * (1 - throttle);
    }
    // Down each pipe and back, turned over at the open end.
    let mixed = 0;
    [left, right].forEach((v, p) => {
      const q = pipes[p];
      const back = q.line[(i + size - q.long) % size];
      q.low += (back - q.low) * kind.soft;
      const here = v - q.low * 0.47;
      q.line[i % size] = here;
      mixed += here;
    });
    // In at the front: gulps.
    const w = roll() - 0.5;
    intake += (w - intake) * 0.2;
    intakeB += (intake - intakeB) * 0.045;
    const gulp = (intake - intakeB) * (0.25 + pressure) * throttle * 1.6;
    whine += (rpm * bent * kind.blower) / 60 / sr;
    const sing = kind.blower ? (Math.sin(whine * 6.2832) + 0.4 * Math.sin(whine * 12.5664 + 1)) * 0.05 * throttle * (rpm / 6000) ** 2 : 0;
    // The weight of it, under.
    body += (mixed - body) * (0.011 + 0.000002 * rpm);
    const raw = mixed * 0.5 + body * 2.5 * kind.low + gulp + sing;
    dcOut = raw - dcIn + 0.9965 * dcOut;
    dcIn = raw;
    const driven = Math.tanh(dcOut * kind.drive * (0.5 + 0.5 * throttle));
    // A shut throttle is a dull one.
    lagged += (driven - lagged) * (0.13 + 0.6 * throttle);
    out[i] = lagged * level;
  }
  const edge = Math.min(Math.floor(sr * 0.006), n >> 1);
  for (let i = 0; i < edge; i++) {
    out[i] *= i / edge;
    out[n - 1 - i] *= i / edge;
  }
  return buffer;
}
export const bikeBuffer = (ac, points, seed, bend = null) => engineBuffer(ac, points, { kind: FOUR, seed, bend });

/** Rubber sideways over a wet road for `long` seconds, `hard` along
 *  [[seconds, 0 to 1]...]: five places where it grips and lets go, each
 *  coming and going by itself, over the scrub and the water it throws. */
export function tyreBuffer(ac, long, hard, seed = 23) {
  const sr = ac.sampleRate;
  const n = Math.floor(long * sr);
  const buffer = ac.createBuffer(1, n, sr);
  const out = buffer.getChannelData(0);
  const roll = dice(seed);
  // Each a narrow band of noise that wanders in pitch, and is not always there.
  const spots = [[610, 1], [790, 0.9], [1040, 0.75], [1390, 0.5], [2150, 0.3]].map(([hz, a]) => ({ hz, a, now: 0, to: roll() < 0.6 ? 1 : 0, bend: 0, y1: 0, y2: 0, c: 0, r: 0.9972 }));
  let [k, pink, pinkB, deep, spray, sprayB, wave_, waveTo] = [0, 0, 0, 0, 0, 0, 1, 1];
  for (let i = 0; i < n; i++) {
    if (i % 48 === 0) {
      k = along(hard, i / sr);
      if (roll() < 0.02) waveTo = 0.45 + roll() * 0.75;
      wave_ += (waveTo - wave_) * 0.05;
      for (const s of spots) {
        if (roll() < 0.016) s.to = roll() < 0.55 ? 0.35 + roll() * 0.65 : 0;
        s.now += (s.to - s.now) * (s.to > s.now ? 0.09 : 0.035);
        s.bend += (roll() - 0.5) * 0.016 - s.bend * 0.03;
        s.c = 2 * s.r * Math.cos((6.2832 * s.hz * (0.9 + 0.17 * k + s.bend)) / sr);
      }
    }
    const w = roll() - 0.5;
    let howl = 0;
    for (const s of spots) {
      const y = w * 0.012 + s.c * s.y1 - s.r * s.r * s.y2;
      s.y2 = s.y1;
      s.y1 = y;
      howl += y * s.now * s.a;
    }
    pink += (w - pink) * 0.11;
    pinkB += (pink - pinkB) * 0.02;
    deep += (w - deep) * 0.013;
    spray += (w - spray) * 0.55;
    sprayB += (spray - sprayB) * 0.16;
    out[i] = Math.tanh((howl * 1.15 + (pink - pinkB) * 1.9 * wave_ + deep * 3.4 + (spray - sprayB) * 1.15 * (0.6 + 0.4 * wave_)) * k) * 0.8;
  }
  return buffer;
}
