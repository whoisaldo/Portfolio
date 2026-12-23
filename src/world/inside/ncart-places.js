// src/world/inside/ncart-places.js: who rides in the carriage (ncart.js), in
// plain numbers: the five whose chips Lucy is after, and the rest. Each: where
// they sit or stand, the way they face, and what they are ("suit" has a chip).
// Told from the carriage's middle: x across it, z along it.
const seat = 0; // (their feet on the floor; sat, the model bends)
export const RIDERS = [
  { id: "chip1", at: [-1.27, seat, -2.05], yaw: Math.PI / 2, sits: true, what: "suit" },
  { id: "chip2", at: [1.27, seat, 1.55], yaw: -Math.PI / 2, sits: true, what: "suit" },
  { id: "chip3", at: [-1.27, seat, 2.75], yaw: Math.PI / 2, sits: true, what: "suit" },
  { id: "chip4", at: [1.27, seat, -5.75], yaw: -Math.PI / 2, sits: true, what: "suit" },
  { id: "chip5", at: [-0.72, seat, -0.1], yaw: Math.PI / 2 + 0.25, sits: false, what: "suit" },
  { id: null, at: [1.27, seat, -1.35], yaw: -Math.PI / 2, sits: true, what: "coat" },
  { id: null, at: [1.27, seat, -2.75], yaw: -Math.PI / 2, sits: true, what: "kid" },
  { id: null, at: [-1.27, seat, 5.95], yaw: Math.PI / 2, sits: true, what: "worker" },
  { id: null, at: [1.27, seat, 2.9], yaw: -Math.PI / 2, sits: true, what: "worker" },
  { id: null, at: [-1.27, seat, -5.9], yaw: Math.PI / 2, sits: true, what: "coat" },
];
/** Lucy, at the far end, her back to the wall. */
export const LUCY_AT = { at: [0.42, 0, -6.72], faces: -0.08 };
/** Where a rider's neck is, for a hand: over their seat, or their feet. */
export const NECK = { sits: 1.1, stands: 1.5 };

const ROUND = 6.4; // seconds from one time a suit wakes to the next
const AWAKE = 2.1; // of it with their eyes open
/** How awake the `i`th is at `t` of the riders' own clock, 0 to 1. */
export function wakes(i, t) {
  const u = (((t + i * 2.37) % ROUND) + ROUND) % ROUND;
  return Math.min(1, Math.max(0, u / 0.35)) * (1 - Math.min(1, Math.max(0, (u - AWAKE) / 0.35)));
}
/** Whether a hand would be felt. */
export const minds = (wake) => wake > 0.4;
