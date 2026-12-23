// src/world/speech.js: who is saying something now, for whoever of them stands
// where that can be seen (crew.js, heroes.js, inside/figure.js): their mouth
// goes, and the others look round at them. The braindance tells it what is on
// the picture (roam.js); nothing here knows what is said.
export const speech = { who: null, long: 0, loud: false, fresh: false, from: 0, heads: new Map() };

const AIR = 0.35; // seconds after the last of it that they are still at it
const FLAPS = 8; // drawings a second

/** `said`: { who, text, call } or null. On the holo they are not here. */
export function tell(said) {
  const who = said && !said.call ? said.who : null;
  speech.fresh = Boolean(who);
  speech.who = who;
  speech.long = who ? 0.5 + said.text.length * 0.05 : 0;
  speech.loud = Boolean(who) && said.text.includes("!");
}

/** Whether `who` is saying it at `clock`, the city's own seconds. */
export function speaks(who, clock) {
  if (speech.who !== who) return false;
  if (speech.fresh) {
    speech.fresh = false;
    speech.from = clock;
  }
  return clock - speech.from < speech.long + AIR;
}

/** How a mouth is drawn: 0 shut, 1 open, 2 wide. */
export function mouthOf(who, clock) {
  if (!speaks(who, clock) || clock - speech.from > speech.long) return 0;
  const n = Math.floor((clock - speech.from) * FLAPS);
  const r = Math.abs(Math.sin(n * 12.9898 + 1.3) * 43758.5453) % 1;
  if (speech.loud) return n % 4 === 3 ? 1 : 2; // (shouting, it hardly shuts)
  // (Never the same drawing of it three times over.)
  return n % 3 === 2 ? 0 : r < 0.45 ? 1 : 2;
}

/** Where somebody's face is, as they were last drawn: whoever listens looks there. */
export function hears(who, x, y, z, clock) {
  const at = speech.heads.get(who) ?? {};
  Object.assign(at, { x, y, z, clock });
  speech.heads.set(who, at);
}

/** The bearing from (x, z) to whoever speaks, off `faces`; null if it is
 *  nobody in sight, or themselves. */
export function toSpeaker(who, x, z, faces, clock) {
  if (!speech.who || speech.who === who || !speaks(speech.who, clock)) return null;
  const at = speech.heads.get(speech.who);
  if (!at || clock - at.clock > 0.5 || Math.hypot(at.x - x, at.z - z) > 14) return null;
  const turn = Math.atan2(at.x - x, at.z - z) - faces;
  return ((((turn % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
}

/** One of them, a frame at a time: `step`, then what of it is theirs (`mouth`),
 *  and what it does to the angles their limbs stand at. */
export function createTalk(who) {
  let says = 0;
  let turned = 0;
  let to = 0;
  let before = null;
  return {
    mouth: 0,
    step(clock, x, z, faces) {
      const dt = before === null ? 0 : Math.min(Math.max(clock - before, 0), 0.1);
      before = clock;
      const is = speaks(who, clock);
      const way = toSpeaker(who, x, z, faces, clock);
      says += ((is ? 1 : 0) - says) * (1 - Math.exp(-dt * 7));
      turned += ((way !== null && Math.abs(way) < 2 ? 1 : 0) - turned) * (1 - Math.exp(-dt * 4));
      if (way !== null && Math.abs(way) < 2) to += (Math.max(-0.95, Math.min(0.95, way)) - to) * (1 - Math.exp(-dt * 6));
      this.mouth = mouthOf(who, clock);
      this.says = says;
    },
    /** [x, y, z] of the head: round to whoever speaks, or nodding as they do. */
    head: ([x, y, z], clock) => [x + says * (0.03 + 0.045 * Math.sin(clock * 5.1) * Math.sin(clock * 1.7)), y + (to * 0.85 - y) * turned * 0.85 + says * 0.07 * Math.sin(clock * 2.3), z + says * 0.035 * Math.sin(clock * 1.9)],
    torso: ([x, y, z], clock) => [x + says * (0.035 + 0.012 * Math.sin(clock * 3.1)), y + to * turned * 0.16, z],
    /** An arm that keeps time with what is said, as far as `far`. */
    arm: ([x, y, z], clock, far = 0.1) => [x - says * far * (0.55 + 0.45 * Math.sin(clock * 3.7) * Math.sin(clock * 1.3 + 0.6)), y, z],
  };
}
