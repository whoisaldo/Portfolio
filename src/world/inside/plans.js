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

/** The Low Tide: a bar in the pump station under the garage street. In at the
 *  top of a stair along the front wall; the bar over by the far one, booths on
 *  the left, the odds on the right, a grille over the water in the middle. */
export const LOW_TIDE = {
  id: "lowtide", title: "The Low Tide", at: [1400, 0, 400],
  door: { stop: "afterlife", at: [433, -279], reach: [26, 12], what: "Go down into the Low Tide", out: [439, -272, 0.7] },
  spawn: { at: [6.9, 1.6, 4.8], yaw: -2.0 },
  exit: { at: [7.7, 4.8], r: 1.3, what: "Go up to the street" },
  floors: [
    { x0: -8, x1: 8, z0: -5.5, z1: 4.05, y: 0 },
    { x0: -8, x1: 1.6, z0: 4.05, z1: 5.5, y: 0 },
    { x0: 1.6, x1: 5.2, z0: 4.05, z1: 5.5, y: 0, rise: { x: 1.6 } }, // the stair
    { x0: 5.2, x1: 8, z0: 4.05, z1: 5.5, y: 1.6 }, // the landing
  ],
  solids: [
    ...walls(-8, 8, -5.5, 5.5, 4.2),
    box(1.6, 8, 4.02, 4.14, 2.6), // the stair's rail
    box(-4.86, 3.6, -5.5, -2.4, 1.1), // the bar
    ...[-4.05, -3.0, -1.95, 0.85, 1.95].map((x) => box(x - 0.24, x + 0.24, -2.4, -1.6, 1.6)), // who sits at it
    ...[-4.15, -1.6, 0.95].map((z) => box(-8, -6.4, z - 1.2, z + 1.2, 2.3)), // the booths
    box(-7.35, -2.5, 4.56, 5.5, 1.1), // the crew's sofa, and round its corner
    box(-7.35, -6.38, 3.2, 5.5, 1.1),
    box(-5.35, -4.15, 3.15, 4.35, 0.5), // their table
    box(7.45, 8, -4.6, -0.3, 1.1), // the shelf under the odds
    box(6.6, 7.0, -2.8, -2.3, 1.8), // who came for them
    box(7.28, 8, 1.25, 2.25, 1.6), // the jukebox
    box(4.35, 5.05, -1.25, -0.55, 1.07), // two tables to stand at
    box(3.25, 3.95, 1.35, 2.05, 1.07),
    box(3.95, 5.0, -2.2, -2.06, 1.45), // the board
    box(4.35, 7.25, -5.5, -4.68, 1.1), // crates
  ],
  uses: [
    { id: "bar", at: [-0.55, 1.1, -2.5], r: 1.6, what: "Order a drink", says: [["bartender", "First one is on the house. The second one is how I learn your name."]] },
    { id: "legend", at: [4.48, 1.0, -2.1], r: 1.5, what: "Ask about the Marrow", says: [["bartender", "Rum, smoke, sea salt. Marrow walked out into the tunnels to shut a valve by hand."], ["bartender", "The valve is shut. So we pour one."]] },
    { id: "crew", at: [-4.75, 0.9, 4.4], r: 1.9, what: "Sit with the crew", says: [["bartender", "That table is taken. It is always taken. Go on, they like you."]] },
    { id: "odds", at: [7.8, 1.9, -3.6], r: 1.7, what: "Read the odds", says: [["bartender", "Never bet on Tin Fin. I have, every week, for eleven years."]] },
    { id: "jukebox", at: [7.3, 1.1, 1.75], r: 1.6, what: "Pick a song", says: [["bartender", "It only plays the one. You get to choose how loud."]] },
    { id: "sump", at: [-0.6, 0.2, 1.15], r: 1.4, what: "Look down", says: [["bartender", "Two and a half metres down, and holding. If you hear it stop, take the stair."]] },
    { id: "booth", at: [-6.7, 0.9, 0.95], r: 1.5, what: "Look into the booth", says: [["bartender", "Storm drain, that was. Talk in there stays in there, if you talk low."]] },
    { id: "portrait", at: [4.75, 1.9, -5.4], r: 1.8, what: "Look at the picture", says: [["bartender", "Marrow. Nobody ever saw what was in the suit. Good tipper."]] },
  ],
  shots: [
    { who: "bartender", at: [0.35, 1.58, -1.75], to: [-0.6, 1.5, -3.6], fov: 36 },
    // The crew's booth, its seats left free: from over the table, and along it.
    { who: "booth", at: [-2.6, 1.5, 2.3], to: [-5.0, 0.95, 4.7], fov: 46 },
    { who: null, at: [6.7, 3.1, 4.5], to: [-2.2, 0.9, -1.6], fov: 66 },
  ],
};

export const PLANS = { flat: FLAT, lowtide: LOW_TIDE };
/** A place in a room, in the city's metres. */
export const inRoom = (id, [x, y, z]) => PLANS[id].at.map((v, i) => v + [x, y, z][i]);
