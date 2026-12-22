// src/braindance/roam/bike-sounds.js: Roadworks' two engines, heard from the
// camera.
//
// Made as the S4's is (sounds.js), of oscillators and noise on the city's
// bus, each placed where its bike is, so they come up from behind on the side
// they ride on, draw level, and drop back.
//
//   Tug     a big V-twin, its cylinders 45 degrees apart on one crankpin: they
//           fire at 0 and 315 of the 720 degrees of two turns, so it lopes,
//           two beats and a gap. Low, wide, five long gears.
//   Heron   a small four that lives high up its revs: thin, hard and rasping,
//           six short gears changed in a blink.
//   both    revs from the bike's own speed through its gears, throttle from how
//           hard it pulls, pops when it lifts off up high, a blip as it draws
//           level, and the note up as it closes on the camera and down as it
//           leaves.
//   a fall  the engine stumbles and dies while tyres and metal slide, and
//           fires again when he picks it up.
//   the sign  thin metal where its corner drags on the road.
//
// The world's seconds are not always the player's: slowed, all of it falls in
// pitch, and held, it is silent. (harness: bikes.mjs renders and measures it.)
import { clipper, noiseBuffer } from "../sounds.js";

const TOP = 190 / 3.6; // m/s, the most they ride (chase-bikers.js)
const SOUND = 343; // m/s
const CUT = 90; // m/s of closing that is the camera being moved, not a bike
const LAG = 0.25; // seconds an engine is behind the speed it is given
export const HEARD = [45, 90]; // metres: from where it fades, to nothing

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

// `fires`: when each cylinder does, in degrees of two turns, and how hard.
// `sharp`: the harmonic its beat is down to a half by, easy and pulling.
// `gears`: the m/s each runs out at, at `top` rpm; up at `up`, down at `down`.
// `tone`: how far open the filter is: shut, with the revs, with the throttle.
export const TUG = {
  fires: [[0, 1], [315, 0.86]],
  sharp: [13, 24],
  idle: 900,
  top: 5200,
  up: 4900,
  down: 1900,
  gears: [12, 21, 31, 42, TOP],
  change: 0.24, // seconds
  body: [["highpass", 48, 0.7, 0], ["peaking", 125, 1, 7], ["peaking", 360, 0.9, 6]],
  tone: [420, 700, 1100],
  rasp: [380, 0.9, 0.5],
  gain: 0.2,
};
export const HERON = {
  fires: [[0, 1], [180, 0.88], [360, 0.97], [540, 0.8]],
  sharp: [12, 26],
  idle: 1500,
  top: 11000,
  up: 10400,
  down: 4500,
  gears: [10, 17, 25, 34, 43.5, TOP],
  change: 0.09,
  body: [["highpass", 520, 0.8, 0], ["peaking", 1500, 0.9, 6]],
  tone: [1400, 2600, 3200],
  rasp: [2400, 0.8, 0.5],
  gain: 0.255,
};

/** What an engine sounds of, by half orders (once every two turns is 1): each
 *  cylinder's beat, sharp up and dying away, where on the crank it falls. So
 *  the harmonics two beats agree on are strong, and those they do not are
 *  gone. */
export function firing(fires, sharp, count = 128) {
  const real = new Float32Array(count);
  const imag = new Float32Array(count);
  for (let k = 1; k < count; k++) {
    const x = k / sharp;
    const size = 1 / (1 + x * x);
    const late = 2 * Math.atan(x);
    for (const [at, hard] of fires) {
      const turn = (k * at * Math.PI) / 360 + late;
      real[k] += hard * size * Math.cos(turn);
      imag[k] += hard * size * Math.sin(turn);
    }
  }
  return { real, imag };
}

/** The gear it is in at `v` m/s, having been in `gear` (1 and up). Up and down
 *  are far enough apart that it never goes back on a change. */
export function gearAt(bike, v, gear) {
  const revs = (g) => (v / bike.gears[g - 1]) * bike.top;
  while (gear < bike.gears.length && revs(gear) > bike.up) gear++;
  while (gear > 1 && revs(gear) < bike.down) gear--;
  return gear;
}

/** The revs there: off the line the clutch lets it run ahead of the wheel. */
export function revsAt(bike, v, gear, throttle = 0) {
  const least = bike.idle + (gear < 2 ? 0.36 * bike.top * Math.max(0, throttle - 0.3) : 0);
  return clamp((v / bike.gears[gear - 1]) * bike.top, least, bike.top);
}

/** How fast it closes on the camera, m/s, from how far off it was and is,
 *  `dt` seconds apart, and what it was closing at. A jump in either's place
 *  (a camera cut) says nothing, and is not listened to. */
export function closingAt(was, far, dt, closing) {
  const now = (was - far) / dt;
  return Math.abs(now) > CUT ? closing : closing + (now - closing) * (1 - Math.exp(-dt / 0.1));
}

/** What that does to its pitch. */
export const doppler = (closing) => SOUND / (SOUND - clamp(closing, -CUT, CUT));

export function createBikeSounds(audio) {
  if (!audio) return { frame() {}, hide() {}, dispose() {} };
  const ac = audio.context;
  const out = audio.city;
  let made = null; // on the first chase
  let playing = false;
  let stopping = 0;
  let clock = 0;

  const to = (param, value, seconds = 0.04) => param.setTargetAtTime(value, ac.currentTime, seconds);

  const build = () => {
    const started = [];
    const all = ac.createGain();
    const gain = (value, into) => {
      const g = ac.createGain();
      g.gain.value = value;
      g.connect(into);
      return g;
    };
    const filter = (type, frequency, q, into, boost = 0) => {
      const f = ac.createBiquadFilter();
      f.type = type;
      f.frequency.value = frequency;
      f.Q.value = q;
      f.gain.value = boost;
      f.connect(into);
      return f;
    };
    const placed = () => {
      const p = ac.createPanner();
      p.panningModel = "HRTF";
      p.distanceModel = "inverse";
      p.refDistance = 5;
      p.rolloffFactor = 1.1;
      p.connect(all);
      return p;
    };
    const noise = ac.createBufferSource();
    noise.buffer = noiseBuffer(ac);
    noise.loop = true;
    started.push(noise);
    // Metal on the road: noise through narrow bands that never sit still.
    const grate = ac.createOscillator();
    grate.type = "sawtooth";
    grate.frequency.value = 19;
    started.push(grate);
    const shiver = ac.createGain();
    shiver.gain.value = 260;
    grate.connect(shiver);
    const metal = (bands, into) => {
      const level = gain(0, into);
      const pitch = bands.map(([frequency, q, loud]) => {
        const f = filter("bandpass", frequency, q, gain(loud, level));
        noise.connect(f);
        shiver.connect(f.detune);
        return f.detune;
      });
      return { level: level.gain, pitch };
    };

    const engine = (bike) => {
      const panner = placed();
      const bus = gain(0, panner);
      const run = gain(0, bus);
      const tone = filter("lowpass", bike.tone[0], 0.9, run);
      const body = bike.body.reduceRight((into, [type, frequency, q, boost]) => filter(type, frequency, q, into, boost), tone);
      const clip = clipper(ac, 2.2);
      clip.connect(body);
      // Two voices, easy and pulling, as the S4 has.
      const [easy, pull] = bike.sharp.map((sharp) => {
        const { real, imag } = firing(bike.fires, sharp);
        const o = ac.createOscillator();
        o.setPeriodicWave(ac.createPeriodicWave(real, imag));
        started.push(o);
        const g = gain(0, clip);
        o.connect(g);
        return { o, note: o.frequency, level: g.gain };
      });
      // The rasp: noise let through beat by beat.
      const rasp = gain(0, tone);
      const beat = gain(0.3, rasp);
      pull.o.connect(beat.gain);
      noise.connect(filter("bandpass", bike.rasp[0], bike.rasp[1], beat));
      const pop = gain(0, bus);
      noise.connect(filter("bandpass", bike.rasp[0] * 0.7, 0.9, pop));
      return {
        bike, panner, easy, pull,
        bus: bus.gain, run: run.gain, tone: tone.frequency, rasp: rasp.gain, pop: pop.gain,
        slide: metal([[330, 1.2, 1.5], [1500, 5, 1.1], [2900, 8, 0.7]], bus),
        there: false,
      };
    };
    const signPlace = placed();
    const result = { all, started, bikes: [engine(TUG), engine(HERON)], sign: { panner: signPlace, ...metal([[2300, 9, 1], [3700, 13, 0.9], [5600, 15, 0.6]], signPlace) } };
    for (const s of started) s.start();
    return result;
  };

  const place = (p, x, y, z, seconds) => {
    if (!p.positionX) p.setPosition(x, y, z);
    else for (const [param, v] of [[p.positionX, x], [p.positionY, y], [p.positionZ, z]]) seconds ? to(param, v, seconds) : param.setValueAtTime(v, ac.currentTime);
  };

  /** A few pops in the pipe, no two the same, one after another. */
  const pops = (b) => {
    const p = b.pop;
    let at = ac.currentTime + 0.03;
    p.cancelScheduledValues(at);
    for (let n = 5 + Math.floor(Math.random() * 4); n > 0; n--) {
      const long = 0.018 + 0.02 * Math.random();
      p.setValueAtTime(0, at);
      p.linearRampToValueAtTime(0.16 + 0.16 * Math.random(), at + 0.003);
      p.linearRampToValueAtTime(0, at + long);
      at += long + 0.015 + 0.08 * Math.random();
    }
  };

  /** One bike: `dt` the world's seconds, `own` the player's. */
  const ride = (b, r, dt, own, pitch, camera) => {
    const { bike } = b;
    const far = Math.hypot(r.x - camera.x, r.y + 0.5 - camera.y, r.z - camera.z);
    if (!b.there) {
      const gear = gearAt(bike, r.v, 1);
      Object.assign(b, { there: true, gear, shift: 0, from: 0, rpm: bike.idle, v: r.v, throttle: 0.3, pulled: false, far, closing: 0, blip: 0, close: false, dead: false, lit: 1 });
    }
    place(b.panner, r.x, r.y + 0.5, r.z, b.placed ? 0.03 : 0);
    b.placed = true;
    b.closing = closingAt(b.far, far, own, b.closing);
    b.far = far;
    const bend = pitch * doppler(b.closing);

    // Down until he has it upright again.
    const down = r.mode === "down" && !(r.rest > 3.2);
    // (His speed is found in steps of his place on the line, and twitches: an
    // engine has weight.)
    const pull = down ? 0 : clamp(0.28 + 0.3 * (b.v / TOP) ** 2 + (r.v - b.v) / LAG / 9, 0, 1);
    b.v += (r.v - b.v) * (1 - Math.exp(-dt / LAG));
    b.throttle += (pull - b.throttle) * (1 - Math.exp(-dt * 14));

    const gear = down ? b.gear : gearAt(bike, b.v, b.gear);
    if (gear !== b.gear) {
      b.gear = gear;
      b.from = b.rpm;
      b.shift = 1;
    }
    b.shift = Math.max(0, b.shift - dt / bike.change);
    // Level with the S4 he snaps the throttle at it, once.
    const close = r.mode === "level" && Math.abs(r.gap) < 2.5;
    if (close && !b.close) b.blip = 1;
    b.close = close;
    b.blip = Math.max(0, b.blip - dt / 0.35);
    const blip = Math.sin(Math.PI * b.blip);
    // Nothing drives it through a change.
    let load = b.shift ? 0 : Math.max(b.throttle, blip);
    let loud = b.shift ? 0.35 : 1;
    if (down) {
      // Off its wheels: it misses, runs down and dies.
      b.rpm = Math.max(bike.idle * 0.45, b.rpm * Math.exp(-dt * 2.6));
      b.dead ||= r.t > 0.95;
      load = 0.2;
      loud = b.dead ? 0 : Math.sin(r.t * 47) + Math.sin(r.t * 29) > -0.2 ? 1 - 0.6 * r.t : 0.12;
    } else {
      if (b.dead) {
        b.dead = false;
        b.gear = 1;
        b.lit = 0;
      }
      b.lit = Math.min(1, b.lit + dt / 0.7);
      const flare = Math.sin(Math.PI * b.lit);
      const road = revsAt(bike, b.v, b.gear, b.throttle);
      b.rpm = Math.min(bike.top, road + (b.from - road) * b.shift + bike.top * (0.16 * blip + 0.3 * flare));
      load = Math.max(load, 0.8 * flare);
    }
    const revs = b.rpm / bike.top;
    if (b.throttle > 0.5) b.pulled = true;
    else if (b.pulled && b.throttle < 0.16) {
      b.pulled = false;
      if (revs > 0.55 && !down) pops(b);
    }

    // (An idle never sits still.)
    const note = (b.rpm / 120) * bend * (1 + 0.02 * (1 - revs) * Math.sin(clock * 9));
    for (const voice of [b.easy, b.pull]) to(voice.note, note, 0.025);
    const full = 0.45 + 0.55 * revs;
    to(b.easy.level, 0.6 * full * (1 - load));
    to(b.pull.level, full * load);
    to(b.tone, (bike.tone[0] + bike.tone[1] * revs + bike.tone[2] * load * (0.3 + 0.7 * revs)) * bend);
    to(b.rasp, bike.rasp[2] * load * revs);
    to(b.run, bike.gain * loud, 0.015);
    to(b.bus, clamp((HEARD[1] - far) / (HEARD[1] - HEARD[0]), 0, 1));

    // Tyres and metal, while it slides.
    const k = r.mode === "down" && r.t > 0.25 ? clamp(r.v / 25, 0, 1) : 0;
    to(b.slide.level, k * (0.5 + 0.5 * Math.random()) * 1.2, 0.03);
    if (k) for (const p of b.slide.pitch) to(p, 1200 * (0.5 * k - 0.4 + Math.log2(pitch)));
  };

  const hush = () => {
    to(made.all.gain, 0);
    playing = false;
    // Off the bus once it has faded, and then none of it is worked out.
    stopping = setTimeout(() => made.all.disconnect(), 400);
    for (const b of made.bikes) b.there = b.placed = false;
  };

  return {
    /** Once a frame: `dt` seconds of the world and `own` of the player's (0
     *  held), the two `riders`, Tug's sign (`hook`), and the `camera`'s
     *  place. */
    frame(dt, own, { riders, hook, camera }) {
      if (riders.every((r) => r.mode === "gone")) {
        if (playing) hush();
        return;
      }
      if (!playing) {
        made ??= build();
        clearTimeout(stopping);
        made.all.connect(out);
        playing = true;
      }
      if (dt <= 0 || own <= 0) {
        to(made.all.gain, 0);
        return;
      }
      to(made.all.gain, 1);
      clock += dt;
      const pitch = clamp(dt / own, 0.25, 1);
      riders.forEach((r, n) => {
        const b = made.bikes[n];
        if (r.mode !== "gone") ride(b, r, dt, own, pitch, camera);
        else if (b.there) {
          b.there = b.placed = false;
          to(b.bus, 0);
        }
      });
      const { sign } = made;
      const k = hook.on ? clamp(riders[0].v / TOP, 0, 1) : 0;
      to(sign.level, k * (0.35 + 0.65 * Math.random()) * 2.6, 0.03);
      if (!k) return;
      place(sign.panner, hook.x, hook.y, hook.z, 0.03);
      for (const p of sign.pitch) to(p, 1200 * (k - 0.7 + Math.log2(pitch)));
    },
    /** Both gone, now. */
    hide() {
      if (playing) hush();
    },
    dispose() {
      if (!made) return;
      clearTimeout(stopping);
      for (const s of made.started) s.stop();
      made.all.disconnect();
      made = null;
      playing = false;
    },
  };
}
