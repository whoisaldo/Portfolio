// src/braindance/roam/crunch.js: what a hit sounds like in free roam, and a
// car going by.
//
// Made on the braindance's own bus (audio.js), so its mute, its volume and
// its layers have it as they have the engine. A hit is a deep thump, sheet
// metal folding in three quick bites, a panel's notes that do not agree with
// each other ringing on after it, and from a hard one bits landing on the
// road. A scrape is noise through three narrow bands that never sit still,
// the lowest of them the body of it, up and down with how fast it rubs.
// A car that whips past is a short breath of the noise, falling in pitch as
// it goes. (harness: crunch.mjs renders each to a file and measures it.)
const NOTES = [173, 311, 487, 742, 1130, 1710, 2590];

export function createCrunch(audio) {
  if (!audio) return { hit() {}, thump() {}, pass() {}, horn() {}, scrape() {}, dispose() {} };
  const ac = audio.context;
  const out = audio.city;
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const loop = ac.createBufferSource();
  loop.buffer = noise;
  loop.loop = true;
  const level = ac.createGain();
  level.gain.value = 0;
  const bands = [[560, 3, 1.5], [1350, 4, 1], [2900, 7, 0.3]].map(([frequency, q, gain]) => {
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = frequency;
    f.Q.value = q;
    const g = ac.createGain();
    g.gain.value = gain;
    loop.connect(f).connect(g).connect(level);
    return f;
  });
  const grate = ac.createOscillator();
  grate.type = "sawtooth";
  grate.frequency.value = 23;
  const deep = ac.createGain();
  deep.gain.value = 260;
  grate.connect(deep);
  for (const f of bands) deep.connect(f.frequency);
  level.connect(out);
  loop.start();
  grate.start();
  let was = 0;

  const drop = (from, to, dur, gain, type = "sine", after = 0) => {
    const t = ac.currentTime + after;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const burst = (frequency, dur, gain, after = 0, type = "lowpass", q = 0.7) => {
    const t = ac.currentTime + after;
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(frequency, t);
    f.frequency.exponentialRampToValueAtTime(frequency * (type === "lowpass" ? 0.25 : 0.7), t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  };

  return {
    /** Metal into something, `k` 0..1 by how hard. */
    hit(k) {
      drop(96, 36, 0.3 + 0.25 * k, 0.12 + 0.26 * k);
      burst(700 + 900 * k, 0.16 + 0.2 * k, 0.12 + 0.2 * k);
      [0, 0.036, 0.085].forEach((after, n) => burst((1500 - n * 380) * (0.9 + 0.2 * Math.random()), 0.07 + 0.07 * k, (0.22 + 0.5 * k) / (1 + n * 0.35), after, "bandpass", 1.4));
      NOTES.forEach((note, n) => drop(note * (0.95 + 0.1 * Math.random()), note * 0.96, (0.22 + 0.55 * k) / (1 + n * 0.18), (0.022 + 0.06 * k) / (1 + n * 0.22), "triangle", 0.004 * n));
      if (k > 0.5) for (let n = 0; n < 6; n++) burst(2200 + 2600 * Math.random(), 0.03 + 0.03 * Math.random(), 0.16 * k * (1 - n * 0.12), 0.16 + n * 0.075 + 0.05 * Math.random(), "bandpass", 6);
    },
    /** Two wheels back on the road. */
    thump(k) {
      drop(84, 40, 0.24, 0.14 + 0.2 * k);
      burst(520, 0.14, 0.12 + 0.14 * k);
      drop(236, 218, 0.12, 0.02 + 0.03 * k, "triangle", 0.012);
    },
    /** A car going by: `k` 0..1 by how fast the two pass, `side` -1 (left)
     *  to 1 where it is heard, `size` how much of it: under 1 for one that is
     *  standing. */
    pass(k, side, size = 1) {
      const t = ac.currentTime;
      const dur = 0.34 - 0.12 * k;
      const s = ac.createBufferSource();
      s.buffer = noise;
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.Q.value = 1.6;
      f.frequency.setValueAtTime(520 + 700 * k, t);
      f.frequency.exponentialRampToValueAtTime(1050 + 1300 * k, t + dur * 0.3);
      f.frequency.exponentialRampToValueAtTime(260 + 240 * k, t + dur);
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime((0.22 + 0.3 * k) * size, t + dur * 0.3);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const pan = ac.createStereoPanner();
      pan.pan.value = 0.85 * side;
      s.connect(f).connect(g).connect(pan).connect(out);
      s.start(t, Math.random() * 0.5);
      s.stop(t + dur + 0.02);
      if (size < 1) return;
      // Its engine, if it is running: the note falls as it goes by.
      const o = ac.createOscillator();
      o.type = "sawtooth";
      const note = 120 + 70 * Math.random();
      o.frequency.setValueAtTime(note * (1.1 + 0.16 * k), t);
      o.frequency.setValueAtTime(note * (1.1 + 0.16 * k), t + dur * 0.2);
      o.frequency.exponentialRampToValueAtTime(note * (0.92 - 0.14 * k), t + dur * 0.75);
      const tone = ac.createBiquadFilter();
      tone.type = "lowpass";
      tone.frequency.setValueAtTime(1500, t);
      tone.frequency.exponentialRampToValueAtTime(300, t + dur * 1.8);
      const og = ac.createGain();
      og.gain.setValueAtTime(0.0001, t);
      og.gain.exponentialRampToValueAtTime(0.07 + 0.09 * k, t + dur * 0.35);
      og.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.8);
      o.connect(tone).connect(og).connect(pan);
      o.start(t);
      o.stop(t + dur * 1.8 + 0.02);
    },
    /** The horn of one that swerves out of the way: two notes that nearly
     *  agree, leant on, and falling as the S4 goes by. `side` as above,
     *  `near` 0..1. */
    horn(side, near) {
      const t = ac.currentTime;
      const dur = 0.3 + 0.3 * Math.random();
      const root = 330 + 110 * Math.random();
      const tone = ac.createBiquadFilter();
      tone.type = "bandpass";
      tone.frequency.value = 1150;
      tone.Q.value = 0.6;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.05 + 0.08 * near, t + 0.02);
      g.gain.setValueAtTime(0.05 + 0.08 * near, t + dur * 0.7);
      g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      const pan = ac.createStereoPanner();
      pan.pan.value = 0.7 * side;
      for (const note of [root, root * 1.26]) {
        const o = ac.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(note * 1.04, t);
        o.frequency.setValueAtTime(note * 1.04, t + dur * 0.4);
        o.frequency.exponentialRampToValueAtTime(note * 0.93, t + dur);
        o.connect(tone);
        o.start(t);
        o.stop(t + dur + 0.02);
      }
      tone.connect(g).connect(pan).connect(out);
    },
    /** Rubbing along something, 0 (nothing) to 1, told every frame. */
    scrape(k) {
      if (k === was) return;
      was = k;
      const t = ac.currentTime;
      level.gain.setTargetAtTime(k > 0 ? 0.16 + 0.42 * k : 0, t, k > 0 ? 0.02 : 0.05);
      loop.playbackRate.setTargetAtTime(0.7 + 0.5 * k, t, 0.05);
    },
    dispose() {
      loop.stop();
      grate.stop();
      level.disconnect();
    },
  };
}
