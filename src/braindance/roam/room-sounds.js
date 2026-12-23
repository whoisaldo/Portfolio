// src/braindance/roam/room-sounds.js: what a room sounds of, once its door is
// shut on the street (rooms.js).
//
//   flat        the fridge, the washing machine, and the city through a wall
//   ncart       the carriage: its weight on the line, a joint in it every
//               pillar, the motor under the floor. Slowed, all of it sinks
//   totentanz   four bars of our own at 125 beats a minute, on the clock its
//               lights keep (world/inside/totentanz-places.js), instead of
//               the radio. M has it, like all music
//
// No recordings. The club's bars are rendered once, off the page's thread.
import { BEATS } from "../../world/inside/totentanz-places.js";

const BAR = 16; // beats in the loop
const BEAT = 60 / BEATS;
const LOOP = BAR * BEAT;
const JOINTS = 0.62; // a second: the pillars going by (inside/ncart.js)
// How much of the radio is left in each.
const RADIO = { flat: 0.45, ncart: 0.7, totentanz: 0 };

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

/** The club's four bars, twice over (the second time with the first's tail). */
async function club(rate) {
  const ac = new OfflineAudioContext(2, Math.ceil(LOOP * 2 * rate), rate);
  const noise = hiss(ac);
  const all = ac.createDynamicsCompressor();
  all.threshold.value = -14;
  all.ratio.value = 6;
  all.release.value = 0.12;
  all.connect(ac.destination);
  // A hall of concrete: what is sent to it comes back for a second.
  const hall = ac.createConvolver();
  const room = ac.createBuffer(2, rate, rate);
  for (const c of [0, 1]) {
    const d = room.getChannelData(c);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.exp((-i / rate) * 5.2);
  }
  hall.buffer = room;
  const back = ac.createGain();
  back.gain.value = 0.16;
  hall.connect(through(ac, "lowpass", 3400)).connect(back).connect(all);
  const played = (node, at, attack, dur, gain, to) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(gain, at + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
    node.connect(g);
    for (const t of to) g.connect(t);
  };
  const note = (type, from, to, at, dur, gain, out, { attack = 0.003, bend = dur } = {}) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, at);
    o.frequency.exponentialRampToValueAtTime(to, at + bend);
    played(o, at, attack, dur, gain, out);
    o.start(at);
    o.stop(at + dur + 0.02);
  };
  const air = (type, f, q, at, dur, gain, out, attack = 0.001) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const tone = through(ac, type, f, q);
    s.connect(tone);
    played(tone, at, attack, dur, gain, out);
    s.start(at, (at * 7.3) % 1.7);
    s.stop(at + dur + 0.02);
  };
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

export function createRoomSounds(audio) {
  if (!audio) return { enter() {}, frame() {}, leave() {}, dispose() {} };
  const ac = audio.context;
  let noise = null;
  let bars = null; // the club's, once asked for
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
    totentanz(out, music) {
      let source = null;
      let buffer = null;
      let began = 0;
      bars ??= club(ac.sampleRate).catch(() => null);
      bars.then((b) => { buffer = b; });
      const loud = ac.createGain();
      loud.gain.value = 0.72;
      loud.connect(music);
      const people = wash("bandpass", 640, 0.6, 0.03, out);
      const cut = () => {
        source?.stop();
        source = null;
      };
      return { stops: [people, { stop: cut }], frame(dt, { clock }) {
        if (!buffer || dt <= 0) return;
        // (On the beat the floor is on; started over if they come apart.)
        const want = clock % LOOP;
        const is = (ac.currentTime - began) % LOOP;
        const off = Math.abs(((want - is + LOOP * 1.5) % LOOP) - LOOP / 2);
        if (source && off < 0.07) return;
        cut();
        source = ac.createBufferSource();
        source.buffer = buffer;
        source.loop = true;
        source.loopStart = LOOP;
        source.loopEnd = LOOP * 2;
        source.connect(loud);
        source.start(0, LOOP + want);
        began = ac.currentTime - want;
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
