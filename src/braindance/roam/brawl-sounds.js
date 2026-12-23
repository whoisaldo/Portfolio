// src/braindance/roam/brawl-sounds.js: a fist fight, heard.
//
// Made on the braindance's own bus (audio.js), so its mute and its volume have
// it. Cloth and air for a swing, a dull knock with a slap on top for a hit, a
// body and its boots for a fall, and one clean ring for a guard put up in time.
// Past the Sandevistan's murmur (zip.js): the player's own hands are heard in it.
export function createBrawlSounds(audio) {
  const names = ["swing", "winds", "swings", "hit", "fall", "last", "hurt", "floored", "heart", "block", "parry", "full", "end", "paid"];
  if (!audio) return Object.fromEntries([...names, "dispose"].map((n) => [n, () => {}]));
  const ac = audio.context;
  const out = ac.createGain();
  out.connect(audio.over);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  const tone = (from, to, dur, gain, type = "sine", after = 0) => {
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
  const air = (type, from, to, dur, gain, { q = 0.8, rise = 0.004, after = 0 } = {}) => {
    const t = ac.currentTime + after;
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = type;
    f.Q.value = q;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + rise);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f).connect(g).connect(out);
    s.start(t, Math.random() * 0.5);
    s.stop(t + dur + 0.02);
  };
  const near = (v) => v * (0.93 + 0.14 * Math.random());

  return {
    swing: (heavy) => air("bandpass", near(heavy ? 420 : 700), heavy ? 1500 : 2100, heavy ? 0.26 : 0.14, heavy ? 0.2 : 0.12, { q: 1.4, rise: heavy ? 0.12 : 0.05 }),
    // His, on its way: lower than the player's, and nearer the longer it goes.
    swings: () => air("bandpass", 260, near(980), 0.13, 0.2, { q: 1.6, rise: 0.09 }),
    winds: () => air("bandpass", 300, 620, 0.32, 0.07, { q: 2, rise: 0.2 }),
    hit(heavy) {
      tone(near(heavy ? 128 : 170), heavy ? 40 : 70, heavy ? 0.26 : 0.13, heavy ? 0.6 : 0.36);
      air("lowpass", heavy ? 2600 : 2000, 300, heavy ? 0.13 : 0.08, heavy ? 0.5 : 0.32);
      air("bandpass", near(3100), 1500, 0.035, heavy ? 0.26 : 0.18, { q: 1.2 });
      if (heavy) tone(62, 34, 0.42, 0.4, "sine", 0.02);
    },
    fall() {
      tone(92, 38, 0.24, 0.42, "sine", 0.3);
      air("lowpass", 900, 180, 0.28, 0.32, { after: 0.29 });
      air("lowpass", 1600, 300, 0.12, 0.16, { after: 0.44 });
    },
    // The last of them: the same blow a long way down, and the air let out.
    last() {
      tone(74, 25, 0.95, 0.6);
      air("lowpass", 1700, 90, 0.8, 0.3);
      tone(148, 49, 0.5, 0.12, "triangle");
    },
    // In the player's own head: dull, and a ringing after it.
    hurt() {
      tone(near(118), 46, 0.24, 0.5);
      air("lowpass", 1100, 200, 0.16, 0.36);
      tone(2960, 2900, 0.6, 0.03, "sine", 0.05);
    },
    floored() {
      tone(96, 30, 0.5, 0.6);
      air("lowpass", 900, 110, 0.4, 0.45);
      tone(70, 32, 0.3, 0.45, "sine", 0.42); // the road
      air("lowpass", 1400, 200, 0.16, 0.25, { after: 0.42 });
      tone(2620, 2180, 1.6, 0.035, "sine", 0.1);
    },
    // Little left of him.
    heart() {
      tone(58, 40, 0.13, 0.3);
      tone(52, 36, 0.15, 0.22, "sine", 0.2);
    },
    // All of the Sandevistan there again.
    full() {
      tone(1320, 1330, 0.09, 0.035, "triangle");
      tone(1980, 1990, 0.16, 0.035, "triangle", 0.07);
    },
    block() {
      tone(near(210), 120, 0.09, 0.24, "triangle");
      air("lowpass", 1500, 400, 0.07, 0.26);
    },
    parry() {
      tone(near(1180), 1150, 0.4, 0.11, "triangle");
      tone(1770, 1740, 0.28, 0.06);
      tone(190, 90, 0.12, 0.3);
    },
    end(won) {
      (won ? [392, 523, 784] : [220, 175]).forEach((f, i) => tone(f, f * 0.995, 0.34, 0.1, "triangle", 0.1 + i * 0.12));
    },
    // Eddies, counted into a hand.
    paid() {
      for (let i = 0; i < 4; i++) tone(2350 + (i % 2) * 420, 2300 + (i % 2) * 420, 0.09, 0.05, "triangle", 0.5 + i * 0.07);
    },
    dispose() {
      out.disconnect();
    },
  };
}
