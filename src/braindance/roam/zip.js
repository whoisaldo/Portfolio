// src/braindance/roam/zip.js: what the Sandevistan sounds like.
//
// Made on the braindance's own bus, so its mute and its volume have it. A
// hard rising zip as it takes hold; then the engine, the city and the radio
// drop to a murmur (audio.js) and over it goes one deep slow pulse; and at
// the end a snap, the zip backwards and shorter, with everything back.
export const PULSE = 1.05; // seconds from one beat to the next

export function createZip(audio) {
  if (!audio) return { set() {}, dispose() {} };
  const ac = audio.context;
  const out = audio.over;
  const noise = ac.createBuffer(1, Math.round(ac.sampleRate * 0.5), ac.sampleRate);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

  // A note from one pitch to another, sharp in and sharp out.
  const sweep = (from, to, dur, gain, type) => {
    const t = ac.currentTime;
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + dur * (to > from ? 0.85 : 0.08));
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.12);
    o.connect(g).connect(out);
    o.start(t);
    o.stop(t + dur * 1.12 + 0.02);
  };
  const hiss = (from, to, dur, gain) => {
    const t = ac.currentTime;
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.Q.value = 3;
    f.frequency.setValueAtTime(from, t);
    f.frequency.exponentialRampToValueAtTime(to, t + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(gain * 0.2, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur * 1.1);
    s.connect(f).connect(g).connect(out);
    s.start(t);
    s.stop(t + dur * 1.1 + 0.02);
  };

  // The pulse: two low sines that beat, swelled and let go by a third.
  let pulse = null;
  const beat = () => {
    const t = ac.currentTime;
    const g = ac.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(1, t + 0.3);
    g.connect(out);
    const swell = ac.createGain();
    swell.gain.value = 0.17;
    const slow = ac.createOscillator();
    slow.frequency.value = 1 / PULSE;
    const deep = ac.createGain();
    deep.gain.value = 0.15;
    slow.connect(deep).connect(swell.gain);
    swell.connect(g);
    const notes = [[43, 1], [86.6, 0.35]].map(([f, level]) => {
      const o = ac.createOscillator();
      o.frequency.value = f;
      const l = ac.createGain();
      l.gain.value = level;
      o.connect(l).connect(swell);
      return o;
    });
    for (const o of [slow, ...notes]) o.start(t);
    return { g, running: [slow, ...notes] };
  };
  const hush = () => {
    if (!pulse) return;
    const { g, running } = pulse;
    pulse = null;
    const t = ac.currentTime;
    g.gain.cancelScheduledValues(t);
    g.gain.setTargetAtTime(0, t, 0.03);
    for (const o of running) o.stop(t + 0.25);
    running[0].onended = () => g.disconnect();
  };

  let on = false;
  return {
    set(now) {
      if (now === on) return;
      on = now;
      audio.setMurmur(on, on ? 0.18 : 0.12);
      if (on) {
        sweep(240, 5200, 0.21, 0.09, "sawtooth");
        sweep(480, 7800, 0.19, 0.04, "square");
        hiss(900, 9000, 0.22, 0.22);
        pulse = beat();
      } else {
        hush();
        sweep(5200, 160, 0.11, 0.08, "sawtooth");
        hiss(6000, 500, 0.09, 0.26);
      }
    },
    dispose() {
      hush();
      if (on) audio.setMurmur(false, 0.1);
      on = false;
    },
  };
}
