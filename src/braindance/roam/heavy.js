// src/braindance/roam/heavy.js: the Cyberskeleton, worn: in a room that is made
// for it (plans.js `heavy`) the player's feet are its feet, and the picture is
// over its right shoulder. Hold the mouse, or Space, and whatever is looked at
// comes off the ground; let go, and it weighs what a house does.
//
// heavy-rules.js is what that does; this is the hand on it, the lens and the
// noise. world/inside/badlands.js draws it from `hands`.
//
//   heavy.start(plan.heavy, where), heavy.stop(), heavy.on
//   emit("crush", { down, of, done })   each time any of them go down
//   bd.worn { slips, short }, bd.wornNow { strain }   hud/Worn.jsx has it seen
import { bd, emit, set } from "../store.js";
import { createPull, falls, wide } from "./heavy-rules.js";
import { ASIDE, BACK, OVER } from "../../world/inside/skeleton-places.js";

const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

export function createHeavy({ feet, chimes, reduced = false }) {
  let pull = null;
  let held = false;
  let at = [0, 0]; // where its room is in the city: the rules are told in the room's own metres
  let shake = 0;
  let turned = 0;
  let shorts = 0; // pulls in a row that were too short
  let told = 0; // seconds that is still said
  const hands = { him: [0, 0], faces: 0, you: null, foes: null, blows: [], slam: 0, walk: 0, pace: 0, wide: wide(0) };

  const mouse = (event) => {
    if (!pull || !document.pointerLockElement || event.button !== 0) return;
    held = event.type === "mousedown";
    event.preventDefault();
    event.stopPropagation();
  };
  const press = (event) => {
    if (pull && document.pointerLockElement) event.stopPropagation();
  };
  const key = (event) => {
    if (!pull || bd.atlas || event.code !== "Space") return;
    held = event.type === "keydown";
    event.preventDefault();
  };
  const loose = () => {
    held = false;
  };
  const listen = (on) => {
    const way = on ? "addEventListener" : "removeEventListener";
    for (const type of ["mousedown", "mouseup"]) window[way](type, mouse, true);
    window[way]("pointerdown", press, true);
    for (const type of ["keydown", "keyup"]) window[way](type, key, true);
    window[way]("blur", loose);
  };

  const heavy = {
    /** There is somebody left to use it on. */
    get on() {
      return Boolean(pull);
    },
    /** The controller's trigger. */
    hold(is) {
      held = Boolean(pull) && is;
    },
    /** What the room draws, or null before any of it. */
    get hands() {
      return hands.foes ? hands : null;
    },
    start({ waves, keep = null }, where) {
      if (pull) return;
      pull = createPull(waves, { keep });
      at = where;
      held = false;
      Object.assign(hands, { you: pull.you, foes: pull.foes, blows: [], slam: 0 });
      turned = feet().w.yaw;
      shorts = told = 0;
      set({ worn: { slips: false, short: false } });
      listen(true);
    },
    /** `clear`: and nothing is left of it (another room, another time). */
    stop(clear = false) {
      if (pull) {
        listen(false);
        set({ worn: null });
      }
      pull = null;
      held = false;
      if (hands.you) hands.you.held = false;
      if (clear) hands.foes = hands.you = null;
    },
    /** After the walker has given the lens its `pose`: over the shoulder. */
    frame(dt, pose, { inside, slow = false }) {
      if (!inside) return;
      const w = feet().w;
      const [fx, fz] = [Math.sin(w.yaw), Math.cos(w.yaw)];
      hands.him[0] = w.x - at[0];
      hands.him[1] = w.z - at[1];
      turned += wrap(w.yaw - turned) * (1 - Math.exp(-dt * 6));
      hands.faces = turned;
      hands.walk = w.walked;
      hands.pace += (Math.min(1, w.speed / 2.3) - hands.pace) * (1 - Math.exp(-dt * 8));
      // Its own weight, once a step (a step of that is more than two metres).
      const beat = reduced ? 0 : 0.035 * hands.pace * Math.abs(Math.sin(w.walked * 0.575)) ** 6;
      const { position: p, target: t } = pose;
      const [rx, rz] = [-fz, fx];
      const up = OVER - 1.65 - 0.9 * Math.sin(w.pitch) - beat;
      const [mx, my, mz] = [rx * ASIDE - fx * BACK, up, rz * ASIDE - fz * BACK];
      for (const q of [p, t]) {
        q.x += mx;
        q.y += my;
        q.z += mz;
      }
      if (shake > 0.001) {
        shake *= Math.exp(-dt * 7);
        const k = shake * (reduced ? 0 : 1);
        const s = performance.now() / 1000;
        p.y += k * Math.sin(s * 61);
        t.y += k * 0.6 * Math.sin(s * 61);
        p.x += k * 0.6 * Math.sin(s * 47);
      }
      hands.slam = Math.max(0, hands.slam - dt * 2.6);
      // (It is over with the last blow: those it was for have still to fall.)
      if (!pull) for (const f of hands.foes ?? []) if (f.state === "down") falls(f, dt);
      if (!pull || slow) return;
      const ray = [t.x - p.x, t.y - p.y, t.z - p.z];
      const l = Math.hypot(...ray) || 1;
      const events = pull.step(dt, { eye: [p.x - at[0], p.y, p.z - at[1]], ray: ray.map((c) => c / l), held, him: hands.him });
      hands.wide = wide(pull.you.charge);
      bd.wornNow.strain = pull.you.strain;
      told = Math.max(0, told - dt);
      for (const e of events) {
        if (e.what === "slam") {
          hands.blows.push(e);
          hands.slam = 1;
          shake = 0.05 + 0.16 * e.charge;
          chimes.play(e.down.some((f) => f.kind !== "man") ? "boom" : "slam");
          shorts = e.short ? shorts + 1 : e.down.length ? 0 : shorts;
          if (e.short && shorts > 1) told = 2.6;
          if (e.down.length) told = 0;
          if (e.down.length) emit("crush", { down: pull.you.down, of: pull.foes.length, done: false });
        } else if (e.what === "slips") {
          shake = 0.12;
          chimes.play("slips");
        } else if (e.what === "wave" && e.n > 0) chimes.play("maxtac");
        else if (e.what === "done") {
          this.stop();
          emit("crush", { down: hands.you.down, of: hands.foes.length, done: true });
          return;
        }
      }
      const [slips, short] = [pull.you.slips > 0, told > 0];
      if (bd.worn?.slips !== slips || bd.worn?.short !== short) set({ worn: { slips, short } });
    },
    dispose() {
      this.stop(true);
    },
  };
  return heavy;
}
