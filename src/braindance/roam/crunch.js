// src/braindance/roam/crunch.js: what a hit sounds like in free roam, and a
// car going by.
//
// Made on the braindance's own bus (audio.js), so its mute, its volume and
// its layers have it as they have the engine. A hit is dull: a thump, a
// panel's few notes that do not agree with each other and are choked at
// once, and a burst of low noise. A scrape is the same noise through two
// narrow bands that never sit still, up and down with how fast it rubs. A car
// that whips past is a short breath of it, falling in pitch as it goes.
const NOTES = [118, 187, 263, 391, 548];

export function createCrunch(audio) {
  if (!audio) return { hit() {}, thump() {}, pass() {}, scrape() {}, dispose() {} };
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
  const bands = [[1250, 5, 0.9], [2900, 7, 0.55]].map(([frequency, q, gain]) => {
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

  const drop = (from, to, dur, gain, type = "sine") => {
    const t = ac.currentTime;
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
  const burst = (frequency, dur, gain) => {
    const t = ac.currentTime;
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.setValueAtTime(frequency, t);
    f.frequency.exponentialRampToValueAtTime(frequency * 0.25, t + dur);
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
      drop(92, 38, 0.2 + 0.14 * k, 0.1 + 0.22 * k);
      burst(900 + 1500 * k, 0.12 + 0.16 * k, 0.07 + 0.17 * k);
      NOTES.forEach((note, n) => drop(note * (0.95 + 0.1 * Math.random()), note * 0.93, 0.07 + (0.2 * k) / (1 + n * 0.5), (0.02 + 0.045 * k) / (1 + n * 0.3), "triangle"));
    },
    /** Two wheels back on the road. */
    thump(k) {
      drop(78, 42, 0.16, 0.08 + 0.12 * k);
      burst(420, 0.1, 0.05 + 0.06 * k);
    },
    /** A car going by: `k` 0..1 by how fast the two pass, `side` -1 (left)
     *  to 1 where it is heard, `size` how much of it. */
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
    },
    /** Rubbing along something, 0 (nothing) to 1, told every frame. */
    scrape(k) {
      if (k === was) return;
      was = k;
      const t = ac.currentTime;
      level.gain.setTargetAtTime(k > 0 ? 0.05 + 0.13 * k : 0, t, k > 0 ? 0.02 : 0.05);
      loop.playbackRate.setTargetAtTime(0.7 + 0.5 * k, t, 0.05);
    },
    dispose() {
      loop.stop();
      grate.stop();
      level.disconnect();
    },
  };
}
