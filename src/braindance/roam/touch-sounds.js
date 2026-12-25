// src/braindance/roam/touch-sounds.js: a can falling down a machine and being
// opened, a slurp, a seat. On the braindance's own bus (audio.js).
export function createTouchSounds(audio) {
  if (!audio) return Object.fromEntries(["take", "sip", "sit", "done", "dispose"].map((n) => [n, () => {}]));
  const ac = audio.context;
  const out = ac.createGain();
  out.gain.value = 0.8;
  out.connect(audio.city);
  const noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const tone = (after, from, to, dur, gain, type = "sine") => {
    const t = ac.currentTime + after;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur + 0.02);
  };
  const air = (after, type, from, to, dur, gain, q = 0.9, rise = 0.006) => {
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
    s.start(t, Math.random() * 0.4);
    s.stop(t + dur + 0.02);
  };
  return {
    take(what) {
      if (what === "capsule") {
        // The handle round, four clicks of it, and the drop.
        for (let n = 0; n < 4; n++) air(n * 0.09, "bandpass", 2400, 1500, 0.03, 0.3, 3, 0.002);
        for (const [t, k] of [[0.5, 1], [0.6, 0.5], [0.67, 0.3]]) tone(t, 620 * k + 200, 300, 0.07, 0.2 * k, "triangle");
      } else if (what === "can" || what === "coffee") {
        // The key, the fall, and the tab.
        tone(0, 1250, 1240, 0.07, 0.07, "square");
        for (const [t, k] of [[0.16, 1], [0.25, 0.6], [0.31, 0.35]]) {
          tone(t, 210 * k + 90, 80, 0.12, 0.34 * k, "triangle");
          air(t, "bandpass", 1500, 700, 0.06, 0.2 * k, 2);
        }
        if (what === "can") {
          air(0.95, "highpass", 3200, 5200, 0.05, 0.3, 0.7, 0.003);
          air(0.98, "highpass", 5200, 7500, 0.45, 0.12);
        }
      } else {
        air(0, "bandpass", 5200, 3400, 0.5, 0.09, 0.8, 0.1);
        tone(0.12, 1900, 1860, 0.09, 0.05, "triangle");
        tone(0.2, 2300, 2260, 0.08, 0.04, "triangle");
      }
    },
    sip(what) {
      if (what === "bowl") for (const t of [0, 0.2, 0.42]) air(t, "bandpass", 900, 2600, 0.17, 0.16, 3, 0.05);
      else if (what === "skewer" || what === "slice") for (const t of [0, 0.19, 0.36]) air(t, "lowpass", 1800, 500, 0.07, 0.2);
      else for (const t of [0.05, 0.3]) tone(t, 190, 330, 0.09, 0.14);
    },
    sit() {
      air(0, "lowpass", 700, 220, 0.3, 0.26, 0.8, 0.04);
      tone(0.06, 96, 62, 0.16, 0.2);
    },
    done: (what) => (what === "bowl" ? tone(0, 880, 860, 0.14, 0.08, "triangle") : air(0, "bandpass", 1900, 900, 0.08, 0.16, 2)),
    dispose: () => out.disconnect(),
  };
}
