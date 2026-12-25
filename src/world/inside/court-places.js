// src/world/inside/court-places.js: where everybody is before Arasaka's court when
// Lucy is out of it (court.js), and what they are seen from. Plain numbers, the
// city's own: the script has its pictures by them.
/** By the road; before him; and at the foot of the steps, looking at them. */
export const FALCO_C = { at: [13.2, 0.15, -476.4], faces: 2.78 };
export const LUCY_C = { at: [12.7, 0.15, -479.2], faces: 2.66 };
export const REBECCA_C = { at: [17.7, 0.15, -487.4], faces: -0.86 };
/** What she held; and who came down where she was. */
export const PISTOL_C = { at: [17.15, 0.12, -488.2], faces: 1.9 };
export const SMASHER_C = { at: [18.5, 0.15, -487.5], faces: -Math.PI / 2 };
/** Where the red comes from: over the court's doors. */
export const RED_C = [38, 11, -490];

/** Falco; Rebecca, from below, the tower over her; and from over her, down. */
export const BEFORE_C = [
  { at: [14.5, 1.5, -478.25], to: [13.2, 1.66, -476.4], fov: 40 },
  { at: [16.1, 0.86, -486.0], to: [17.7, 1.72, -487.4], fov: 40 },
  { at: [17.1, 15, -487.0], to: [17.7, 0.15, -487.4], fov: 44, go: [0, -8, 0], over: 3.4 },
];
/** Lucy; and what she sees. */
export const AFTER_C = [
  { at: [13.65, 1.52, -481.0], to: [12.7, 1.56, -479.2], fov: 34, close: true },
  { at: [15.45, 0.4, -487.35], to: [18.5, 1.42, -487.5], fov: 62, go: [0.12, 0.02, 0] },
];
/** The tower, from down the avenue; and the top of it. */
export const TOWER_C = [
  { at: [-9, 1.3, -485], to: [43, 56, -490], fov: 68, go: [0.8, 0.1, 0] },
  { at: [-9, 1.3, -485], to: [45, 97, -490], fov: 24, go: [0.8, 0.1, 0] },
];
