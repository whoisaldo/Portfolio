// src/braindance/roam/chimes.js: what the gigs sound like: the count in, a
// gate, a link in a chain, a rocket on its way and down, and how it ended.
// Made on the braindance's own bus, so its mute and its volume have it.
export function createChimes(audio) {
  if (!audio) return { play() {}, dispose() {} };
  const ac = audio.context;
  const bus = ac.createDynamicsCompressor();
  bus.threshold.value = -20;
  bus.ratio.value = 12;
  const out = ac.createGain();
  out.gain.value = 0.55;
  bus.connect(out).connect(audio.over);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const tone = (after, type, from, to, dur, gain) => {
    const t = ac.currentTime + after;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(bus);
    o.start(t);
    o.stop(t + dur + 0.03);
  };
  const air = (after, from, to, dur, gain, type = "bandpass") => {
    const t = ac.currentTime + after;
    const s = ac.createBufferSource();
    s.buffer = noise;
    s.loop = true;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(bus);
    s.start(t);
    s.stop(t + dur + 0.03);
  };
  const SOUNDS = {
    offer: () => [660, 990].forEach((f, i) => tone(i * 0.09, "triangle", f, f, 0.16, 0.22)),
    tick: () => tone(0, "square", 440, 440, 0.13, 0.16),
    go: () => {
      tone(0, "square", 880, 880, 0.4, 0.2);
      tone(0, "sawtooth", 220, 440, 0.3, 0.12);
    },
    gate: () => [784, 1175, 1568].forEach((f, i) => tone(i * 0.045, "triangle", f, f, 0.22, 0.24)),
    // Money: a coin put down, and it rings.
    coin: (after = 0) => {
      tone(after, "square", 1319, 1319, 0.07, 0.07);
      tone(after + 0.07, "square", 1976, 1976, 0.34, 0.08);
      tone(after + 0.07, "sine", 3952, 3952, 0.22, 0.06);
    },
    // The Sandevistan, all of it again.
    full: () => {
      tone(0, "sine", 740, 1480, 0.16, 0.14);
      tone(0.13, "triangle", 1480, 1480, 0.2, 0.09);
    },
    // Each of the last ten seconds.
    last: () => tone(0, "triangle", 1245, 1175, 0.055, 0.17),
    // One of Arasaka's eyes, on whoever did not blink: it locks, and tells.
    seen: () => {
      for (const at of [0, 0.09]) tone(at, "square", 2093, 2093, 0.05, 0.08);
      tone(0.18, "sawtooth", 233, 220, 0.3, 0.16);
      tone(0.18, "sawtooth", 247, 233, 0.3, 0.12);
    },
    // Too fast: Lucy does not care for it, nor does whoever's pocket it was.
    hasty: () => [587, 494].forEach((f, i) => tone(i * 0.11, "triangle", f, f, 0.15, 0.18)),
    felt: () => SOUNDS.dropped(),
    slide: () => tone(0, "triangle", 620, 930, 0.14, 0.16),
    close: () => tone(0, "triangle", 930, 1400, 0.12, 0.2),
    dropped: () => tone(0, "sawtooth", 320, 90, 0.35, 0.2),
    smash: () => {
      tone(0, "square", 220, 110, 0.18, 0.2);
      tone(0.06, "triangle", 988, 1319, 0.2, 0.2);
    },
    shaken: () => SOUNDS.gate(),
    again: () => tone(0, "sawtooth", 110, 220, 0.5, 0.2),
    struck: () => tone(0, "square", 160, 70, 0.22, 0.24),
    fired: () => air(0, 500, 2600, 1.1, 0.2),
    landed: () => {
      tone(0, "sine", 110, 30, 0.8, 0.5);
      air(0, 3800, 140, 0.6, 0.45, "lowpass");
    },
    blown: () => {
      tone(0, "sine", 130, 26, 1.2, 0.8);
      air(0, 6000, 120, 0.9, 0.8, "lowpass");
    },
    // The story's: a line of it, a call coming in, a chapter's name.
    line: () => tone(0, "triangle", 1180, 1240, 0.05, 0.07),
    // A door, and something taken hold of.
    door: () => {
      air(0, 900, 240, 0.34, 0.22, "lowpass");
      tone(0.02, "sine", 130, 58, 0.22, 0.4);
      tone(0.3, "sine", 96, 50, 0.16, 0.34);
      air(0.3, 2600, 500, 0.07, 0.2);
    },
    leap: () => air(0, 320, 1500, 0.5, 0.1),
    // Somebody else's, a lot of them, through a wall.
    shots: () => {
      for (const [i, at] of [0, 0.09, 0.18, 0.27, 0.36, 0.9, 0.98, 1.06, 1.5].entries()) { air(at, 1500, 120, 0.22, i === 8 ? 0.7 : 0.4, "lowpass"); tone(at, "triangle", 110, 48, 0.14, 0.3); }
    },
    // MaxTac, and how long there is.
    maxtac: () => {
      for (let i = 0; i < 3; i++) { tone(i * 0.62, "square", 392, 392, 0.24, 0.12); tone(i * 0.62 + 0.27, "square", 311, 311, 0.28, 0.12); }
      air(0, 260, 180, 2.4, 0.3, "lowpass");
    },
    boom: () => {
      air(0, 900, 26, 3.4, 1.6, "lowpass");
      air(0.02, 5200, 300, 0.7, 0.7);
      tone(0, "sine", 74, 19, 2.6, 1.2);
    },
    // Fifty thousand volts, and the floor.
    shock: () => {
      for (let i = 0; i < 14; i++) { air(i * 0.034, 5200 - i * 160, 2400, 0.026, 0.5); tone(i * 0.034, "square", i % 2 ? 118 : 74, 60, 0.03, 0.3); }
      air(0.62, 300, 60, 0.3, 1.1, "lowpass");
      tone(0.62, "sine", 90, 30, 0.35, 0.8);
    },
    // The wreath, on: a reel runs up, and goes through the top of one's head.
    needles: () => {
      for (const [f, to, g] of [[60, 1900, 0.2], [61, 2300, 0.12], [90, 3400, 0.07]]) tone(0, "sawtooth", f, to, 1.5, g);
      for (let i = 0; i < 18; i++) air(1.5 * (1 - 0.86 ** i) * 1.09, 3000, 2600, 0.02, 0.3);
      tone(1.5, "sine", 120, 24, 1.4, 1.0);
      air(1.5, 7000, 90, 1.1, 0.8, "lowpass");
    },
    // Off, all at once.
    torn: () => {
      air(0, 1800, 7000, 0.16, 0.9);
      tone(0.02, "sawtooth", 2600, 70, 0.4, 0.3);
      tone(0.42, "sine", 70, 40, 0.5, 0.5);
    },
    // A breaker, and everything that hung on it running down.
    power: () => {
      air(0, 2400, 200, 0.12, 1.0, "lowpass");
      tone(0, "square", 160, 40, 0.14, 0.7);
      for (const [f, g] of [[100, 0.24], [201, 0.12], [420, 0.05]]) tone(0.08, "sawtooth", f, 14, 1.7, g);
      for (const at of [0.62, 0.8]) { air(at, 1400, 130, 0.35, 0.9, "lowpass"); for (const f of [523, 811, 1290]) tone(at + 0.02, "square", f, f * 0.9, 0.16, 0.07); }
    },
    // A piece of the ground, all at once.
    slam: () => {
      air(0, 700, 40, 0.9, 1.5, "lowpass");
      air(0.01, 3400, 300, 0.22, 0.5);
      tone(0, "sine", 96, 24, 0.7, 1.1);
      for (let i = 0; i < 7; i++) air(0.16 + i * 0.07, 1300 - i * 90, 500, 0.05, 0.22);
    },
    // A window as high as a house, and somebody through it.
    glass: () => {
      air(0, 6800, 900, 0.5, 1.2, "highpass");
      air(0, 1400, 60, 0.9, 1.0, "lowpass");
      tone(0, "sine", 88, 26, 0.6, 0.8);
      for (let i = 0; i < 30; i++) tone(0.08 + i * 0.055 + (i % 4) * 0.02, "triangle", 2300 + ((i * 733) % 3400), 2100 + ((i * 733) % 3400), 0.11, 0.09 * (1 - i / 36));
    },
    // Twelve needles out of a hand, and one that finds somebody.
    pins: () => {
      for (let i = 0; i < 12; i++) { air(i * 0.026, 7200 - i * 180, 2600, 0.05, 0.6, "highpass"); tone(i * 0.026, "triangle", 3400 + (i % 5) * 310, 1800, 0.05, 0.12); }
      for (let i = 0; i < 5; i++) tone(0.2 + i * 0.05, "square", 880 - i * 60, 300, 0.05, 0.08);
      air(0.5, 900, 120, 0.22, 0.7, "lowpass");
      tone(0.5, "sine", 150, 50, 0.24, 0.5);
    },
    // Nobody at the controls.
    slips: () => {
      for (let i = 0; i < 9; i++) tone(i * 0.07, "square", 1900 / (i + 1), 90, 0.06, 0.16);
      tone(0, "sine", 240, 40, 1.6, 0.6);
    },
    // One, and then nothing at all.
    shot: () => {
      air(0, 5200, 60, 1.3, 1.3, "lowpass");
      tone(0, "sawtooth", 150, 24, 0.9, 0.9);
      tone(0, "square", 1900, 160, 0.12, 0.4);
    },
    // Tyres, and then all of it at once, and glass for a long time after.
    crash: () => {
      air(0, 1500, 900, 0.5, 0.3);
      air(0.45, 2600, 90, 1.1, 1.1, "lowpass");
      tone(0.45, "sawtooth", 96, 28, 1.0, 0.7);
      for (const [f, at] of [[311, 0.46], [523, 0.5], [187, 0.62], [740, 0.78], [265, 1.05]]) tone(at, "square", f, f * 0.94, 0.3, 0.12);
      for (let i = 0; i < 16; i++) tone(0.7 + i * 0.09 + (i % 3) * 0.03, "triangle", 2600 + ((i * 577) % 2400), 2400 + ((i * 577) % 2400), 0.09, 0.07 * (1 - i / 20));
    },
    touch: () => {
      air(0, 2400, 900, 0.06, 0.18);
      tone(0.01, "triangle", 520, 480, 0.06, 0.08);
    },
    ring: () => [0, 0.16].forEach((at) => { tone(at, "triangle", 1320, 1320, 0.11, 0.16); tone(at, "square", 660, 660, 0.1, 0.03); }),
    chapter: () => {
      tone(0, "sine", 92, 34, 1.5, 0.7);
      air(0, 5200, 160, 0.8, 0.35, "lowpass");
      tone(0.02, "sawtooth", 196, 196, 0.5, 0.06);
    },
    won: () => [523, 659, 784, 1047].forEach((f, i) => { tone(i * 0.085, "triangle", f, f, 0.7, 0.24); tone(i * 0.085, "square", f / 2, f / 2, 0.4, 0.05); }),
    failed: () => [392, 330, 262, 196].forEach((f, i) => tone(i * 0.13, "sawtooth", f, f * 0.97, 0.4, 0.12)),
  };
  return {
    /** One by name, `after` seconds from now for one that can wait (a coin). */
    play: (name, after) => SOUNDS[name]?.(after),
    dispose() {
      bus.disconnect();
      out.disconnect();
    },
  };
}
