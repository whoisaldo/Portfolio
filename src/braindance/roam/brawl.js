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
// again, and it goes on until it is won or stop() is called. Won, they lie
// where they fell until the player has gone off and left them (or clear()).
//
// The picture goes with it (`tint`: sandevistan.js): green while Shift has
// them slowed, two flat tones for the last blow, and two more with the player
// down. `pace` is how fast everything goes meanwhile.
// `ground` is a map to stand on instead of the city's (a room's own): what
// nav.js's floor() and fits() are.
import { bd, emit, set } from "../store.js";
import { createFists, createRoadworks, createStar } from "../../world/brawlers.js";
import { createArasaka, createKatsuo, createMaelstrom, createPsycho } from "../../world/brawlers-cast.js";
import { PUNCHES, SLOWED, createFight, purse } from "./brawl-rules.js";
import { createBrawlSounds } from "./brawl-sounds.js";
import { WALK } from "./nav.js";
import { HITS } from "./shouts.js";

const TWOS = 1 / 12;
const AWAY = 24; // metres from where it began: it is over, and nobody's
const TOTENTANZ = [-80, -70];
const CHEST = 1.46;
const OUT = 0.22; // seconds the green takes over the frame, as at the wheel
const BACK = 0.3; // and to leave it
// The last blow: seconds it is drawn out over, at this much of the pace, and
// how many of them are in two tones.
const LAST = { long: 0.42, pace: 0.3, toned: 0.4 };
const ROAD = 1.15; // seconds the player's eye is on it
const LOW = 30; // of a hundred: his heart is heard
const BEAT = 0.95; // seconds between two of it
const LEFT = 12; // metres off, with their backs to them, that they are gone
const STEEL = ["#2fb8ff", "#f2f8ff"]; // what a guard strikes
const VOLT = ["#fcee0a", "#ffffff"]; // and one put up in time

const smooth = (k) => k * k * (3 - 2 * k);

// (`feet`: () => the walker, who is made after the scene over the city is warm.
// `hush`: the Sandevistan's sound, on or off. `won`: what is due for it.)
export function createBrawl({ nav, feet, picture, shouts, smoke = null, audio = null, reduced = false, tint = () => {}, hush = () => {}, won = () => {} }) {
  const casts = new Map();
  const troupes = new Map();
  const fists = createFists(picture, { reduced });
  const star = createStar(picture);
  const sounds = createBrawlSounds(audio);
  let fight = null;
  let troupe = null;
  let who = null;
  let result = null;
  let from = [0, 0];
  let clock = 0;
  let theirs = 0; // seconds, as they have them
  let drawn = -1;
  let long = 0; // seconds it has been going on
  let falls = 0; // times the player has been down in it
  let lying = false; // it is won, and they are there yet
  let lower = 0; // seconds the player's hands still take to come down
  // The picture: how far over it, in what, and seconds since the last blow.
  let k = 0;
  let look = "slow";
  let last = Infinity;
  let slowed = false;
  let beat = 0;
  // The lens, knocked: which way over the ground, how hard, how long since.
  const kick = { x: 0, z: 0, k: 0, t: 1 };
  let slows = true;
  let low = 0; // how far down the player's eye is, 0..1
  const live = { hp: 100, slow: 1, slowed: false, hurt: 0, side: 0, beat: false, foes: [] };

  const cast = (id, entry) => casts.set(id, entry);
  cast("roadworks", { name: "Roadworks", tough: 9, each: 50, make: createRoadworks });
  // (Katsuo is back in his seat when it is over: class.js. And nobody pays for
  // him, nor for a man who has lost his mind.)
  cast("katsuo", { name: "Katsuo Tanaka", tough: 10, gone: true, make: createKatsuo });
  cast("maelstrom", { name: "Maelstrom", tough: 8, each: 50, make: createMaelstrom });
  cast("psycho", { name: "Cyberpsycho", tough: 16, make: createPsycho });
  cast("arasaka", { name: "Arasaka", tough: 9, each: 50, make: createArasaka });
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

  const over = () => {
    fight = null;
    listen(false);
    star.clear();
    low = 0;
    kick.t = 1;
    set({ brawl: null });
  };
  /** Off, and nothing of it left. (One that is won is over: they lie on.) */
  const stop = () => {
    if (!fight) return;
    over();
    troupe?.hide();
    fists.show(false);
  };
  const clear = () => {
    stop();
    if (lying) troupe?.hide();
    lying = false;
    if (lower) fists.show(false);
    lower = 0;
    k = 0;
    last = Infinity;
    tint(0);
  };

  // (`implant`: whether Shift slows them. It does not, for whoever has none yet.)
  const start = ({ who: whom = "roadworks", count = 1, at, y = 0, ground = nav, implant = true } = {}) => {
    if (!casts.has(whom)) {
      if (import.meta.env?.DEV) console.warn(`brawl: nobody has cast "${whom}" (brawl.cast)`);
      return false;
    }
    clear();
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
    for (const f of fight.foes) f.yaw = Math.atan2(p.x - f.x, p.z - f.z);
    from = [p.x, p.z];
    drawn = -1;
    long = falls = beat = 0;
    troupe.show(spots.length);
    fists.show(true);
    listen(true);
    slows = implant;
    live.foes = fight.foes.map((f) => ({ share: 1, state: f.state }));
    Object.assign(live, { hp: 100, slow: 1, slowed: false, hurt: 0, beat: false });
    set({ brawl: { who: whom, name, count: spots.length, state: "on", implant }, brawlNow: live });
    emit("brawl", { state: "begin", who: whom });
    return true;
  };

  /** What a frame's events look and sound like. */
  const tell = (e, p) => {
    const f = e.foe;
    if (e.what === "swing") sounds.swing(e.punch === 2);
    else if (e.what === "winds") sounds.winds();
    else if (e.what === "swings") sounds.swings();
    else if (e.what === "full") sounds.full();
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
      if (e.last) {
        sounds.last();
        last = 0;
      }
      smoke?.puff(f.x, f.y, f.z, -Math.sin(f.yaw), -Math.cos(f.yaw), 5, 1.1);
    } else if (e.what === "hurt") {
      if (fight.you.hp > 0) sounds.hurt();
      knock(p.x - f.x, p.z - f.z, 0.13);
      fists.knock(0.16);
      // Which side of the picture it came in at: 1 the right.
      live.hurt++;
      live.side = Math.sin(p.yaw - Math.atan2(f.x - p.x, f.z - p.z));
    } else if (e.what === "floored") {
      falls++;
      sounds.floored();
      set({ brawl: { ...bd.brawl, state: "down" } });
    } else if (e.what === "blocked" || e.what === "parried") {
      const just = e.what === "parried";
      sounds[just ? "parry" : "block"]();
      if (!just) knock(p.x - f.x, p.z - f.z, 0.03);
      fists.knock(just ? 0.04 : 0.09);
      const d = Math.hypot(f.x - p.x, f.z - p.z) || 1;
      star.burst(p.x + ((f.x - p.x) / d) * 0.62, p.y + 1.56, p.z + ((f.z - p.z) / d) * 0.62, just ? 0.7 : 0.38, just ? VOLT : STEEL);
    }
  };

  return {
    cast,
    start,
    stop,
    clear,
    /** Once a frame, before any of it moves: how fast the player goes in it,
     *  of `dt` seconds. (`who` is wherever the player is, on foot or not.) */
    pace(dt, who) {
      const you = fight?.you;
      last += dt;
      if (slowed !== Boolean(you?.slow)) {
        slowed = !slowed;
        hush(slowed);
      }
      const down = Boolean(you) && you.down >= 0 && you.down < ROAD;
      if (down || slowed) look = down ? "down" : "slow";
      k = Math.min(1, Math.max(0, k + (down || slowed ? dt / (reduced ? BACK : down ? 0.01 : OUT) : -dt / BACK)));
      if (last < LAST.toned && !reduced) {
        k = 0;
        tint(1, "last", bd.light);
      } else tint(k, look, bd.light);
      if (lying) {
        const [dx, dz] = [from[0] - who.x, from[1] - who.z];
        const far = Math.hypot(dx, dz);
        if (far > LEFT && (dx * Math.sin(who.heading) + dz * Math.cos(who.heading) < 0 || far > LEFT * 4)) clear();
      }
      return last < LAST.long ? LAST.pace : 1;
    },
    /** And how fast the world does, of that. */
    get world() {
      return look === "slow" ? 1 - (1 - SLOWED) * smooth(k) : 1;
    },
    get on() {
      return Boolean(fight);
    },
    get result() {
      return result;
    },
    /** Something of it to draw (picture.js's `drawn`). */
    get shown() {
      return Boolean(fight) || lying || lower > 0;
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
      if (!fight) {
        if (!lower) return;
        lower = Math.max(0, lower - dt);
        if (lower) fists.frame(dt, null, pose, {});
        else fists.show(false);
        return;
      }
      const p = feet().w;
      if (Math.hypot(p.x - from[0], p.z - from[1]) > AWAY) {
        stop();
        return;
      }
      clock += dt;
      long += dt;
      const events = fight.step(dt, p);
      const { you, foes } = fight;
      theirs += dt * (you.slow ? SLOWED : 1);
      for (const e of events) tell(e, p);
      // Held on twos; a blow is on the drawing it begins on.
      const tick = Math.floor(clock / TWOS);
      const snap = events.some((e) => e.foe);
      if (tick !== drawn || snap) {
        for (const f of foes) troupe.pose(f, theirs, drawn < 0, you.slow);
        drawn = tick;
      }
      for (const f of foes) troupe.place(f);
      // The eye: down with the player, and knocked.
      const to = you.down < 0 ? 0 : you.down < ROAD ? 1 : 0;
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
      live.slowed = you.slow;
      // His own heart, when there is little left of him.
      beat = you.hp <= LOW && you.down < 0 ? beat + dt : 0;
      if (beat > BEAT) beat -= BEAT;
      if (beat > 0 && beat <= dt) sounds.heart();
      live.beat = beat > 0 && beat < 0.17;
      foes.forEach((f, i) => {
        live.foes[i].share = Math.max(0, f.hp / casts.get(who).tough);
        live.foes[i].state = f.state;
      });
      const end = events.find((e) => e.what === "won" || e.what === "lost");
      if (!end) return;
      result = end.what;
      const whom = who;
      if (end.what === "lost") set({ brawl: { ...bd.brawl, state: "again" } });
      else {
        const { name, each = 0, gone = false } = casts.get(whom);
        const count = foes.length;
        from = [foes[0].x, foes[0].z];
        over();
        lying = !gone;
        if (gone) troupe.hide();
        lower = 0.4;
        const pay = purse(each, count, falls);
        if (pay) sounds.paid();
        if (pay) won({ name, count, value: long, pay });
      }
      sounds.end(end.what === "won");
      emit("brawl", { state: end.what, who: whom });
    },
    dispose() {
      clear();
      for (const t of troupes.values()) t.dispose();
      fists.dispose();
      star.dispose();
      sounds.dispose();
      if (bd.brawl) set({ brawl: null });
    },
  };
}
