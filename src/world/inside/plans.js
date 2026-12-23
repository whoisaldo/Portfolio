// src/world/inside/plans.js: the rooms there are to go into, in plain numbers
// (roam/rooms.js plays them, index.js has what each is made of).
//
// Each stands by itself a long way off from the city, `at` its own middle; the
// rest is told from there: x to the right as you come in, y up, z toward the
// door you came in by. `door`: where it is gone in from in the city (x, z), how
// near is there (at the wheel, on foot), what E does, and where and which way
// one stands when out again. `spawn`, `exit`: the same inside. `floors` and
// `solids`: what is stood on and walked round (roam/plan.js). `uses`: what there
// is to take hold of: where, from how near, what E does, and what is said.
// `shots`: how whoever talks in there is seen, `who` null for all of it.
const box = (x0, x1, z0, z1, tall, low = 0) => ({ min: [Math.min(x0, x1), low, Math.min(z0, z1)], max: [Math.max(x0, x1), tall, Math.max(z0, z1)] });
/** Four walls round (x0..x1, z0..z1), half a metre thick. */
const walls = (x0, x1, z0, z1, tall = 3) => [box(x0 - 0.5, x0, z0 - 0.5, z1 + 0.5, tall), box(x1, x1 + 0.5, z0 - 0.5, z1 + 0.5, tall), box(x0 - 0.5, x1 + 0.5, z0 - 0.5, z0, tall), box(x0 - 0.5, x1 + 0.5, z1, z1 + 0.5, tall)];

/** David and Gloria's, up in Megabuilding H4: one room, a kitchen along one
 *  side of it, his bed in a hole in the wall, the washing by the door. */
export const FLAT = {
  id: "flat", title: "David's flat", at: [1400, 0, 0],
  door: { stop: "h4", at: [0, -716], reach: [26, 12], what: "Go up to David's flat", out: [0, -706, 0] },
  spawn: { at: [1.0, 0, 2.45], yaw: Math.PI + 0.35 },
  exit: { at: [1.0, 3.2], r: 1.5, what: "Go out" },
  floors: [{ x0: -4, x1: 4, z0: -3.2, z1: 3.2, y: 0 }],
  solids: [
    ...walls(-4, 4, -3.2, 3.2),
    box(-4, -2.95, -2.0, 0.75, 0.95), // the sofa
    box(-2.35, -1.55, -1.35, 0.15, 0.5), // the table before it
    box(3.35, 4, -3.2, -0.5, 1), // the kitchen
    box(2.7, 4, 0.35, 3.2, 1.2), // his bed
    box(-4, -3.2, 1.95, 3.2, 1.2), // the washing machines
    box(-0.6, 0.6, -3.2, -2.75, 0.8), // under the window
  ],
  uses: [
    { id: "jacket", at: [-1.55, 1.3, 2.35], r: 1.5, what: "Take your jacket", says: [["david", "Still warm. She did the sleeves by hand."]] },
    { id: "washer", at: [-3.35, 0.7, 2.55], r: 1.35, what: "Look in the machine", says: [["david", "It wants money. It always wants money."]] },
    { id: "sofa", at: [-3.0, 0.7, -0.6], r: 1.7, what: "Sit down", says: [["david", "It still smells like the ambulance."]] },
    { id: "bag", at: [-1.95, 0.6, -0.95], r: 1.5, what: "Open her bag" },
    { id: "window", at: [-1.2, 1.4, -3.1], r: 1.5, what: "Look out", says: [["david", "You can see the tower from here. She used to point at it."]] },
    { id: "bed", at: [2.9, 0.8, 1.7], r: 1.6, what: "Look at your bed", says: [["david", "JK's newest one is still in the wreath. I should not have watched that before school."]] },
    { id: "sink", at: [3.4, 1.1, -1.9], r: 1.5, what: "Turn the tap", says: [["david", "Brown again."]] },
    { id: "panel", at: [2.0, 1.4, 3.15], r: 1.3, what: "Read the panel", says: [["david", "Rent. Rent. Water. Rent."]] },
  ],
  shots: [
    { who: "gloria", at: [-1.75, 1.12, -0.35], to: [-3.3, 0.99, -0.62], fov: 34 },
    { who: "david", at: [-3.0, 1.35, 1.5], to: [0.6, 1.2, -0.5], fov: 52 },
    { who: null, at: [1.9, 1.65, 1.9], to: [-3.4, 0.85, -0.9], fov: 62 },
  ],
};

export const PLANS = { flat: FLAT };
/** A place in a room, in the city's metres. */
export const inRoom = (id, [x, y, z]) => PLANS[id].at.map((v, i) => v + [x, y, z][i]);
