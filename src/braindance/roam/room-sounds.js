// src/braindance/roam/room-sounds.js: what a room sounds of, once its door is
// shut on the street (rooms.js).
//
//   flat        the fridge, the washing machine, and the city through a wall
//   ncart       the carriage: its weight on the line, a joint in it every
//               pillar, the motor under the floor. Slowed, all of it sinks
//   lucy, moon  the song, and next to nothing; on the Moon one's own breath
//   class       one chord that breathes in and out as they are told to, and
//               what is left of it when the class goes down
//   wreck       fire, a ringing that goes, and what comes down out of the smoke
//   yard        a lamp that hums, wind in the wires; after it, one's own ears
//   end         water, sirens over it; and in his head, wind and nothing else
//   studio      a wall of light that hums, two drones; and with the power out,
//               water somewhere, and one screen
//   reel        film going through a gate, a heart, and the pitch of all of it
//               going down the further in one is
//   truck       what goes into it, along the walls and up; it knows one is near
//   badlands    wind and fire, guns while there are any; under it the pull, and
//               his own heart the worse he is
//   tower       the same, over a room, an alarm and the wind in a broken window
//   fall        air; and then his heart, because she is talking to him
//   totentanz   four bars of our own at 125 beats a minute, on the clock its
//               lights keep (world/inside/totentanz-places.js), instead of
//               the radio. M has it, like all music
//   afterlife   eight slow bars of our own out of the ring over the bar, people
//               talking under it, and a glass put down
//
// No recordings. The club's bars are rendered once, off the page's thread.
import { BEATS } from "../../world/inside/totentanz-places.js";

const BAR = 16; // beats in the loop
const BEAT = 60 / BEATS;
const LOOP = BAR * BEAT;
const JOINTS = 0.62; // a second: the pillars going by (inside/ncart.js)
// How much of the radio is left in each.
const RADIO = { flat: 0.45, ncart: 0.7, totentanz: 0, afterlife: 0, lucy: 0.75, moon: 1, class: 0.3, wreck: 0, yard: 0, end: 0, studio: 0, reel: 0, truck: 0, badlands: 0, tower: 0, fall: 0 };

function hiss(ac, seconds = 2) {
  const buffer = ac.createBuffer(1, Math.round(ac.sampleRate * seconds), ac.sampleRate);
  const d = buffer.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return buffer;
}
function through(ac, type, frequency, q = 0.7) {
  const f = ac.createBiquadFilter();
  f.type = type;
  f.frequency.value = frequency;
  f.Q.value = q;
  return f;
}
function drive(ac, amount) {
  const shaper = ac.createWaveShaper();
  shaper.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * amount) / Math.tanh(amount));
  shaper.oversample = "2x";
  return shaper;
}

/** A room to play in, off the page's thread: `seconds` of it, everything into
 *  one compressor, a hall of concrete `back` loud behind it. */
function studio(rate, seconds, back) {
  const ac = new OfflineAudioContext(2, Math.ceil(seconds * rate), rate);
  const noise = hiss(ac);
  const all = ac.createDynamicsCompressor();
  all.threshold.value = -14;
  all.ratio.value = 6;
  all.release.value = 0.12;
  all.connect(ac.destination);
  // What is sent to the hall comes back for a second.
  const hall = ac.createConvolver();
  const room = ac.createBuffer(2, rate, rate);
  for (const c of [0, 1]) {
    const d = room.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / rate) * 5.2);
  }
  hall.buffer = room;
  const behind = ac.createGain();
  behind.gain.value = back;
  hall.connect(through(ac, "lowpass", 3400)).connect(behind).connect(all);
  const played = (node, at, attack, dur, gain, to) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    node.connect(g);
    for (const t of to) g.connect(t);
  };
  return {
    ac,
    all,
    hall,
    note(type, from, to, at, dur, gain, out, { attack = 0.003, bend = dur } = {}) {
      const o = ac.createOscillator();
      o.type = type;
      o.frequency.setValueAtTime(from, at);
      o.frequency.exponentialRampToValueAtTime(to, at + bend);
      played(o, at, attack, dur, gain, out);
      o.start(at);
      o.stop(at + dur + 0.02);
    },
    air(type, f, q, at, dur, gain, out, attack = 0.001) {
      const s = ac.createBufferSource();
      s.buffer = noise;
      s.loop = true;
      const tone = through(ac, type, f, q);
      s.connect(tone);
      played(tone, at, attack, dur, gain, out);
      s.start(at, (at * 7.3) % 1.7);
      s.stop(at + dur + 0.02);
    },
  };
}

/** The club's four bars, twice over (the second time with the first's tail). */
async function club(rate) {
  const { ac, all, hall, note, air } = studio(rate, LOOP * 2, 0.16);
  const kick = drive(ac, 2.6);
  const kicks = ac.createGain();
  kicks.gain.value = 0.62;
  kick.connect(through(ac, "lowpass", 5200)).connect(kicks).connect(all);
  // The low end lets go for every kick.
  const low = ac.createGain();
  const lowTone = through(ac, "lowpass", 210, 3);
  const lowDrive = drive(ac, 4);
  lowTone.connect(lowDrive).connect(low).connect(all);
  const saw = drive(ac, 6);
  const sawTone = through(ac, "bandpass", 700, 5);
  const sawG = ac.createGain();
  sawG.gain.value = 0.2;
  saw.connect(sawTone).connect(sawG);
  sawG.connect(all);
  sawG.connect(hall);
  const E = 41.2;
  const RIFF = [0, null, 0, 1, null, 0, null, 3, 0, null, 0, 1, null, 6, null, 5];
  for (let beat = 0; beat < BAR * 2; beat++) {
    const at = beat * BEAT;
    const n = beat % BAR;
    // (The last beat of the four bars has none: the row of white tiles comes.)
    if (n !== BAR - 1) {
      note("sine", 172, 43, at, 0.34, 1, [kick], { bend: 0.09 });
      air("highpass", 3000, 0.7, at, 0.012, 0.5, [kick]);
    } else air("bandpass", 900, 0.6, at, BEAT, 0.34, [all, hall], BEAT * 0.9);
    low.gain.setValueAtTime(0.02, at);
    low.gain.linearRampToValueAtTime(0.4, at + BEAT * 0.55);
    for (const s of [1, 2, 3]) note("sawtooth", E * (n >= 12 ? 2 ** (1 / 12) : 1), E * (n >= 12 ? 2 ** (1 / 12) : 1), at + (s * BEAT) / 4, BEAT / 4.4, 0.7, [lowTone]);
    if (n % 2 === 1) {
      air("bandpass", 1500, 0.9, at, 0.17, 0.5, [all, hall]);
      air("bandpass", 2600, 1.2, at + 0.012, 0.09, 0.3, [all]);
    }
    air("highpass", 7600, 0.7, at + BEAT / 2, 0.11, 0.24, [all]);
    for (const s of [0, 1, 3]) air("highpass", 9800, 0.7, at + (s * BEAT) / 4, 0.03, 0.09, [all]);
    // A saw on sheet metal, which is the tune.
    for (let s = 0; s < 4; s++) {
      const step = RIFF[(n * 4 + s) % 16];
      if (step === null || (n < 4 && s === 3)) continue;
      const f = E * 4 * 2 ** (step / 12);
      note(s % 2 ? "square" : "sawtooth", f, f * 0.995, at + (s * BEAT) / 4, BEAT / 4.6, 0.5, [saw]);
    }
    sawTone.frequency.setValueAtTime(420 + 95 * n, at);
    sawTone.frequency.linearRampToValueAtTime(420 + 95 * (n + 1), at + BEAT * 0.98);
    if (n === 6 || n === 13) note("triangle", 1320, 1244, at + BEAT / 2, 0.5, 0.09, [all, hall]);
  }
  return ac.startRendering();
}


const SLOW = 60 / 86; // a beat in Afterlife
const NIGHT = SLOW * 32;
/** Afterlife's eight bars, twice over: a slow one, for people who are working. */
async function lounge(rate) {
  const { ac, all, hall, note, air } = studio(rate, NIGHT * 2, 0.3);
  const pad = through(ac, "lowpass", 520, 1.2);
  const padG = ac.createGain();
  padG.gain.value = 0.16;
  pad.connect(padG);
  padG.connect(all);
  padG.connect(hall);
  const low = through(ac, "lowpass", 260, 2);
  const lowG = ac.createGain();
  lowG.gain.value = 0.5;
  low.connect(lowG).connect(all);
  const bell = ac.createGain();
  bell.gain.value = 0.1;
  bell.connect(all);
  bell.connect(hall);
  const D = 36.71;
  const up = (n) => D * 2 ** (n / 12);
  // Four chords, two bars each: what is under them, and what is in them.
  const CHORDS = [[0, [24, 27, 31, 34]], [-4, [20, 24, 27, 31]], [3, [22, 27, 31, 34]], [-2, [22, 26, 29, 33]]];
  const RUN = [0, 2, 1, 3, 2, 1, 3, 2];
  for (let beat = 0; beat < 64; beat++) {
    const at = beat * SLOW;
    const [root, chord] = CHORDS[Math.floor((beat % 32) / 8)];
    if (beat % 8 === 0) for (const n of chord) for (const off of [0.996, 1.004]) note("sawtooth", up(n) * off, up(n) * off, at, SLOW * 8.4, 0.24, [pad], { attack: SLOW * 1.6 });
    // Under it: held, and let go before the third beat; then twice, short.
    if (beat % 4 === 0) note("sawtooth", up(root), up(root), at, SLOW * 1.7, 0.6, [low], { attack: 0.01 });
    if (beat % 4 === 2) for (const s of [0.5, 1.25]) note("sawtooth", up(root + (s > 1 ? 7 : 0)), up(root + (s > 1 ? 7 : 0)), at + s * SLOW, SLOW * 0.5, 0.5, [low], { attack: 0.01 });
    if (beat % 4 === 0 || beat % 8 === 6) note("sine", 128, 44, at + (beat % 8 === 6 ? SLOW / 2 : 0), 0.32, 0.6, [all], { bend: 0.08 });
    if (beat % 4 === 2) {
      air("bandpass", 1900, 0.8, at, 0.2, 0.3, [all, hall]);
      note("triangle", 330, 210, at, 0.09, 0.2, [all, hall]);
    }
    for (const s of [0, 0.5]) air("highpass", 8800, 0.7, at + s * SLOW, 0.035, s ? 0.1 : 0.05, [all]);
    if (beat % 16 > 3) for (const s of [0, 0.5]) {
      const f = up(chord[RUN[(beat * 2 + s * 2) % 8]] + 12);
      note("triangle", f, f, at + s * SLOW, 0.7, s ? 0.5 : 0.8, [bell], { attack: 0.006 });
    }
  }
  return ac.startRendering();
}

export function createRoomSounds(audio) {
  if (!audio) return { enter() {}, frame() {}, leave() {}, dispose() {} };
  const ac = audio.context;
  let noise = null;
  const tapes = new Map(); // what has been rendered: a room, its bars
  let now = null; // { id, out, stops, frame }

  const hum = (type, f, gain, out) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = ac.createGain();
    g.gain.value = gain;
    o.connect(g).connect(out);
    o.start();
    return o;
  };
  const wash = (type, f, q, gain, out) => {
    noise ??= hiss(ac, 3);
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const tone = through(ac, type, f, q);
    const g = ac.createGain();
    g.gain.value = gain;
    s.connect(tone).connect(g).connect(out);
    s.start(0, Math.random() * 2);
    return { stop: () => s.stop(), g: g.gain, s: s.playbackRate, f: tone.frequency };
  };

  /** Whatever goes in, with its top off. */
  const through_ = (out, f = 900) => {
    const tone = through(ac, "lowpass", f);
    tone.connect(out);
    return tone;
  };
  /** One note, falling: a drop, a beat of a heart. */
  const blip = (out, from, to, dur, gain) => {
    const t = ac.currentTime;
    const o = ac.createOscillator();
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur * 0.5);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  };

  /** A room's own music, from its tape: `loop` seconds of it, the second time
   *  round, `gain` loud. Handed the city's clock it keeps to it. */
  const tape = (id, make, loop, gain, music) => {
    let source = null;
    let buffer = null;
    let began = 0;
    if (!tapes.has(id)) tapes.set(id, make(ac.sampleRate).catch(() => null));
    tapes.get(id).then((b) => { buffer = b; });
    const loud = ac.createGain();
    loud.gain.value = gain;
    loud.connect(music);
    const stop = () => {
      source?.stop();
      source = null;
    };
    return { stop, keep(clock) {
      if (!buffer) return;
      // (On the beat the room is on; started over if they come apart.)
      const want = clock % loop;
      const is = (ac.currentTime - began) % loop;
      const off = Math.abs(((want - is + loop * 1.5) % loop) - loop / 2);
      if (source && off < 0.07) return;
      stop();
      source = ac.createBufferSource();
      source.buffer = buffer;
      source.loop = true;
      source.loopStart = loop;
      source.loopEnd = loop * 2;
      source.connect(loud);
      source.start(0, loop + want);
      began = ac.currentTime - want;
    } };
  };

  /** The Cyberskeleton, on: its pull, the guns there are, his heart; over `bed`,
   *  what is there without it. */
  const worn = (out, bed) => {
    const guns = wash("lowpass", 1700, 0.8, 0, out);
    const pull = ac.createGain();
    pull.gain.value = 0;
    pull.connect(out);
    const lift = [hum("sine", 44, 0.7, pull), hum("sawtooth", 66, 0.16, through_(pull, 420))];
    let t = 0;
    let beat = 0;
    return { stops: [...bed.stops, guns, ...lift], frame(dt, { slowed: charge = 0, wrong: gone = 0, many = 0 }) {
      if (dt <= 0) return;
      t += dt;
      const now_ = ac.currentTime;
      bed.frame(t, now_);
      pull.gain.setTargetAtTime(charge > 0 ? 0.12 + 0.5 * charge : 0, now_, charge > 0 ? 0.05 : 0.02);
      lift[0].frequency.setTargetAtTime(44 + 70 * charge, now_, 0.04);
      lift[1].frequency.setTargetAtTime(66 + 130 * charge, now_, 0.04);
      // (As many of them as are shooting: no two rounds together.)
      guns.g.setTargetAtTime(many > 0 && Math.sin(t * 61) + Math.sin(t * 47.3) > 1.1 - 0.22 * Math.min(many, 6) ? 0.16 + 0.07 * Math.min(many, 6) : 0, now_, 0.005);
      const was = beat;
      beat += dt * (1.2 + 1.3 * gone);
      if (gone > 0.15) for (const at of [0, 0.28]) if (Math.floor(was - at) !== Math.floor(beat - at)) blip(out, at ? 58 : 72, 34, 0.22, 0.6 * gone);
    } };
  };

  const ROOMS = {
    flat(out) {
      const [a, b] = [hum("sine", 100, 0.03, out), hum("triangle", 201, 0.008, out)];
      const city = wash("lowpass", 230, 0.5, 0.11, out);
      const drum = wash("bandpass", 480, 0.9, 0.02, out);
      let t = 0;
      return { stops: [a, b, city, drum], frame(dt) {
        t += dt;
        drum.g.setTargetAtTime(0.012 + 0.03 * Math.max(0, Math.sin(t * 4.1)) ** 3, ac.currentTime, 0.05);
      } };
    },
    ncart(out) {
      const weight = wash("lowpass", 120, 0.9, 0.5, out);
      const rail = wash("bandpass", 460, 0.6, 0.1, out);
      const wind = wash("bandpass", 1900, 0.5, 0.022, out);
      const motor = hum("sawtooth", 86, 0.012, out);
      let at = 0;
      let slow = 0;
      const joint = (after, k) => {
        const t = ac.currentTime + after;
        for (const [f, q, dur, gain] of [[96, 1.2, 0.2, 2.6], [540, 1.4, 0.07, 1.1]]) {
          const s = ac.createBufferSource();
          s.buffer = noise;
          s.playbackRate.value = k;
          const g = ac.createGain();
          g.gain.setValueAtTime(0.0001, t);
          g.gain.exponentialRampToValueAtTime(gain, t + 0.006);
          g.gain.exponentialRampToValueAtTime(0.0001, t + dur / k);
          s.connect(through(ac, "bandpass", f * k, q)).connect(g).connect(out);
          s.start(t, Math.random() * 2);
          s.stop(t + dur / k + 0.02);
        }
      };
      return { stops: [weight, rail, wind, motor], frame(dt, { slowed = 0 }) {
        const pace = 1 - 0.93 * slowed;
        at += dt * JOINTS * pace;
        if (at >= 1) {
          at %= 1;
          joint(0, 1 - 0.55 * slowed);
          joint(0.17 / (1 - 0.7 * slowed), 1 - 0.55 * slowed);
        }
        if (Math.abs(slowed - slow) < 0.01) return;
        slow = slowed;
        const t = ac.currentTime;
        for (const [w, f] of [[weight, 120], [rail, 460], [wind, 1900]]) {
          w.s.setTargetAtTime(1 - 0.6 * slow, t, 0.05);
          w.f.setTargetAtTime(f * (1 - 0.55 * slow), t, 0.05);
        }
        motor.frequency.setTargetAtTime(86 * (1 - 0.6 * slow), t, 0.05);
      } };
    },
    // (The song, mostly: it is hers. And the city a long way down.)
    lucy(out) {
      return { stops: [wash("lowpass", 190, 0.5, 0.09, out), hum("sine", 60, 0.02, out), hum("triangle", 121, 0.004, out)], frame() {} };
    },
    class(out) {
      const pad = ac.createGain();
      pad.gain.value = 0;
      pad.connect(out);
      const notes = [130.8, 196, 246.9, 293.7].map((f, i) => hum("sine", f, 0.05 - 0.008 * i, pad));
      const hall = wash("lowpass", 160, 0.5, 0.08, out);
      const torn = hum("sawtooth", 61, 0, out);
      const teeth = ac.createGain();
      teeth.gain.value = 0;
      teeth.connect(out);
      const buzz = hum("square", 733, 0.05, teeth);
      return { stops: [...notes, hall, torn, buzz], frame(dt, { clock, wrong = 0 }) {
        const t = ac.currentTime;
        pad.gain.setTargetAtTime((0.55 + 0.45 * Math.sin(clock * 0.9)) * (1 - 0.6 * wrong), t, 0.2);
        notes.forEach((o, i) => o.detune.setTargetAtTime(wrong * [-140, 90, -310, 260][i], t, 0.1));
        // (In and out by the same twelfths its picture comes apart in.)
        const on = wrong > 0.3 && Math.sin(Math.floor(clock * 14) * 7.7) > 0.1 ? wrong : 0;
        teeth.gain.setTargetAtTime(on, t, 0.004);
        buzz.frequency.setTargetAtTime(733 + 420 * Math.sin(Math.floor(clock * 14) * 3.1), t, 0.004);
      } };
    },
    wreck(out) {
      const roar = wash("lowpass", 340, 0.6, 0.3, out);
      const hot = wash("bandpass", 1500, 0.4, 0.04, out);
      const ring = ac.createGain();
      ring.gain.value = 0.05;
      ring.connect(out);
      const high = hum("sine", 3150, 1, ring);
      ring.gain.setTargetAtTime(0, ac.currentTime + 1.5, 2.6);
      const jets = wash("bandpass", 230, 0.7, 0, out);
      const turbine = ac.createGain();
      turbine.gain.value = 0;
      turbine.connect(out);
      const blades = hum("triangle", 820, 0.05, turbine);
      let next = 0;
      return { stops: [roar, hot, high, jets, blades], frame(dt, { wrong = 0 }) {
        const t = ac.currentTime;
        roar.g.setTargetAtTime(0.24 + 0.09 * Math.random(), t, 0.09);
        const near = Math.max(0, wrong - 0.25) / 0.75;
        jets.g.setTargetAtTime(0.75 * near, t, 0.3);
        jets.f.setTargetAtTime(150 + 190 * near, t, 0.4);
        turbine.gain.setTargetAtTime(0.5 * near, t, 0.4);
        blades.frequency.setTargetAtTime(620 + 260 * near, t, 0.6);
        if ((next -= dt) > 0) return;
        // A crack, a pop: a dozen a second and then none.
        next = 0.02 + Math.random() ** 2 * 0.28;
        const s = ac.createBufferSource();
        s.buffer = noise;
        const g = ac.createGain();
        g.gain.setValueAtTime(0.1 + 0.35 * Math.random() ** 3, t);
        g.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
        s.connect(through(ac, "bandpass", 900 + 2600 * Math.random(), 2.4)).connect(g).connect(out);
        s.start(t, Math.random() * 2);
        s.stop(t + 0.04);
      } };
    },
    yard(out) {
      const wind = wash("bandpass", 420, 0.8, 0.05, out);
      const far = wash("lowpass", 150, 0.6, 0.2, out);
      const lamp = [hum("sawtooth", 100, 0.012, out), hum("square", 200, 0.004, out)];
      const ears = ac.createGain();
      ears.gain.value = 0;
      ears.connect(out);
      const ring = [hum("sine", 2960, 0.09, ears), hum("sine", 3015, 0.06, ears)];
      let t = 0;
      return { stops: [wind, far, ...lamp, ...ring], frame(dt, { wrong = 0 }) {
        t += dt;
        const now_ = ac.currentTime;
        ears.gain.setTargetAtTime(wrong, now_, 0.05);
        wind.g.setTargetAtTime((0.04 + 0.05 * (0.5 + 0.5 * Math.sin(t * 0.43) * Math.sin(t * 0.17))) * (1 - 0.8 * wrong), now_, 0.3);
        far.g.setTargetAtTime(0.2 * (1 - 0.85 * wrong), now_, 0.1);
      } };
    },
    end(out) {
      const hall = wash("lowpass", 130, 0.6, 0.3, out);
      const wind = wash("bandpass", 520, 0.5, 0, out);
      const lamp = hum("sawtooth", 100, 0.014, out);
      const siren = ac.createGain();
      siren.gain.value = 0;
      siren.connect(through(ac, "lowpass", 620)).connect(out);
      const wail = hum("triangle", 620, 0.5, siren);
      const blades = wash("lowpass", 90, 1.2, 0, out);
      let t = 0;
      let next = 1;
      return { stops: [hall, wind, lamp, wail, blades], frame(dt, { wrong = 0, slowed: soon = 0 }) {
        t += dt;
        const now_ = ac.currentTime;
        // (The one place or the other, at once: it is only a cut.)
        hall.g.setTargetAtTime(wrong ? 0 : 0.3, now_, 0.02);
        wind.g.setTargetAtTime(wrong ? 0.13 + 0.06 * Math.sin(t * 0.9) : 0, now_, 0.02);
        siren.gain.setTargetAtTime(wrong ? 0 : 0.03 + 0.12 * soon, now_, 0.05);
        wail.frequency.setTargetAtTime(620 + 190 * Math.sin(t * 1.4), now_, 0.05);
        blades.g.setTargetAtTime(wrong ? 0 : (0.2 + 1.1 * soon) * (0.5 + 0.5 * Math.sin(t * 34)), now_, 0.01);
        if (wrong || (next -= dt) > 0) return;
        next = 0.5 + Math.random() * 1.6;
        const o = ac.createOscillator();
        o.frequency.setValueAtTime(1500 + 500 * Math.random(), now_);
        o.frequency.exponentialRampToValueAtTime(500, now_ + 0.05);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.05, now_);
        g.gain.exponentialRampToValueAtTime(0.0001, now_ + 0.12);
        o.connect(g).connect(out);
        o.start(now_);
        o.stop(now_ + 0.14);
      } };
    },
    studio(out) {
      const [wall, high, tube] = [hum("sawtooth", 100, 0.02, out), hum("square", 200, 0.006, out), hum("sine", 4180, 0.003, out)];
      const live = ac.createGain();
      live.connect(out);
      const fans = [hum("sawtooth", 184, 0.02, through_(live)), hum("sawtooth", 197, 0.017, through_(live))];
      const air = wash("bandpass", 900, 0.8, 0.05, live);
      const room = wash("lowpass", 150, 0.6, 0.16, out);
      const gun = wash("lowpass", 1500, 0.7, 0, out);
      let t = 0;
      let next = 1.4;
      return { stops: [wall, high, tube, ...fans, air, room, gun], frame(dt, { wrong = 0, slowed: fires = 0 }) {
        t += dt;
        const now_ = ac.currentTime;
        gun.g.setTargetAtTime(fires && (t * 11) % 1 < 0.4 ? 1.5 : 0, now_, 0.006);
        for (const [o, f] of [[wall, 100], [high, 200], [tube, 4180]]) o.frequency.setTargetAtTime(wrong ? 1 : f, now_, 0.3);
        live.gain.setTargetAtTime(wrong ? 0 : 0.7 + 0.3 * Math.sin(t * 1.1), now_, wrong ? 0.25 : 0.1);
        fans[0].frequency.setTargetAtTime(wrong ? 20 : 184 + 9 * Math.sin(t * 1.7), now_, 0.1);
        fans[1].frequency.setTargetAtTime(wrong ? 20 : 197 + 8 * Math.sin(t * 1.3 + 2), now_, 0.1);
        // (Then a drop, and a drop; and what is still recording.)
        if (!wrong || (next -= dt) > 0) return;
        next = 1.1 + Math.random() * 1.7;
        blip(out, Math.random() < 0.3 ? 1760 : 900 + 500 * Math.random(), Math.random() < 0.3 ? 1760 : 480, 0.09, 0.045);
      } };
    },
    reel(out) {
      const gate = wash("bandpass", 2300, 0.9, 0, out);
      const hall = wash("lowpass", 170, 0.8, 0.24, out);
      const drones = [[55, 0.05], [55.6, 0.05], [82.6, 0.028], [110.8, 0.018]].map(([f, g]) => [hum("sawtooth", f, g, through_(out, 420)), f]);
      const cry = wash("bandpass", 700, 5, 0, out);
      let t = 0;
      let beat = 0;
      return { stops: [gate, hall, cry, ...drones.map(([o]) => o)], frame(dt, { wrong: deep = 0 }) {
        if (dt <= 0) return;
        t += dt;
        const now_ = ac.currentTime;
        // Sixteen pictures a second through a gate; slower, and heavier.
        const u = (t * (16 - 7 * deep)) % 1;
        gate.g.setTargetAtTime(u < 0.3 ? 0.12 : 0.012, now_, 0.004);
        gate.f.setTargetAtTime(2300 - 1300 * deep, now_, 0.1);
        for (const [o, f] of drones) o.frequency.setTargetAtTime(f * (1 - 0.32 * deep) * (1 + 0.012 * deep * Math.sin(t * 5 + f)), now_, 0.2);
        // Somebody, a long way behind it, the wrong way round: it swells and is cut.
        const v = (t % 3.7) / 3.7;
        cry.g.setTargetAtTime(v < 0.72 ? 0.5 * deep * (v / 0.72) ** 3 : 0, now_, v < 0.72 ? 0.05 : 0.006);
        cry.f.setTargetAtTime(460 + 500 * v + 90 * Math.sin(t * 31), now_, 0.02);
        const was = beat;
        beat += dt * (1.1 + 1.5 * deep);
        for (const at of [0, 0.28]) if (Math.floor(was - at) !== Math.floor(beat - at)) blip(out, at ? 58 : 72, 34, 0.22, (at ? 0.34 : 0.5) * (0.5 + 0.7 * deep));
      } };
    },
    truck(out) {
      const low = [hum("sawtooth", 50, 0.05, through_(out, 240)), hum("sawtooth", 50.4, 0.04, through_(out, 240))];
      const high = hum("triangle", 1244, 0.004, out);
      const room = wash("lowpass", 160, 0.7, 0.2, out);
      const arc = wash("highpass", 2600, 0.7, 0, out);
      let t = 0;
      return { stops: [...low, high, room, arc], frame(dt, { slowed: near = 0 }) {
        t += dt;
        const now_ = ac.currentTime;
        for (const [i, o] of low.entries()) o.frequency.setTargetAtTime(50 + i * 0.4 + 14 * near, now_, 0.2);
        high.frequency.setTargetAtTime(1244 + 620 * near + 8 * Math.sin(t * 9), now_, 0.1);
        // (It spits: a few at a time, and then none.)
        arc.g.setTargetAtTime(Math.sin(t * 1.9) > 0.55 && (t * 23) % 1 < 0.35 ? 0.03 + 0.09 * near : 0, now_, 0.004);
      } };
    },
    badlands(out) {
      const wind = wash("bandpass", 380, 0.6, 0.12, out);
      const fire = wash("bandpass", 900, 0.7, 0.03, out);
      return worn(out, { stops: [wind, fire], frame(t, now_) {
        wind.g.setTargetAtTime(0.09 + 0.06 * Math.sin(t * 0.5) * Math.sin(t * 0.21), now_, 0.3);
        fire.g.setTargetAtTime(0.02 + 0.03 * Math.abs(Math.sin(t * 7.3) * Math.sin(t * 3.1)), now_, 0.05);
      } });
    },
    // (The window he left open is a long way up.)
    tower(out) {
      const wind = wash("bandpass", 640, 1.6, 0.08, out);
      const room = [hum("sine", 60, 0.05, out), hum("triangle", 121, 0.01, out)];
      const bell = ac.createGain();
      bell.gain.value = 0;
      bell.connect(through_(out, 1400));
      const alarm = hum("square", 466, 0.05, bell);
      return worn(out, { stops: [wind, ...room, alarm], frame(t, now_) {
        wind.g.setTargetAtTime(0.06 + 0.05 * Math.sin(t * 0.7) * Math.sin(t * 0.31), now_, 0.2);
        wind.f.setTargetAtTime(640 + 220 * Math.sin(t * 0.43), now_, 0.2);
        bell.gain.setTargetAtTime(t % 1.6 < 0.32 ? 0.5 : 0, now_, 0.01);
      } });
    },
    fall(out) {
      const [low, high] = [wash("lowpass", 420, 0.6, 0.5, out), wash("bandpass", 1500, 0.7, 0.12, out)];
      let t = 0;
      let beat = 0;
      return { stops: [low, high], frame(dt) {
        if (dt <= 0) return;
        t += dt;
        const now_ = ac.currentTime;
        // (Loud; and then, as she talks to him, a long way off.)
        const near = Math.min(1, Math.max(0, (t - 3) / 5));
        low.g.setTargetAtTime((0.5 + 0.12 * Math.sin(t * 5.1)) * (1 - 0.72 * near), now_, 0.1);
        high.g.setTargetAtTime((0.13 + 0.05 * Math.sin(t * 3.3)) * (1 - 0.85 * near), now_, 0.1);
        const was = beat;
        beat += dt * 1.15;
        if (near > 0.05) for (const at of [0, 0.28]) if (Math.floor(was - at) !== Math.floor(beat - at)) blip(out, at ? 58 : 72, 34, 0.24, 0.5 * near);
      } };
    },
    // Nothing: and so, one's own breath.
    moon(out) {
      const breath = wash("bandpass", 850, 0.7, 0, out);
      let t = 0;
      return { stops: [breath, hum("sine", 48, 0.03, out)], frame(dt) {
        t += dt;
        const u = (t % 4.6) / 4.6;
        breath.g.setTargetAtTime(u < 0.4 ? 0.02 * Math.sin((u / 0.4) * Math.PI) : u > 0.5 && u < 0.95 ? 0.013 * Math.sin(((u - 0.5) / 0.45) * Math.PI) : 0, ac.currentTime, 0.06);
        breath.f.setTargetAtTime(u < 0.45 ? 1150 : 700, ac.currentTime, 0.1);
      } };
    },
    totentanz(out, music) {
      const bars = tape("totentanz", club, LOOP, 0.72, music);
      return { stops: [wash("bandpass", 640, 0.6, 0.03, out), bars], frame(dt, { clock }) {
        if (dt > 0) bars.keep(clock);
      } };
    },
    afterlife(out, music) {
      const bars = tape("afterlife", lounge, NIGHT, 0.8, music);
      // Talk, in two rooms' worth of voices that swell and drop; a hum of tubes.
      const [men, women] = [wash("bandpass", 330, 1.6, 0.1, out), wash("bandpass", 760, 1.8, 0.05, out)];
      const [a, b] = [hum("sine", 120, 0.012, out), hum("triangle", 241, 0.003, out)];
      let t = 0;
      let next = 2;
      return { stops: [bars, men, women, a, b], frame(dt, { clock }) {
        if (dt <= 0) return;
        bars.keep(clock);
        t += dt;
        const now_ = ac.currentTime;
        const talk = (k, off) => 0.5 + 0.5 * Math.sin(t * k + off) * Math.sin(t * k * 2.7 + off * 2);
        men.g.setTargetAtTime(0.05 + 0.1 * talk(3.1, 0) * talk(0.7, 1), now_, 0.06);
        women.g.setTargetAtTime(0.02 + 0.06 * talk(3.9, 2) * talk(0.9, 4), now_, 0.06);
        if ((next -= dt) > 0) return;
        next = 2.5 + Math.random() * 5;
        const f = 2300 + Math.random() * 1400;
        for (const [k, dur, gain] of [[1, 0.22, 0.03], [2.76, 0.12, 0.018]]) {
          const o = ac.createOscillator();
          o.frequency.value = f * k;
          const g = ac.createGain();
          g.gain.setValueAtTime(gain, now_);
          g.gain.exponentialRampToValueAtTime(0.0001, now_ + dur);
          o.connect(g).connect(out);
          o.start(now_);
          o.stop(now_ + dur + 0.02);
        }
      } };
    },
  };

  const sounds = {
    enter(id) {
      this.leave();
      audio.setBehind(RADIO[id] ?? 1);
      if (!ROOMS[id]) return;
      const faders = [audio.city, audio.band].map((bus) => {
        const g = ac.createGain();
        g.gain.value = 0;
        g.gain.setTargetAtTime(1, ac.currentTime, 0.25);
        g.connect(bus);
        return g;
      });
      now = { faders, ...ROOMS[id](...faders) };
    },
    /** `slowed`: how far the implant has it; `clock`: the city's. */
    frame(dt, how) {
      now?.frame(dt, how);
    },
    leave() {
      audio.setBehind(1);
      if (!now) return;
      const { faders, stops } = now;
      now = null;
      for (const g of faders) g.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      setTimeout(() => {
        for (const s of stops) s.stop();
        for (const g of faders) g.disconnect();
      }, 500);
    },
    dispose() {
      this.leave();
    },
  };
  return sounds;
}
