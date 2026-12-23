// src/braindance/roam/smasher-cuts.js: how Adam Smasher's arrival is seen, and
// what it sounds like.
//
// The first time the player comes near Arasaka's court, slowly or on foot, the
// picture is taken from them for eight seconds (rooftop.js holds the camera):
//
//   tower  from the pavement, up the tower, and he comes down it
//   low    from the steps: down on a knee and a fist, and up
//   mask   his face, as the red comes on and turns to the lens
//   whole  from the pavement, low, all of him under the name
//
// Any key gives it back. (Seconds are his own: world/smasher.js, `since`.)
import { FALL, RISE, WAKES } from "../../world/smasher.js";

export const LEAD = 0.55; // seconds of the empty court first
export const ENDS = 8.1;
export const NEAR = { foot: 19, car: 24.5, led: 34 }; // metres from him that bring him down; led to him, from any lane of the avenue
export const SLOW = 9; // m/s: at more than this nobody's wheel is taken from them

export const ARRIVAL = [
  { name: "tower", from: -LEAD, at: [12.6, 1.5, -491.7], to: [26.6, 13.0, -490], go: [0.5, 0.05, 0], fov: 66, over: 2 },
  { name: "low", from: FALL - 0.03, at: [17.45, 1.45, -487.5], to: [22.5, 1.8, -490], go: [0.2, 0.25, -0.45], fov: 47, over: 3 },
  { name: "mask", from: WAKES - 0.12, at: [20.15, 3.05, -489.05], to: [22.35, 3.38, -490], go: [0.35, 0.04, -0.12], fov: 27, over: 2.4 },
  { name: "whole", from: WAKES + 1.95, at: [16.7, 1.2, -486.1], to: [22.6, 3.15, -490], go: [-0.5, -0.05, 0.3], fov: 52, over: 3 },
];

const cutAt = (t) => {
  let n = 0;
  while (n + 1 < ARRIVAL.length && ARRIVAL[n + 1].from <= t) n++;
  return ARRIVAL[n];
};
/** How far the ground throws the lens about, `t` seconds after he stepped
 *  off, metres. */
export const shakeAt = (t) => (t < FALL ? 0 : 0.14 * Math.exp(-(t - FALL) * 3.4));

/** What rooftop.js shows in place of its own set-ups. */
export const theArrival = { cuts: ARRIVAL, at: cutAt, least: 0, shake: shakeAt, ends: ENDS };

/** The sound of it, on the braindance's own bus: air tearing, the hit, stone
 *  coming down after; the servos as he gets up; and a low chord as he looks. */
export function createSlam(audio) {
  if (!audio) return { play() {}, dispose() {} };
  const ac = audio.context;
  // (Held under what the speakers have room for beside the radio.)
  const bus = ac.createDynamicsCompressor();
  bus.threshold.value = -20;
  bus.knee.value = 6;
  bus.ratio.value = 14;
  bus.attack.value = 0.002;
  bus.release.value = 0.3;
  const out = ac.createGain();
  out.gain.value = 0.62;
  bus.connect(out).connect(audio.over);
  const noise = ac.createBuffer(1, Math.round(ac.sampleRate * 1.5), ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const tone = (t, type, from, to, dur, gain, rise = 0.01) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.05);
  };
  const air = (t, type, from, to, dur, gain, rise = 0.01, q = 1) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    s.stop(t + dur + 0.05);
  };
  return {
    /** All of it, from `lead` seconds before he steps off. */
    play(lead = LEAD) {
      const t = ac.currentTime + lead;
      const hit = t + FALL;
      air(t, "bandpass", 700, 3600, FALL, 0.3, FALL * 0.95, 2.5);
      tone(hit, "sine", 128, 27, 3.4, 0.7);
      tone(hit, "triangle", 74, 34, 1.1, 0.4);
      air(hit, "lowpass", 5200, 120, 1.1, 0.6, 0.006);
      air(hit + 0.05, "lowpass", 240, 60, 3.2, 0.5, 0.05);
      for (let i = 0; i < 9; i++) air(hit + 0.22 + i * 0.11 + Math.random() * 0.09, "bandpass", 900 + Math.random() * 1700, 500, 0.09, 0.12 * (1 - i / 11), 0.004, 4);
      // Up: two motors, and each foot taking his weight.
      const up = t + RISE[0];
      tone(up, "sawtooth", 58, 104, RISE[1] - RISE[0] + 0.5, 0.16, 0.4);
      tone(up + 0.1, "square", 232, 418, RISE[1] - RISE[0] + 0.3, 0.035, 0.4);
      tone(t + RISE[1] - 0.05, "sine", 82, 38, 0.4, 0.4);
      // His eyes.
      const on = t + WAKES;
      tone(on, "sawtooth", 1900, 2350, 0.5, 0.022, 0.02);
      for (const [f, g] of [[41.2, 0.32], [43.65, 0.24], [61.7, 0.12], [123.5, 0.035]]) tone(on, "sawtooth", f, f * 0.985, 4.6, g * 0.4, 0.5);
    },
    dispose() {
      bus.disconnect();
      out.disconnect();
    },
  };
}
