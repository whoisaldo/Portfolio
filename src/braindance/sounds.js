// src/braindance/sounds.js: the city's own sounds, synthesized.
//
// No recordings: everything here is oscillators and noise on the shared
// AudioContext, so the braindance adds no download for its sound.
//
//   the S4     a supercharged 3.0 V6, built from the orders one sounds of:
//              three firings a turn of the crank, a bank's one and a half
//              under them for the burble, and rougher ones that come up as
//              it pulls. Its speed is worked out of the car's through six
//              gears, so it climbs and drops a note at each change. The air
//              it draws comes in gulps, and the blower's rotors whine with
//              the revs. Through a soft clipper and a filter that opens
//              with the throttle. Tyres hiss on the wet road
//              with speed. All of it placed where the car is, heard from
//              where the camera is. In free roam the car says its own revs,
//              shifts and slip: each change is a dip in the note, a lift
//              off the throttle up high burbles, and a slide squeals.
//   the rain   pink-ish noise, louder at street level; a heavy shower drums
//              on the car's roof.
//   the roof   somebody's beacon, keying ALDO in Morse, there to be found.
//   the editor the scanner charging, a scan landing, a layer switching, an
//              achievement, a cut.
//
// A paused braindance is silent apart from the rain's hush, as an editor
// holding a frame would be. Fast forward raises every pitch with the tape.

const MORSE = ".- .-.. -.. ---";

export function noiseBuffer(ac, seconds = 2) {
  const buffer = ac.createBuffer(1, ac.sampleRate * seconds, ac.sampleRate);
  const d = buffer.getChannelData(0);
  // Paul Kellet's pink filter, cheap version.
  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  for (let i = 0; i < d.length; i++) {
    const w = Math.random() * 2 - 1;
    b0 = 0.99765 * b0 + w * 0.099046;
    b1 = 0.963 * b1 + w * 0.2965164;
    b2 = 0.57 * b2 + w * 1.0526913;
    d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
  }
  return buffer;
}

export function clipper(ac, amount = 3) {
  const shaper = ac.createWaveShaper();
  const n = 1024;
  const curve = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1)) * 2 - 1;
    curve[i] = Math.tanh(x * amount) / Math.tanh(amount);
  }
  shaper.curve = curve;
  shaper.oversample = "2x";
  return shaper;
}

// What a V6 sounds of, by half orders (once every two turns of the crank is
// 1): 6 is its three firings a turn, 3 one bank's, and the rest is how unlike
// each other the cylinders are. Pulling, the high ones come up.
export const EASY = { 1: 0.12, 2: 0.08, 3: 0.75, 4: 0.1, 5: 0.07, 6: 1, 7: 0.05, 9: 0.35, 12: 0.42, 15: 0.14, 18: 0.26, 24: 0.18, 30: 0.12, 36: 0.08 };
export const PULL = { 1: 0.18, 2: 0.12, 3: 0.85, 4: 0.16, 5: 0.18, 6: 1, 7: 0.18, 8: 0.1, 9: 0.72, 10: 0.12, 12: 0.7, 15: 0.5, 18: 0.48, 21: 0.3, 24: 0.32, 27: 0.18, 30: 0.18, 36: 0.14 };
/** A wave of these harmonics, each started somewhere else so they do not all
 *  peak at once. */
export function wave(ac, orders) {
  const n = Math.max(...Object.keys(orders).map(Number)) + 1;
  const real = new Float32Array(n);
  const imag = new Float32Array(n);
  for (const [k, a] of Object.entries(orders)) {
    real[k] = a * Math.cos(k * k * 2.4);
    imag[k] = a * Math.sin(k * k * 2.4);
  }
  return ac.createPeriodicWave(real, imag);
}

// Gears by speed, m/s: where each starts.
const GEARS = [0, 7, 13, 20, 28, 37];
/** The gear and revs a speed (m/s) would be at, for a car that does not say. */
export function gearing(v) {
  const s = Math.abs(v);
  if (s < 0.3) return { gear: 1, rpm: 780 };
  let g = 0;
  while (g + 1 < GEARS.length && s >= GEARS[g + 1]) g++;
  const lo = GEARS[g];
  const hi = GEARS[g + 1] ?? lo + 14;
  const k = (s - lo) / (hi - lo);
  return { gear: g + 1, rpm: 1500 + k * (g === 0 ? 2600 : 1900) + g * 120 };
}

/** How loud the tyres squeal, 0..1, for a slip in radians: nothing under 6
 *  degrees, all of it at 25, and nothing from a car all but standing. */
export function squealLevel(slip, speed) {
  const degrees = (Math.abs(slip) * 180) / Math.PI;
  return Math.min(1, Math.max(0, (degrees - 6) / 19)) * Math.min(1, speed / 5);
}

export function createSounds(audio) {
  const ac = audio.context;
  const out = audio.city;
  const noise = noiseBuffer(ac);
  const now = () => ac.currentTime;

  // ---- the car ----
  const panner = ac.createPanner();
  panner.panningModel = "HRTF";
  panner.distanceModel = "inverse";
  panner.refDistance = 5;
  panner.rolloffFactor = 1.1;
  panner.maxDistance = 400;
  const carBus = ac.createGain();
  carBus.gain.value = 0;
  carBus.connect(panner).connect(out);

  const ENGINE = 0.21;
  const engineTone = ac.createBiquadFilter();
  engineTone.type = "lowpass";
  engineTone.frequency.value = 500;
  engineTone.Q.value = 1.2;
  const clip = clipper(ac, 2.6);
  const engineGain = ac.createGain();
  engineGain.gain.value = ENGINE;
  clip.connect(engineTone).connect(engineGain).connect(carBus);
  // Two voices on the same half turn of the crank, the engine easy and the
  // engine pulling: how far the throttle is down goes from one to the other.
  const voice = (orders) => {
    const o = ac.createOscillator();
    o.setPeriodicWave(wave(ac, orders));
    const g = ac.createGain();
    g.gain.value = 0;
    o.connect(g).connect(clip);
    return { o, g: g.gain };
  };
  const easy = voice(EASY);
  const pull = voice(PULL);
  // A real one in their place, once it is there (engine-loops.js).
  let real = null;
  // A slow wobble on the note at idle, which never sits still.
  const wobble = ac.createOscillator();
  wobble.frequency.value = 6.5;
  const wobbleG = ac.createGain();
  wobbleG.gain.value = 14;
  wobble.connect(wobbleG);
  wobbleG.connect(easy.o.detune);
  wobbleG.connect(pull.o.detune);

  // The air it draws, in gulps: noise let through by the pulling voice.
  const intake = ac.createBufferSource();
  intake.buffer = noise;
  intake.loop = true;
  const intakeTone = ac.createBiquadFilter();
  intakeTone.type = "bandpass";
  intakeTone.frequency.value = 500;
  intakeTone.Q.value = 0.8;
  const gulp = ac.createGain();
  gulp.gain.value = 0.35;
  pull.o.connect(gulp.gain);
  const intakeG = ac.createGain();
  intakeG.gain.value = 0;
  intake.connect(intakeTone).connect(gulp).connect(intakeG).connect(engineGain);

  // The blower's rotors: ten lobes a turn of the crank, and twenty.
  const whine = ac.createOscillator();
  whine.setPeriodicWave(wave(ac, { 1: 0.8, 2: 1, 3: 0.22 }));
  const whineG = ac.createGain();
  whineG.gain.value = 0;
  whine.connect(whineG).connect(carBus);

  const tyre = ac.createBufferSource();
  tyre.buffer = noise;
  tyre.loop = true;
  const tyreTone = ac.createBiquadFilter();
  tyreTone.type = "bandpass";
  tyreTone.frequency.value = 900;
  tyreTone.Q.value = 0.6;
  const tyreG = ac.createGain();
  tyreG.gain.value = 0;
  tyre.connect(tyreTone).connect(tyreG).connect(carBus);

  // The squeal: a narrow band of the same noise, its pitch never quite
  // still.
  const squeal = ac.createBufferSource();
  squeal.buffer = noise;
  squeal.loop = true;
  const squealTone = ac.createBiquadFilter();
  squealTone.type = "bandpass";
  squealTone.frequency.value = 1100;
  squealTone.Q.value = 14;
  const SQUEAL = 4;
  const squealG = ac.createGain();
  squealG.gain.value = 0;
  squeal.connect(squealTone).connect(squealG).connect(carBus);
  const waver = ac.createOscillator();
  waver.frequency.value = 5.3;
  const waverG = ac.createGain();
  waverG.gain.value = 45;
  waver.connect(waverG).connect(squealTone.frequency);

  // A change of gear: the drive goes out of the note for 60 ms, and the top
  // off it with it.
  const dip = () => {
    const t = now();
    for (const [param, up, down] of [[engineGain.gain, ENGINE, ENGINE * 0.3], [engineTone.detune, 0, -1400]]) {
      param.cancelScheduledValues(t);
      param.setValueAtTime(up, t);
      param.linearRampToValueAtTime(down, t + 0.012);
      param.setValueAtTime(down, t + 0.042);
      param.linearRampToValueAtTime(up, t + 0.06);
    }
  };
  // Lifting off up high: 8 to 14 soft pops over the next 0.6 s, no two the
  // same.
  // (Several can land at once: together they go no higher than six tenths.)
  const pops = clipper(ac, 1.2);
  const popsG = ac.createGain();
  popsG.gain.value = 0.6;
  pops.connect(popsG).connect(carBus);
  const burble = () => {
    for (let n = 8 + Math.floor(Math.random() * 7); n > 0; n--) {
      const at = now() + Math.random() * 0.6;
      const dur = 0.018 + Math.random() * 0.025;
      const s = ac.createBufferSource();
      s.buffer = noise;
      const f = ac.createBiquadFilter();
      f.type = "bandpass";
      f.frequency.value = 140 + Math.random() * 260;
      f.Q.value = 0.9;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, at);
      g.gain.exponentialRampToValueAtTime(2.2 + Math.random() * 1.4, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0001, at + dur);
      s.connect(f).connect(g).connect(pops);
      s.start(at, Math.random());
      s.stop(at + dur + 0.01);
    }
  };

  // ---- the rain ----
  const rain = ac.createBufferSource();
  rain.buffer = noise;
  rain.loop = true;
  rain.playbackRate.value = 0.93;
  const rainHi = ac.createBiquadFilter();
  rainHi.type = "highpass";
  rainHi.frequency.value = 700;
  const rainLo = ac.createBiquadFilter();
  rainLo.type = "lowpass";
  rainLo.frequency.value = 7000;
  const rainG = ac.createGain();
  rainG.gain.value = 0;
  rain.connect(rainHi).connect(rainLo).connect(rainG).connect(out);
  // A heavy shower on the car's roof, from inside: single drops on thin
  // steel, a hundred or so a second, no two as hard.
  const drops = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const struck = drops.getChannelData(0);
  for (let n = 0; n < 230; n++) {
    const at = Math.floor(Math.random() * struck.length);
    const hard = 0.25 + 0.75 * Math.random() ** 3;
    const pitch = 190 + 260 * Math.random();
    for (let i = 0, l = ac.sampleRate * 0.03; i < l; i++) {
      const s = i / ac.sampleRate;
      struck[(at + i) % struck.length] += hard * Math.exp(-s * 190) * (0.6 * Math.sin(2 * Math.PI * pitch * s) + 0.5 * (Math.random() * 2 - 1) * Math.exp(-s * 500));
    }
  }
  const drum = ac.createBufferSource();
  drum.buffer = drops;
  drum.loop = true;
  const drumTone = ac.createBiquadFilter();
  drumTone.type = "lowpass";
  drumTone.frequency.value = 1500;
  const drumG = ac.createGain();
  drumG.gain.value = 0;
  drum.connect(drumTone).connect(drumG).connect(out);

  // ---- the beacon on the roof ----
  const beaconPan = ac.createPanner();
  beaconPan.panningModel = "HRTF";
  beaconPan.distanceModel = "inverse";
  beaconPan.refDistance = 3;
  beaconPan.rolloffFactor = 1.4;
  const beacon = ac.createOscillator();
  beacon.type = "sine";
  beacon.frequency.value = 1180;
  const key = ac.createGain();
  key.gain.value = 0;
  const beaconG = ac.createGain();
  beaconG.gain.value = 0.0;
  beacon.connect(key).connect(beaconG).connect(beaconPan).connect(out);
  // The message, as on/off steps of one unit (dot 1, dash 3, gaps 1 and 3,
  // a long rest at the end), looped.
  const steps = [];
  for (const ch of MORSE) {
    if (ch === ".") steps.push(1, 0);
    else if (ch === "-") steps.push(1, 1, 1, 0);
    else steps.push(0, 0);
  }
  steps.push(0, 0, 0, 0, 0, 0, 0, 0);
  const UNIT = 0.085;
  let beaconAt = 0;

  const running = [easy.o, pull.o, wobble, intake, whine, tyre, squeal, waver, rain, drum, beacon];
  for (const o of running) o.start();

  const lastPos = { x: 0, y: 0, z: 0 };
  let lastV = 0;
  // The change being made, the gear, when the last dip was, and whether the
  // throttle has been down.
  let lastShift = 0;
  let lastGear = 0;
  let dipped = -1;
  let onThrottle = false;
  let live = 0;

  const setListener = (cam, fwd) => {
    const l = ac.listener;
    if (l.positionX) {
      l.positionX.setTargetAtTime(cam.x, now(), 0.03);
      l.positionY.setTargetAtTime(cam.y, now(), 0.03);
      l.positionZ.setTargetAtTime(cam.z, now(), 0.03);
      l.forwardX.setTargetAtTime(fwd.x, now(), 0.03);
      l.forwardY.setTargetAtTime(fwd.y, now(), 0.03);
      l.forwardZ.setTargetAtTime(fwd.z, now(), 0.03);
      l.upX.value = 0;
      l.upY.value = 1;
      l.upZ.value = 0;
    } else {
      l.setPosition(cam.x, cam.y, cam.z);
      l.setOrientation(fwd.x, fwd.y, fwd.z, 0, 1, 0);
    }
  };
  const place = (p, x, y, z) => {
    if (p.positionX) {
      p.positionX.setTargetAtTime(x, now(), 0.03);
      p.positionY.setTargetAtTime(y, now(), 0.03);
      p.positionZ.setTargetAtTime(z, now(), 0.03);
    } else p.setPosition(x, y, z);
  };

  // ---- the editor's own sounds ----
  const blip = (freq, dur, type = "sine", gain = 0.08, slide = 0) => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(freq, now());
    if (slide) o.frequency.exponentialRampToValueAtTime(freq * slide, now() + dur);
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, now());
    g.gain.exponentialRampToValueAtTime(gain, now() + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, now() + dur);
    o.connect(g).connect(out);
    o.start();
    o.stop(now() + dur + 0.05);
  };
  const burst = (dur = 0.12, gain = 0.06, freq = 2400) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = freq;
    f.Q.value = 0.8;
    const g = ac.createGain();
    g.gain.setValueAtTime(gain, now());
    g.gain.exponentialRampToValueAtTime(0.0001, now() + dur);
    s.connect(f).connect(g).connect(out);
    s.start(now(), Math.random());
    s.stop(now() + dur + 0.02);
  };
  let charge = null;

  return {
    /** The S4's own engine from here on (engine-loops.js). */
    engine(loops) {
      real = loops;
      loops.out.connect(engineTone);
    },
    /**
     * Once a frame: `car` { x, y, z, heading, v } in recording time (and
     * in free roam { gear, rpm, shifting, slip, throttle }, each worked out
     * of the speed or left out while it is undefined), `cam` and `fwd` the camera, `rate` the tape's speed (1, 2, 4), and
     * whether it is playing. The rain: `dry`, or how `heavy` it is (0 to 1),
     * whether there is something `over` the player, and whether they are
     * `inside` the car.
     */
    update(dt, { car, cam, fwd, playing, rate = 1, dry = false, heavy = 0, over = false, inside = false, beaconAt: roof }) {
      live += ((playing ? 1 : 0) - live) * Math.min(1, dt * 10);
      setListener(cam, fwd);
      place(panner, car.x, (car.y ?? 0) + 0.6, car.z);
      const v = Math.abs(car.v) * rate;
      const accel = dt > 0 ? (v - lastV) / dt : 0;
      lastV = v;
      const told = gearing(v / rate);
      const rpm = (car.rpm ?? told.rpm) * (rate > 1 ? 1 + (rate - 1) * 0.35 : 1);
      const t = now();
      // How hard it pulls: the pedal where there is one, else the speed it gains.
      const load = Math.min(1, Math.max(0, (car.throttle === undefined ? 0.25 : 0.12 + 0.7 * car.throttle) + accel * 0.06));
      const revs = Math.min(1, rpm / 6500);
      for (const one of [easy, pull]) one.o.frequency.setTargetAtTime(rpm / 120, t, 0.06);
      wobbleG.gain.setTargetAtTime(16 * (1 - revs), t, 0.1);
      const loud = 0.5 + 0.5 * revs;
      const drawn = real?.ready() ? 0 : 1;
      easy.g.setTargetAtTime(drawn * loud * (1 - load), t, 0.06);
      pull.g.setTargetAtTime(drawn * loud * load, t, 0.05);
      if (drawn) engineTone.frequency.setTargetAtTime(640 + rpm * 0.12 + load * (700 + 1300 * revs), t, 0.07);
      else {
        real.set(rpm, load, loud, t);
        engineTone.frequency.setTargetAtTime(1500 + rpm * 0.35 + load * 6500, t, 0.07);
      }
      intakeTone.frequency.setTargetAtTime(320 + rpm * 0.09, t, 0.08);
      intakeG.gain.setTargetAtTime((drawn ? 1.6 : 0.4) * load * load * (0.3 + 0.7 * revs), t, 0.06);
      whine.frequency.setTargetAtTime(rpm / 6, t, 0.08);
      whineG.gain.setTargetAtTime((0.006 + 0.034 * revs * (0.35 + 0.65 * load)) * live, t, 0.1);
      // (Free roam's car can go sideways: the tyres say so.)
      const scrub = Math.min(1, Math.abs(car.slide ?? 0) / 6);
      tyreG.gain.setTargetAtTime(Math.min(0.2, v * 0.006 + scrub * 0.1) * live, t, 0.1);
      tyreTone.frequency.setTargetAtTime(900 + scrub * 700, t, 0.1);
      const ground = Math.hypot(v, car.slide ?? 0);
      squealG.gain.setTargetAtTime(squealLevel(car.slip ?? Math.atan2(car.slide ?? 0, v), ground) * SQUEAL * live, t, 0.05);
      const gear = car.gear ?? told.gear;
      const changed = car.shifting === undefined ? lastGear && gear !== lastGear : car.shifting > lastShift + 0.01;
      lastShift = car.shifting ?? 0;
      lastGear = gear;
      if (changed && playing && t - dipped > 0.15) {
        dipped = t;
        dip();
        if (!drawn && load > 0.45 && rpm > 2600) real.crack(0.3 + 0.5 * load * revs, t + 0.045, carBus);
      }
      if (car.throttle > 0.3) onThrottle = true;
      else if (onThrottle && !(car.throttle > 0.1)) {
        onThrottle = false;
        if (playing && car.throttle !== undefined && rpm > (drawn ? 4000 : 3300)) {
          if (drawn) burble();
          else for (let i = 0, at = 0.03; i < 3 + 4 * revs; i++, at += 0.05 + 0.13 * Math.random()) real.crack((0.16 + 0.34 * Math.random()) * revs, t + at, carBus);
        }
      }
      carBus.gain.setTargetAtTime(0.9 * live, t, 0.05);
      // The rain: louder down in the street, a hush when paused.
      const street = 1 - Math.min(1, Math.max(0, (cam.y - 4) / 40));
      // (A heavy shower is louder and lower, and under a deck it is at once
      // outside and dull.)
      const under = over ? heavy : 0;
      rainG.gain.setTargetAtTime((dry ? 0 : 1) * (0.05 + 0.07 * street) * (0.35 + 0.65 * live) * (1 + 1.5 * heavy) * (1 - 0.45 * under), t, under > 0 ? 0.04 : 0.2);
      rainHi.frequency.setTargetAtTime(700 - 420 * heavy, t, 0.2);
      rainLo.frequency.setTargetAtTime(7000 - 6200 * under, t, 0.04);
      drumG.gain.setTargetAtTime(dry || over || !inside ? 0 : 0.3 * heavy * live, t, 0.04);
      rain.playbackRate.setTargetAtTime(0.93 * (rate > 1 ? 1 + (rate - 1) * 0.2 : 1), t, 0.1);
      // The beacon, keyed on the audio clock.
      if (roof) {
        place(beaconPan, roof.x, roof.y, roof.z);
        beaconG.gain.setTargetAtTime(0.05 * live, t, 0.1);
        if (beaconAt < t) beaconAt = t;
        while (beaconAt < t + 0.3) {
          const step = Math.floor(beaconAt / UNIT) % steps.length;
          key.gain.setValueAtTime(steps[step] ? 1 : 0, beaconAt);
          beaconAt += UNIT;
        }
      } else {
        beaconG.gain.setTargetAtTime(0, t, 0.1);
      }
      lastPos.x = car.x;
      lastPos.z = car.z;
    },
    /** The scanner's charge, 0..1, while a click is held on a clue. */
    charging(p) {
      if (p > 0 && !charge) {
        const o = ac.createOscillator();
        o.type = "triangle";
        const g = ac.createGain();
        g.gain.value = 0;
        o.connect(g).connect(out);
        o.start();
        charge = { o, g };
      }
      if (!charge) return;
      charge.o.frequency.setTargetAtTime(380 + p * 900, now(), 0.02);
      charge.g.gain.setTargetAtTime(p > 0 ? 0.035 : 0, now(), 0.03);
      if (p <= 0) {
        const c = charge;
        charge = null;
        c.o.stop(now() + 0.2);
      }
    },
    scanned() {
      blip(880, 0.12, "triangle", 0.07);
      window.setTimeout(() => blip(1320, 0.22, "triangle", 0.06), 70);
      burst(0.08, 0.03, 4200);
    },
    achievement() {
      [660, 880, 1100, 1320].forEach((f, i) => window.setTimeout(() => blip(f, 0.25, "square", 0.025), i * 70));
    },
    layer(name) {
      const f = name === "audio" ? 420 : name === "thermal" ? 220 : 640;
      blip(f, 0.35, "sawtooth", 0.025, 2.2);
      burst(0.3, 0.02, 1200);
    },
    /** An incoming holocall: two short tones, twice. */
    ring() {
      [0, 0.16, 0.6, 0.76].forEach((at, i) => window.setTimeout(() => blip(i % 2 ? 1250 : 990, 0.13, "sine", 0.05), at * 1000));
    },
    cut() {
      burst(0.09, 0.025, 3000);
    },
    tick() {
      blip(1600, 0.03, "square", 0.015);
    },
    /** A foot down on wet paving (free roam, on foot): `k` 1 at a run. No
     *  two the same. */
    step(k = 0) {
      burst(0.07 + 0.02 * Math.random(), 0.016 + 0.01 * k + 0.004 * Math.random(), 380 + 160 * Math.random());
      burst(0.03, 0.006 + 0.004 * k, 2600);
    },
    dispose() {
      for (const o of running) {
        try {
          o.stop();
        } catch {
          // Stopped.
        }
      }
      charge?.o.stop();
      carBus.disconnect();
      panner.disconnect();
      rainG.disconnect();
      drumG.disconnect();
      beaconPan.disconnect();
    },
  };
}
