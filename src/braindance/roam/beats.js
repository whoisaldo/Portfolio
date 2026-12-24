// src/braindance/roam/beats.js: when a hit stops the picture, and for how
// long it is a drawing.
//
// A hard hit is drawn: the frame goes to two flat tones for no more than
// 0.09 s, the world runs at a tenth of its speed under it and for 0.12 s
// after it, and then it goes on. That frame is the only thing in free roam
// that goes from dark to light all at once, so this is also where the rule
// lives that it cannot do it often enough to hurt anyone: one every 1.2
// seconds, whatever is hit.
export const HARD = 45 / 3.6; // m/s two things have to meet at
export const HOLD = 0.12; // seconds the world is all but still, after
export const SLOW = 0.1; // of its speed, meanwhile
export const DRAWN = 0.09; // the most the impact frame is up
export const APART = 1.2;
// An everyday one, at town speed, is only felt: no drawing, a shorter hold.
export const FELT = 7; // m/s they have to meet at
export const TAP = 0.06;
const TAPS = 0.6; // seconds between two of these

// About how bright each picture is, 0..1 of white, over the whole frame:
// the street, and the impact frame.
const LIGHT = { city: 0.05, impact: 0.5 };

export function createBeats({ reduced = false } = {}) {
  let since = Infinity;
  let hold = 0;
  let tapped = Infinity;
  let shown = 0;
  let up = false;
  return {
    /** Two things met at `closing` m/s. True if it is drawn. */
    hit(closing) {
      if (reduced || closing <= FELT || since < APART) return false;
      if (closing <= HARD) {
        if (tapped >= TAPS) {
          hold = TAP;
          tapped = 0;
        }
        return false;
      }
      since = shown = hold = 0;
      up = true;
      return true;
    },
    /** One frame of `dt`: the seconds of it the world moves for. */
    step(dt) {
      since += dt;
      tapped += dt;
      if (up) {
        // (This frame will be up as long as the last was: down now if that
        // would be too long.)
        shown += dt;
        if (shown + dt > DRAWN + 1e-6) {
          up = false;
          hold = HOLD;
        } else return dt * SLOW;
      }
      const slow = Math.min(dt, hold);
      hold = Math.max(0, hold - dt);
      return dt - slow * (1 - SLOW);
    },
    /** Whether the impact frame is up. */
    get impact() {
      return up;
    },
    clear() {
      since = tapped = Infinity;
      hold = shown = 0;
      up = false;
    },
  };
}

/** How bright the picture is with the impact frame up or not. */
export const lightOf = (impact) => (impact ? LIGHT.impact : LIGHT.city);
