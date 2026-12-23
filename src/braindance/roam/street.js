// src/braindance/roam/street.js: driving pays, with no gig on.
//
// A slide that is held, another car gone by within a hand's breadth, two
// wheels off the road, the shove out of a slide: each is a link. The second in
// a row makes it a chain, and there is a pot; every link is worth its own times
// how many there are. Leave it be for a few seconds and the pot is paid. Hit
// something hard and it cracks: half of it is gone, and half the chain. Hit
// something again before it is paid and so is the rest.
//
// The rules only, as in jobs.js: nothing drawn, no sound (gigs.js).
import { MOST } from "./jobs.js";

export const LINKS = { close: 50, slide: 50, shove: 60, lift: 80 };
export const ALIVE = 4; // seconds a chain waits for its next link
const SLIDE = 0.4; // seconds sideways that are the first link of a slide
const HELD = 1.1; // and every next one
const SHOWN = 1.5; // seconds what became of it is up
const CRACKED = 2; // seconds a cracked one is left at least, to be saved or read

export function createStreet() {
  // `state`: "" (nothing, or one link that nobody is told of), "on", "paid" or "lost".
  const s = { state: "", pot: 0, chain: 0, alive: 0, what: "", cracked: false };
  let slid = 0;
  let next = SLIDE;
  let up = 0;
  const clear = () => {
    Object.assign(s, { state: "", pot: 0, chain: 0, alive: 0, what: "", cracked: false });
    slid = 0;
    next = SLIDE;
  };
  return {
    s,
    /** The driving is over for now (somebody met, a gig, out of the car): what
     *  was in the pot, which is the player's. */
    settle() {
      const due = s.state === "on" ? s.pot : 0;
      clear();
      return due;
    },
    /**
     * `dt` seconds in which the car went at `pace`, `slip` radians to the way
     * it points, and: `shaved` how many cars it all but touched, `fired` how
     * hard a slide has just thrown it out (0..1), `lifted` whether two wheels
     * have just left the road, `hit` whether it has just hit something hard.
     * Gives back what happened, by name.
     */
    frame(dt, { pace = 0, slip = 0, shaved = 0, fired = 0, lifted = false, hit = false }) {
      const out = [];
      if (s.state === "paid" || s.state === "lost") {
        up -= dt;
        if (up <= 0) clear();
      }
      if (hit && s.state === "on" && !s.cracked) {
        s.pot = Math.round(s.pot / 20) * 10;
        s.chain = Math.floor(s.chain / 2);
        s.alive = Math.max(s.alive, CRACKED);
        s.what = "cracked";
        s.cracked = true;
        slid = 0;
        next = SLIDE;
        return ["cracked"];
      }
      if (hit) {
        const had = s.state === "on" ? s.pot : 0;
        if (had || s.state === "") clear();
        if (had) {
          s.state = "lost";
          s.pot = had;
          up = SHOWN;
          out.push("lost");
        }
        return out;
      }
      const link = (what) => {
        // (One that begins while the last is still being paid is the next.)
        if (s.state === "paid" || s.state === "lost") clear();
        s.chain++;
        s.pot += LINKS[what] * Math.min(MOST, s.chain);
        s.alive = ALIVE;
        s.what = what;
        if (s.chain > 1) {
          s.state = "on";
          out.push(what);
        }
      };
      const angle = Math.abs(slip);
      const loose = pace > 8 && angle > 0.17 && angle < 2.4;
      if (loose) {
        slid += dt;
        if (slid >= next) {
          link("slide");
          slid = 0;
          next = HELD;
        }
      } else {
        slid = 0;
        next = SLIDE;
      }
      for (let i = 0; i < shaved; i++) link("close");
      if (fired > 0.3) link("shove");
      if (lifted) link("lift");
      if (!s.chain || s.state === "paid" || s.state === "lost" || loose) return out;
      s.alive -= dt;
      if (s.alive > 0) return out;
      if (s.state !== "on") clear();
      else {
        s.state = "paid";
        up = SHOWN;
        out.push("paid");
      }
      return out;
    },
  };
}
