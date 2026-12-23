// src/braindance/roam/brawl.js: fists, on foot in free roam.
//
// brawl-rules.js is the fight; this is what is seen, heard and pressed. A
// click is a punch, the right button or Space holds a guard, Shift slows them.
// Whoever is fought comes from a cast:
//
//   brawl.cast("somebody", { name: "Somebody", tough: 5, make: (picture, { reduced }) => troupe })
//
// where the troupe has show(n), pose(f, clock, snap), place(f), hide() and
// dispose() (brawlers.js, createRoadworks: `f` is one of the rules' foes, and
// poseOf turns it into an angle for each joint, for any figure with an arm
// that bends at the shoulder and the elbow). Roadworks are here from the start.
//
//   brawl.start({ who, count, at: [x, z], y, ground })   false if it cannot be
//   brawl.on, brawl.result ("won" | "lost" | null), brawl.stop()
//   emit("brawl", { state: "begin" | "won" | "lost", who })
//
// Lost is not the end of it: the player gets up, they are all on their feet
// again, and it goes on until it is won or stop() is called.
// `ground` is a map to stand on instead of the city's (a room's own): what
// nav.js's floor() and fits() are.
import { bd, emit, set } from "../store.js";
import { createFists, createRoadworks, createStar } from "../../world/brawlers.js";
import { createArasaka, createKatsuo, createMaelstrom, createPsycho } from "../../world/brawlers-cast.js";
import { PUNCHES, createFight } from "./brawl-rules.js";
import { createBrawlSounds } from "./brawl-sounds.js";
import { WALK } from "./nav.js";
import { HITS } from "./shouts.js";

const TWOS = 1 / 12;
const AWAY = 24; // metres from where it began: it is over, and nobody's
const TOTENTANZ = [-80, -70];
const CHEST = 1.46;

// (`feet`: () => the walker, who is made after the scene over the city is warm.)
export function createBrawl({ nav, feet, picture, shouts, smoke = null, audio = null, reduced = false }) {
  const casts = new Map();
  const troupes = new Map();
  const fists = createFists(picture);
  const star = createStar(picture);
  const sounds = createBrawlSounds(audio);
  let fight = null;
  let troupe = null;
  let who = null;
  let result = null;
  let from = [0, 0];
  let clock = 0;
  let drawn = -1;
  // The lens, knocked: which way over the ground, how hard, how long since.
  const kick = { x: 0, z: 0, k: 0, t: 1 };
  let slows = true;
  let low = 0; // how far down the player's eye is, 0..1
  const live = { hp: 100, slow: 1, foes: [] };

  const cast = (id, entry) => casts.set(id, entry);
  cast("roadworks", { name: "Roadworks", tough: 9, make: createRoadworks });
  cast("katsuo", { name: "Katsuo Tanaka", tough: 10, make: createKatsuo });
  cast("maelstrom", { name: "Maelstrom", tough: 8, make: createMaelstrom });
  cast("psycho", { name: "Cyberpsycho", tough: 16, make: createPsycho });
  cast("arasaka", { name: "Arasaka", tough: 9, make: createArasaka });
  const troupeOf = (id) => {
    if (!troupes.has(id)) troupes.set(id, casts.get(id).make(picture, { reduced }));
    return troupes.get(id);
  };
  // (Made now, so its programs are built with the rest of the scene over the
  // city and not in the middle of the first fight: picture.js, warm.)
  troupeOf("roadworks");

  // ---- the hands on the mouse ----
  const mouse = (event) => {
    if (!fight || !document.pointerLockElement) return;
    const down = event.type === "mousedown";
    if (event.button === 0 && down) fight.punch();
    else if (event.button === 2) fight.guard(down);
    event.preventDefault();
    event.stopPropagation();
  };
  const press = (event) => {
    if (fight && document.pointerLockElement) event.stopPropagation();
  };
  const menu = (event) => fight && event.preventDefault();
  const key = (event) => {
    if (!fight || bd.atlas || event.code !== "Space" || event.repeat) return;
    fight.guard(event.type === "keydown");
    event.preventDefault();
  };
  const listen = (on) => {
    const way = on ? "addEventListener" : "removeEventListener";
    for (const type of ["mousedown", "mouseup"]) window[way](type, mouse, true);
    window[way]("pointerdown", press, true);
    window[way]("contextmenu", menu, true);
    for (const type of ["keydown", "keyup"]) window[way](type, key, true);
  };

  const knock = (x, z, k) => {
    if (reduced) return;
    const l = Math.hypot(x, z) || 1;
    Object.assign(kick, { x: x / l, z: z / l, k, t: 0 });
  };

  const stop = () => {
    if (!fight) return;
    fight = null;
    listen(false);
    troupe?.hide();
    fists.show(false);
    star.clear();
    low = 0;
    kick.t = 1;
    set({ brawl: null });
  };

  // (`implant`: whether Shift slows them. It does not, for whoever has none yet.)
  const start = ({ who: whom = "roadworks", count = 1, at, y = 0, ground = nav, implant = true } = {}) => {
    if (!casts.has(whom)) {
      if (import.meta.env?.DEV) console.warn(`brawl: nobody has cast "${whom}" (brawl.cast)`);
      return false;
    }
    stop();
    const p = feet().w;
    const [cx, cz] = at ?? [p.x + Math.sin(p.yaw) * 3, p.z + Math.cos(p.yaw) * 3];
    const n = Math.min(4, Math.max(1, Math.round(count)));
    const stands = (x, z, h) => (ground.fits(x, z, 0.26, h, WALK, 0.42, true) ? ground.floor(x, z, h, WALK, 0.42) : NaN);
    // Round `at`, wherever there is a floor and nobody yet.
    const spots = [];
    for (let i = 0; i < 40 && spots.length < n; i++) {
      const r = n > 1 || i ? 0.7 + 0.09 * i : 0;
      const a = i * 2.4;
      const [x, z] = [cx + Math.sin(a) * r, cz + Math.cos(a) * r];
      const h = stands(x, z, y);
      if (h === h && spots.every(([sx, , sz]) => Math.hypot(sx - x, sz - z) > 0.9) && Math.hypot(x - p.x, z - p.z) > 1.1) spots.push([x, h, z]);
    }
    if (!spots.length) return false;
    const { name, tough = 5 } = casts.get(whom);
    who = whom;
    result = null;
    troupe = troupeOf(whom);
    fight = createFight({ spots, tough, ground: stands });
    from = [p.x, p.z];
    drawn = -1;
    troupe.show(spots.length);
    fists.show(true);
    listen(true);
    slows = implant;
    live.foes = fight.foes.map((f) => ({ share: 1, state: f.state }));
    set({ brawl: { who: whom, name, count: spots.length, state: "on", implant }, brawlNow: live });
    emit("brawl", { state: "begin", who: whom });
    return true;
  };

  /** What a frame's events look and sound like. */
  const tell = (e, p) => {
    const f = e.foe;
    if (e.what === "swing") sounds.swing(e.punch === 2);
    else if (e.what === "winds") sounds.winds();
    else if (e.what === "hit") {
      const d = Math.hypot(f.x - p.x, f.z - p.z) || 1;
      const [dx, dz] = [(f.x - p.x) / d, (f.z - p.z) / d];
      sounds.hit(e.heavy);
      star.burst(f.x - dx * 0.24, f.y + (e.heavy ? 1.55 : CHEST), f.z - dz * 0.24, e.heavy ? 1.5 : 0.85);
      knock(dx, dz, e.heavy ? 0.075 : 0.022);
      if (e.heavy) {
        const side = e.punch === 1 ? 1 : -1;
        if (!reduced) shouts.say(HITS, f.x - dz * 0.75 * side, f.y + 1.95, f.z + dx * 0.75 * side, { side, big: 0.5 });
        smoke?.puff(f.x, f.y, f.z, dx, dz, 3, 0.7);
      }
    } else if (e.what === "fall") {
      sounds.fall();
      smoke?.puff(f.x, f.y, f.z, -Math.sin(f.yaw), -Math.cos(f.yaw), 5, 1.1);
    } else if (e.what === "hurt" || e.what === "floored") {
      sounds.hurt();
      knock(p.x - f.x, p.z - f.z, 0.13);
    } else if (e.what === "blocked") {
      sounds.block();
      knock(p.x - f.x, p.z - f.z, 0.03);
    } else if (e.what === "parried") {
      sounds.parry();
      star.burst(f.x + (p.x - f.x) * 0.45, f.y + 1.45, f.z + (p.z - f.z) * 0.45, 0.7);
    }
  };

  return {
    cast,
    start,
    stop,
    get on() {
      return Boolean(fight);
    },
    get result() {
      return result;
    },
    /** Something of it to draw (picture.js's `drawn`). */
    get shown() {
      return Boolean(fight);
    },
    get fight() {
      return fight;
    },
    /** The controller's triggers. */
    punch: () => fight?.punch(),
    guard: (up) => fight?.guard(up),
    /** Where it is, for whoever is passing to keep out of: [x, z], or null. */
    get where() {
      return fight ? [feet().w.x, feet().w.z] : null;
    },
    /** B, on foot: whoever is about. Maelstrom at the Totentanz's door, once
     *  they are cast; Roadworks anywhere else there is room. */
    ask() {
      if (fight) return false;
      const p = feet().w;
      const theirs = casts.has("maelstrom") && Math.hypot(p.x - TOTENTANZ[0], p.z - TOTENTANZ[1]) < 45;
      return start({ who: theirs ? "maelstrom" : "roadworks", count: 3, y: p.y });
    },
    /** Before the walker steps: Shift is not running now, and nobody walks
     *  lying down. */
    steer(stride) {
      if (!fight) return;
      fight.slow(slows && stride.run);
      stride.run = false;
      if (fight.you.down >= 0) stride.ahead = stride.side = 0;
    },
    /** After the walker has given the lens its `pose`. */
    frame(dt, pose) {
      if (!fight) return;
      const p = feet().w;
      if (Math.hypot(p.x - from[0], p.z - from[1]) > AWAY) {
        stop();
        return;
      }
      clock += dt;
      const events = fight.step(dt, p);
      const { you, foes } = fight;
      for (const e of events) tell(e, p);
      // Held on twos; a blow is on the drawing it begins on.
      const tick = Math.floor(clock / TWOS);
      const snap = events.some((e) => e.foe);
      if (tick !== drawn || snap) {
        for (const f of foes) troupe.pose(f, clock, drawn < 0);
        drawn = tick;
      }
      for (const f of foes) troupe.place(f);
      // The eye: down with the player, and knocked.
      const to = you.down < 0 ? 0 : you.down < 1.15 ? 1 : 0;
      low += (to - low) * (1 - Math.exp(-dt * (to ? 9 : 5)));
      for (const at of [pose.position, pose.target]) at.y -= low * 1.12;
      if (kick.t < 0.3) {
        kick.t += dt;
        const k = kick.k * Math.exp(-kick.t * 13) * Math.cos(kick.t * 26);
        for (const [at, share] of [[pose.position, 1], [pose.target, 0.45]]) {
          at.x += kick.x * k * share;
          at.z += kick.z * k * share;
        }
        pose.target.y -= kick.k * 0.5 * Math.exp(-kick.t * 13);
      }
      fists.frame(dt, you, pose, { sway: p.walked, blows: PUNCHES });
      star.frame(dt, pose);
      live.hp = you.hp;
      live.slow = you.charge;
      foes.forEach((f, i) => {
        live.foes[i].share = Math.max(0, f.hp / casts.get(who).tough);
        live.foes[i].state = f.state;
      });
      const end = events.find((e) => e.what === "won" || e.what === "lost");
      if (!end) return;
      result = end.what;
      const whom = who;
      if (end.what === "won") stop();
      sounds.end(end.what === "won");
      emit("brawl", { state: end.what, who: whom });
    },
    dispose() {
      stop();
      for (const t of troupes.values()) t.dispose();
      fists.dispose();
      star.dispose();
      sounds.dispose();
      if (bd.brawl) set({ brawl: null });
    },
  };
}
