// src/braindance/roam/analog.js: the sums behind free roam's analogue
// controls: a controller's sticks and triggers, a thumb on the glass, and
// how either joins the keys. No DOM and no engine, so the tests can hold
// each one to its numbers (test/roam-input.test.mjs).

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));

/** Nothing held. */
export const REST = { throttle: 0, brake: 0, steer: 0, hand: false };

/** Whichever is pushed further, sign and all. */
export const larger = (a, b) => (Math.abs(b) > Math.abs(a) ? b : a);

/**
 * The keys and the analogue controls as one input for the car. `ahead` and
 * `left` are the keys', -1, 0 or 1 each; `analog` is what roam.analog() was
 * last told. Written into `out`. With both pedals down (two thumbs on the
 * glass) the brake has it.
 */
export function mergeInput(ahead, left, hand, analog, out) {
  out.throttle = larger(ahead > 0 ? 1 : 0, analog.throttle);
  out.brake = larger(ahead < 0 ? 1 : 0, analog.brake);
  if (out.throttle > 0.5 && out.brake > 0.5) out.throttle = 0;
  out.steer = larger(left, analog.steer);
  out.hand = Boolean(hand || analog.hand);
  return out;
}

export const DEAD_ZONE = 0.12;
/** A stick's axis: nothing inside the dead zone, then squared from its edge
 *  to full, so small corrections are small. */
export function stick(v) {
  const k = clamp((Math.abs(v) - DEAD_ZONE) / (1 - DEAD_ZONE), 0, 1);
  return k ? Math.sign(v) * k * k : 0;
}

// A trigger that does not quite come back to nothing.
const trigger = (button) => {
  const v = button?.value ?? 0;
  return v < 0.04 ? 0 : clamp(v, 0, 1);
};

/**
 * A pad in the standard mapping, read once. In the car the triggers are the
 * pedals and the left stick the wheel; on foot the stick is the feet.
 */
export function readPad(pad, afoot) {
  const down = (i) => Boolean(pad.buttons[i]?.pressed);
  const x = stick(pad.axes[0] ?? 0);
  const y = stick(pad.axes[1] ?? 0);
  return {
    throttle: afoot ? Math.max(0, -y) : trigger(pad.buttons[7]),
    brake: afoot ? Math.max(0, y) : trigger(pad.buttons[6]),
    // (A stick to the right is +1; a wheel to the right is -1.)
    steer: x ? -x : 0,
    hand: !afoot && down(0),
    lookX: stick(pad.axes[2] ?? 0),
    lookY: stick(pad.axes[3] ?? 0),
    door: down(1),
    road: down(3),
  };
}

export const FULL_LOCK = 90; // px a thumb travels for all of the wheel

/** The wheel, for a thumb `dx` px to the right of where it landed. */
export const touchSteer = (dx) => (dx ? clamp(-dx / FULL_LOCK, -1, 1) : 0);

/** The feet, for the same thumb on foot: up is ahead. Nothing until it has
 *  clearly moved, as a walk has one pace. */
export function touchWalk(dx, dy) {
  if (Math.hypot(dx, dy) < 12) return { throttle: 0, brake: 0, steer: 0 };
  const ahead = clamp(-dy / FULL_LOCK, -1, 1);
  return { throttle: Math.max(0, ahead), brake: Math.max(0, -ahead), steer: touchSteer(dx) };
}
