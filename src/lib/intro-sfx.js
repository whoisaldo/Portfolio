// The train, shard, Sandevistan, descent and drift follow the song clock.
//
// No audio file. Every sound here is built from oscillators and noise buffers
// at call time, which means zero bytes on the wire, no licence to track, and
// nothing to decode.
//
// The track leads. Wind during the dive and a pitch bend on the close-up
// frame the car sounds. The starter, ignition, revs, tyre slip and Doppler
// shift are all scheduled in song seconds from src/lib/cues.js.
//
// Everything joins the ambient bus, so it follows the reader's volume and is
// heard by the analyser like anything else. Nothing here plays unless the
// cinematic asks, and cancelIntroSfx() silences all of it on a skip.
import { audioContext } from "./audio";
import { ambientBus } from "./ambient";
import { BEATS, PACE } from "./intro-stride";
import {
  ALIGN, CAR_GONE, CITY_IN, DAVID, DIVE, DROP, EYE_SLASH, EXTEND, GLANCE, IGNITION, KICK, LINK, LIVE_S4, LUCY,
  LUNGE, PLANT, PURSUIT, RAIL, REACH, RELAYS, SHARD, SMILE, SPRINT, TOSS, WIPE_START,
} from "./cues";

let live = [];

/** White noise, `duration` seconds long. */
function noiseBuffer(ac, duration) {
  const frames = Math.max(1, Math.floor(ac.sampleRate * duration));
  const buffer = ac.createBuffer(1, frames, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < frames; i++) data[i] = Math.random() * 2 - 1;
  return buffer;
}

/** Band-passed noise with a gain envelope. Returns the source. */
function noise(ac, out, { at, duration, freq, q = 1, gain, attack = 0.02, release = 0.15 }) {
  const src = ac.createBufferSource();
  src.buffer = noiseBuffer(ac, duration + release);

  const band = ac.createBiquadFilter();
  band.type = "bandpass";
  band.frequency.value = freq;
  band.Q.value = q;

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.setValueAtTime(gain, at + duration);
  g.gain.exponentialRampToValueAtTime(0.0001, at + duration + release);

  src.connect(band).connect(g).connect(out);
  src.start(at);
  src.stop(at + duration + release + 0.05);
  live.push(src);
  return { src, band, g };
}

/** One oscillator with a lowpass and an envelope. Returns the nodes. */
function tone(ac, out, { at, duration, type = "sawtooth", from, to, gain, filter, attack = 0.012, release = 0.2, detune = 0 }) {
  const osc = ac.createOscillator();
  osc.type = type;
  osc.detune.value = detune;
  osc.frequency.setValueAtTime(from, at);
  if (to !== undefined) osc.frequency.exponentialRampToValueAtTime(to, at + duration);

  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, at);
  g.gain.exponentialRampToValueAtTime(gain, at + attack);
  g.gain.setValueAtTime(gain, at + duration);
  g.gain.exponentialRampToValueAtTime(0.0001, at + duration + release);

  let node = osc;
  if (filter) {
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.Q.value = filter.q ?? 0.8;
    f.frequency.setValueAtTime(filter.from, at);
    f.frequency.exponentialRampToValueAtTime(filter.to ?? filter.from, at + duration);
    node = osc.connect(f);
  }
  node.connect(g).connect(out);
  osc.start(at);
  osc.stop(at + duration + release + 0.05);
  live.push(osc);
  return { osc, g };
}

/** `at(cue)` maps the song's timeline to the current Web Audio clock. */
export function scheduleIntroSfx(at, condensed = false) {
  const ac = audioContext();
  const out = ambientBus();
  if (!ac || !out || ac.state !== "running") return;
  cancelIntroSfx();

  const now = ac.currentTime + 0.02;
  const future = (cue) => Math.max(now, at(cue));
  const skipped = (cue) => at(cue) < now - 0.05;

  // Skip events which happened before a late decode or a mid-film unmute.
  // Mapping both ends of a sweep keeps its pitch change on the cut even
  // in the illustrated edit, where several shots are much shorter.
  const sweep = (cue, end, from, to, gain, attack) => {
    if (skipped(cue)) return;
    const atTime = future(cue);
    const length = Math.max(0.04, at(end) - atTime);
    const wind = noise(ac, out, { at: atTime, duration: length, freq: from, gain, attack: length * attack, release: 0.12 });
    wind.band.frequency.exponentialRampToValueAtTime(to, atTime + length);
  };
  const hit = (cue, hz, gain) => {
    if (skipped(cue)) return;
    tone(ac, out, { at: future(cue), duration: 0.065, type: "sine", from: hz, to: 45, gain, attack: 0.004, release: 0.13 });
  };
  // One spatial pass. The train's two harmonics lean down together
  // while the wheel clacks over the expansion joints crowd closer.
  if (!skipped(RAIL)) {
    const start = future(RAIL);
    const pass = at(GLANCE) - start - 0.29;
    const pan = ac.createStereoPanner?.();
    if (pan) {
      pan.pan.setValueAtTime(-0.6, start);
      pan.pan.linearRampToValueAtTime(0.08, start + pass - 0.18);
      pan.pan.linearRampToValueAtTime(0.82, start + pass + 0.23);
      pan.connect(out);
    }
    for (const hz of [92.5, 138.59]) {
      const note = tone(ac, pan || out, {
        at: start, duration: pass, type: "triangle", from: hz, to: hz * 1.16,
        gain: 0.049, attack: pass * 0.79, release: 0.44,
      });
      note.osc.frequency.exponentialRampToValueAtTime(hz * 0.69, start + pass + 0.28);
    }
    for (const beat of [0.43, 0.91, 1.29, 1.61, 1.86, 2.06]) {
      const time = start + beat;
      const gain = 0.024 + beat * 0.029;
      noise(ac, pan || out, { at: time, duration: 0.028, freq: 610, q: 2, gain, attack: 0.002, release: 0.11 });
      noise(ac, pan || out, { at: time + 0.059, duration: 0.012, freq: 1380, gain: gain * 0.52, attack: 0.002, release: 0.067 });
    }
  }
  sweep(RAIL + 0.12, GLANCE - 0.52, 158, 1290, 0.10, 0.88);
  sweep(GLANCE - 0.54, GLANCE, 3400, 140, 0.13, 0.22);

  // The station chime returns when the shard opens and the hands touch.
  // The notes sit on F sharp, A sharp and C sharp in the opening synths.
  const bell = (cue, frequency, gain, length) => {
    if (skipped(cue)) return;
    const start = future(cue);
    for (const ratio of [1, 2.01]) {
      tone(ac, out, {
        at: start, duration: 0.047, type: "sine", from: frequency * ratio,
        gain: gain / ratio ** 3, attack: 0.008, release: length / ratio,
      });
    }
  };
  bell(GLANCE + 0.26, 740, 0.025, 0.56);
  bell(GLANCE + 0.5, 554.37, 0.018, 0.63);
  for (const time of [GLANCE + (SMILE - GLANCE)*0.515, SMILE + (TOSS - SMILE)*0.515]) {
    hit(time, 153, 0.087);
    sweep(time - 0.102, time + 0.14, 4400, 420, 0.084, 0.38);
  }
  hit(TOSS + 0.26, 510, 0.062);
  bell(TOSS + 0.31, 1108.73, 0.034, 0.44);
  sweep(TOSS + 0.31, SHARD, 1240, 4210, 0.056, 0.23);
  sweep(SHARD, DIVE, 230, 2950, 0.087, 0.92);
  bell(SHARD, 1479.98, 0.014, 0.43);
  hit(DIVE, 122, 0.16);
  sweep(DIVE, PURSUIT, 2300, 214, 0.081, 0.15);
  sweep(PURSUIT - 0.48, PURSUIT, 419, 4970, 0.078, 0.92);
  hit(PURSUIT, 98, 0.21);
  sweep(PURSUIT, PURSUIT + 0.44, 5810, 220, 0.089, 0.11);
  sweep(REACH - 0.17, REACH + 0.04, 218, 2730, 0.05, 0.78);
  sweep(REACH + 0.16, REACH + 0.46, 3670, 690, 0.059, 0.23);
  hit(REACH + 0.61, 103, 0.093);
  // Leave the break after the contact nearly empty.
  bell(LINK + 0.19, 739.99, 0.018, 1.21);
  bell(LINK + 0.27, 932.33, 0.01, 1.07);
  bell(LINK + 0.32, 1108.73, 0.009, 0.83);
  sweep(ALIGN - 0.15, LUCY, 4140, 420, 0.029, 0.49);
  if (!skipped(LUCY + 0.28)) {
    const t = future(LUCY + 0.28);
    tone(ac, out, { at: t, duration: 0.032, type: "sine", from: 1568, to: 1672, gain: 0.022, release: 0.4 });
    sweep(LUCY + 0.18, LUCY + 0.55, 4800, 880, 0.045, 0.32);
  }
  hit(PLANT + 0.08, 145, 0.14);
  sweep(PLANT + 0.08, PLANT + 0.34, 930, 4600, 0.09, 0.12);
  RELAYS.forEach((cue, i) => {
    if (skipped(cue)) return;
    const t = future(cue);
    const hz = 740 * 2 ** (i / 4);
    noise(ac, out, { at: t, duration: 0.014, freq: 3410, q: 2, gain: 0.11, attack: 0.002, release: 0.042 });
    tone(ac, out, { at: t, duration: 0.026, type: "triangle", from: hz, to: hz * 0.49, gain: 0.054, attack: 0.002, release: 0.049 });
    tone(ac, out, { at: t + 0.009, duration: 0.018, type: "sine", from: 157, to: 88, gain: 0.078, attack: 0.002, release: 0.048 });
  });
  sweep(RELAYS[1], SPRINT, 300, 5100, 0.08, 0.9);
  if (!skipped(RELAYS[3])) {
    const t = future(RELAYS[3]);
    const length = Math.max(0.04, at(SPRINT) - t);
    tone(ac, out, { at: t, duration: length, type: "sine", from: 270, to: 1640, gain: 0.039, attack: length * 0.7, release: 0.08 });
  }
  hit(SPRINT, 126, 0.24);
  sweep(SPRINT, SPRINT + 0.41, 4600, 180, 0.12, 0.08);
  // Each shoe touches down once per half cycle. Let the wet tread
  // squeak just behind the impact, quieter on the far foot.
  for (let i = 0; i * BEATS < (EXTEND - SPRINT) * PACE; i++) {
    const cue = SPRINT + i * BEATS / PACE;
    if (skipped(cue)) continue;
    const t = future(cue);
    const gain = i % 2 ? 0.035 : 0.054;
    noise(ac, out, { at: t, duration: 0.032, freq: 410, q: 0.7, gain: gain * 2, attack: 0.004, release: 0.089 });
    const spray = noise(ac, out, { at: t + 0.016, duration: 0.029, freq: 5850, gain, attack: 0.006, release: 0.128 });
    spray.band.frequency.exponentialRampToValueAtTime(i % 2 ? 1080 : 1640, t + 0.14);
  }
  // Camera passes the two near supports as the runner goes by.
  for (const offset of [0.71, 1.97]) sweep(SPRINT + offset, SPRINT + offset + 0.19, 1700, 180, 0.12, 0.38);
  hit(EXTEND, 94, 0.15);
  sweep(EXTEND - 0.14, EXTEND + 0.25, 480, 2800, 0.07, 0.4);
  sweep(LUNGE - 0.12, LUNGE + 0.23, 4200, 640, 0.085, 0.26);

  if (condensed) {
    // No engine or starter in the shorter comic. Accentuate the S4 cel.
    hit(DROP, 119, 0.2);
    sweep(DROP, DROP + 0.51, 3200, 340, 0.08, 0.18);
    return;
  }

  // The rush of air on the descent and a short pitch drop into the
  // Sandevistan cut. Both resolve before the car takes over the mix.
  // A short tearing transient, then a small descending overtone that
  // rides ahead of the wind. The S4 catches it at the end of the dive.
  sweep(EYE_SLASH, CITY_IN + 0.062, 7200, 880, 0.066, 0.14);
  if (!skipped(EYE_SLASH)) {
    tone(ac, out, { at: future(EYE_SLASH), duration: 0.36, type: "sine", from: 2350, to: 415, gain: 0.018, attack: 0.008, release: 0.08 });
  }
  if (!skipped(CITY_IN)) {
    const t = future(CITY_IN);
    const wind = noise(ac, out, { at: t, duration: 1.08, freq: 270, gain: 0.055, attack: 0.76, release: 0.36 });
    wind.band.frequency.exponentialRampToValueAtTime(1600, t + 1.1);
  }
  if (!skipped(DAVID)) {
    const t = future(DAVID);
    tone(ac, out, { at: t, duration: 0.44, type: "sine", from: 460, to: 55, gain: 0.06 });
    const rush = noise(ac, out, { at: t, duration: 0.66, freq: 6400, gain: 0.06, attack: 0.56 });
    rush.band.frequency.exponentialRampToValueAtTime(540, t + 0.7);
  }

  // --- ignition -----------------------------------------------------------
  if (!skipped(IGNITION)) {
    const t = future(IGNITION);
    // Starter motor: a low saw chopped by a fast square LFO on its gain, which
    // is what a crank actually sounds like: lumps, not a tone.
    const crank = tone(ac, out, { at: t, duration: 0.42, type: "sawtooth", from: 36, to: 44, gain: 0.07, filter: { from: 380, to: 520 }, release: 0.08 });
    const lfo = ac.createOscillator();
    lfo.type = "square";
    lfo.frequency.value = 11;
    const depth = ac.createGain();
    depth.gain.value = 0.035;
    lfo.connect(depth).connect(crank.g.gain);
    lfo.start(t);
    lfo.stop(t + 0.5);
    live.push(lfo);

    // The catch: pitch jumps and the filter opens as the engine takes.
    tone(ac, out, { at: t + 0.42, duration: 0.55, type: "sawtooth", from: 58, to: 92, gain: 0.085, filter: { from: 320, to: 1500 }, attack: 0.03, release: 0.25 });

    // Idle that climbs all the way to the drop. Two saws a few cents apart
    // plus a sub, which is the cheapest convincing engine there is.
    const runUp = DROP - (IGNITION + 0.9);
    tone(ac, out, { at: t + 0.9, duration: runUp, type: "sawtooth", from: 70, to: 165, gain: 0.05, filter: { from: 520, to: 1900 }, attack: 0.15, release: 0.3 });
    tone(ac, out, { at: t + 0.9, duration: runUp, type: "sawtooth", from: 70, to: 165, gain: 0.04, filter: { from: 520, to: 1900 }, attack: 0.15, release: 0.3, detune: 9 });
    tone(ac, out, { at: t + 0.9, duration: runUp, type: "sine", from: 35, to: 82, gain: 0.06, attack: 0.2, release: 0.3 });
  }

  // --- the drop: tyres and revs ------------------------------------------
  if (!skipped(DROP)) {
    const t = future(DROP);
    // Tyre screech: noise through a high, narrow bandpass whose centre wobbles,
    // because a locked screech is a whistle and a wobbling one is rubber.
    const s = noise(ac, out, { at: t, duration: 1.25, freq: 2400, q: 7, gain: 0.07, attack: 0.05, release: 0.35 });
    const wob = ac.createOscillator();
    wob.type = "sine";
    wob.frequency.value = 8.5;
    const wobDepth = ac.createGain();
    wobDepth.gain.value = 320;
    wob.connect(wobDepth).connect(s.band.frequency);
    wob.start(t);
    wob.stop(t + 1.7);
    live.push(wob);

    // Revs through the slide.
    tone(ac, out, { at: t, duration: 1.3, type: "sawtooth", from: 165, to: 400, gain: 0.08, filter: { from: 1300, to: 3000 }, attack: 0.03, release: 0.12 });
    tone(ac, out, { at: t, duration: 1.3, type: "sawtooth", from: 165, to: 400, gain: 0.06, filter: { from: 1300, to: 3000 }, attack: 0.03, release: 0.12, detune: -8 });
  }

  // A little wet gravel as the front tyre leaves the drawing.
  sweep(LIVE_S4, LIVE_S4 + 0.29, 4400, 720, 0.07, 0.08);

  // --- the first kick: a thump on the camera impulse -----------------------
  if (!skipped(KICK)) {
    const t = future(KICK);
    tone(ac, out, { at: t, duration: 0.32, type: "sine", from: 88, to: 40, gain: 0.3, attack: 0.008, release: 0.1 });
  }

  // --- launch: the car leaves, and its pitch leaves with it -----------------
  if (!skipped(WIPE_START)) {
    const t = future(WIPE_START);
    const run = CAR_GONE - WIPE_START;
    tone(ac, out, { at: t, duration: run * 0.62, type: "sawtooth", from: 260, to: 640, gain: 0.085, filter: { from: 2000, to: 4200 }, attack: 0.02, release: 0.05 });
    // Doppler: the pitch falls as it passes, and the level with it.
    tone(ac, out, { at: t + run * 0.62, duration: run * 0.38, type: "sawtooth", from: 640, to: 250, gain: 0.07, filter: { from: 4200, to: 900 }, attack: 0.01, release: 0.3 });
    // The whoosh of the air it moved.
    const w = noise(ac, out, { at: t + 0.15, duration: run * 0.7, freq: 900, q: 1.2, gain: 0.045, attack: 0.1, release: 0.4 });
    w.band.frequency.exponentialRampToValueAtTime(5200, t + 0.15 + run * 0.7);
  }
}

/** Silence everything scheduled, now. Used by skip. */
export function cancelIntroSfx() {
  if (!live.length) return;
  const ac = audioContext();
  const t = ac ? ac.currentTime : 0;
  for (const node of live) {
    try { node.stop(t); } catch { /* already stopped */ }
  }
  live = [];
}
