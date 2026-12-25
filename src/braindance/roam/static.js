// src/braindance/roam/static.js: what Capri's projection sounds like when it
// tears.
//
// Made on the braindance's own bus (audio.js), so its mute, its volume and
// the Sandevistan's murmur have it. Noise held in uneven steps, as a signal
// that drops out is, cut hard into one burst for each torn drawing
// (capri.js, TEARS): three climbing as they come, three falling as they go,
// each with a thin broken note in it. Between two poses it is one small tick
// of the same. (harness: static.mjs renders each and measures it.)
const TWOS = 1 / 12; // seconds a drawing is held

/** Which tear began this frame: "come", "go", "turn" or null. */
export function createTears() {
  let here = false;
  let torn = 0;
  return (mind) => {
    const began = mind.here !== here ? (mind.here ? "come" : "go") : mind.torn > torn + 0.01 ? "turn" : null;
    here = mind.here;
    torn = mind.torn;
    return began;
  };
}

export function createStatic(audio) {
  if (!audio) return { frame() {}, play() {}, dispose() {} };
  const ac = audio.context;
  const out = ac.createGain();
  out.connect(audio.city);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; ) {
    // Held from a few samples to a millisecond, and now and then nothing.
    const held = 2 + Math.floor(Math.random() ** 3 * ac.sampleRate * 0.001);
    const v = Math.random() < 0.18 ? 0 : Math.random() * 2 - 1;
    for (const end = Math.min(d.length, i + held); i < end; i++) d[i] = v;
  }
  /** One burst: `at` seconds from now, about `frequency`, cut off hard. */
  const tear = (at, dur, frequency, gain) => {
    const t = ac.currentTime + at;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.002);
    // A dropout half way through it.
    g.gain.setValueAtTime(gain * 0.15, t + dur * 0.45);
    g.gain.setValueAtTime(gain * 0.8, t + dur * 0.6);
    g.gain.setValueAtTime(gain * 0.8, t + dur - 0.004);
    g.gain.linearRampToValueAtTime(0, t + dur);
    g.connect(out);
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = frequency;
    f.Q.value = 0.9;
    s.connect(f).connect(g);
    const o = ac.createOscillator();
    o.type = "square";
    o.frequency.setValueAtTime(frequency * 0.5, t);
    o.frequency.setValueAtTime(frequency * 0.75, t + dur * 0.6);
    const thin = ac.createGain();
    thin.gain.value = 0.09;
    o.connect(thin).connect(g);
    s.start(t, Math.random() * 0.8);
    o.start(t);
    s.stop(t + dur + 0.01);
    o.stop(t + dur + 0.01);
    s.onended = () => g.disconnect();
  };
  const play = (what) => {
    if (what === "turn") tear(0, 0.045, 2100 + 500 * Math.random(), 0.07);
    else [1100, 1750, 2800].forEach((_, n, all) => tear(n * TWOS, 0.07 - n * 0.008, all[what === "come" ? n : 2 - n], 0.2 - n * 0.035));
  };
  const began = createTears();
  return {
    play,
    /** Once a frame, after Capri's own. `off`: where they are not drawn. */
    frame(mind, off = false) {
      const what = began(mind);
      if (what && !off) play(what);
    },
    dispose() {
      out.disconnect();
    },
  };
}
