// src/braindance/roam/people.js: everybody and everywhere there is to find in
// free roam, in the order the guide takes a player round them: up the avenue
// to Maine's crew, across to Faraday, through Kabuki Market to Arasaka's court, on to David's
// block, down the boulevard to Arasaka Academy and Kang Tao, over to Afterlife and the workshop, back by D at the crossing,
// across to Maelstrom under the end of the deck, and the roof.
//
// Plain data. `at` is where each is (x, z), `high` how far up their mark
// hangs, `drop` near which the car is put down by whoever asks to be taken,
// `reach` how near is there (metres, at the wheel and on foot). `cast` is who is
// met there, and `shots` how each is shown when they are: a camera, what it
// looks at, its lens, and for how long.
import { CORNER, CROSSING, GANG, PLAZA, TURF } from "../../world/crew-places.js";
import { SMASHER } from "../../world/smasher-places.js";

const [cx, , cz] = CORNER.at;
const [fx, , fz] = PLAZA.at;
const [dx, , dz] = CROSSING.at;
const [mx, , mz] = TURF.at;
const [tx, tz] = [mx + GANG.talia[0], mz + GANG.talia[1]];

export const STOPS = [
  {
    id: "crew", title: "Maine's crew", where: "Outside Jacked and Coke, on the avenue",
    at: [cx, cz], high: 3.1, drop: [1.85, -152], reach: [27, 11],
    cast: [["maine", "Maine", "Runs the crew"], ["dorio", "Dorio", "His right hand"], ["rebecca", "Rebecca", "Small, loud, armed"], ["kiwi", "Kiwi", "Netrunner"], ["pilar", "Pilar", "All hands"]],
    shots: [
      { who: "maine", at: [-9.9, 1.75, -190.7], to: [-12.5, 1.6, -191.4], fov: 37, for: 1.5 },
      { who: "dorio", at: [-10.9, 1.85, -191.8], to: [-12.5, 1.75, -192.3], fov: 28, for: 1.3 },
      { who: "rebecca", at: [-10.9, 1.72, -189.5], to: [-12.4, 1.6, -190.1], fov: 30, for: 1.5 },
      { who: "kiwi", at: [-11.1, 1.62, -192.75], to: [-12.4, 1.56, -193.18], fov: 26, for: 1.3 },
      { who: "pilar", at: [-9.9, 1.8, -193.2], to: [-12.5, 1.6, -194.1], fov: 39, for: 1.4 },
      { who: null, at: [-7.4, 1.75, -189.9], to: [-12.5, 1.2, -192.2], fov: 42, for: 1.7 },
    ],
  },
  {
    id: "faraday", title: "Faraday", where: "By his car, on the edge of the plaza",
    at: [fx, fz], high: 3.0, drop: [62, -181], reach: [24, 10],
    cast: [["faraday", "Faraday", "The fixer"]],
    shots: [
      { who: null, at: [fx + 0.1, 1.5, fz + 8.4], to: [fx + 1.2, 2.0, fz - 1.1], fov: 48, for: 1.4 },
      { who: "faraday", at: [fx - 0.15, 1.72, fz + 1.35], to: [fx, 1.72, fz], fov: 28, for: 2.2 },
    ],
  },
  {
    id: "kabuki", title: "Kabuki Market", where: "Over the avenue, before Arasaka's court",
    at: [0, -346], high: 25.5, drop: [1.85, -290], reach: [26, 15], place: true,
    cast: [],
    shots: [
      { who: null, title: ["Kabuki Market", "Open twenty-four hours. Ask no questions"], at: [4.6, 1.5, -322.5], to: [-0.6, 9.6, -346], fov: 66, for: 2.6 },
      { who: null, title: ["Kabuki Market", "Open twenty-four hours. Ask no questions"], at: [-9.7, 1.65, -342.6], to: [-13.4, 1.85, -338.6], fov: 58, for: 2.2 },
    ],
  },
  {
    id: "court", title: "Adam Smasher", where: "Arasaka's court, where the NCPD is",
    at: [SMASHER.at[0], SMASHER.at[2]], high: 5.2, drop: [1.85, -446], reach: [0, 0], // (his arrival is its own: smasher-cuts.js)
    cast: [["smasher", "Adam Smasher", "Arasaka's"], ["ncpd", "NCPD", "Night City Police Department"]],
    shots: [],
  },
  {
    id: "h4", title: "Megabuilding H4", where: "The top of the avenue. David's block",
    at: [0, -738], high: 9, drop: [1.85, -664], reach: [62, 34], place: true,
    cast: [],
    shots: [{ who: null, title: ["Megabuilding H4", "Where David lived"], at: [5.5, 1.7, -676], to: [0, 26, -728], fov: 62, for: 3 }],
  },
  {
    id: "academy", title: "Arasaka Academy", where: "On the corporate boulevard. David's old school",
    at: [229, -326], high: 14, drop: [172, -326], reach: [27, 15], place: true,
    cast: [],
    shots: [
      { who: null, title: ["Arasaka Academy", "David Martinez was a student here"], at: [217.5, 1.5, -331.5], to: [231, 6.2, -317], fov: 66, for: 2.4 },
      { who: null, title: ["Arasaka Academy", "David Martinez was a student here"], at: [219.6, 1.7, -321.4], to: [224.2, 1.55, -317.2], fov: 46, for: 2 },
    ],
  },
  {
    id: "kangtao", title: "Kang Tao", where: "The orange tower at the end of the corporate boulevard",
    at: [451, -330], high: 12, drop: [385, -326], reach: [30, 13], place: true,
    cast: [],
    shots: [
      { who: null, title: ["Kang Tao", "This is intelligence"], at: [426, 1.4, -335.5], to: [451, 27, -329.6], fov: 74, for: 2.6 },
      { who: null, title: ["Kang Tao", "Smart guns. They do not need you to aim"], at: [446.4, 1.55, -328.7], to: [450.6, 1.5, -325.4], fov: 50, for: 2.2 },
    ],
  },
  {
    id: "afterlife", title: "Afterlife", where: "The mercs' bar, on the garage street",
    at: [432, -281], high: 9.5, drop: [440, -236], reach: [27, 14], place: true,
    cast: [],
    shots: [{ who: null, title: ["Afterlife", "Every legend drank here"], at: [441.8, 1.6, -271], to: [431, 5.6, -282], fov: 62, for: 3 }],
  },
  {
    id: "workshop", title: "Ali's workshop", where: "Up the garage street from Afterlife",
    at: [450, -215], high: 6, drop: [440, -190], reach: [22, 12], place: true,
    cast: [],
    shots: [{ who: null, title: ["Ali's workshop", "What the gigs pay is spent here"], at: [445, 1.1, -208.8], to: [453.6, 2.5, -218], fov: 57, for: 3 }],
  },
  {
    id: "doc", title: "Doc", where: "The ripperdoc's clinic, Santo Domingo",
    at: [369, -13.4], high: 7, drop: [340, 2.85], reach: [26, 12],
    cast: [["doc", "Doc", "Ripperdoc. No refunds"]],
    shots: [
      { who: null, title: ["Doc's clinic", "Open late. Ask for nothing"], at: [373, 1.5, -4.4], to: [368.6, 2.9, -13], fov: 68, for: 2.2 },
      { who: "doc", at: [369.26, 1.84, -13.45], to: [369.63, 1.83, -14.9], fov: 34, for: 2.4 },
    ],
  },
  {
    id: "crossing", title: "D and Capri", where: "At the crossing by the petrol station",
    at: [dx, dz], high: 3.4, drop: [104, 2.85], reach: [25, 11],
    cast: [["d", "D", "Out of 2078"], ["capri", "Capri", "A projection. D's"]],
    shots: [
      { who: null, at: [dx + 2.8, 1.5, dz - 2.35], to: [dx - 0.9, 1.92, dz - 1.0], fov: 56, for: 1.6 },
      { who: "d", at: [dx + 0.85, 1.93, dz - 1.35], to: [dx, 1.91, dz], fov: 27, for: 2.0 },
      { who: "capri", at: [dx + 2.7, 1.75, dz - 1.35], to: [dx - 0.4, 2.05, dz - 0.5], fov: 40, for: 1.8 },
    ],
  },
  {
    id: "turf", title: "Talia and Maelstrom", where: "The Totentanz, under the end of the deck",
    at: [tx, tz], high: 3.0, drop: [-78.15, -20], reach: [25, 11],
    cast: [["talia", "Talia Yang", "Maelstrom"], ["maelstrom", "Maelstrom", "More chrome than skin"]],
    shots: [
      { who: null, title: ["Totentanz", "Maelstrom's club"], at: [mx + 1.3, 1.15, mz + 6.4], to: [mx - 0.12, 3.15, mz - 0.8], fov: 70, for: 1.8 },
      { who: "talia", at: [tx + 0.36, 1.74, tz + 1.42], to: [tx, 1.71, tz], fov: 27, for: 2.0 },
      { who: "maelstrom", at: [mx - 0.2, 1.45, mz + 3.4], to: [mx - 0.42, 1.75, mz], fov: 62, for: 1.9 },
    ],
  },
  {
    id: "roof", title: "David and Lucy", where: "On the roof over the avenue. T goes up",
    at: [-14.1, -63], high: 27, drop: [1.85, -30], reach: [0, 0],
    cast: [["david", "David Martinez", "Edgerunner"], ["lucy", "Lucy", "Netrunner. Bound for the moon"]],
    shots: [],
  },
];

/** Everybody with a name, in that order. */
export const CAST = STOPS.flatMap((s) => s.cast.map(([id, name, line]) => ({ id, name, line, stop: s.id })));
export const stopOf = (id) => STOPS.find((s) => s.id === id) ?? null;
/** Where the guide goes next: the first not yet found, from the one after
 *  `after` on, and round again; or null when there is nobody left. */
export function nextStop(found, after = null) {
  const from = after ? STOPS.findIndex((s) => s.id === after) + 1 : 0;
  for (let i = 0; i < STOPS.length; i++) {
    const s = STOPS[(from + i) % STOPS.length];
    if (!found.includes(s.id)) return s;
  }
  return null;
}

const SLOW = 11; // m/s: at the wheel, slow enough to have come to see them
const WARNS = 40; // metres before that, that it says to slow down

/**
 * Whether the player, `far` from a stop and going at `pace`, has come to it.
 * Past at speed is not come to see them, but for whoever the guide leads to
 * (`led`): the picture cuts to them however fast the S4 comes, and it is
 * standing there when it cuts back.
 */
export function comesTo(stop, far, { afoot = false, pace = 0, led = false } = {}) {
  const reach = stop.reach[afoot ? 1 : 0];
  return reach > 0 && far < reach && (afoot || pace <= SLOW || (led && stop.shots.length > 0));
}
/** Or is about to go past one that is only met slowly. */
export const tooFast = (stop, far, { afoot = false, pace = 0, led = false } = {}) => !afoot && pace > SLOW && stop.reach[0] > 0 && far < stop.reach[0] + WARNS && !(led && stop.shots.length > 0);
