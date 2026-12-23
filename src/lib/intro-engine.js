// src/lib/intro-engine.js: the film's S4, its two pursuers and its tyres, made
// a firing at a time. (Only if the recording is not there: the engines are a
// real one now, engine-grains.js.)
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
// Drawn once, in a worker (intro-engine-worker.js), before it is wanted.

import { grainSamples } from "./engine-grains.js";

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
export function engineSamples(sr, points, { bend = null, kind = V6, seed = 11 } = {}) {
  const t0 = points[0][0];
  const n = Math.max(1, Math.floor((points.at(-1)[0] - t0) * sr));
  const out = new Float32Array(n);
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
  return out;
}

/** Rubber sideways over a wet road for `long` seconds, `hard` along
 *  [[seconds, 0 to 1]...]: five places where it grips and lets go, each
 *  coming and going by itself, over the scrub and the water it throws. */
export function tyreSamples(sr, long, hard, seed = 23) {
  const n = Math.floor(long * sr);
  const out = new Float32Array(n);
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
  return out;
}

/** Everything on wheels in the film: what is drawn for each, and the second
 *  of the song it starts on. */
export function vehicles(cut) {
  const near = cut.roll + 0.62;
  const shift = cut.beside + 0.42;
  const c = cut.chased;
  const [a, z] = [cut.slide - 0.12, cut.screens];
  const long = z - cut.slide;
  return {
    // At the lens and past it.
    near: { from: cut.roll - 0.35, points: [[cut.roll - 0.35, 3700, 1, 0.01], [cut.roll, 3950, 1, 0.12], [near - 0.16, 4450, 1, 0.42], [near, 4550, 1, 1], [near + 0.14, 4640, 1, 0.5], [cut.beside, 4850, 1, 0.13]], bend: [[cut.roll, 1.09], [near - 0.07, 1.08], [near + 0.09, 0.88], [cut.beside, 0.86]] },
    // Beside it, on the change: nothing for a tenth of a second, and a crack.
    beside: { from: cut.beside, points: [[cut.beside, 5250, 1, 0.8], [shift, 5950, 1, 1], [shift + 0.02, 5800, 0, 0.16], [shift + 0.1, 4350, 0, 0.12], [shift + 0.125, 4250, 1, 1], [c, 4800, 1, 0.9]] },
    chased: { from: c, points: [[c, 4820, 1, 0.75], [cut.stop - 0.05, 5900, 1, 1], [cut.stop, 5940, 1, 1]] },
    // The two who come after it.
    tug: { from: c, bike: true, seed: 5, points: [[0, 7400, 1, 0.1], [0.2, 9800, 1, 1], [0.215, 9700, 0, 0.1], [0.27, 7600, 0, 0.1], [0.285, 7600, 1, 0.9], [0.62, 10400, 1, 0.4], [0.72, 10800, 1, 0]], bend: [[0, 1.08], [0.22, 1.03], [0.4, 0.9], [0.72, 0.88]] },
    heron: { from: c + 0.44, bike: true, seed: 8, points: [[0, 11800, 1, 0], [0.16, 12200, 1, 0.8], [0.34, 12900, 1, 1], [0.44, 12800, 0.1, 0.5], [0.52, 9400, 0, 0.2]], bend: [[0, 1.1], [0.26, 1.08], [0.38, 0.9], [0.52, 0.88]] },
    // A long way under water; and at the drop, slowed to a growl.
    under: { from: cut.stop, points: [[cut.stop, 1700, 0.5, 1], [cut.drop - 0.05, 640, 0.2, 0.5], [cut.drop, 600, 0, 0]] },
    slowed: { from: cut.drop, points: [[cut.drop, 1700, 1, 1], [cut.title, 1150, 1, 0.9]] },
    // Sideways: on it, off it as the tail comes round, and on it again.
    slide: { from: a, points: [[a, 4300, 1, 0.2], [cut.slide, 4900, 1, 1], [cut.slide + 0.26, 5600, 1, 1], [cut.slide + 0.275, 5500, 0, 0.3], [cut.slide + 0.4, 4700, 0, 0.35], [cut.slide + 0.415, 4700, 1, 1], [z, 5800, 1, 0.8]] },
    tyres: { from: a, tyre: long + 0.3, hard: [[0, 0], [0.09, 1], [0.36, 0.72], [0.55, 1], [long + 0.02, 0.8], [long + 0.3, 0]] },
    away: { from: z, points: [[z, 5400, 1, 0.8], [z + 0.42, 6000, 1, 0.42], [z + 0.43, 5900, 0, 0.05], [z + 0.51, 4400, 0, 0.05], [z + 0.52, 4400, 1, 0.34], [cut.roof - 0.04, 4900, 1, 0.1], [cut.roof + 0.1, 4950, 1, 0]], bend: [[z, 0.93], [cut.roof, 0.86]] },
  };
}
/** `tape`: a real engine's recording ({ samples, rate }, engine-grains.js), which
 *  the S4 and the bikes are both made of; without it they are drawn here. */
export function samplesOf(sr, { points, bend = null, bike = false, seed, tyre, hard, from }, tape = null) {
  if (tyre) return tyreSamples(sr, tyre, hard);
  // (A bike's four go off twice a turn where a V6's six go off three times;
  // and a bike is a smaller, higher thing.)
  if (tape) return grainSamples(sr, tape.samples, tape.rate, bike ? points.map(([t, rpm, ...rest]) => [t, rpm * 0.8, ...rest]) : points, { bend, seed: seed ?? Math.round(from * 97) + 3 });
  return engineSamples(sr, points, { bend, kind: bike ? FOUR : V6, seed: seed ?? Math.round(from * 97) + 3 });
}
