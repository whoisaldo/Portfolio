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
// `shots`: how whoever talks in there is seen, `who` null for all of it. A room
// with no `door` of its own is gone into `from` another, by one of its uses.
// `stroll`: there is no running in there. `when`: who is only there in some of the story's chapters, and which (from 0:
// test/rooms.test.mjs holds them to what the script has them say there).
import { BAR, BOOTHS, EMMERICK_AT, FOLK, ROGUE_AT, ROOM, STEP, STOOLS, STOOL_Z, TANK } from "./afterlife-places.js";
import { BED, CHAIR, DESK, KITCHEN, LEDGE, LUCY_THERE, ROOM as LOFT, TABLE } from "./lucy-flat-places.js";
import { BOULDERS, FLAG, LANDER, PARKED, PLAIN, PULL, RIM, SIT, WAITS, WALK_ } from "./moon-places.js";
import { DAVIDS, HALL, KATSUOS, SEATS } from "./class-places.js";
import { CHAIR_, HALL_, MAINE_AT, PYRE, ROAD_Z, TUB, WAY } from "./end-places.js";
import { RIDERS } from "./ncart-places.js";
import { GALENA, GLORIA_LIES, OTHER } from "./wreck-places.js";
import { BREAKER, CHAIR as CHAIR_JK, DESK as DESK_JK, END_, FRAMES, HALL as STUDIO_, JK_AT, LAST, LUCY_AT, REEL, STAIRS, TAPE } from "./studio-places.js";
import { CELL, CRADLE, CREW_IN, DAVID_IN, FIELD, HAULER, NEAR_, STILL, TUBE, WAVES } from "./skeleton-places.js";
import { DOUGLAS_T, FARADAY_T, GUARDS, HALL_T, HERE_T, LUCY_T, SMASHER_T } from "./tower-places.js";
import { FELL, LUCY_WALKS, STEPS_, WALKERS, YARD } from "./yard-places.js";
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
  id: "ncart", title: "NCART", at: [1400, 0, -400], when: { lucy: [1] },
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
  when: { maine: [2, 3], dorio: [2, 3], rebecca: [2, 3], pilar: [2, 3], crew: [2, 3] },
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
    { who: "pilar", at: [-1.85, 1.85, 1.55], to: [-2.3, 2.3, 3.6], fov: 36 },
    { who: "dorio", at: [-1.15, 1.75, 1.75], to: [-1.48, 1.92, 3.8], fov: 34 },
    { who: null, at: [5.9, 1.72, 2.3], to: [-3.4, 1.35, -0.6], fov: 66 },
  ],
};

/** Lucy's flat, under the roof she sits on: the window, the Moon over the bed, a
 *  runner's chair, and the wreath on the low table that has the Moon in it. */
export const LUCY = {
  id: "lucy", title: "Lucy's flat", at: [1800, 0, 400], when: { lucy: [0, 1, 2, 3, 4, 5, 6, 7] },
  door: { stop: "roof", at: [-12.6, -63], reach: [14, 7], what: "Go up to Lucy's", out: [-10.6, -63, 1.57] },
  spawn: { at: [2.75, 0, 2.3], yaw: Math.PI + 0.62 },
  exit: { at: [2.9, 2.9], r: 1.1, what: "Go down" },
  floors: [{ x0: -LOFT.x, x1: LOFT.x, z0: -LOFT.z, z1: LOFT.z, y: 0 }],
  solids: [
    ...walls(-LOFT.x, LOFT.x, -LOFT.z, LOFT.z, LOFT.tall),
    box(LEDGE.x0, LEDGE.x1, -LOFT.z, -LOFT.z + LEDGE.deep, 1.2),
    box(BED.x, BED.x + BED.wide, BED.z0, BED.z1, 1),
    box(CHAIR[0] - 0.36, CHAIR[0] + 0.36, CHAIR[1] - 1.0, CHAIR[1] + 0.55, 1.2),
    box(DESK.x0, DESK.x1, DESK.z - 0.22, LOFT.z, 1),
    box(TABLE[0] - 0.42, TABLE[0] + 0.42, TABLE[1] - 0.3, TABLE[1] + 0.3, 0.6),
    box(KITCHEN.x - 0.02, LOFT.x, KITCHEN.z0, 0.06, 1.6),
    box(3.34, 3.9, 0.6, 1.7, 1.7), // the rail
    box(1.35, 1.95, 2.6, LOFT.z, 1.3), // the loudspeakers
    box(LUCY_THERE.at[0] - 0.28, LUCY_THERE.at[0] + 0.28, LUCY_THERE.at[2] - 0.28, LUCY_THERE.at[2] + 0.28, 1.7),
  ],
  uses: [
    { id: "wreath", at: [TABLE[0], 0.6, TABLE[1]], r: 1.4, what: "Put the wreath on", enter: "moon" },
    { id: "lucy", at: [LUCY_THERE.at[0], 1.4, LUCY_THERE.at[2]], r: 1.6, what: "Talk to her", says: [["lucy", "Take your shoes off. Or do not. I have never cleaned that floor."]] },
    { id: "moon", at: [-4.0, 1.7, -0.6], r: 2.5, what: "Look at the Moon", says: [["david", "It is over your bed."], ["lucy", "It is the first thing I look at. It has never asked me for anything."]] },
    { id: "chair", at: [CHAIR[0], 0.8, CHAIR[1] - 0.5], r: 1.5, what: "Look at the chair", says: [["david", "You run the net from this?"], ["lucy", "Do not sit in it. It remembers me."]] },
    { id: "screens", at: [-1.2, 1.3, 2.6], r: 1.6, what: "Look at the screens", says: [["david", "That is the street outside. That is my car."]] },
    { id: "fridge", at: [3.6, 1.1, -0.35], r: 1.4, what: "Open the fridge", says: [["david", "Batteries. And one NiCola."]] },
    { id: "window", at: [1.2, 1.4, -2.7], r: 1.5, what: "Look out", says: [["lucy", "From up here you cannot smell it."]] },
  ],
  shots: [
    { who: "lucy", at: [0.05, 1.45, -0.75], to: [LUCY_THERE.at[0], 1.42, LUCY_THERE.at[2]], fov: 36 },
    { who: "david", at: [1.5, 1.5, 1.35], to: [-0.95, 1.2, -2.3], fov: 48 },
    { who: "maine", at: [-3.05, 0.86, -0.35], to: [-1.35, 1.72, -0.62], fov: 46 },
    { who: null, at: [3.0, 1.9, 2.3], to: [-1.6, 1.0, -1.2], fov: 64 },
  ],
};

/** The Moon: Lucy's braindance of it, put on in her flat; one jumps three metres
 *  high there. In the last chapter it is the Moon. */
export const MOON = {
  id: "moon", title: "The Moon", at: [2300, 0, 0], from: "lucy", pull: PULL,
  door: null,
  spawn: { at: [1.5, 0, 13], yaw: Math.PI },
  exit: { at: [1.5, 15.6], r: 1.7, what: "Take the wreath off" },
  floors: [{ x0: -WALK_.x, x1: WALK_.x, z0: WALK_.z0, z1: WALK_.z1, y: 0 }],
  solids: [
    ...walls(-WALK_.x, WALK_.x, WALK_.z0, WALK_.z1, 40),
    ...BOULDERS.map(([x, z, r]) => box(x - r * 0.8, x + r * 0.8, z - r * 0.8, z + r * 0.8, r)),
    box(PARKED.at[0] - 1.9, PARKED.at[0] + 2.0, PARKED.at[2] - 1.45, PARKED.at[2] + 1.45, 2.5),
    box(LANDER.at[0] - LANDER.r, LANDER.at[0] + LANDER.r, LANDER.at[2] - LANDER.r, LANDER.at[2] + LANDER.r, 2.4),
    box(-0.6, 0.6, RIM, RIM + 0.45, 1), // the two of them, or where they were
  ],
  uses: [
    { id: "buggy", at: [PARKED.at[0], 1.2, PARKED.at[2]], r: 3.0, what: "Get in the buggy", says: [["david", "Who leaves a car on the Moon?"], ["lucy", "Whoever has another one."]] },
    { id: "him", at: [SIT.at[0], 0.9, RIM + 0.4], r: 1.7, what: "Sit down", says: [["david", "It is so quiet."], ["lucy", "That is what I like about it."]] },
    { id: "flag", at: [FLAG[0] + 0.5, 1.4, FLAG[1]], r: 1.8, what: "Look at the flag", says: [["david", "It is white. All of it."], ["lucy", "The sun did that. It does it to everything up here."]] },
    { id: "lander", at: [LANDER.at[0] + 2.2, 1.4, LANDER.at[2] + 1], r: 2.4, what: "Look at what they left", says: [["david", "They came all this way and left the stairs."]] },
    { id: "earth", at: [6.5, 1.2, RIM + 0.3], r: 1.6, what: "Look at the Earth", says: [["david", "Which one of those lights is us?"], ["lucy", "None of them. That is the good part."]] },
  ],
  shots: [
    { who: "lucy", at: [4.75, 1.32, 4.35], to: [WAITS.at[0] - 0.12, 1.52, WAITS.at[2]], fov: 38 },
    { who: "sit", at: [0.35, 0.95, -4.3], to: [0, 1.35, RIM - 6], fov: 58, go: [-0.3, 0.04, 0.2] },
    { who: "ride", at: [PLAIN.at[0] + 6.8, 1.0, PLAIN.at[2] + 0.5], to: [PLAIN.at[0], 1.35, PLAIN.at[2]], fov: 40, go: [0.8, 0.1, -0.5] },
    { who: null, at: [9.5, 2.2, 14.5], to: [-1, 2.6, -8], fov: 60 },
  ],
};

/** A class at Arasaka Academy: the open floor behind the seats, where one fights
 *  if one must; twenty seats, David's and Katsuo's in the last row. */
export const CLASS = {
  id: "class", title: "Arasaka Academy", at: [1400, 0, 800],
  door: { stop: "academy", at: [229, -321], reach: [20, 10], what: "Go in to class", out: [229, -326, Math.PI] },
  spawn: { at: [0, 0, 5.4], yaw: Math.PI },
  exit: { at: [0, 6.7], r: 1.5, what: "Leave class" },
  floors: [{ x0: -HALL.x, x1: HALL.x, z0: HALL.back, z1: HALL.front, y: 0 }],
  solids: [
    ...walls(-HALL.x, HALL.x, HALL.back, HALL.front, HALL.tall),
    ...SEATS.map(([x, z]) => box(x - 0.42, x + 0.42, z - 0.75, z + 1.0, 1.4)),
    box(-3.1, 3.1, HALL.back, -10.9, 9), // the teacher
    ...[-1, 1].map((s) => box(s * (HALL.x - 0.55), s * HALL.x, HALL.back, HALL.front, 0.6)),
    ...[-1, 1].map((s) => box(s * 4.1 - 0.45, s * 4.1 + 0.45, 5.05, 5.75, 1.4)),
  ],
  uses: [
    { id: "seat", at: [DAVIDS[0], 0.8, DAVIDS[1]], r: 1.7, what: "Sit down and log in", says: [["teacher", "Welcome back, Mister Martinez. Your update is not one of ours."]] },
    { id: "katsuo", at: [KATSUOS[0], 1.1, KATSUOS[1] + 0.4], r: 1.6, what: "Talk to Katsuo", says: [["katsuo", "Do not stand behind me. I can smell the bus."]] },
    { id: "teacher", at: [0, 2.0, -10.7], r: 3.4, what: "Ask the teacher", says: [["teacher", "There are no questions in this lesson. Breathe."]] },
    { id: "palms", at: [-10.2, 2.0, -3], r: 2.0, what: "Look out at the palms", says: [["david", "They are not real. I touched one once. It buzzed."]] },
    { id: "desk", at: [4.1, 1.3, 5.3], r: 1.4, what: "Look at your record", says: [["david", "First in everything. And in red, at the bottom: fees."]] },
    { id: "pupil", at: [-3.2, 1.1, -2.7], r: 1.6, what: "Look at who is next to you", says: [["david", "Three years in the next seat. We have never spoken."]] },
  ],
  shots: [
    { who: "teacher", at: [1.9, 1.35, 2.6], to: [0, 5.3, -12.4], fov: 56, go: [-0.3, 0.1, -0.5] },
    { who: "katsuo", at: [1.3, 1.0, -3.72], to: [KATSUOS[0] - 0.12, 1.24, -2.9], fov: 36, go: [-0.05, 0.02, 0.04] },
    { who: "crash", at: [-4.6, 7.6, -14.3], to: [1.6, 0.4, -3.6], fov: 62, go: [0.6, -0.2, 0] },
    { who: "crash", at: [1.5, 1.5, -5.6], to: [-0.6, 1.0, -2.6], fov: 56, go: [-0.3, 0, 0] },
    { who: null, at: [-4.6, 7.6, -14.3], to: [1.6, 0.4, -3.6], fov: 62, go: [0.6, -0.2, 0] },
  ],
};

/** The road the evening Gloria drove him home. There is no door to it: the story
 *  has one wake up there, and take one away. */
export const WRECK = {
  id: "wreck", title: "The way home", quiet: true, at: [1400, 0, 1400], door: null, from: null,
  spawn: { at: [2.7, 0, 3.0], yaw: -Math.PI / 2 - 0.35 },
  exit: null,
  floors: [{ x0: -10.5, x1: 9.5, z0: -5.4, z1: 5.6, y: 0 }],
  solids: [
    ...walls(-10.5, 9.5, -5.4, 5.6, 3),
    box(GALENA.at[0] - 2.1, GALENA.at[0] + 2.1, GALENA.at[2] - 1.3, GALENA.at[2] + 1.3, 1.6),
    box(OTHER.at[0] - 2.0, OTHER.at[0] + 2.0, OTHER.at[2] - 1.7, OTHER.at[2] + 1.8, 1.6),
    box(GLORIA_LIES.at[0] - 1.3, GLORIA_LIES.at[0] + 0.3, GLORIA_LIES.at[2] - 0.5, GLORIA_LIES.at[2] + 0.55, 0.7),
    box(2.7, 4.1, -2.2, -0.8, 1), box(-4.1, -1.8, -4.6, -3.0, 1), // what burns on the road
  ],
  uses: [
    { id: "gloria", at: [GLORIA_LIES.at[0] - 0.5, 0.5, GLORIA_LIES.at[2]], r: 1.9, what: "Hold her hand", says: [["david", "Mom. Mom, I'm here. I'm right here."]] },
    { id: "car", at: [GALENA.at[0] - 1.2, 1.0, GALENA.at[2] + 1.0], r: 1.6, what: "Look back at the car", says: [["david", "The radio is still on."]] },
    { id: "bag", at: [-1.9, 0.3, -1.1], r: 1.4, what: "Your school bag", says: [["david", "It has the Academy's mark on it. It is the only thing not broken."]] },
    { id: "rail", at: [-9.2, 1.0, -4.9], r: 1.9, what: "Call to the cars going by", says: [["david", "Hey! Somebody! Hey!"]] },
    { id: "other", at: [5.0, 1.0, -1.6], r: 1.9, what: "Look in the other car", says: [["david", "There is nobody in it. There is nobody anywhere."]] },
  ],
  shots: [
    { who: "trauma", at: [-3.4, 0.5, 0.95], to: [-7.0, 1.02, -2.9], fov: 54, go: [-0.12, 0.02, -0.05] },
    { who: "david", at: [-7.5, 0.5, 0.55], to: [-4.9, 0.32, -1.7], fov: 46, go: [0.12, 0.0, -0.04] },
    { who: null, at: [-3.0, 0.42, 1.9], to: [-7.6, 2.1, -4.6], fov: 60, go: [-0.2, 0.05, 0] },
  ],
};

/** The container yard in Watson, the night Pilar was funny at the wrong man. One
 *  wakes up in it, among them, walking. */
export const YARD_ = {
  id: "yard", title: "Watson", quiet: true, at: [1400, 0, 1900], door: null, from: null,
  spawn: { at: [0.5, 0, 5.3], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -YARD.x, x1: YARD.x, z0: YARD.z0, z1: YARD.z1, y: 0 }],
  solids: [
    ...walls(-YARD.x, YARD.x, YARD.z0, YARD.z1, 3),
    ...Object.values(STEPS_).filter((s) => s !== STEPS_.pilar).map(([a, o]) => box(-a - 0.34, -a + 0.34, WALKERS.at[2] - o - 0.34, WALKERS.at[2] - o + 0.34, 2)),
    box(LUCY_WALKS.at[0] - 0.28, LUCY_WALKS.at[0] + 0.28, LUCY_WALKS.at[2] - 0.28, LUCY_WALKS.at[2] + 0.28, 1.7),
    box(-7.7, -6.3, -2.7, -1.3, 0.6), box(6.4, 7.5, 1.7, 2.7, 0.8), // pallets, tyres
  ],
  uses: [
    { id: "pilar", at: [FELL[0], 0.8, FELL[1]], r: 1.8, what: "Go to him", says: [["rebecca", "Don't touch him! Nobody touch him!"]] },
    { id: "lucy", at: [LUCY_WALKS.at[0], 1.4, LUCY_WALKS.at[2]], r: 1.6, what: "Lucy", says: [["lucy", "I'm not hurt. David. Look at me. I'm not hurt."]] },
    { id: "barrel", at: [1.05, 0.9, -3.3], r: 1.5, what: "Look in the barrel", says: [["david", "It smells like it sounds."]] },
    { id: "tyres", at: [6.9, 0.6, 2.2], r: 1.6, what: "Sit down a moment", says: [["david", "My hands won't stop."]] },
    { id: "gate", at: [0, 1.2, 6.4], r: 1.5, what: "Look back", says: [["david", "We came in that way. We were singing."]] },
  ],
  shots: [
    { who: "rebecca", at: [0.95, 0.98, -1.0], to: [0.6, 0.94, 0.9], fov: 40 },
    { who: "kiwi", at: [2.5, 1.4, -0.9], to: [2.0, 1.52, 1.3], fov: 34 },
    { who: "maine", at: [-1.25, 1.55, -1.6], to: [-1.62, 1.8, 1.2], fov: 40 },
    { who: "pilar", at: [-1.35, 1.45, -2.6], to: [-0.3, 1.72, -0.4], fov: 44, go: [0.12, 0, 0.1] },
    { who: "psycho", at: [0.05, 1.25, -1.5], to: [0.85, 4.05, -5.0], fov: 46, go: [0.05, 0.02, -0.25] },
    { who: "lucy", at: [2.5, 1.4, -1.3], to: [3.25, 1.45, 0.4], fov: 36 },
    { who: "shot", at: [-2.5, 1.5, -2.0], to: [0.5, 1.62, 0.9], fov: 48, go: [0.3, 0.0, 0.12] },
    { who: "shot", at: [-0.2, 0.5, -2.3], to: [-0.1, 0.42, 0.2], fov: 52, go: [0, 0.02, 0.12] },
    { who: "after", at: [-0.45, 0.62, -3.1], to: [-0.1, 0.72, 0.9], fov: 54, go: [0.1, 0.02, 0.05] },
    { who: null, at: [-6.4, 2.7, -2.7], to: [0.6, 1.5, 0.4], fov: 56 },
  ],
};

/** The hole under Santo Domingo where Maine stopped, and the road he saw. One is
 *  let in at the far end of the passage, and has to be out of it again in time. */
export const END = {
  id: "end", title: "Santo Domingo", quiet: true, at: [1400, 0, 2600], door: null, from: null,
  spawn: { at: [0, 0, 21.5], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -HALL_.x, x1: HALL_.x, z0: HALL_.z0, z1: HALL_.z1, y: 0 }, { x0: -WAY.x, x1: WAY.x, z0: HALL_.z1, z1: WAY.z1, y: 0 }],
  solids: [
    box(-HALL_.x - 0.5, -HALL_.x, HALL_.z0, HALL_.z1, 6), box(HALL_.x, HALL_.x + 0.5, HALL_.z0, HALL_.z1, 6), box(-HALL_.x, HALL_.x, HALL_.z0 - 0.5, HALL_.z0, 6),
    box(-HALL_.x, -WAY.x + 0.12, HALL_.z1, HALL_.z1 + 0.5, 6), box(WAY.x - 0.12, HALL_.x, HALL_.z1, HALL_.z1 + 0.5, 6),
    box(-WAY.x - 0.5, -WAY.x + 0.14, HALL_.z1, WAY.z1 + 1, 3), box(WAY.x - 0.14, WAY.x + 0.5, HALL_.z1, WAY.z1 + 1, 3), box(-WAY.x, WAY.x, WAY.z1, WAY.z1 + 0.5, 3),
    box(PYRE.at[0] - 2.5, PYRE.at[0] + 2.5, PYRE.at[1] - 2.2, PYRE.at[1] + 2.2, 1.8),
    box(MAINE_AT.at[0] - 0.5, MAINE_AT.at[0] + 0.5, MAINE_AT.at[2] - 0.45, MAINE_AT.at[2] + 0.45, 2.1),
    box(TUB.at[0] - 0.6, TUB.at[0] + 0.6, TUB.at[1] - 1.05, TUB.at[1] + 1.05, 0.8),
    box(-6.5, -5.05, 2.5, 4.8, 1),
  ],
  uses: [
    { id: "maine", at: [MAINE_AT.at[0], 1.5, MAINE_AT.at[2]], r: 1.9, what: "Maine", says: [["david", "Maine?"]] },
    { id: "dorio", at: [PYRE.at[0] + 0.3, 1.6, PYRE.at[1] + 2.0], r: 1.6, what: "Look at her", says: [["david", "He closed her eyes. He folded her coat."]] },
    { id: "tub", at: [TUB.at[0], 0.8, TUB.at[1] + 0.6], r: 1.9, what: "Look in the tub", says: [["david", "Lucy was in here an hour ago. It's still cold."]] },
    { id: "chair", at: [CHAIR_[0], 0.5, CHAIR_[1]], r: 1.6, what: "Look at the chair", says: [["david", "Tanaka's. Nobody is in it. I'm not going to look for him."]] },
    { id: "pens", at: [1.9, 0.3, -0.4], r: 1.5, what: "Pick one up", says: [["david", "Blockers. All of them used. She gave him every one she had."]] },
    { id: "out", at: [0, 1.4, WAY.z1 - 1.4], r: 1.6, what: "Out" },
  ],
  shots: [
    { who: "lost", at: [0.15, 1.35, 1.9], to: [MAINE_AT.at[0] - 0.1, 1.85, MAINE_AT.at[2]], fov: 44, go: [0.05, 0.02, -0.2] },
    { who: "lost", at: [0.3, 1.62, -2.1], to: [-0.16, 1.36, 0.55], fov: 42, go: [-0.05, 0, 0.12] },
    { who: "lost", at: [1.0, 1.05, 0.15], to: [MAINE_AT.at[0], 1.95, MAINE_AT.at[2]], fov: 46, go: [0.05, 0.02, -0.15] },
    { who: "lost", at: [0.12, 1.56, -1.0], to: [-0.12, 1.5, 0.55], fov: 36, go: [-0.03, 0, 0.1] },
    { who: "maine", at: [0.15, 1.35, 1.9], to: [MAINE_AT.at[0] - 0.1, 1.85, MAINE_AT.at[2]], fov: 44, go: [0.05, 0.02, -0.2] },
    { who: "sees", at: [4.2, 5.4, 6.4 + ROAD_Z], to: [-0.4, 0.6, -2.4 + ROAD_Z], fov: 52, go: [-0.3, -0.1, -0.2] },
    { who: "sees", at: [4.2, 5.4, 4.7], to: [-0.4, 0.6, -2.4], fov: 58, go: [-0.3, -0.1, -0.1] },
    { who: "sees", at: [0.5, 1.35, 6.2 + ROAD_Z], to: [-0.1, 1.5, -4 + ROAD_Z], fov: 40, go: [0, 0.03, -0.3] },
    { who: "sees", at: [0.9, 1.5, 0.1], to: [MAINE_AT.at[0], 1.95, MAINE_AT.at[2]], fov: 38, go: [0.02, 0.02, -0.1] },
    { who: "end", at: [2.2, 0.7, 2.0 + ROAD_Z], to: [2.7, 2.0, -20 + ROAD_Z], fov: 46, go: [0.05, 0.08, 0.1] },
    { who: null, at: [5.4, 3.4, 4.2], to: [-1.2, 1.0, -3.6], fov: 58 },
  ],
};

/** Jimmy Kurosaki's studio, in the docks of Watson. One wakes up in his chair
 *  there; there is no way to it, and only the story's out. */
export const STUDIO = {
  id: "studio", title: "JK's studio", quiet: true, at: [1400, 0, 3400], door: null, from: null,
  spawn: { at: [1.55, 0, -1.1], yaw: 0.49 },
  exit: null,
  floors: [{ x0: -STUDIO_.x, x1: STUDIO_.x, z0: STUDIO_.z0, z1: STUDIO_.z1, y: 0 }],
  solids: [
    ...walls(-STUDIO_.x, STUDIO_.x, STUDIO_.z0, STUDIO_.z1, STUDIO_.tall),
    box(CHAIR_JK.x - 0.44, CHAIR_JK.x + 0.44, CHAIR_JK.z - 0.75, CHAIR_JK.z + 0.75, 1.7),
    ...[-1, 1].map((s) => box(s * 0.6, s * 1.14, -0.24, 0.1, 1.6)), // the two panels
    box(-STUDIO_.x, -STUDIO_.x + 0.66, -5.4, 4.2, 3.7), box(-6.5, 4.2, STUDIO_.z0, STUDIO_.z0 + 0.66, 3.7), // the shelves
    box(TAPE[0], TAPE[0] + 0.3, TAPE[2] - 0.45, TAPE[2] + 0.45, 1.8),
    box(DESK_JK.x0, DESK_JK.x1, DESK_JK.z, STUDIO_.z1, 1.6), box(-5.2, -4.8, 4.1, 4.5, 0.6),
    box(STAIRS.x0 - 0.1, STUDIO_.x, STUDIO_.z0, STAIRS.z0, 4), // the stairs: the way out is not hers to give yet
    box(3.1, 4.0, -5.4, -4.6, 1), box(5.8, STUDIO_.x, 2.4, 3.6, 1), // crates
    box(BREAKER[0] - 0.4, BREAKER[0] + 0.4, 5.6, 6, 2.1),
  ],
  uses: [
    { id: "breaker", at: [BREAKER[0], BREAKER[1], BREAKER[2] - 0.3], r: 1.5, what: "Pull the power" },
    { id: "tape", at: TAPE, r: 1.6, what: "Read the box", says: [["david", "There's a box with my name on it. It's empty."]] },
    { id: "chair", at: [CHAIR_JK.x, 1.0, CHAIR_JK.z], r: 1.5, what: "Look at the chair", says: [["david", "The straps are new. He bought them for me."]] },
    { id: "desk", at: [-4.7, 1.2, DESK_JK.z], r: 1.6, what: "Look at what he is cutting", says: [["david", "That's my kitchen. That's Mom. Where did he get this?"]] },
    { id: "shelf", at: [-2.6, 1.4, -5.5], r: 1.7, what: "Read the shelf", says: [["david", "Norris. Norris again. I own half of these. I paid for these."]] },
    { id: "poster", at: [6.8, 1.8, 2.35], r: 1.7, what: "Look at the poster", says: [["david", "Edgerunners, thirty-two. I watched it before school."]] },
    { id: "jimmy", at: [JK_AT.stairs.at[0], 1.6, JK_AT.stairs.at[2]], r: 1.7, what: "Jimmy Kurosaki", says: [["jimmy", "You blinked, you know. Once. I can cut round it."]] },
    { id: "lucy", at: [LUCY_AT.stairs.at[0], 1.4, LUCY_AT.stairs.at[2]], r: 1.4, what: "Lucy", says: [["lucy", "I am fine. Stop looking at me like that. Your nose."]] },
  ],
  shots: [
    { who: "chair", at: [0.02, 1.38, -1.12], to: [0, 1.52, 1.6], fov: 48, go: [0, 0.02, 0.12] },
    { who: "chair", at: [0.9, 1.22, -0.62], to: [-0.3, 1.36, -1.62], fov: 40, go: [-0.08, 0.02, -0.04] },
    { who: "chair", at: [-3.25, 1.5, -1.05], to: [-5.0, 1.62, -1.2], fov: 38, go: [-0.1, 0, 0] },
    { who: "wakes", at: [1.35, 1.5, -1.3], to: [-0.5, 1.26, -0.82], fov: 52, go: [-0.08, 0.02, 0.02] },
    { who: "wakes", at: [-0.02, 1.36, -1.1], to: [LUCY_AT.chair.at[0], 1.42, LUCY_AT.chair.at[2]], fov: 40, go: [-0.03, 0.01, 0.03] },
    { who: "wakes", at: [2.6, 3.6, -4.9], to: [-1.1, 1.3, 1.6], fov: 58, go: [-0.2, 0.05, 0.1] },
    { who: "talks", at: [5.3, 1.3, 2.0], to: [5.68, 1.78, -0.3], fov: 50, go: [0.03, 0.03, -0.12] },
    { who: "talks", at: [6.35, 0.75, 1.4], to: [5.55, 2.3, -2.3], fov: 50, go: [-0.03, 0.04, -0.08] },
    // (Down the stairs; Jimmy Kurosaki, over his shoulder; him, and who is behind
    // him; David; Dorio; and his hands, from under them.)
    { who: "tanaka", at: [-1.9, 1.35, 4.3], to: [2.2, 1.65, 0.3], fov: 46, go: [0.12, 0.02, -0.1] },
    { who: "tanaka", at: [2.75, 1.82, 1.75], to: [-0.95, 1.55, 1.15], fov: 36, go: [-0.1, 0, 0] },
    { who: "tanaka", at: [-0.1, 1.52, 1.25], to: [2.2, 1.56, 1.2], fov: 38, go: [0.1, 0, 0] },
    { who: "tanaka", at: [2.75, 1.5, 1.85], to: [4.15, 1.56, 2.35], fov: 38, go: [0.05, 0, 0.02] },
    { who: "tanaka", at: [2.85, 1.55, 0.75], to: [4.35, 1.72, 0.1], fov: 42, go: [0.05, 0, -0.02] },
    { who: "tanaka", at: [0.75, 1.12, 1.35], to: [2.2, 1.5, 1.2], fov: 52, go: [0.04, 0, 0] },
    { who: "needles", at: [-1.6, 1.5, 2.4], to: [2.2, 1.35, 1.2], fov: 46, go: [-0.06, 0.01, 0.03] },
    { who: "dies", at: [-1.0, 0.62, 2.35], to: [-1.24, 0.44, 1.5], fov: 34, go: [-0.02, -0.01, -0.06] },
    { who: "dies", at: [2.75, 1.5, 1.85], to: [4.15, 1.56, 2.35], fov: 32, go: [0.05, 0, 0.02] },
    { who: "dies", at: [0.75, 1.5, 2.6], to: [-0.7, 1.75, 3.5], fov: 44, go: [-0.04, 0.02, 0.02] },
    // (And as he came in by himself; and as they hide.)
    { who: "jimmy", at: [-0.5, 1.5, -0.95], to: [0, 1.6, 0.72], fov: 40 },
    { who: "lucy", at: [5.0, 1.45, 1.6], to: [LUCY_AT.stairs.at[0], 1.5, LUCY_AT.stairs.at[2]], fov: 34 },
    { who: "david", at: [2.75, 1.5, 1.85], to: [4.15, 1.56, 2.35], fov: 34 },
    { who: null, at: [3.4, 3.3, 4.6], to: [-1.2, 0.9, -2.2], fov: 60 },
  ],
};

/** What the wreath plays: a hall as long as David's life so far. */
export const REEL_ = {
  id: "reel", title: "EDIT 33", quiet: true, stroll: true, at: [1400, 0, 4200], door: null, from: null,
  spawn: { at: [0, 0, 2.6], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -REEL.x, x1: REEL.x, z0: REEL.z0, z1: REEL.z1, y: 0 }],
  solids: [...walls(-REEL.x, REEL.x, REEL.z0, REEL.z1, REEL.tall), box(-0.35, 0.35, LAST.at[2] - 0.35, LAST.at[2] + 0.35, 1.9)],
  uses: [
    { id: "end", at: [0, 1.5, END_ - 1], r: 1.5, what: "Go to him" },
    ...[
      [0, "Look at her", "She's waiting up. That's how she sits when she's waiting up."],
      [3, "Look at it", "Turn it off. Turn it off. Turn it off."],
      [6, "Look at Lucy", "There was nobody on that train. Who filmed this?"],
      [7, "Look at the two of you", "That one was ours. That was only ours."],
      [9, "Look at Pilar", "He's still laughing. He's always still laughing."],
    ].map(([i, what, text]) => ({ id: `frame${i}`, at: [FRAMES[i].side * 1.7, 1.6, FRAMES[i].z + 0.1], r: 2.0, what, says: [["david", text]] })),
  ],
  shots: [
    { who: "self", at: [-0.3, 1.56, -30.9], to: [0.05, 1.6, LAST.at[2]], fov: 44, go: [0.05, 0, -0.15] },
    { who: "self", at: [0.16, 1.5, LAST.at[2] - 0.95], to: [0, 1.6, LAST.at[2]], fov: 36, go: [-0.02, 0.01, 0.06] },
    { who: null, at: [-0.4, 1.5, -29.5], to: [0, 1.5, REEL.z0], fov: 52 },
  ],
};

/** The inside of Arasaka's truck, in the Badlands; one walks up it. */
export const TRUCK = {
  id: "truck", title: "Arasaka's truck", quiet: true, at: [1400, 0, 4800], door: null, from: null,
  spawn: { at: [0, 0, 1.3], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -CELL.r, x1: CELL.r, z0: CELL.z - CELL.r, z1: TUBE.z1, y: 0 }],
  solids: [
    box(-2.6, 2.6, TUBE.z1 - 0.3, TUBE.z1 + 0.5, 4), ...[-1, 1].map((s) => box(s * 1.95, s * 5, TUBE.z0 - 0.3, TUBE.z1 + 0.5, 4)),
    ...Array.from({ length: 16 }, (_, i) => (i / 16) * Math.PI * 2).filter((a) => Math.cos(a) < 0.8).map((a) => box(Math.sin(a) * CELL.r - 0.85, Math.sin(a) * CELL.r + 0.85, CELL.z + Math.cos(a) * CELL.r - 0.85, CELL.z + Math.cos(a) * CELL.r + 0.85, 5)),
    box(-2.9, 2.9, CELL.z - CELL.r, CRADLE.at[2] + 1.0, 4), // it, and what holds it
    ...Object.values(CREW_IN).map(({ at: [x, , z] }) => box(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 1.8)),
    box(-1.8, -0.9, -2.2, -1.0, 0.6), box(1.0, 1.8, -8.7, -7.7, 0.5), box(-1.75, -0.85, -12.05, -11.15, 0.6),
  ],
  uses: [
    { id: "skeleton", at: [0, 1.7, CRADLE.at[2] + 1.2], r: 2.2, what: "Go up to it", says: [["david", "It's got no seat. It's got needles. It wants a spine."]] },
    { id: "wear", at: [0, 1.7, CRADLE.at[2] + 1.2], r: 2.4, what: "Put it on" },
    { id: "screen", at: [-2.3, 1.7, -8.4], r: 1.6, what: "Read the screen", says: [["david", "That's my height. My blood. That's the number on my spine."]] },
    { id: "brain", at: [2.3, 1.7, -4.8], r: 1.5, what: "Look at the green one", says: [["david", "It says how much of whoever wears it is left after. It's not a lot."]] },
    { id: "rebecca", at: [CREW_IN.rebecca.at[0], 1.4, CREW_IN.rebecca.at[2]], r: 1.4, what: "Rebecca", says: [["rebecca", "It's huge! Can I shoot it? Just once?"]] },
    { id: "kiwi", at: [CREW_IN.kiwi.at[0], 1.4, CREW_IN.kiwi.at[2]], r: 1.4, what: "Kiwi", says: [["kiwi", "Don't look at me. Look at the machine."]] },
    { id: "falco", at: [CREW_IN.falco.at[0], 1.5, CREW_IN.falco.at[2]], r: 1.4, what: "Falco", says: [["falco", "Thirty years I've been driving. Nobody ever left me the keys."]] },
  ],
  shots: [
    { who: "found", at: [0.5, 3.7, 1.2], to: [0, 1.5, -12], fov: 56, go: [0, -0.05, -0.3] },
    { who: "found", at: [0.35, 1.5, -5.6], to: [CREW_IN.falco.at[0], 1.56, CREW_IN.falco.at[2]], fov: 34 },
    { who: "found", at: [0.2, 1.05, -12.7], to: [CREW_IN.rebecca.at[0], 1.42, CREW_IN.rebecca.at[2]], fov: 38 },
    { who: "call", at: [0.2, 1.62, -5.2], to: [CREW_IN.falco.at[0] - 0.4, 1.6, CREW_IN.falco.at[2] + 1.5], fov: 50 },
    { who: "call", at: [1.3, 2.1, -11.4], to: [-0.1, 1.8, CRADLE.at[2]], fov: 46, go: [-0.1, -0.02, -0.15] },
    { who: "call", at: [0.35, 1.42, -15.1], to: [DAVID_IN.at[0], 1.6, DAVID_IN.at[2]], fov: 38, go: [0.03, 0.01, 0.08] },
    { who: "call", at: [-0.6, 0.55, -15.4], to: [0.1, 2.5, CRADLE.at[2]], fov: 56, go: [0.05, 0.04, -0.1] },
    { who: "falco", at: [0.35, 1.5, -5.6], to: [CREW_IN.falco.at[0], 1.56, CREW_IN.falco.at[2]], fov: 34 },
    { who: "rebecca", at: [0.2, 1.05, -12.7], to: [CREW_IN.rebecca.at[0], 1.42, CREW_IN.rebecca.at[2]], fov: 38 },
    { who: "worn", at: [-0.6, 0.55, -15.4], to: [0.1, 2.5, CRADLE.at[2]], fov: 50, go: [0.05, 0.04, -0.1] },
    { who: "worn", at: [0.16, 2.35, CRADLE.at[2] + 2.0], to: [0.0, 2.72, CRADLE.at[2]], fov: 30, go: [0, 0.01, -0.06] },
    { who: null, at: [0.5, 3.7, 1.2], to: [0, 1.5, -12], fov: 56 },
  ],
};

/** The Badlands, once the Cyberskeleton is on (`heavy`: roam/heavy.js has the
 *  picture over its shoulder, and what a click does; `waves` of whom, and round
 *  what it does not: `keep`). */
export const BADLANDS = {
  id: "badlands", title: "The Badlands", quiet: true, heavy: { waves: WAVES }, at: [1400, 0, 5400], door: null, from: null,
  hint: [["Click", "Look at them, hold, let go"], ["W A S D", "Walk"]],
  spawn: { at: [0, 0, 0], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -FIELD.x, x1: FIELD.x, z0: FIELD.z0, z1: FIELD.z1, y: 0 }],
  solids: [...walls(-FIELD.x, FIELD.x, FIELD.z0, FIELD.z1, 9), box(HAULER.at[0] - 8, HAULER.at[0] + 10, HAULER.at[2] - 5, HAULER.at[2] + 6, 9)],
  uses: [],
  shots: [
    { who: "on", at: [0.7, 1.35, -10.4], to: [0.1, 2.15, -2], fov: 46, go: [-0.12, 0.02, 0.12] },
    { who: "on", at: [-0.95, 0.75, -3.1], to: [0.12, 2.35, 0], fov: 50, go: [0.05, 0.04, 0.05] },
    // (Over their shoulders; him, not there; the two of them; him, there; her.)
    { who: "after", at: [6.3, 1.95, 6.3], to: [2.5, 2.2, -7], fov: 42, go: [-0.08, 0.02, -0.12] },
    { who: "after", at: [STILL.at[0] + 0.85, 2.5, STILL.at[2] + 1.5], to: [STILL.at[0] + 0.02, 2.6, STILL.at[2]], fov: 40, go: [-0.02, 0, -0.05] },
    { who: "after", at: [STILL.at[0] + 0.1, 2.0, STILL.at[2] + 0.5], to: [NEAR_.rebecca.at[0] + 0.62, 2.06, NEAR_.rebecca.at[2] + 0.3], fov: 54, go: [-0.02, 0.01, -0.06] },
    { who: "after", at: [STILL.at[0] + 0.32, 2.62, STILL.at[2] + 1.35], to: [STILL.at[0] + 0.02, 2.62, STILL.at[2]], fov: 30, go: [-0.01, 0, -0.04] },
    { who: "after", at: [STILL.at[0] + 0.5, 2.2, STILL.at[2] + 0.6], to: [NEAR_.rebecca.at[0], 2.28, NEAR_.rebecca.at[2]], fov: 40, go: [0, 0.01, 0.04] },
    { who: "falco", at: [STILL.at[0] + 0.9, 1.7, STILL.at[2] + 0.9], to: [NEAR_.falco.at[0], 1.62, NEAR_.falco.at[2]], fov: 36, go: [0, 0.01, 0.04] },
    { who: "rebecca", at: [STILL.at[0] + 0.5, 2.2, STILL.at[2] + 0.6], to: [NEAR_.rebecca.at[0], 2.28, NEAR_.rebecca.at[2]], fov: 40, go: [0, 0.01, 0.04] },
    { who: "david", at: [STILL.at[0] + 0.32, 2.62, STILL.at[2] + 1.35], to: [STILL.at[0] + 0.02, 2.62, STILL.at[2]], fov: 30, go: [-0.01, 0, -0.04] },
    { who: null, at: [6.3, 1.95, 6.3], to: [2.5, 2.2, -7], fov: 46 },
  ],
};

/** The top floor of Arasaka Tower, the Cyberskeleton on; Lucy at the far end of
 *  it, whom it is never pointed at. */
export const TOWER = {
  id: "tower", title: "Arasaka Tower", quiet: true, heavy: { waves: GUARDS, keep: [LUCY_T.at[0], LUCY_T.at[2], 7.2] }, at: [1400, 0, 6200], door: null, from: null,
  hint: [["Click", "Look at them, hold, let go"], ["W A S D", "Walk"]],
  spawn: { at: [0, 0, 11], yaw: Math.PI },
  exit: null,
  floors: [{ x0: -HALL_T.x, x1: HALL_T.x, z0: HALL_T.z0, z1: HALL_T.z1, y: 0 }],
  solids: [...walls(-HALL_T.x + 1.2, HALL_T.x - 1.6, -4.2, 14.5, 9), box(-11, -4.4, 4, 6.8, 1.5)],
  uses: [],
  shots: [
    // (Over its shoulder at the two of them; Faraday; Lucy; Douglas; him.)
    { who: "faraday", at: [1.5, 2.05, -6.3], to: [-1.3, 1.75, -12.8], fov: 27, go: [-0.12, -0.02, -0.25] },
    { who: "faraday", at: [DOUGLAS_T.at[0] - 2.4, 2.2, DOUGLAS_T.at[2] + 2.1], to: [DOUGLAS_T.at[0], 2.42, DOUGLAS_T.at[2]], fov: 34, go: [0.05, 0, -0.05] },
    { who: "faraday", at: [FARADAY_T.at[0] - 0.75, 1.62, FARADAY_T.at[2] + 1.5], to: [FARADAY_T.at[0] + 0.25, 1.62, FARADAY_T.at[2]], fov: 40, go: [0.03, 0, -0.06] },
    { who: "faraday", at: [LUCY_T.at[0] + 0.55, 1.5, LUCY_T.at[2] + 1.35], to: [LUCY_T.at[0], 1.5, LUCY_T.at[2]], fov: 36, go: [-0.02, 0, -0.05] },
    { who: "faraday", at: [HERE_T.at[0] + 0.5, 2.1, HERE_T.at[2] - 1.9], to: [HERE_T.at[0], 2.55, HERE_T.at[2]], fov: 44, go: [-0.03, 0.03, 0.05] },
    { who: "smasher", at: [FARADAY_T.down[0] - 1.65, 0.6, FARADAY_T.down[2] - 0.6], to: [SMASHER_T.at[0] - 1.6, 1.85, SMASHER_T.at[2] + 0.2], fov: 52, go: [-0.04, 0.02, 0] },
    { who: "smasher", at: [SMASHER_T.at[0] - 3.3, 2.0, SMASHER_T.at[2] + 2.3], to: [SMASHER_T.at[0], 3.0, SMASHER_T.at[2]], fov: 42, go: [0.08, 0.02, -0.06] },
    { who: "smasher", at: [HERE_T.at[0] + 0.5, 2.1, HERE_T.at[2] - 1.9], to: [HERE_T.at[0], 2.55, HERE_T.at[2]], fov: 40, go: [-0.03, 0.03, 0.05] },
    { who: "lucy", at: [LUCY_T.at[0] + 0.55, 1.5, LUCY_T.at[2] + 1.35], to: [LUCY_T.at[0], 1.5, LUCY_T.at[2]], fov: 34, go: [-0.02, 0, -0.05] },
    { who: null, at: [3.4, 3.4, 8.5], to: [-1.0, 1.8, -12], fov: 52 },
  ],
};

/** Out of its window, the two of them. One only ever passes through (`passing`). */
export const FALL = {
  id: "fall", title: "The way down", quiet: true, passing: true, at: [1400, 0, 7000], door: null, from: null,
  spawn: { at: [2.6, 0, 6.5], yaw: Math.PI + 0.36 },
  exit: null,
  floors: [{ x0: 0, x1: 5, z0: 4, z1: 9, y: 0 }],
  solids: walls(0, 5, 4, 9),
  uses: [],
  shots: [
    { who: "fall", at: [-0.4, -0.4, 11.2], to: [0.5, 2.7, 0], fov: 42, go: [-0.1, 0.3, -0.5] },
    { who: "fall", at: [1.62, 2.4, 1.85], to: [0.12, 2.58, 0.3], fov: 27, go: [-0.04, 0, -0.04] },
    { who: "fall", at: [-0.75, 2.62, 0.42], to: [0.5, 2.46, 0.52], fov: 30, go: [0.08, 0, 0] },
    { who: "fall", at: [0.95, 2.5, 1.85], to: [0.2, 2.56, 0.5], fov: 19, go: [-0.02, 0.01, -0.03] },
    { who: "fall", at: [-0.2, 0.7, 7.6], to: [0.5, 2.75, 0], fov: 36, go: [0.02, 0.1, 0.5] },
    { who: null, at: [-0.4, -0.4, 11.2], to: [0.5, 2.7, 0], fov: 42 },
  ],
};

export const PLANS = { flat: FLAT, totentanz: TOTENTANZ, ncart: NCART, afterlife: AFTERLIFE, lucy: LUCY, moon: MOON, class: CLASS, wreck: WRECK, yard: YARD_, end: END, studio: STUDIO, reel: REEL_, truck: TRUCK, badlands: BADLANDS, tower: TOWER, fall: FALL };
/** Whether `who` is in a room now: always, with the story put down. */
export const isThere = (id, who, { on = false, chapter = 0 } = {}) => !on || (PLANS[id].when?.[who]?.includes(chapter) ?? true);
/** A place in a room, in the city's metres. */
export const inRoom = (id, [x, y, z]) => PLANS[id].at.map((v, i) => v + [x, y, z][i]);
