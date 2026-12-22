// src/braindance/roam/gigs.js: the gigs, played: offered by whoever has been
// found, counted in, seen, heard and paid for. The rules are jobs.js's, what is
// drawn in the city gig-marks.js's, and on the picture hud/Gig.jsx's.
import { bd, set } from "../store";
import { bank } from "../journal";
import { COUNT, GIGS, createJob, gigOf } from "./jobs";
import { createGigMarks } from "./gig-marks";
import { createChimes } from "./chimes";
import { stopOf } from "./people";
import { warm } from "./warm";

const NEAR = 52; // metres from whoever has it that a gig is offered
const STAYS = 11; // seconds its result is up

export function createGigs({ parts, leads, bikers, vehicle, smoke = null, crunch = null, kick = () => {}, audio, reduced = false, place }) {
  const marks = createGigMarks(parts.scene, parts.shared);
  void warm(parts, marks.mesh);
  const chimes = createChimes(audio);
  let job = null;
  let over = 0; // seconds its result has been up
  let turned = null; // the offer the player has driven away from
  let before = null; // who the guide was leading to
  let gone = [];
  let passes = null;
  let chased = false;
  const rack = [parts.smasher ? parts.smasher.at[0] : 0, 4.2, parts.smasher ? parts.smasher.at[2] : 0];

  const begin = (gig) => {
    if (!place(gig)) return false;
    before = bd.goal;
    let way = null;
    if (gig.to) {
      way = leads.wayTo(gig.to);
      if (!way) return false;
      leads.choose(gig.to);
    }
    if (gig.kind === "rockets") parts.smasher?.arrive();
    job = createJob(gig, { way, from: [rack[0], rack[2]] });
    over = 0;
    gone = [];
    passes = null;
    chased = false;
    bikers.hide();
    set({ gig: { id: gig.id, state: "count" } });
    chimes.play("tick");
    return true;
  };
  const stop = () => {
    if (job?.s.gig.kind === "chase") bikers.hide();
    job = null;
    marks.frame(null);
    if (before && !bd.met.includes(before)) leads.choose(before);
    else leads.next(bd.goal);
    before = null;
    set({ gig: null });
  };

  return {
    /** Whether one is being played: nobody else is found meanwhile. */
    get on() {
      return Boolean(job) && job.s.state !== "over";
    },
    /** Or its result is still up. */
    get busy() {
      return Boolean(job);
    },
    /** The car waits for the count. */
    get holds() {
      return job?.s.state === "count";
    },
    /** Whether the guide's arrows are wanted. */
    get led() {
      return !job || job.s.gig.kind === "run";
    },
    /** E: take what is offered, or the one just played again. */
    take() {
      if (job && job.s.state === "over") {
        const { gig } = job.s;
        const was = before;
        stop();
        if (begin(gig)) before = was;
        return true;
      }
      if (bd.gig?.state === "offer") return begin(gigOf(bd.gig.id));
      return false;
    },
    /** One by name, from the map. */
    play(id) {
      if (job) stop();
      return begin(gigOf(id));
    },
    /** X: leave it. */
    leave() {
      if (job) stop();
      else if (bd.gig) {
        turned = bd.gig.id;
        set({ gig: null });
      } else return false;
      return true;
    },
    /**
     * One frame of the player's `dt`: the `car` going (vx, vz), what the
     * passes have counted so far, whether it hit something hard, where the
     * player is, and whether they can be offered anything (`free`).
     */
    frame(dt, { car, velocity, count, hit, x, z, free }) {
      gone = gone.filter((g) => (g.age += dt) < 0.45);
      if (!job) {
        marks.frame(null, { gone });
        // Whoever is near, found, and has something not yet done; or, all
        // done, the first they have.
        const theirs = free ? GIGS.filter((g) => bd.met.includes(g.stop) && Math.hypot(stopOf(g.stop).at[0] - x, stopOf(g.stop).at[1] - z) < NEAR) : [];
        const gig = theirs.find((g) => !(g.id in bd.best)) ?? theirs[0] ?? null;
        if (!gig) turned = null;
        const id = gig && gig.id !== turned ? gig.id : null;
        if ((bd.gig?.id ?? null) !== id) {
          set({ gig: id && { id, state: "offer" } });
          if (id) chimes.play("offer");
        }
        return;
      }
      const { s } = job;
      const fresh = passes === null ? 0 : Math.max(0, count - passes);
      passes = count;
      // (Lost is a chase that was on and is not: whichever way it ended.)
      const chasing = bikers.pursuit.phase === "on";
      const lost = chased && !chasing;
      chased = chasing;
      const heard = job.frame(dt, { x: car.x, z: car.z, vx: velocity.x, vz: velocity.z, slip: car.slip, passed: fresh, hit, struck: bikers.events.filter((e) => e.what === "strike").length, lost });
      for (const what of heard) {
        if (what !== "over") chimes.play(what);
        if (what === "go") {
          set({ gig: { id: s.gig.id, state: "on" } });
        } else if (what === "gate") gone.push({ ...s.gates[s.gate - 1], age: 0 });
        else if (what === "landed" || what === "blown") {
          for (const r of s.rockets.filter((q) => q.done && !q.seen)) {
            r.seen = true;
            for (let i = 0; i < 4; i++) smoke?.puff(r.x + Math.cos(i * 1.6) * 1.5, 0, r.z + Math.sin(i * 1.6) * 1.5, Math.cos(i * 1.6), Math.sin(i * 1.6), 3, 1.5);
            const [dx, dz] = [car.x - r.x, car.z - r.z];
            const far = Math.hypot(dx, dz) || 1;
            if (r.hit) {
              crunch?.hit(0.9);
              if (!reduced) vehicle.push(velocity.x * 0.55 + (dx / far) * 7, velocity.z * 0.55 + (dz / far) * 7);
            }
            if (far < 26) kick(dx / far, dz / far, r.hit ? 1 : 0.6 * (1 - far / 26));
          }
        } else if (what === "over") {
          const { result } = s;
          chimes.play(result.won ? "won" : "failed");
          const best = result.won ? bank(s.gig, result) : false;
          if (s.gig.kind === "chase" && !result.won) bikers.hide();
          set({ gig: { id: s.gig.id, state: "over", result: { ...result, best } } });
        }
      }
      // (Asked until they come: they will not while the last two are still
      // leaving, and now and then they leave without a word.)
      if (s.gig.kind === "chase" && s.state === "on" && s.back <= 0 && bikers.pursuit.phase === "off") bikers.call();
      marks.frame(s, { gone, from: rack, car });
      // What the picture's figures read, without a render.
      const show = bd.job;
      show.clock = s.state === "count" ? Math.ceil(Math.max(s.clock, 0.001)) : COUNT;
      show.left = Math.max(0, s.left);
      show.points = Math.round(s.points);
      show.chain = s.chain;
      show.alive = s.alive;
      show.gate = s.gate;
      show.gates = s.gates.length;
      show.lives = Math.max(0, s.lives);
      show.wave = s.wave;
      show.far = s.far ?? 0;
      if (s.state === "over") {
        over += dt;
        if (over > STAYS || !free) stop();
      }
    },
    dispose() {
      marks.dispose();
      chimes.dispose();
      job = null;
      set({ gig: null });
    },
  };
}
