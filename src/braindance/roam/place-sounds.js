// src/braindance/roam/place-sounds.js: what the places with a name sound of,
// from the street: heard before they are seen, from the side they are on, and
// louder the nearer one is.
//
//   crew       the sign over Jacked and Coke, that needs a new tube
//   kabuki     a hundred people talking, something in a hot pan, a shop's two notes
//   court      Arasaka: next to nothing, very low, and a voice that is only notes
//   h4         a thousand fans, and one siren a long way up
//   academy    four notes, and four back
//   afterlife  the bar's own bass, through a wall
//   doc        a lamp that hums, and a drill
//   crossing   the crossing's own bird, there and back
//   turf       Maelstrom's: a fire in a barrel, and one bad chord
//   workshop   air going out of a tool
//
// No recordings. A place is made as one comes near it and put away behind.
import { STOPS } from "./people.js";

const at = (id) => STOPS.find((s) => s.id === id).at;
/** How far off each is heard (metres), and how loud it is on its own doorstep:
 *  each stands a little over the rain and the car, whatever it is made of
 *  (harness: alone.mjs measures them). */
export const PLACES = { crew: [46, 1.4], kabuki: [74, 3.2], court: [80, 0.34], h4: [120, 1.7], academy: [64, 1.7], afterlife: [52, 0.45], doc: [40, 2.4], crossing: [48, 3], turf: [52, 1.2], workshop: [42, 1.2] };

/** How loud a place is `d` metres off, and which side it is on: `ahead` is the
 *  way one looks. Nothing at its edge, all of it on its doorstep. */
export function heard([x, z], r, here, ahead) {
  const [dx, dz] = [x - here[0], z - here[1]];
  const d = Math.hypot(dx, dz);
  const k = Math.max(0, 1 - Math.max(0, d - 6) / (r - 6));
  // (Right in front or under one's feet it is on neither side.)
  const side = d < 0.01 ? 0 : (dz * ahead[0] - dx * ahead[1]) / d;
  return { loud: k * k, side: side * 0.8 * Math.min(1, d / 8) };
}

function voices(ac, out) {
  const running = [];
  let noise = null;
  const filter = (type, f, q, to = out) => {
    const b = ac.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(to);
    return b;
  };
  const level = (gain, to) => {
    const g = ac.createGain();
    g.gain.value = gain;
    g.connect(to);
    return g;
  };
  const hum = (type, f, gain, to = out) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.value = f;
    const g = level(gain, to);
    o.connect(g);
    o.start();
    running.push(o);
    return { f: o.frequency, g: g.gain };
  };
  const wash = (type, f, q, gain) => {
    if (!noise) {
      noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const g = level(gain, out);
    const tone = filter(type, f, q, g);
    s.connect(tone);
    s.start(0, Math.random() * 1.9);
    running.push(s);
    return { f: tone.frequency, g: g.gain };
  };
  /** One note of `dur` seconds, `after` seconds from now. */
  const note = (after, type, from, to, dur, gain, into = out) => {
    const t = ac.currentTime + after;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = level(0.0001, into);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g);
    o.start(t);
    o.stop(t + dur + 0.03);
    o.onended = () => g.disconnect();
  };
  return { running, filter, hum, wash, note, to: (param, v, k = 0.05) => param.setTargetAtTime(v, ac.currentTime, k) };
}

const swell = (t, k, off) => 0.5 + 0.5 * Math.sin(t * k + off) * Math.sin(t * k * 2.7 + off * 2);

/** Each of them: made, and then told how long it has gone on, once a frame. */
const MADE = {
  crew({ hum, wash, to }) {
    const tubes = [hum("sawtooth", 100, 0.05), hum("square", 200, 0.016)];
    const spit = wash("bandpass", 3400, 1.2, 0);
    let next = 1;
    let out = 0;
    return (t, dt) => {
      if ((next -= dt) < 0) [next, out] = [0.6 + Math.random() * 3.4, 0.09 + Math.random() * 0.16];
      out -= dt;
      tubes.forEach((v, i) => to(v.g, out > 0 ? 0 : [0.05, 0.016][i], 0.006));
      to(spit.g, out > 0 && Math.random() < 0.6 ? 0.22 : 0, 0.004);
    };
  },
  kabuki({ wash, note, to }) {
    const [low, high] = [wash("bandpass", 340, 1.6, 0.2), wash("bandpass", 820, 1.8, 0.1)];
    const pan = wash("highpass", 4200, 0.6, 0.03);
    let next = 1.5;
    return (t, dt) => {
      to(low.g, 0.12 + 0.24 * swell(t, 3.1, 0) * swell(t, 0.7, 1));
      to(high.g, 0.05 + 0.16 * swell(t, 3.9, 2) * swell(t, 0.9, 4));
      to(pan.g, 0.012 + 0.07 * Math.max(0, Math.sin(t * 0.8)) ** 4 * (0.6 + 0.4 * Math.random()), 0.03);
      if ((next -= dt) > 0) return;
      next = 5 + Math.random() * 6;
      note(0, "triangle", 1318, 1318, 0.5, 0.09);
      note(0.32, "triangle", 1047, 1047, 0.8, 0.09);
    };
  },
  court({ hum, note, filter, to }) {
    const drone = [hum("sine", 41, 0.34), hum("sine", 41.4, 0.34), hum("triangle", 123, 0.3)];
    const horn = filter("lowpass", 900, 0.8);
    let next = 3;
    return (t, dt) => {
      to(drone[2].g, 0.16 + 0.2 * swell(t, 0.5, 0), 0.2);
      if ((next -= dt) > 0) return;
      next = 11 + Math.random() * 5;
      [294, 220, 147].forEach((f, i) => note(i * 0.42, "sawtooth", f, f * 0.998, i === 2 ? 1.6 : 0.5, 0.5, horn));
    };
  },
  h4({ hum, wash, to }) {
    const fans = [wash("lowpass", 210, 0.7, 0.36), wash("bandpass", 620, 0.8, 0.07)];
    const blades = hum("triangle", 74, 0.05);
    const siren = hum("triangle", 700, 0);
    return (t) => {
      to(fans[1].g, 0.05 + 0.04 * Math.sin(t * 5.3), 0.03);
      to(blades.f, 74 + 1.5 * Math.sin(t * 0.6), 0.2);
      to(siren.g, 0.035 * Math.max(0, Math.sin(t * 0.21 + 0.6)) ** 2, 0.2);
      to(siren.f, 700 + 210 * Math.sin(t * 1.5), 0.05);
    };
  },
  academy({ wash, note }) {
    wash("lowpass", 300, 0.5, 0.05);
    let next = 0.8;
    return (t, dt) => {
      if ((next -= dt) > 0) return;
      next = 17 + Math.random() * 6;
      [659, 523, 587, 392, 392, 587, 659, 523].forEach((f, i) => { const s = i * 0.62 + (i > 3 ? 0.7 : 0); note(s, "sine", f, f, 1.5, 0.16); note(s, "sine", f * 2.76, f * 2.76, 0.4, 0.03); });
    };
  },
  afterlife({ filter, note, hum, to }) {
    const wall = filter("lowpass", 190, 1.1);
    const bass = hum("sawtooth", 43.7, 0, wall);
    let beat = -1;
    return (t) => {
      const b = Math.floor(t * 1.9);
      if (b === beat) return;
      beat = b;
      note(0, "sine", 118, 42, 0.3, 0.75, wall);
      const f = [43.7, 43.7, 52, 38.9][(b >> 2) % 4];
      bass.f.value = b % 2 ? f * 1.5 : f;
      to(bass.g, b % 4 === 3 ? 0.08 : 0.34, 0.02);
    };
  },
  doc({ hum, to }) {
    const lamp = hum("sawtooth", 120, 0.04);
    const drill = [hum("sawtooth", 900, 0), hum("square", 1807, 0)];
    let left = 0;
    let next = 2;
    return (t, dt) => {
      if ((next -= dt) < 0) [left, next] = [0.5 + Math.random() * 1.1, 4 + Math.random() * 5];
      left -= dt;
      to(lamp.g, Math.sin(t * 31) * Math.sin(t * 7.3) > 0.86 ? 0 : 0.04, 0.005);
      drill.forEach((v, i) => { to(v.g, left > 0 ? [0.055, 0.02][i] : 0, 0.05); to(v.f, (left > 0 ? 1450 + 160 * Math.sin(t * 9) : 500) * (i ? 2.01 : 1), left > 0 ? 0.12 : 0.3); });
    };
  },
  crossing({ note }) {
    let next = 0;
    let there = true;
    return (t, dt) => {
      if ((next -= dt) > 0) return;
      next = 1.25;
      there = !there;
      if (there) for (const s of [0, 0.17]) note(s, "sine", 2350, 1750, 0.13, 0.12);
      else { note(0, "sine", 1980, 1980, 0.12, 0.1); note(0.19, "sine", 1570, 1570, 0.24, 0.1); }
    };
  },
  turf({ wash, hum, filter, note, to }) {
    const fire = wash("lowpass", 420, 0.6, 0.2);
    const torn = filter("lowpass", 520, 3);
    const chord = [55, 58.3, 82.4].map((f) => hum("sawtooth", f, 0.05, torn));
    let next = 0;
    return (t, dt) => {
      to(fire.g, 0.14 + 0.1 * Math.random(), 0.08);
      const on = (t * 2.33) % 1 < 0.55 && (t * 0.29) % 1 < 0.8;
      for (const v of chord) to(v.g, on ? 0.1 : 0.012, 0.008);
      to(torn.frequency, 380 + 420 * swell(t, 0.9, 1), 0.1);
      if ((next -= dt) > 0) return;
      next = 0.05 + Math.random() ** 2 * 0.5;
      note(0, "square", 1500 + 1800 * Math.random(), 700, 0.016, 0.07);
    };
  },
  workshop({ hum, wash, to }) {
    hum("triangle", 58, 0.09);
    const [air, bite] = [wash("bandpass", 2600, 0.8, 0), hum("sawtooth", 96, 0)];
    let next = 1;
    let left = 0;
    return (t, dt) => {
      if ((next -= dt) < 0) [left, next] = [0.25 + Math.random() * 0.5, Math.random() < 0.6 ? 0.9 : 5];
      left -= dt;
      to(air.g, left > 0 ? 0.2 : 0, left > 0 ? 0.008 : 0.09);
      to(bite.g, left > 0 && (t * 23) % 1 < 0.6 ? 0.14 : 0, 0.004);
    };
  },
};

export function createPlaceSounds(audio) {
  if (!audio) return { frame() {}, dispose() {} };
  const ac = audio.context;
  const near = new Map(); // what is made: a place's id, and how to end it
  const end = (id) => {
    const { out, running } = near.get(id);
    near.delete(id);
    out.gain.setTargetAtTime(0, ac.currentTime, 0.08);
    setTimeout(() => {
      for (const s of running) s.stop();
      out.disconnect();
    }, 500);
  };
  return {
    /** Once a frame: where it is heard from (x, z), which way that looks, and
     *  whether it is heard at all (not from inside a room). */
    frame(dt, here, ahead, off = false) {
      for (const [id, [r, gain]] of Object.entries(PLACES)) {
        const { loud, side } = off ? { loud: 0, side: 0 } : heard(at(id), r, here, ahead);
        if (loud <= 0) {
          if (near.has(id)) end(id);
          continue;
        }
        if (!near.has(id)) {
          const out = ac.createGain();
          out.gain.value = 0;
          const pan = ac.createStereoPanner();
          pan.connect(out).connect(audio.city);
          const kit = voices(ac, pan);
          near.set(id, { out, pan, running: kit.running, plays: MADE[id](kit), t: 0 });
        }
        const it = near.get(id);
        it.t += dt;
        it.out.gain.setTargetAtTime(loud * gain, ac.currentTime, 0.08);
        it.pan.pan.setTargetAtTime(side, ac.currentTime, 0.05);
        if (dt > 0) it.plays(it.t, dt);
      }
    },
    dispose() {
      for (const id of [...near.keys()]) end(id);
    },
  };
}
