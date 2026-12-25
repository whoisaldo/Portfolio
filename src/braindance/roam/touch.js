// src/braindance/roam/touch.js: things in the street somebody on foot can put
// a hand to. One key, E: a can out of a machine, a skewer or a bowl over a
// counter, a seat on a bench. It is held for a few seconds, with a sound of its
// own, and nothing about it stops anybody walking.
//
// The machines, carts and benches are the city's own props (crowd.js, things);
// the stalls are Kabuki Market's. E is the story's first, then a door's, a
// gig's, and only then this (roam.js, key; Touch.jsx).
//
// Also here: what is said near by. Whoever is behind a counter says a word over
// it, and a fight has a few people round it who have something to say.
import { bd, set } from "../store.js";
import { createHeld } from "../../world/held.js";
import { PAVE, STALLS, WALL } from "../../world/kabuki-places.js";
import { createTouchSounds } from "./touch-sounds.js";
import { TOUCH } from "./touch-words.js";

export const REACH = 1.5; // metres from a thing's front
export const LONG = { can: 4.2, coffee: 4.6, skewer: 4.2, bowl: 5.4, slice: 4.2, capsule: 3 };
const CELL = 12;
const SEAT = 1.14; // the eye over a bench's foot, sitting
const SAID = 2.6; // seconds a word is up
// What each trade in the market hands over; the rest sell nothing to eat.
const TRADE = { knj: "bowl", noodles: "bowl", buckaslice: "slice", yakitori: "skewer", bunraku: "coffee", roasters: "coffee", fish: "skewer", fruit: "can" };

/** Where to stand for each thing: in front of it, looking at it. */
export function spotsOf(things = [], stalls = STALLS) {
  const spots = things.map((t) => {
    const out = (t.deep ?? 0.4) + (t.what === "bench" ? 0.1 : 0.35);
    return { ...t, fx: t.x + Math.sin(t.yaw) * out, fz: t.z + Math.cos(t.yaw) * out };
  });
  for (const { side, z, trade } of stalls) {
    if (TRADE[trade]) spots.push({ what: TRADE[trade], stall: true, x: side * (WALL - 1.4), y: PAVE, z, yaw: side > 0 ? -Math.PI / 2 : Math.PI / 2, fx: side * (WALL - 2.35), fz: z });
  }
  return spots;
}

/** Those spots by where they are, and the one somebody at (x, y, z) looking
 *  along `yaw` can reach, or null. */
export function reachOf(spots) {
  const cells = new Map();
  const key = (x, z) => `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
  for (const s of spots) {
    const k = key(s.fx, s.fz);
    cells.set(k, [...(cells.get(k) ?? []), s]);
  }
  return ({ x, y, z, yaw }) => {
    let best = null;
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        for (const s of cells.get(key(x + i * CELL, z + j * CELL)) ?? []) {
          const d = Math.hypot(s.fx - x, s.fz - z);
          if (d > REACH || Math.abs(s.y - y) > 1) continue;
          const l = Math.hypot(s.x - x, s.z - z) || 1;
          const facing = ((s.x - x) * Math.sin(yaw) + (s.z - z) * Math.cos(yaw)) / l;
          if (facing < 0.55) continue;
          if (!best || d < best.d) best = { s, d };
        }
      }
    }
    return best?.s ?? null;
  };
}

export function createTouch({ things, feet, picture, audio = null, random = Math.random }) {
  const held = createHeld(picture);
  const sounds = createTouchSounds(audio);
  let reach = null;
  let known = null;
  let has = null; // { what, t, sips }
  let seat = null; // the bench, and how far down on it, 0..1
  let near = null;
  let look = 0;
  let since = 0; // of what was last said
  let next = 1.2; // seconds of a fight until somebody says something
  const last = {};

  /** One of a list, and never the one before. */
  const pick = (id) => {
    const list = TOUCH.says[id];
    let n = Math.floor(random() * list.length);
    if (n === last[id]) n = (n + 1) % list.length;
    last[id] = n;
    return list[n];
  };
  const say = (id) => {
    since = 0;
    set({ heard: pick(id) });
  };
  const offer = (what) => bd.touch !== what && set({ touch: what });
  const stop = () => {
    has = seat = near = null;
    held.show(null);
    offer(null);
    if (bd.heard) set({ heard: null });
  };

  return {
    get shown() {
      return Boolean(has);
    },
    get sitting() {
      return Boolean(seat);
    },
    get holding() {
      return has?.what ?? null;
    },
    /** Every spot there is (the tests, and the harness). */
    get spots() {
      return spotsOf(things() ?? []);
    },
    stop,
    /** E. */
    yes() {
      if (!near || has) return;
      if (near.what === "bench") {
        const w = feet().w;
        seat = { s: near, down: 0 };
        w.yaw = near.yaw;
        w.pitch = 0;
        sounds.sit();
      } else {
        has = { what: near.what, t: 0, sips: 0 };
        held.show(near.what);
        sounds.take(near.what);
        if (near.stall || ["skewer", "bowl"].includes(near.what)) say("counter");
      }
      offer(null);
    },
    /** Before the walker steps: whoever sets off gets up. */
    steer(stride) {
      if (seat && (stride.ahead || stride.side)) seat = null;
    },
    /** After the walker has given the lens its `pose`. */
    frame(dt, pose, { fight = null, inside = false } = {}) {
      since += dt;
      if (bd.heard && since > SAID) set({ heard: null });
      if (fight) {
        // (Hands full, or sitting: not in a fight.)
        if (has || seat) stop();
        offer(null);
        next -= dt;
        if (next <= 0 && !inside) {
          say("fight");
          next = 4 + 3 * random();
        }
        return;
      }
      next = 1.2;
      if (has) {
        has.t += dt;
        const long = LONG[has.what];
        // Twice to the mouth (held.js): heard as it gets there.
        for (const [n, at] of [[0, 0.4], [1, 0.75]]) {
          if (has.what !== "capsule" && has.sips === n && has.t > long * at) {
            has.sips++;
            sounds.sip(has.what);
          }
        }
        held.frame(has.t, long, pose);
        if (has.t >= long) {
          sounds.done(has.what);
          has = null;
          held.show(null);
        }
      }
      // (Taken somewhere else by the story, or through a door.)
      if (seat && Math.hypot(feet().w.x - seat.s.x, feet().w.z - seat.s.z) > 3) seat = null;
      if (seat) {
        seat.down += (1 - seat.down) * (1 - Math.exp(-dt * 7));
        const { s, down } = seat;
        const at = [s.x + Math.sin(s.yaw) * 0.12, s.y + SEAT, s.z + Math.cos(s.yaw) * 0.12];
        const by = [at[0] - pose.position.x, at[1] - pose.position.y, at[2] - pose.position.z].map((v) => v * down);
        for (const p of [pose.position, pose.target]) {
          p.x += by[0];
          p.y += by[1];
          p.z += by[2];
        }
      }
      // What is in front of them, looked for six times a second.
      look -= dt;
      if (look > 0) return;
      look = 0.16;
      const list = things();
      if (list !== known || !reach) {
        known = list;
        reach = reachOf(spotsOf(list ?? []));
      }
      near = has || seat || bd.use || bd.near || bd.gig ? null : reach(feet().w);
      offer(near ? near.what : null);
    },
    dispose() {
      stop();
      held.dispose();
      sounds.dispose();
    },
  };
}
