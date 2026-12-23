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
import { BAR, BOOTHS, EMMERICK_AT, FOLK, ROGUE_AT, ROOM, STEP, STOOLS, STOOL_Z, TANK } from "./afterlife-places.js";
import { RIDERS } from "./ncart-places.js";
import { BENCHES, DANCERS } from "./totentanz-places.js";

const box = (x0, x1, z0, z1, tall, low = 0) => ({ min: [Math.min(x0, x1), low, Math.min(z0, z1)], max: [Math.max(x0, x1), tall, Math.max(z0, z1)] });
/** Four walls round (x0..x1, z0..z1), half a metre thick. */
const walls = (x0, x1, z0, z1, tall = 3) => [box(x0 - 0.5, x0, z0 - 0.5, z1 + 0.5, tall), box(x1, x1 + 0.5, z0 - 0.5, z1 + 0.5, tall), box(x0 - 0.5, x1 + 0.5, z0 - 0.5, z0, tall), box(x0 - 0.5, x1 + 0.5, z1, z1 + 0.5, tall)];

/** David and Gloria's, up in Megabuilding H4: one room, a kitchen along one
 *  side of it, his bed in a hole in the wall, the washing by the door. */
export const FLAT = {
  id: "flat", title: "David's flat", at: [1400, 0, 0],
  door: { stop: "h4", at: [0, -716], reach: [18, 12], what: "Go up to David's flat", out: [0, -706, 0] },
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

/** The Totentanz, Maelstrom's club, in what was a hotel: a hall with a floor lit
 *  from under, the decks on a stage between two walls of loudspeakers, the bar
 *  where the front desk was, and benches where they take out what is left of
 *  somebody. The middle of the floor is empty: they fight there. */
export const TOTENTANZ = {
  id: "totentanz", title: "Totentanz", plays: ["Whatever is loudest", "Totentanz"], at: [1800, 0, 0],
  door: { stop: "turf", at: [-80, -70], reach: [26, 12], what: "Go into the Totentanz", out: [-80, -62.5, 0] },
  spawn: { at: [0, 0, 4.5], yaw: Math.PI },
  exit: { at: [0, 6], r: 1.5, what: "Go out" },
  floors: [{ x0: -7.5, x1: 7.5, z0: -6, z1: 6, y: 0 }],
  solids: [
    ...walls(-7.5, 7.5, -6, 6, 6.4),
    box(-2.7, 2.7, -6, -3.75, 4), // the stage
    box(-7.5, -2.7, -6, -4.35, 4.6), // the loudspeakers, either side of it
    box(2.7, 7.5, -6, -4.35, 4.6),
    box(-7.5, -5.75, BENCHES[0] - 1.05, BENCHES[2] + 1.05, 3), // the benches, and who is at them
    box(5.5, 7.5, -3.3, 2.75, 2.6), // the bar
    ...DANCERS.map(([x, z]) => box(x - 0.17, x + 0.17, z - 0.17, z + 0.17, 1.8)),
    ...[-2.3, -1.3, 0.55, 1.5, 2.3].map((z) => box(4.94, 5.3, z - 0.18, z + 0.18, 1.2)), // the stools
    ...[-1.9, 1.9, 5.6].map((x) => box(x - 0.1, x + 0.1, 4.45, 4.65, 3.1)), // what the gallery stands on
    box(-5.75, -5.5, -4.1, -3.85, 3.1),
    box(-5.75, -5.5, 4.45, 4.7, 3.1),
    box(-2.62, -1.98, 5.0, 5.64, 0.9), // the fire
    box(-5.0, -3.4, 4.95, 5.75, 1.9), // the trolley
    box(-7.5, -5.7, 4.9, 6, 2.2), // the cold box
    box(6.2, 7.5, 4.6, 6, 1.6), // crates
  ],
  uses: [
    { id: "decks", at: [0, 1.95, -4.1], r: 1.6, what: "Reach for the decks", says: [["maelstrom", "Touch a fader and you lose the hand. Then we sell you a better one."]] },
    { id: "speaker", at: [4.3, 1.3, -4.6], r: 1.5, what: "Put a hand on it", says: [["david", "It goes right down my back. The implant is keeping time with it."]] },
    { id: "bottle", at: [5.75, 1.3, -0.4], r: 1.35, what: "Try the red bottle", says: [["david", "What's in it?"], ["maelstrom", "Coolant. Cherry. You'll want the cherry."]] },
    { id: "bell", at: [5.75, 1.2, 2.55], r: 1.3, what: "Ring the bell", says: [["maelstrom", "Front desk's shut. Nobody ever checked out."]] },
    { id: "names", at: [3.75, 1.5, 5.9], r: 1.6, what: "Read the names", says: [["david", "Every one of them crossed out. They left room at the bottom."]] },
    { id: "bench", at: [-6.0, 1.1, -0.5], r: 1.5, what: "Look who is on the bench", says: [["maelstrom", "He came in for one finger. Then he saw the wall."]] },
    { id: "limbs", at: [-6.0, 1.6, 1.8], r: 1.5, what: "Look at the wall", says: [["david", "Arms. Legs. That one still has a ring on it."]] },
    { id: "trolley", at: [-4.2, 1.0, 5.2], r: 1.4, what: "Look on the trolley", says: [["david", "Somebody's luggage. Somebody, anyway."]] },
    { id: "fire", at: [-2.3, 1.0, 5.3], r: 1.3, what: "Warm your hands", says: [["david", "First thing in here that's warm."]] },
  ],
  shots: [
    { who: "maelstrom", at: [0.7, 2.15, -3.2], to: [-0.02, 2.4, -4.95], fov: 58 },
    { who: "david", at: [-1.45, 1.35, -1.35], to: [0.5, 1.3, 1.0], fov: 54 },
    { who: null, at: [4.75, 2.5, 4.1], to: [-1.9, 1.45, -2.9], fov: 72 },
  ],
};

/** A carriage of the NCART, moving: in at the station by Megabuilding H4, off
 *  again at Kabuki Market. Lucy works the far end of it (ncart-places.js). */
export const NCART = {
  id: "ncart", title: "NCART", at: [1400, 0, -400],
  door: { stop: "h4", at: [24, -727], reach: [15, 8], what: "Get on the NCART", out: [20.5, -723.5, 0.9] },
  spawn: { at: [0.75, 0, 4.2], yaw: Math.PI },
  exit: { at: [1.5, 4.2], r: 1.0, what: "Get off at Kabuki Market", out: [10.3, -313.5, Math.PI], car: [1.85, -306, Math.PI] },
  hint: [["E", "Take a chip while they are asleep"], ["Shift", "Slow them"]],
  floors: [{ x0: -1.6, x1: 1.6, z0: -7.2, z1: 7.2, y: 0 }],
  solids: [
    ...walls(-1.6, 1.6, -7.2, 7.2),
    ...[-1, 1].flatMap((s) => [[-6.95, -5.15], [-3.3, -0.85], [0.85, 3.3], [5.15, 6.95]].map(([a, b]) => box(s * 1.02, s * 1.6, a, b, 0.95))),
    ...[-4.2, 0, 4.2].map((z) => box(-0.04, 0.04, z - 0.04, z + 0.04, 2.3)),
    box(-1.0, -0.5, -0.35, 0.15, 1.8), // whoever stands
    box(0.12, 0.78, -7.2, -6.45, 1.7), // Lucy
  ],
  uses: [
    ...RIDERS.filter((r) => r.id).map((r) => ({ id: r.id, at: [r.at[0], 1.15, r.at[2]], r: 1.42, what: "Lift the chip" })),
    { id: "lucy", at: [0.42, 1.4, -6.72], r: 1.5, what: "Talk to her", says: [["lucy", "Do not stare. You are terrible at this."], ["david", "At what?"], ["lucy", "At not staring."]] },
    { id: "moon", at: [1.55, 1.7, -4.2], r: 1.5, what: "Look at the board", says: [["david", "The Moon. One way. Who has fifty thousand?"]] },
    { id: "map", at: [-1.55, 1.7, 4.2], r: 1.5, what: "Read the map", says: [["david", "H4, Arroyo, Corpo Plaza, Kabuki. Every day. The Academy is two stops before I want to be there."]] },
    { id: "window", at: [-1.55, 1.4, -4.2], r: 1.4, what: "Look out", says: [["david", "It looks clean from up here."]] },
  ],
  shots: [
    { who: "lucy", at: [-0.12, 1.5, -5.35], to: [0.42, 1.5, -6.72], fov: 30 },
    { who: "david", at: [-0.6, 1.62, -3.75], to: [0.3, 1.3, -6.72], fov: 38 }, // (over his shoulder)
    { who: null, at: [0.0, 1.72, 3.6], to: [0.12, 1.25, -6.6], fov: 58 },
  ],
};

/** Afterlife, the mercs' bar, a morgue once: down the stairs in the garage
 *  street. Rogue Amendiares owns it, Claire Russell pours, Emmerick Bronson says
 *  who comes in; Maine and his crew are up before the middle booth. */
export const AFTERLIFE = {
  id: "afterlife", title: "Afterlife", plays: ["What Claire puts on", "Afterlife"], at: [1400, 0, 400],
  door: { stop: "afterlife", at: [433, -279], reach: [16, 8], what: "Go down into Afterlife", out: [431.5, -276.5, 1.1] },
  spawn: { at: [7.55, 0, 1.25], yaw: -Math.PI / 2 - 0.16 },
  exit: { at: [8.75, 1.3], r: 1.2, what: "Go out" },
  floors: [
    { x0: -ROOM.x, x1: ROOM.x, z0: ROOM.back, z1: STEP.z, y: 0 },
    { x0: -ROOM.x, x1: ROOM.x, z0: STEP.z, z1: ROOM.front, y: STEP.high },
  ],
  solids: [
    ...walls(-ROOM.x, ROOM.x, ROOM.back, ROOM.front, 4.6),
    box(-ROOM.x, BAR.x + 0.13, ROOM.back, BAR.z + 0.13, 2.6), // the bar, and all behind it
    ...STOOLS.map((x) => box(x - 0.2, x + 0.2, STOOL_Z - 0.2, STOOL_Z + 0.24, 1.05)),
    ...FOLK.filter((f) => f.how !== "sits").map(({ at: [x, , z] }) => box(x - 0.26, x + 0.26, z - 0.3, z + 0.26, 1.7)),
    box(ROGUE_AT.at[0] - 0.3, ROGUE_AT.at[0] + 0.55, STOOL_Z - 0.3, STOOL_Z + 0.55, 1.7),
    box(TANK.at[0] - 0.85, TANK.at[0] + 0.85, TANK.at[1] - 0.85, TANK.at[1] + 0.85, 4.6),
    box(5.3, 6.6, -5, -4.45, 2.3), // the racks
    box(EMMERICK_AT.at[0] - 0.36, EMMERICK_AT.at[0] + 0.36, EMMERICK_AT.at[2] - 0.36, EMMERICK_AT.at[2] + 0.36, 2),
    ...BOOTHS.flatMap((x) => [box(x - 1.95, x - 1.33, 4.1, 6, 1.4), box(x + 1.33, x + 1.95, 4.1, 6, 1.4), box(x - 1.95, x + 1.95, 5.1, 6, 1.4), box(x - 0.5, x + 0.5, 4.22, 5.2, 1.1)]),
    ...[-8.45, -3.5, 1.7, 6.7].map((x) => box(x - 0.08, x + 0.08, 3.84, 6, 2.6)), // the panes
    box(-2.75, 1.0, 3.35, 4.2, 2.2), // Maine and his crew
  ],
  uses: [
    { id: "claire", at: [1.75, 1.4, -1.7], r: 1.5, what: "Order from Claire", says: [["claire", "First one is on Maine. After that, I know your name and your tab."], ["david", "Whatever Johnny Silverhand had."], ["claire", "Everybody says that once."]] },
    { id: "rogue", at: [3.6, 1.3, -0.9], r: 1.6, what: "Talk to Rogue", says: [["rogue", "Maine's new boy. They all come down here to be a legend."], ["david", "I came for fifty thousand."], ["rogue", "Good. The ones who want less than that end up on the menu."]] },
    { id: "emmerick", at: [7.95, 1.6, 2.55], r: 1.5, what: "Talk to Emmerick", says: [["emmerick", "Behave. That is all of the rules."]] },
    { id: "crew", at: [-0.9, 1.8, 3.6], r: 2.0, what: "Drink with the crew", says: [["dorio", "Sit down before you fall down. You did well."], ["pilar", "He did fine! I would have done it with one hand. This one."], ["rebecca", "To David! And to whoever he hit on the way here!"]] },
    { id: "drinks", at: [2.2, 2.4, -1.6], r: 1.9, what: "Read what there is", says: [["david", "You get your name up there by dying well. I'll have water."]] },
    { id: "sleeper", at: [0.1, 1.2, -1.02], r: 1.2, what: "See if they are alive", says: [["david", "Still breathing. I think that is the drink breathing."]] },
    { id: "big", at: [-2.1, 1.4, -1.02], r: 1.3, what: "Say hello", says: [["merc", "I am drinking. You are standing in the drinking."]] },
    { id: "doors", at: [-3.2, 1.7, -1.6], r: 1.35, what: "Look at the wall", says: [["david", "It was a morgue. They kept the drawers. Two of them are still taped."]] },
    { id: "tank", at: [7.5, 1.4, -3.3], r: 1.8, what: "Look in the tank", says: [["david", "Nobody will tell me what lived in it."]] },
    { id: "legends", at: [-6.1, 2.2, 5.0], r: 2.2, what: "Look who is on the wall", says: [["david", "Silverhand. Blackhand. You need a hand to get on this wall."]] },
  ],
  shots: [
    { who: "emmerick", at: [6.1, 1.42, 1.75], to: [7.95, 1.8, 2.6], fov: 36 },
    { who: "rogue", at: [4.55, 1.4, 0.75], to: [3.62, 1.3, -1.05], fov: 34 },
    { who: "claire", at: [2.0, 1.62, -0.75], to: [1.36, 1.38, -3.0], fov: 34 },
    { who: "maine", at: [-0.15, 1.7, 1.75], to: [-0.43, 1.9, 3.8], fov: 36 },
    { who: "rebecca", at: [0.95, 1.7, 1.9], to: [0.58, 1.78, 3.5], fov: 34 },
    { who: "dorio", at: [-1.15, 1.75, 1.75], to: [-1.48, 1.92, 3.8], fov: 34 },
    { who: null, at: [5.9, 1.72, 2.3], to: [-3.4, 1.35, -0.6], fov: 66 },
  ],
};

export const PLANS = { flat: FLAT, totentanz: TOTENTANZ, ncart: NCART, afterlife: AFTERLIFE };
/** A place in a room, in the city's metres. */
export const inRoom = (id, [x, y, z]) => PLANS[id].at.map((v, i) => v + [x, y, z][i]);
