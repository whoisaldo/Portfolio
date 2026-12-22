// src/braindance/camcorder.js: the camera photo mode raises.
//
// What the camera is, apart from its picture (createTape, layers.js) and its
// body (hud/PhotoMode.jsx):
//
//   the frame     where its 4:3 picture sits on the screen, and whether its
//                 body goes beside that or under it.
//   the rise      the drawings it comes up in, twelve a second, and goes back
//                 down in.
//   the marks     what it writes over its picture, on the screen and in the
//                 file, by the same hand: the corners, a cross, a counter,
//                 where this is and what time of day, and the stamp.
//   the shutter   what it sounds like. Made in code, nothing is fetched.
import { fmt } from "./format.js";

export const DRAWING = 1000 / 12; // ms
export const BESIDE = 116; // px: the least room the camera's body takes beside the picture
export const UNDER = 138; // px: and how tall it is under it

/** The 4:3 picture on a screen of `w` by `h` (px), and where the body goes. */
export function pictureRect(w, h) {
  let high = Math.round(h * 0.98);
  let wide = Math.round((high * 4) / 3);
  const under = (w - wide) / 2 < BESIDE;
  if (under) {
    high = Math.max(120, Math.round(Math.min(h - UNDER - 24, ((w - 16) * 3) / 4)));
    wide = Math.round((high * 4) / 3);
  }
  const y = Math.round((h - high - (under ? UNDER + 8 : 0)) / 2);
  return { x: Math.round((w - wide) / 2), y, w: wide, h: high, under };
}

// Where the rise is: 0 down, 1 to 5 the drawings of it coming up, UP, and
// then the three of it going back.
export const UP = 6;
export const DOWN = 0;
/** The picture is in the viewfinder from its fifth drawing. */
export const seesAt = (n) => n === 5 || n === UP;

/** `step(now, open)` each frame, ms: which drawing it is on. Put away in the
 *  middle of coming up it is simply gone. */
export function createRise({ reduced = false } = {}) {
  let n = DOWN;
  let since = 0;
  return {
    step(now, open) {
      if (reduced) return (n = open ? UP : DOWN);
      if (open && (n === DOWN || n > UP)) {
        n = 1;
        since = now;
      } else if (!open && n > DOWN && n <= UP) {
        n = n === UP ? UP + 1 : DOWN;
        since = now;
      } else if (n !== UP && n !== DOWN && now - since >= DRAWING - 1) {
        // (One at a time: a slow frame holds a drawing, it does not skip one.)
        n = n === UP + 3 ? DOWN : n + 1;
        since = now;
      }
      return n;
    },
  };
}

/** The camera's counter, hours to frames, redrawn every second frame. */
export function counter(ms) {
  const f = Math.floor(Math.max(0, ms) / DRAWING);
  const two = (v) => String(v).padStart(2, "0");
  const s = Math.floor(f / 12);
  return `${two(Math.floor(s / 3600))}:${two(Math.floor(s / 60) % 60)}:${two(s % 60)}:${two((f % 12) * 2)}`;
}

/** The stamp's line: whose recording, how far in, and where to find it. */
export const stampLine = (t) => `ALI_YOUNES.bd  ·  ${fmt(t)}  ·  NIGHT CITY  ·  aliyounes.dev/braindance`.toUpperCase();

const CREAM = "#f7efdc";
const EDGE = "rgba(14, 20, 19, 0.86)";
const MONO = '"JetBrains Mono Variable", ui-monospace, monospace';

/** Everything the camera writes, over a picture `w` by `h`. */
export function drawMarks(ctx, w, h, { count, place, light, stamp }) {
  const s = h / 882;
  const inset = 26 * s;
  ctx.clearRect(0, 0, w, h);
  ctx.save();
  ctx.lineJoin = "round";
  // Each corner, and the cross in the middle: a dark edge, then the cream.
  const arm = 30 * s;
  const lines = new Path2D();
  for (const [x, y, dx, dy] of [[inset, inset, 1, 1], [w - inset, inset, -1, 1], [inset, h - inset, 1, -1], [w - inset, h - inset, -1, -1]]) {
    lines.moveTo(x + dx * arm, y);
    lines.lineTo(x, y);
    lines.lineTo(x, y + dy * arm);
  }
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    lines.moveTo(w / 2 + dx * 4 * s, h / 2 + dy * 4 * s);
    lines.lineTo(w / 2 + dx * 13 * s, h / 2 + dy * 13 * s);
  }
  ctx.strokeStyle = EDGE;
  ctx.lineWidth = 3.4 * s;
  ctx.stroke(lines);
  ctx.strokeStyle = CREAM;
  ctx.lineWidth = 1.5 * s;
  ctx.stroke(lines);

  const say = (text, x, y, font, align = "left") => {
    ctx.font = font;
    ctx.textAlign = align;
    ctx.strokeStyle = EDGE;
    ctx.lineWidth = 3.4 * s;
    ctx.strokeText(text, x, y);
    ctx.fillStyle = CREAM;
    ctx.fillText(text, x, y);
  };
  const near = inset + 16 * s;
  ctx.textBaseline = "top";
  say(count, near, near, `500 ${20 * s}px ${MONO}`);
  say(light.toUpperCase(), w - near, near, `500 ${20 * s}px ${MONO}`, "right");
  ctx.textBaseline = "alphabetic";
  say(place.toUpperCase(), near, h - near - 24 * s, `600 ${27 * s}px "Chakra Petch", sans-serif`);
  say(stamp, near, h - near - 1 * s, `500 ${13 * s}px ${MONO}`);
  ctx.restore();
}

/** A heavy shutter: the mirror goes up, the plate drops, and the body rings
 *  a little after it. */
export function createShutter(audio) {
  if (!audio) return () => {};
  const ac = audio.context;
  let noise = null;
  const through = (source, t, gain, dur, filter) => {
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.65 * gain, t + 0.002);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    (filter ? source.connect(filter) : source).connect(g).connect(audio.city);
    source.start(t);
    source.stop(t + dur + 0.02);
  };
  const knock = (t, from, to, dur, gain, type = "sine") => {
    const o = ac.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(from, t);
    o.frequency.exponentialRampToValueAtTime(to, t + dur);
    through(o, t, gain, dur);
  };
  const clack = (t, frequency, q, dur, gain) => {
    const s = ac.createBufferSource();
    s.buffer = noise;
    const f = ac.createBiquadFilter();
    f.type = "bandpass";
    f.frequency.value = frequency;
    f.Q.value = q;
    through(s, t, gain, dur, f);
  };
  return () => {
    if (!noise) {
      noise = ac.createBuffer(1, Math.round(ac.sampleRate * 0.25), ac.sampleRate);
      const d = noise.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t = ac.currentTime + 0.002;
    clack(t, 2600, 0.9, 0.028, 0.7);
    knock(t, 190, 90, 0.05, 0.3);
    clack(t + 0.074, 1250, 0.8, 0.055, 1);
    knock(t + 0.074, 128, 44, 0.16, 0.55);
    knock(t + 0.076, 873, 851, 0.09, 0.05, "triangle");
    knock(t + 0.079, 1390, 1364, 0.06, 0.03, "triangle");
  };
}
