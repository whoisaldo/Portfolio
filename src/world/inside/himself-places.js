// src/world/inside/himself-places.js: David, in the picture while somebody talks
// with him (himself.js draws him, roam/story.js cuts to him). On foot one looks
// out of his own eyes, so he is nowhere else.
//
// A place is a stop's name or a room's, its numbers told as plans.js tells the
// room (or as the city does). `at`: where he stands; `to`: whom he looks at;
// `cam`, `fov`: how he is seen as he speaks (`look`: at
// what, if not his face as he stands). `wears`: "jacket", unless this
// says otherwise. The light there: `key` which way it comes from, `rim` where
// the neon behind him hangs and what it is, `tint` what it does to all of him and
// how much of that. `when`: chapters he is there in, even with nothing to say.
import { DAVIDS } from "./class-places.js";

export const HIM = {
  // In his brown jumper, over her on the sofa.
  flat: { wears: "home", at: [-1.02, 0, -0.42], to: [-3.3, -0.62], cam: [-2.42, 1.42, 0.12], fov: 32, key: [-0.75, 0.45, 0.62], rim: { at: [-0.4, 2.2, -3.0], hex: "#8a5cff" }, tint: [0.92, 0.74, 1.0, 0.45] },
  // In his seat, Katsuo and the rest of the row beyond him.
  class: { wears: "school", when: [0], at: [DAVIDS[0], 0, DAVIDS[1]], to: [DAVIDS[0], -13], cam: [DAVIDS[0] + 0.7, 1.34, DAVIDS[1] - 1.0], look: [DAVIDS[0] - 0.5, 1.22, DAVIDS[1] + 0.35], fov: 42, key: [0.62, 0.5, -0.6], rim: { at: [-3, 4, -12], hex: "#8ff8ff" } },
  // By the pole, a long carriage behind him.
  ncart: { at: [-0.34, 0, -4.86], to: [0.42, -6.72], cam: [0.1, 1.5, -6.2], fov: 32, key: [0.8, 0.5, -0.35], rim: { at: [-1.5, 1.9, -3.4], hex: "#ff4fa8" } },
  afterlife: { at: [-0.62, 0, 0.75], to: [-0.6, 3.8], cam: [0.0, 1.86, 2.5], fov: 30, key: [-0.8, 0.6, 0.3], rim: { at: [2.6, 2.4, -2.4], hex: "#5fffc0" }, tint: [0.68, 1.06, 0.98, 0.3] },
  lucy: { at: [0.42, 0, -0.18], to: [-0.75, -2.12], cam: [-0.36, 1.5, -1.36], fov: 32, key: [0.3, 0.6, -0.8], rim: { at: [2.2, 2.0, 0.6], hex: "#b06aff" }, tint: [0.86, 0.78, 1.16, 0.4] },
  moon: { at: [4.5, 0, 5.05], to: [5.4, 2.7], cam: [5.2, 1.42, 3.45], fov: 34, key: [-0.8, 0.5, -0.4], rim: { at: [30, 20, 30], hex: "#8fd8f4" }, tint: [0.94, 0.94, 1.1, 0.4] },
  // On the pavement before them, his back to the avenue.
  crew: { at: [-9.35, 0.15, -192.0], to: [-12.5, -191.6], cam: [-10.95, 1.72, -192.75], fov: 32, key: [-0.42, 0.46, -0.8], rim: { at: [-7.6, 3.2, -190.6], hex: "#ff4fa0" } },
  doc: { at: [369.05, 0.15, -12.75], to: [369.63, -14.9], cam: [369.75, 1.72, -13.95], fov: 34, key: [0.8, 0.5, -0.5], rim: { at: [367.4, 2.4, -12.2], hex: "#ff2a78" }, tint: [0.66, 1.1, 1.0, 0.28] },
  faraday: { at: [95.0, 0.15, -189.55], to: [95.5, -191.9], cam: [95.85, 1.74, -190.85], fov: 32, key: [0.86, 0.4, -0.4], rim: { at: [92.2, 3.0, -188.6], hex: "#ff3fae" }, tint: [1.06, 0.72, 1.12, 0.4] },
};
/** Which way he looks, standing there. */
export const facing = ({ at, to: [x, z] }) => Math.atan2(x - at[0], z - at[2]);
