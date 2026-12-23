// src/braindance/engine-loops.js: the S4 of the drive, out of a real engine's
// recording (src/lib/engine-grains.js).
//
// The film knows beforehand what its engine will do; a player's does what the
// player's foot does. So it is held at eight speeds, let off and pulling, each
// two seconds that run into their own beginning, and what is heard is the
// nearest, turned to the exact speed. Made in a worker once a drive is on.
import { RECORDED, grainSamples } from "../lib/engine-grains.js";

export const HELD = [900, 1350, 1950, 2700, 3500, 4350, 5200, 6000];
export const LOOPS = HELD.length * 2;
const LONG = 2.2;
const LAP = 0.22;

/** `samples` as something that can go round: its end laid over its beginning,
 *  where the two are most alike. */
export function round(samples, sr, rpm) {
  const lap = Math.floor(LAP * sr);
  const cycle = Math.floor((120 / rpm) * sr);
  const base = Math.floor(LONG * sr);
  let [most, long] = [-Infinity, base];
  for (let n = base; n < base + cycle && n + lap < samples.length; n += 3) {
    let sum = 0;
    for (let i = 0; i < lap; i += 9) sum += samples[i] * samples[n + i];
    if (sum > most) [most, long] = [sum, n];
  }
  const out = samples.slice(0, long);
  for (let i = 0; i < lap; i++) {
    const w = i / lap;
    out[i] = samples[i] * Math.sqrt(w) + samples[long + i] * Math.sqrt(1 - w) * (most > 0 ? 1 - 0.18 * Math.sin(Math.PI * w) : 1);
  }
  return out;
}

/** One of them: every speed let off, then pulling. */
export function heldLoop(n, sr, tape) {
  const rpm = HELD[n >> 1];
  const points = [[0, rpm, n % 2, 1], [LONG + LAP + 0.2, rpm, n % 2, 1]];
  return round(grainSamples(sr, tape.samples, tape.rate, points, { seed: 40 + n }), sr, rpm);
}

/** How much of each held speed is heard at `rpm`: one, but close to half way
 *  to the next, where it is two, as loud together as either. (Any more of two
 *  at once and they beat: the same note twice, never quite in step.) */
export function mixAt(rpm) {
  const out = HELD.map(() => 0);
  if (rpm <= HELD[0]) out[0] = 1;
  else if (rpm >= HELD.at(-1)) out[HELD.length - 1] = 1;
  else {
    const i = HELD.findIndex((v) => v > rpm) - 1;
    const between = Math.log(rpm / HELD[i]) / Math.log(HELD[i + 1] / HELD[i]);
    const k = Math.min(1, Math.max(0, (between - 0.36) / 0.28));
    out[i] = Math.cos((k * Math.PI) / 2);
    out[i + 1] = Math.sin((k * Math.PI) / 2);
  }
  return out;
}

export function createEngineLoops(ac, tape) {
  const out = ac.createGain();
  // The weight under it, which a phone by a road did not hear.
  const low = ac.createBiquadFilter();
  low.type = "lowshelf";
  low.frequency.value = 120;
  low.gain.value = 5;
  // Only when it pulls: cruising, that is a hum.
  const hum = ac.createBiquadFilter();
  hum.type = "peaking";
  hum.frequency.value = 210;
  hum.Q.value = 0.9;
  hum.gain.value = -5;
  low.connect(hum).connect(out);
  const voices = [];
  let there = 0;
  const worker = new Worker(new URL("./engine-loops-worker.js", import.meta.url), { type: "module" });
  worker.onerror = () => worker.terminate();
  worker.onmessage = ({ data: { n, samples } }) => {
    const buffer = ac.createBuffer(1, samples.length, ac.sampleRate);
    buffer.copyToChannel(samples, 0);
    const source = ac.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const gain = ac.createGain();
    gain.gain.value = 0;
    source.connect(gain).connect(low);
    source.start(0, Math.random());
    voices[n] = { source, gain: gain.gain, rpm: HELD[n >> 1] };
    there++;
  };
  worker.postMessage({ rate: ac.sampleRate, tape });
  const cracks = RECORDED.cracks.map(([at, long]) => {
    const buffer = ac.createBuffer(1, Math.floor(long * tape.rate), tape.rate);
    buffer.copyToChannel(tape.samples.subarray(Math.floor(at * tape.rate), Math.floor(at * tape.rate) + buffer.length), 0);
    return buffer;
  });
  let which = 0;
  return {
    out,
    /** All of it is there to be heard. */
    ready: () => there === LOOPS,
    /** `rpm`, how hard it pulls (0 to 1) and how loud, from `t` on. */
    set(rpm, load, loud, t) {
      const mix = mixAt(rpm);
      const on = Math.min(1, Math.max(0, (load - 0.2) / 0.22));
      const pull = Math.sin((on * Math.PI) / 2) * (0.5 + 0.5 * Math.min(1, load * 1.3));
      const easy = Math.cos((on * Math.PI) / 2) * 0.55;
      hum.gain.setTargetAtTime(-5 * (1 - Math.max(0, load - 0.35) / 0.65), t, 0.12);
      voices.forEach((v, n) => {
        const a = mix[n >> 1] * (n % 2 ? pull : easy) * loud;
        v.gain.setTargetAtTime(a, t, 0.035);
        if (a > 0.001) v.source.playbackRate.setTargetAtTime(rpm / v.rpm, t, 0.03);
      });
    },
    /** What goes off in the pipe, `hard` from 0 to 1. */
    crack(hard, t, into = out) {
      const source = ac.createBufferSource();
      source.buffer = cracks[which++ % cracks.length];
      source.playbackRate.value = 0.86 + Math.random() * 0.3;
      const gain = ac.createGain();
      gain.gain.value = hard * 1.5;
      source.connect(gain).connect(into);
      source.start(t);
    },
    dispose() {
      worker.terminate();
      for (const v of voices) v?.source.stop();
      out.disconnect();
    },
  };
}
