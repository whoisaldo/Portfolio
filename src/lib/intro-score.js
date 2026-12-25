// src/lib/intro-score.js: everything the intro sounds of but the song.
//
// No recordings: oscillators and noise, put together as the thing they stand
// for is. A thing hit has a click, a body and a ring; a thing that passes has
// air pushed ahead of it, a slam as it is level, and a tail that drops in
// pitch; and the S4 is made a firing at a time (intro-engine.js) from revs and a
// throttle given here. All of it goes
// through one room, so it is all in one place, and is panned to where it is
// on the screen.
//
// It is written for any audio context, so the same score plays in the page
// and is drawn to a file to be listened to (intro-sfx.js; and the harness).
import { noiseBuffer } from "../braindance/sounds.js";
import { CUT } from "./intro-cut.js";
import { samplesOf, vehicles } from "./intro-engine.js";

const TINY = 0.0001;

/** What everything here is drawn at; a context of another rate plays it so. */
export const RATE = 48000;

/** The room: a second and a half of noise dying away, darker as it goes. */
function room(seconds = 1.7) {
  const n = Math.floor(RATE * seconds);
  return [0, 1].map(() => {
    const d = new Float32Array(n);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n;
      const k = 0.75 - 0.68 * u;
      low += ((Math.random() * 2 - 1) - low) * k;
      d[i] = low * (1 - u) ** 3.2 * (i < 380 ? i / 380 : 1);
    }
    return d;
  });
}

let stock = null;
/** The noise it is all made of, once: a frame's work and a half, to be done
 *  before the film and not in its first (intro-sfx.js). */
export function noises() {
  if (stock) return stock;
  const pink = new Float32Array(RATE * 3);
  noiseBuffer({ sampleRate: RATE, createBuffer: () => ({ getChannelData: () => pink }) }, 3);
  return (stock = { pink: [pink], white: [Float32Array.from({ length: RATE * 2 }, () => Math.random() * 2 - 1)], room: room() });
}

/**
 * The score, to be played into `out`: its parts in order, each with the cue it
 * is wanted by, to be written when that is near (a thousand nodes at once
 * would be a frame of the film). `at(cue)` is when a second of the song falls
 * on the context's clock; `from` the earliest that may still be asked for;
 * `drawn` what the worker has drawn by then, by name (samples; without it they
 * are drawn here); `brief` the short cut without a live city, which has
 * nothing of the middle of it. `live` is all that was started.
 */
export function createScore(ac, out, at, { from = 0, cut = CUT, drawn: made = null, tape = null, brief = false } = {}) {
  const live = [];
  const inBuffer = (channels) => {
    const buffer = ac.createBuffer(channels.length, channels[0].length, RATE);
    channels.forEach((samples, i) => buffer.copyToChannel(samples, i));
    return buffer;
  };
  const stocked = noises();
  const pink = inBuffer(stocked.pink);
  const white = inBuffer(stocked.white);

  // (Nothing in it is ever let over the top.)
  const top = ac.createDynamicsCompressor();
  top.threshold.value = -5;
  top.knee.value = 3;
  top.ratio.value = 14;
  top.attack.value = 0.002;
  top.release.value = 0.12;
  top.connect(out);
  const dry = ac.createGain();
  dry.connect(top);
  const wet = ac.createGain();
  const hall = ac.createConvolver();
  hall.buffer = inBuffer(stocked.room);
  const wetOut = ac.createGain();
  wetOut.gain.value = 0.5;
  wet.connect(hall).connect(wetOut).connect(top);

  /** Somewhere to play into: `pan` a number, or [[cue, pan], ...], and how
   *  much of it the room gets. */
  const place = (pan = 0, send = 0.2) => {
    const input = ac.createGain();
    const p = ac.createStereoPanner();
    if (Array.isArray(pan)) pan.forEach(([cue, v], i) => p.pan[i ? "linearRampToValueAtTime" : "setValueAtTime"](v, Math.max(from, at(cue))));
    else p.pan.value = pan;
    const s = ac.createGain();
    s.gain.value = send;
    input.connect(p);
    p.connect(dry);
    p.connect(s).connect(wet);
    return input;
  };
  const middle = place(0, 0.22);
  // (Asked for before now: over with, unless it is something that goes on.)
  const soon = () => Math.max(from, ac.currentTime);
  const gone = (cue) => at(cue) < soon() - 0.04;
  const run = (node, start, stop) => {
    node.start(start);
    node.stop(stop);
    live.push(node);
  };
  /** A level along [[seconds after the start, value], ...]. */
  const shape = (param, start, points, curve = "exponential") => {
    points.forEach(([dt, v], i) => param[i ? `${curve}RampToValueAtTime` : "setValueAtTime"](Math.max(v, TINY), start + dt));
  };

  /** Noise through a band: `freq` along points, as the level is. */
  const air = (cue, { source = pink, type = "bandpass", freq, q = 0.8, level, to = middle, rate = 1 }) => {
    const long = level.at(-1)[0];
    if (gone(cue + long)) return null;
    const start = at(cue);
    const src = ac.createBufferSource();
    src.buffer = source;
    src.loop = true;
    src.playbackRate.value = rate;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    const g = ac.createGain();
    const late = Math.max(0, from - start);
    const points = (list) => (late ? [[late, list.findLast(([dt]) => dt <= late)?.[1] ?? list[0][1]], ...list.filter(([dt]) => dt > late)] : list);
    shape(f.frequency, start, points(freq));
    shape(g.gain, start, points(level));
    src.connect(f).connect(g).connect(to);
    src.start(start + late, Math.random() * 1.5);
    src.stop(start + long + 0.05);
    live.push(src);
    return g;
  };
  /** A note, or a drop. */
  const tone = (cue, { type = "sine", from: a, to: b = a, glide = 0.1, level, into = middle, detune = 0, filter = null }) => {
    const long = level.at(-1)[0];
    if (gone(cue)) return;
    const start = at(cue);
    const o = ac.createOscillator();
    o.type = type;
    o.detune.value = detune;
    o.frequency.setValueAtTime(a, start);
    if (b !== a) o.frequency.exponentialRampToValueAtTime(b, start + glide);
    const g = ac.createGain();
    shape(g.gain, start, level);
    let node = o;
    if (filter) {
      const f = ac.createBiquadFilter();
      f.type = "lowpass";
      f.Q.value = filter.q ?? 0.7;
      shape(f.frequency, start, filter.freq);
      node = o.connect(f);
    }
    node.connect(g).connect(into);
    run(o, start, start + long + 0.05);
  };

  // ---- what things are made of ----
  /** Something heavy landing: the click of it, its body, the floor. */
  const thud = (cue, gain, { body = 150, floor = 46, long = 0.32, into = middle, hard = 1 } = {}) => {
    air(cue, { source: white, type: "highpass", freq: [[0, 1800], [0.02, 1800]], level: [[0, 0.5 * gain * hard], [0.018, TINY]], to: into });
    tone(cue, { from: body, to: floor, glide: 0.075, level: [[0, TINY], [0.003, gain], [0.06, gain * 0.62], [long, TINY]], into });
    tone(cue, { type: "triangle", from: body * 2.2, to: floor * 2, glide: 0.05, level: [[0, gain * 0.35], [0.09, TINY]], into });
    air(cue, { freq: [[0, 420], [0.12, 150]], q: 0.6, level: [[0, gain * 0.9], [0.13, TINY]], to: into });
  };
  /** Struck metal: partials that are nobody's harmonics, each dying at its own rate. */
  const ring = (cue, hz, gain, long, into = middle, bright = 1) => {
    [[1, 1], [1.483, 0.62], [2.18, 0.5], [2.76, 0.4 * bright], [3.94, 0.32 * bright], [5.43, 0.24 * bright], [7.1, 0.15 * bright]].forEach(([k, a], i) => {
      tone(cue, { from: hz * k * (1 + (i % 2 ? 0.003 : -0.002)), level: [[0, TINY], [0.002, gain * a], [long / (1 + i * 0.42), TINY]], into });
    });
  };
  /** Something going by, level with the lens at `cue`: `lead` seconds coming,
   *  `tail` going; `size` from a coat (0.2) to a train (1). */
  const passes = (cue, { lead, tail, gain, size = 0.5, pan = [-0.8, 0.85], bright = 3400 }) => {
    const into = place([[cue - lead, pan[0]], [cue - lead * 0.25, pan[0] * 0.45], [cue + tail * 0.18, pan[1] * 0.7], [cue + tail, pan[1]]], 0.28);
    const start = cue - lead;
    air(start, { freq: [[0, 210], [lead * 0.8, 900], [lead, bright], [lead + tail * 0.22, 620], [lead + tail, 170]], q: 0.55, level: [[0, TINY], [lead * 0.72, gain * 0.16], [lead * 0.97, gain * 0.9], [lead + 0.03, gain], [lead + tail * 0.3, gain * 0.34], [lead + tail, TINY]], to: into });
    air(start, { source: white, type: "highpass", freq: [[0, 5200], [lead, 2600], [lead + tail, 6400]], level: [[0, TINY], [lead * 0.8, gain * 0.05], [lead, gain * 0.34], [lead + tail * 0.4, TINY]], to: into });
    if (size > 0.4) air(start, { type: "lowpass", freq: [[0, 70], [lead, 190 * size + 60], [lead + tail, 60]], q: 0.9, level: [[0, TINY], [lead * 0.6, gain * 0.5 * size], [lead, gain * 2.2 * size], [lead + tail, TINY]], to: into });
  };
  /** The other way about: quiet, and then all at once and gone. */
  const drawn = (cue, long, gain, top = 5200) => {
    air(cue - long, { source: white, freq: [[0, 380], [long * 0.7, 1500], [long, top]], q: 0.7, level: [[0, TINY], [long * 0.55, gain * 0.07], [long * 0.97, gain], [long, TINY]] });
    air(cue - long, { type: "lowpass", freq: [[0, 90], [long, 420]], level: [[0, TINY], [long * 0.96, gain * 0.9], [long, TINY]] });
  };

  const specs = vehicles(cut);
  /** One of the vehicles, by name, from when it starts. */
  const engine = (name, how, tries = 0) => {
    const spec = specs[name];
    const samples = made ? made[name] : samplesOf(RATE, spec, tape);
    if (!samples) {
      // (Not drawn yet, where the film starts with it: it comes in late.)
      if (tries < 12) setTimeout(() => engine(name, how, tries + 1), 80);
      return;
    }
    played(inBuffer([samples]), spec.from, { tilt: spec.tyre ? [] : [["highpass", 36], ["lowshelf", 170, 9], ["peaking", 2700, 1.5, 0.8]], ...how });
  };
  /** What was drawn into a buffer, from `cue`, through `tilt` ([[type, hz,
   *  gain]...]) and at `loud`. */
  const played = (buffer, cue, { pan = 0, send = 0.1, loud = 1, tilt = [] }) => {
    if (gone(cue + buffer.duration)) return;
    const start = at(cue);
    const late = Math.max(0, soon() - start);
    const src = ac.createBufferSource();
    src.buffer = buffer;
    let node = src;
    for (const [type, hz, gain = 0, q = 0.7] of tilt) {
      const f = ac.createBiquadFilter();
      f.type = type;
      f.frequency.value = hz;
      f.gain.value = gain;
      f.Q.value = q;
      node = node.connect(f);
    }
    const g = ac.createGain();
    g.gain.value = loud;
    node.connect(g).connect(place(pan, send));
    src.start(start + late, late);
    live.push(src);
  };
  const parts = [];

  // ---- 1. the train ----
  parts.push([cut.open, () => {
    // The click: one hard thing, by itself.
    thud(cut.open, 0.8, { body: 112, floor: 36, long: 0.26, hard: 2 });
    ring(cut.open, 233, 0.09, 0.3, middle, 1.5);
    air(cut.open, { source: white, freq: [[0, 3900], [0.014, 3300]], q: 0.8, level: [[0, 0.9], [0.016, TINY]] });
    // The name goes to pieces, bar by bar, as it comes at the lens.
    for (let i = 0; i < 9; i++) {
      const dt = 0.05 + i * 0.024;
      air(cut.open + dt, { source: white, freq: [[0, 700 + ((i * 2357) % 5600)], [0.026, 700 + ((i * 1433) % 5600)]], q: 5, level: [[0, 0.16 * (1 - i / 11)], [0.022, TINY]], to: place(((i * 0.37) % 1.4) - 0.9, 0.15) });
    }
    // The lens goes in: air past it, cut dead by the train's picture; and that
    // is torn across from the left.
    const into = cut.rail - cut.open;
    air(cut.open, { freq: [[0, 240], [into, 2100]], q: 0.7, level: [[0, TINY], [into * 0.4, 0.05], [into - 0.05, 0.16], [into - 0.03, TINY]] });
    const tear = place([[cut.rail - 0.38, -0.8], [cut.rail, 0.8]], 0.2);
    // (Paper gives a fibre at a time, faster and faster: not one long hiss.)
    for (let i = 0, t = 0; t < 0.21; i++, t += 0.007 + 0.013 * ((i * 0.618) % 1)) {
      const hard = (i * 0.755) % 1;
      air(cut.rail - 0.36 + t, { source: white, freq: [[0, 1100 + 2100 * hard + 9000 * t], [0.008, 900 + 1500 * hard]], q: 1.5, level: [[0, i ? 0.12 + 0.5 * hard ** 2 : 0.75], [0.006 + 0.006 * hard, TINY]], to: tear });
    }
    {
      const lead = cut.pass - cut.rail;
      const into = place([[cut.rail, -0.35], [cut.pass - 0.2, -0.15], [cut.pass + 0.1, 0.55], [cut.david, 0.9]], 0.25);
      // Its motors: two notes that climb, and lean down as it goes by.
      for (const [hz, a] of [[58, 0.12], [87.3, 0.1], [174, 0.06], [261, 0.03]]) {
        tone(cut.rail, { type: "sawtooth", from: hz * 0.86, to: hz * 1.12, glide: lead, level: [[0, TINY], [lead * 0.45, a * 0.8], [lead, a * 1.35], [lead + 0.36, TINY]], into, filter: { freq: [[0, 180], [lead, 1300], [lead + 0.3, 260]] } });
      }
      air(cut.rail, { type: "lowpass", freq: [[0, 80], [lead, 240], [lead + 0.4, 70]], level: [[0, TINY], [lead * 0.5, 0.16], [lead, 0.62], [lead + 0.45, TINY]], to: into });
      // The rails sing before it is there: steel, climbing, never quite steady.
      // (From before its picture: heard through the paper.)
      const early = 0.42;
      for (const [hz, a] of [[830, 0.04], [1244, 0.034], [1867, 0.02], [3110, 0.01]]) {
        const long = lead + early;
        tone(cut.rail - early, { type: "triangle", from: hz * 0.84, to: hz * 1.16, glide: long, level: [[0, TINY], ...Array.from({ length: 16 }, (_, i) => [((i + 1) / 17) * long, a * (0.25 + 0.75 * ((i + 1) / 17) ** 1.3) * (i % 2 ? 1 : 0.6)]), [long, a], [long + 0.12, TINY]], into });
      }
      // And the weight of it, in the ground.
      tone(cut.rail + lead * 0.35, { from: 34, to: 52, glide: lead * 0.65, level: [[0, TINY], [lead * 0.6, 0.3], [lead * 0.65 + 0.25, 0.42], [lead * 0.65 + 0.6, TINY]], into });
      // Its wheels over the joints, two and two, closer and closer.
      [0.18, 0.55, 0.86, 1.1, 1.29, 1.44, 1.56].forEach((dt, i) => {
        for (const [k, g] of [[0, 1], [0.052, 0.72]]) {
          const gain = (0.03 + i * 0.016) * g;
          thud(cut.rail + dt + k, gain, { body: 210, floor: 92, long: 0.08, into });
          ring(cut.rail + dt + k, 520 + i * 14, gain * 0.3, 0.12, into);
        }
      });
      // All the air it pushes, let go at once.
      passes(cut.pass, { lead: 0.9, tail: 0.5, gain: 0.34, size: 1, pan: [-0.7, 0.95], bright: 3000 });
      thud(cut.pass - 0.02, 0.44, { body: 118, floor: 38, long: 0.5, into });
      ring(cut.pass, 164, 0.05, 0.6, into);
      // The rest of it, car after car, by the lens and off.
      for (let i = 0; i < 6; i++) {
        for (const k of [0, 0.034]) {
          const s_ = cut.pass + 0.07 + i * 0.088 + k;
          thud(s_, 0.3 - i * 0.038, { body: 190, floor: 58, long: 0.085, into });
          ring(s_, 410 - i * 9, 0.05 - i * 0.006, 0.13, into, 1.6);
        }
      }
      air(cut.pass, { freq: [[0, 260], [0.6, 150]], q: 0.9, level: [[0, 0.5], [0.3, 0.3], [0.62, TINY]], to: into });
      // Its body, close by: the ground hums with it before and after.
      air(cut.pass - 0.75, { freq: [[0, 130], [0.75, 230], [1.5, 120]], q: 0.8, level: [[0, TINY], [0.55, 0.42], [0.75, 0.95], [1.05, 0.6], [1.5, TINY]], to: into });
    }
  }]);

  // ---- 2. two names ----
  parts.push([cut.david - 0.3, () => {
    // His: a slap of paint. Hers: a blade out, and a note left hanging.
    drawn(cut.david, 0.2, 0.12);
    thud(cut.david, 0.5, { body: 172, floor: 52, long: 0.3 });
    air(cut.david, { source: white, freq: [[0, 5200], [0.09, 1500], [0.24, 500]], q: 0.7, level: [[0, 0.2], [0.06, 0.11], [0.26, TINY]], to: place(-0.25, 0.4) });
    thud(cut.david + 0.96, 0.13, { body: 240, floor: 90, long: 0.12, into: place(0.4, 0.3) });
    drawn(cut.lucy, 0.26, 0.09, 7400);
    ring(cut.lucy, 987.8, 0.08, 1.1, place(0.3, 0.6), 1.3);
    air(cut.lucy, { source: white, type: "highpass", freq: [[0, 3000], [0.22, 9000]], level: [[0, TINY], [0.02, 0.13], [0.24, TINY]], to: place([[cut.lucy, -0.5], [cut.lucy + 0.22, 0.6]], 0.4) });
    thud(cut.lucy, 0.32, { body: 128, floor: 48, long: 0.36 });
    thud(cut.lucy + 0.96, 0.1, { body: 250, floor: 90, long: 0.12, into: place(-0.4, 0.3) });
  }]);

  // ---- 3. the chip ----
  parts.push([cut.toss, () => {
    // The nail, the ring of it going up, turning, each turn a glint.
    thud(cut.toss + 0.2, 0.16, { body: 900, floor: 400, long: 0.04, hard: 2.4 });
    ring(cut.toss + 0.2, 1864.7, 0.042, 0.9, place([[cut.toss, 0.1], [cut.shard, -0.05]], 0.6), 1.4);
    for (let i = 0; i < 9; i++) {
      // (Edge on, and flat to us, and edge on: slower as it tops out.)
      const s_ = cut.toss + 0.24 + i * 0.036 + i * i * 0.0012;
      air(s_, { source: white, freq: [[0, 5200], [0.02, 6900]], q: 5, level: [[0, TINY], [0.007, 0.11 - i * 0.006], [0.026, TINY]], to: place(0.15 - i * 0.03, 0.4) });
    }
    thud(cut.shard, 0.26, { body: 110, floor: 41, long: 0.5 });
    ring(cut.shard, 739.99, 0.08, 1.3, place(0, 0.8));
    drawn(cut.dive, 0.7, 0.24, 3600);
  }]);

  // ---- 4. falling ----
  parts.push([cut.dive, () => {
    // One roar of air from the red to the hands; each of them goes by in it.
    {
      const long = cut.reach - cut.dive;
      const p = cut.pursuit - cut.dive;
      const into = place([[cut.dive, -0.2], [cut.pursuit, 0.25], [cut.reach, 0]], 0.3);
      air(cut.dive, { freq: [[0, 900], [0.25, 420], [p, 620], [p + 0.12, 1100], [long * 0.95, 1900], [long, 300]], q: 0.45, level: [[0, 0.22], [0.2, 0.11], [p - 0.1, 0.15], [p + 0.1, 0.25], [long - 0.35, 0.3], [long - 0.02, 0.2], [long, TINY]], to: into });
      air(cut.dive, { type: "lowpass", freq: [[0, 200], [long, 130]], level: [[0, 0.3], [0.4, 0.17], [p, 0.26], [long - 0.1, 0.32], [long, TINY]], to: into });
      // Cloth, whipping.
      for (let i = 0; i < 22; i++) {
        const s = cut.dive + 0.3 + (i * (long - 0.5)) / 22 + (Math.random() - 0.5) * 0.06;
        air(s, { freq: [[0, 700 + Math.random() * 600], [0.06, 380]], q: 1.1, level: [[0, TINY], [0.012, 0.03 + 0.035 * Math.random()], [0.075, TINY]], to: into });
      }
    }
    thud(cut.dive, 0.36, { body: 92, floor: 36, long: 0.7 });
    passes(cut.dive + 0.95, { lead: 0.5, tail: 0.6, gain: 0.16, size: 0.3, pan: [0.7, -0.75] });
    thud(cut.pursuit, 0.4, { body: 140, floor: 40, long: 0.5 });
    passes(cut.pursuit + 0.72, { lead: 0.4, tail: 0.6, gain: 0.22, size: 0.4, pan: [-0.85, 0.8] });
  }]);

  // ---- 5. the hands, and almost nothing ----
  parts.push([cut.reach, () => {
    thud(cut.reach, 0.3, { body: 210, floor: 60, long: 0.18 });
    air(cut.reach, { source: white, freq: [[0, 3600], [0.11, 1200]], q: 0.8, level: [[0, 0.12], [0.12, TINY]], to: place(-0.3, 0.3) });
    thud(cut.reach + 0.48, 0.27, { body: 230, floor: 64, long: 0.16 });
    air(cut.reach + 0.48, { source: white, freq: [[0, 4200], [0.1, 1500]], q: 0.8, level: [[0, 0.1], [0.11, TINY]], to: place(0.3, 0.3) });
    ring(cut.link, 739.99, 0.045, 2.4, place(0, 1), 0.7);
    ring(cut.link + 0.1, 932.33, 0.027, 2.1, place(-0.3, 1), 0.6);
    ring(cut.link + 0.18, 1108.73, 0.023, 1.9, place(0.3, 1), 0.6);
    air(cut.link + 0.3, { freq: [[0, 500], [1.4, 800]], q: 0.4, level: [[0, TINY], [0.7, 0.014], [1.4, 0.02], [cut.align - cut.link, TINY]] });
  }]);

  // ---- 6. rain; the eye, the shoe, the spine ----
  parts.push([cut.align, () => {
    air(cut.align, { source: white, type: "highpass", freq: [[0, 2600], [4, 3400]], level: [[0, TINY], [0.5, 0.024], [cut.eye - cut.align, 0.034], [cut.plant - cut.align, 0.062], [cut.run - cut.align, 0.05], [cut.city - cut.align - 3, TINY]] });
    tone(cut.eye + 0.2, { from: 1479.98, to: 1510, glide: 0.4, level: [[0, TINY], [0.02, 0.026], [0.7, TINY]], into: place(0.2, 0.9) });
    // Rubber on a wet roof: a slap, the weight on it, and what it throws up.
    {
      const into = place(-0.1, 0.35);
      // The sole, flat: two hard faces of water meeting, a hand from the ear.
      thud(cut.plant, 0.8, { body: 138, floor: 41, long: 0.3, into, hard: 1.5 });
      for (const [hz, q, a, long] of [[880, 3.2, 0.95, 0.075], [1650, 3.5, 0.7, 0.05], [3300, 2.2, 0.5, 0.032], [420, 1.6, 0.8, 0.11]]) air(cut.plant + 0.002, { source: white, freq: [[0, hz], [long, hz * 0.72]], q, level: [[0, a], [long * 0.35, a * 0.5], [long, TINY]], to: into });
      // What it throws up, and that coming down: spatter, not drips.
      air(cut.plant + 0.03, { source: white, type: "highpass", freq: [[0, 3600], [0.3, 5400]], level: [[0, TINY], [0.03, 0.17], [0.13, 0.06], [0.34, TINY]], to: into });
      for (let i = 0; i < 18; i++) {
        const dt = 0.07 + (i / 18) ** 1.5 * 0.42;
        air(cut.plant + dt, { source: white, freq: [[0, 2600 + Math.random() * 3800], [0.012, 2200]], q: 2.4, level: [[0, 0.1 * (1 - i / 22)], [0.014, TINY]], to: place(Math.random() * 1.6 - 0.8, 0.3) });
      }
      // And the weight going onto it.
      air(cut.plant + 0.16, { source: white, freq: [[0, 700], [0.2, 1500]], q: 4, level: [[0, TINY], [0.1, 0.06], [0.24, TINY]], to: into });
    }
    // Six bones locking, each a step up, and the charge under them.
    cut.relays.forEach((cue, i) => {
      const into = place((i % 2 ? 1 : -1) * 0.18, 0.4);
      // A bolt drawn, and home, steel on steel; the last ones hardest.
      const k = 1.15 + i * 0.16;
      for (const [dt, a] of [[-0.032, 0.4], [0, 1]]) {
        thud(cue + dt, 0.34 * a * k, { body: 210 + i * 12, floor: 74, long: 0.075, into, hard: 2.6 });
        for (const [hz, q, g, long] of [[1130 + i * 60, 16, 0.9, 0.06], [2470 + i * 90, 20, 0.7, 0.045], [4300, 14, 0.5, 0.03]]) air(cue + dt, { source: white, freq: [[0, hz], [long, hz * 0.985]], q, level: [[0, g * a * k], [long, TINY]], to: into });
      }
      // Its motor, between this one and the next.
      if (i < 5) tone(cue + 0.03, { type: "sawtooth", from: 190 + i * 30, to: 330 + i * 40, glide: 0.11, level: [[0, TINY], [0.02, 0.04 * k], [0.12, TINY]], into, filter: { freq: [[0, 1500], [0.12, 2600]], q: 3 } });
    });
    {
      const start = cut.relays[0];
      const long = cut.run - start;
      tone(start, { type: "sawtooth", from: 55, to: 220, glide: long, level: [[0, TINY], [long * 0.6, 0.02], [long * 0.97, 0.09], [long, TINY]], filter: { freq: [[0, 180], [long, 3000]], q: 4 } });
      drawn(cut.run, 0.3, 0.3, 6200);
    }
  }]);

  // ---- 7. he goes ----
  parts.push([cut.run, () => {
    thud(cut.run, 0.6, { body: 108, floor: 34, long: 0.7 });
    passes(cut.run + 0.06, { lead: 0.12, tail: 0.8, gain: 0.3, size: 0.6, pan: [-0.9, 0.9], bright: 5200 });
    for (let i = 0; i < 6; i++) thud(cut.run + 0.08 + i * 0.12, 0.17, { body: 190, floor: 70, long: 0.07, into: place(-0.3 + i * 0.12, 0.2) });
    thud(cut.stretch, 0.3, { body: 200, floor: 58, long: 0.2 });
    air(cut.stretch, { source: white, freq: [[0, 700], [0.2, 5600]], q: 1.4, level: [[0, TINY], [0.14, 0.2], [0.24, TINY]], to: place([[cut.stretch, -0.7], [cut.lunge, 0.7]], 0.3) });
    thud(cut.lunge, 0.34, { body: 160, floor: 46, long: 0.24 });
  }]);

  // ---- 8. the crew, on the beat ----
  if (!brief) parts.push([cut.crew.maine, () => {
    // Each lands on a hit of their own, what they carry in it.
    const card = (cue, gain, pan) => {
      thud(cue, gain, { body: 150, floor: 45, long: 0.26 });
      air(cue, { source: white, freq: [[0, 6000], [0.07, 1800], [0.2, 600]], q: 0.7, level: [[0, 0.2], [0.05, 0.1], [0.2, TINY]], to: place(pan, 0.35) });
    };
    const { crew } = cut;
    card(crew.maine, 0.42, -0.3);
    thud(crew.maine + 0.02, 0.24, { body: 82, floor: 32, long: 0.4 }); // his weight
    card(crew.dorio, 0.36, 0.3);
    thud(crew.dorio + 0.12, 0.16, { body: 420, floor: 150, long: 0.05, hard: 2 }); // knuckles
    card(crew.rebecca, 0.36, -0.2);
    for (const dt of [0.14, 0.2]) { // her pistol's slide, back and home
      thud(crew.rebecca + dt, 0.15, { body: 1300, floor: 500, long: 0.03, hard: 3 });
      ring(crew.rebecca + dt, 1420, 0.02, 0.08);
    }
    card(crew.kiwi, 0.32, 0.25);
    for (let i = 0; i < 5; i++) tone(crew.kiwi + 0.1 + i * 0.045, { type: "square", from: [1318, 1760, 1108, 2217, 1480][i], level: [[0, TINY], [0.003, 0.018], [0.03, TINY]], into: place(i % 2 ? 0.5 : -0.5, 0.4) }); // her keys
    card(crew.pilar, 0.34, -0.3);
    ring(crew.pilar + 0.12, 622, 0.045, 0.3, place(-0.2, 0.4), 1.4); // gold hands
    ring(crew.pilar + 0.22, 698, 0.04, 0.3, place(0.3, 0.4), 1.4);
    card(crew.faraday, 0.36, 0.3);
    card(crew.smasher, 0.5, 0);
    thud(crew.smasher, 0.4, { body: 64, floor: 27, long: 0.5 });
    ring(crew.smasher, 116, 0.06, 0.5, middle, 1.5);
    card(crew.talia, 0.38, -0.3);
    card(crew.d, 0.4, 0.3);
    for (let i = 0; i < 6; i++) air(crew.d + 0.02 + i * 0.032, { source: white, freq: [[0, 900 + ((i * 1709) % 5200)], [0.028, 900 + ((i * 2713) % 5200)]], q: 6, level: [[0, 0.12], [0.028, 0.1], [0.03, TINY]], to: place(i % 2 ? 0.7 : -0.7, 0.2) }); // Capri, tearing in
  }]);

  // ---- 9. down into the city ----
  if (!brief) parts.push([cut.city - 0.4, () => {
    drawn(cut.city, 0.3, 0.2);
    {
      const long = cut.roll - cut.city;
      air(cut.city, { freq: [[0, 1300], [0.3, 500], [long * 0.8, 900], [long, 1500]], q: 0.45, level: [[0, 0.4], [0.25, 0.24], [long * 0.8, 0.34], [long, 0.08]] });
      // The flyer: four fans, beating against each other, over from the left.
      const into = place([[cut.city, -0.6], [cut.flyer + 0.35, 0], [cut.under, 0.85]], 0.3);
      for (const [hz, a] of [[73, 0.189], [76.5, 0.168], [146, 0.105], [151, 0.084], [297, 0.046]]) {
        tone(cut.city, { type: "sawtooth", from: hz * 1.08, to: hz * 0.88, glide: long, level: [[0, TINY], [cut.flyer - cut.city + 0.2, a], [cut.flyer - cut.city + 0.55, a * 0.9], [long * 0.85, TINY]], into, filter: { freq: [[0, 240], [cut.flyer - cut.city + 0.35, 1900], [long * 0.85, 300]] } });
      }
    }
    passes(cut.flyer + 0.36, { lead: 0.5, tail: 0.6, gain: 0.42, size: 0.8, pan: [-0.7, 0.85], bright: 2600 });
    // Under the train, overhead and gone.
    passes(cut.under + 0.18, { lead: 0.3, tail: 0.4, gain: 0.46, size: 1, pan: [0.3, -0.4], bright: 2000 });
    for (let i = 0; i < 6; i++) thud(cut.under + i * 0.075, 0.15, { body: 180, floor: 84, long: 0.06, into: place(0.3 - i * 0.1, 0.3) });
  }]);

  // ---- 10. the S4 ----
  if (!brief) parts.push([cut.roll - 0.4, () => {
    // At the lens and past it; beside it, on the change; and from behind, flat
    // out, with the two bikes on it. (Under the voice, but where it goes by.)
    {
      const near = cut.roll + 0.62;
      engine("near", { pan: [[cut.roll - 0.35, 0.3], [near - 0.12, 0.22], [near + 0.1, -0.85], [cut.beside, -0.95]], loud: 0.25 });
      passes(near, { lead: 0.3, tail: 0.42, gain: 0.44, size: 0.9, pan: [0.2, -0.95] });
      air(near - 0.3, { source: white, type: "highpass", freq: [[0, 3000], [0.3, 1900], [0.7, 4200]], level: [[0, TINY], [0.28, 0.13], [0.7, TINY]], to: place([[near - 0.3, 0.2], [near + 0.3, -0.9]], 0.1) }); // (its tyres, on the wet)
      // The change: nothing, for eight hundredths of a second, and a crack.
      const shift = cut.beside + 0.42;
      engine("beside", { pan: -0.15, loud: 0.14 });
      thud(shift + 0.112, 0.3, { body: 128, floor: 48, long: 0.12, into: place(-0.15, 0.1) });
      air(cut.beside, { source: white, freq: [[0, 1500], [0.96, 2100]], q: 0.5, level: [[0, 0.09], [0.8, 0.11], [0.97, TINY]], to: place(-0.3, 0.05) });
      engine("chased", { pan: 0.05, loud: 0.16 });
      // One bike comes up on the left, and the other cuts across behind.
      const c = cut.chased;
      engine("tug", { pan: [[c, -1], [c + 0.3, -0.85], [c + 0.72, 0.1]], loud: 0.13, tilt: [["highpass", 260], ["peaking", 1900, 4, 1]] });
      engine("heron", { pan: [[c + 0.44, 1], [c + 0.96, 0.7]], loud: 0.12, tilt: [["highpass", 420], ["peaking", 3100, 4, 1]] });
      passes(c + 0.24, { lead: 0.14, tail: 0.2, gain: 0.07, size: 0.3, pan: [-0.95, -0.5] });
      passes(c + 0.74, { lead: 0.14, tail: 0.16, gain: 0.06, size: 0.3, pan: [0.95, 0.5] });
    }
  }]);

  // ---- 11. the eye: it all stops ----
  parts.push([cut.stop - 0.25, () => {
    {
      // (Its tyres bite, a quarter of a second, and are gone with everything.)
      for (const [hz, a] of [[1150, 0.3], [1720, 0.24], [2350, 0.12]]) air(cut.stop - 0.25, { source: white, freq: [[0, hz * 1.08], [0.25, hz * 0.94]], q: 7, level: [[0, TINY], [0.04, a], [0.22, a * 1.3], [0.255, TINY]], to: place(0.05, 0.12) });
      thud(cut.stop, 0.42, { body: 70, floor: 30, long: 0.6 });
      ring(cut.stop, 2217.46, 0.035, 0.9, place(0, 1), 0.8);
      // The engine, a long way under water; and his heart.
      engine("under", { send: 0.6, loud: 0.16, tilt: [["lowpass", 190]] });
      for (const dt of [0.14, 0.3, 0.6]) thud(cut.stop + dt, dt === 0.3 ? 0.2 : 0.3, { body: 62, floor: 34, long: 0.16 });
      drawn(cut.drop, 0.2, 0.2, 7000);
    }
  }]);

  // ---- 12. the drop: the Sandevistan ----
  parts.push([cut.drop, () => {
    thud(cut.drop, 0.5, { body: 98, floor: 33, long: 0.7 });
    tone(cut.drop, { type: "sawtooth", from: 1760, to: 110, glide: 0.5, level: [[0, 0.07], [0.3, 0.05], [0.62, TINY]], filter: { freq: [[0, 5200], [0.6, 500]], q: 3 }, into: place([[cut.drop, 0.6], [cut.title, -0.5]], 0.6) });
    engine("slowed", { send: 0.5, loud: 0.2, tilt: [["lowpass", 1500]] });
    // Each car in the fan, a step down from the last.
    for (let i = 0; i < 6; i++) ring(cut.drop + 0.06 + i * 0.085, 1479.98 / 2 ** (i / 5), 0.026, 0.4, place(-0.7 + i * 0.28, 0.7));
    drawn(cut.title, 0.5, 0.42, 6800);
  }]);

  // ---- 13. the kick: the name of the place ----
  if (!brief) parts.push([cut.title, () => {
    // The song's own kick is on this frame. This is what it hits.
    thud(cut.title, 0.85, { body: 132, floor: 29, long: 1.3, hard: 1.6 });
    tone(cut.title, { from: 58, to: 31, glide: 0.8, level: [[0, TINY], [0.006, 0.5], [0.4, 0.3], [1.5, TINY]] });
    // F sharp, open: the song's own.
    for (const [hz, a, d] of [[92.5, 0.15, -7], [92.5, 0.15, 6], [138.59, 0.1, 4], [185, 0.09, -5], [233.08, 0.05, 6], [277.18, 0.045, -4], [369.99, 0.04, 5]]) {
      tone(cut.title, { type: "sawtooth", from: hz, level: [[0, TINY], [0.008, a], [0.35, a * 0.55], [1.5, TINY]], detune: d, filter: { freq: [[0, 5200], [0.25, 2300], [1.4, 260]], q: 1.2 }, into: place(d / 12, 0.5) });
    }
    air(cut.title, { source: white, type: "highpass", freq: [[0, 1500], [0.4, 4200], [1.9, 6500]], level: [[0, 0.42], [0.1, 0.2], [0.7, 0.06], [1.9, TINY]], to: place(0, 0.7) });
    ring(cut.title, 92.5, 0.11, 1.7, place(0, 0.6), 1.6);
  }]);

  // ---- 14. through it, sideways ----
  if (!brief) parts.push([cut.slide - 0.3, () => {
    {
        // On it, off it for a breath as the tail comes round, and on it again.
      const [a, z] = [cut.slide - 0.12, cut.screens];
      const swing = [[a, -0.55], [cut.slide + 0.45, 0.05], [z, 0.6]];
      engine("slide", { pan: swing, loud: 0.24 });
      engine("tyres", { pan: swing, send: 0.2, loud: 0.42 });
      // Gone up the avenue before the roof: one change, and round a corner.
      engine("away", { pan: [[z, 0.6], [cut.roof, 0.2]], send: 0.7, loud: 0.2, tilt: [["lowpass", 2100]] });
      // The screens turning over, one after another, away from the lens.
      for (let i = 0; i < 9; i++) {
        const s = cut.screens + i * 0.105;
        const into = place((i % 2 ? 1 : -1) * (0.85 - i * 0.07), 0.45);
        thud(s, 0.17 - i * 0.012, { body: 300 - i * 12, floor: 100, long: 0.07, into, hard: 1.8 });
        air(s, { source: white, freq: [[0, 2400 + i * 260], [0.06, 5200]], q: 3, level: [[0, 0.1 - i * 0.007], [0.065, TINY]], to: into });
      }
    }
  }]);

  // ---- 15. the roof ----
  parts.push([cut.roof, () => {
    // Wind that high up, her lighter, and one breath out.
    {
      const long = cut.end + 0.5 - cut.roof;
      air(cut.roof, { freq: [[0, 420], [0.9, 700], [long, 380]], q: 0.5, level: [[0, TINY], [0.3, 0.05], [long * 0.6, 0.04], [long, TINY]] });
      // The lid; the wheel, twice; it takes; the lid; and a long breath out.
      const near = place(0.18, 0.16);
      near.gain.value = 2.3;
      const click = (dt, g, hz) => {
        thud(cut.roof + dt, g, { body: hz * 0.6, floor: hz * 0.3, long: 0.03, hard: 3.4, into: near });
        for (const [k, q] of [[1, 24], [1.61, 26], [2.7, 18]]) air(cut.roof + dt, { source: white, freq: [[0, hz * k], [0.07, hz * k]], q, level: [[0, g * 2.6 / k], [0.075 / k, TINY]], to: near });
      };
      click(0.1, 0.19, 2300);
      for (const [dt, g] of [[0.3, 0.6], [0.46, 1]]) for (let i = 0; i < 7; i++) air(cut.roof + dt + i * 0.0085, { source: white, freq: [[0, 3900 + i * 260], [0.007, 5200]], q: 1.6, level: [[0, 0.3 * g], [0.007, TINY]], to: near });
      air(cut.roof + 0.53, { source: white, freq: [[0, 480], [0.06, 1300], [0.5, 640]], q: 0.6, level: [[0, TINY], [0.035, 0.3], [0.14, 0.12], [0.5, 0.05], [0.72, TINY]], to: near });
      click(1.02, 0.19, 1700);
      // (A throat and lips: three bands of it, closing as it runs out.)
      for (const [a, b, q, g] of [[620, 430, 5, 0.34], [1450, 1080, 6, 0.24], [2700, 2350, 5, 0.12]]) {
        air(cut.roof + 1.14, { freq: [[0, a], [0.3, (a + b) / 2], [0.9, b]], q, level: [[0, TINY], [0.07, g], [0.2, g * 0.6], [0.34, g * 0.75], [0.9, TINY]], to: near });
      }
      // Home: the same three notes as the hands, lower, and let ring.
      [[369.99, 0.034], [466.16, 0.02], [554.37, 0.018]].forEach(([hz, a], i) => ring(cut.words + 0.96 + i * 0.07, hz, a, 2.6, place((i - 1) * 0.35, 1), 0.7));
    }
  }]);

  return { parts, live };
}

/** All of it at once, for a context that is not the page's (the harness). */
export function writeScore(ac, out, at, options) {
  const { parts, live } = createScore(ac, out, at, options);
  for (const [, write] of parts) write();
  return live;
}
