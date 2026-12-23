// src/braindance/roam/words.js: free roam's words.
//
// Labels for keys and buttons, nothing else: no claims, no figures. They
// sit beside the braindance's own (src/data/braindance.js) and are loaded
// with the braindance's interface, never by the page or /recruiters.

export const ROAM = {
  // The button on the timeline, and what it says while the map is made.
  enter: "Free roam",
  enterTitle: "Leave the recording and drive the S4",
  loading: "Mapping the streets",
  failed: "The streets would not map here",
  // In roam.
  header: "Free roam",
  drive: "Driving",
  walk: "On foot",
  leave: "Back to the recording",
  getOut: "Get out",
  stopping: "Stopping to let you out",
  noRoom: "No room to get out here",
  getIn: "Get in",
  getInFar: "Get in, from beside the car",
  reset: "Back onto the road",
  camera: "Camera",
  // In a room (rooms.js).
  hold: "Take hold of what you look at",
  jump: "Jump, a long way",
  // V: Capri, who comes along (capri.js).
  capri: "Capri",
  // T: David and Lucy's roof, and back down from it.
  roof: "Roof",
  onRoof: "On the roof",
  down: "Back down",
  // While Adam Smasher comes down off his tower (smasher-cuts.js).
  atCourt: "Arasaka's court",
  // While somebody just found is being shown (rollcall.js).
  atCall: "Found",
  // The guide (leads.js, hud/Guide.jsx, hud/CityMap.jsx).
  find: "Find",
  goTo: "Go to",
  ahead: "straight on", turnRound: "turn round, hold W and A", turnRoundPad: "turn round",
  slow: "slow down, hold S", slowPad: "slow down",
  goUp: "T goes up",
  mapTitle: "Night City",
  found: "found",
  wasFound: "Found",
  leading: "Leading you",
  leadMe: "Lead me there",
  drop: "Drop me there",
  paint: "Paint the way on the road",
  close: "back to the street",
  take: "Click to look with the mouse",
  skip: "Skip",
  drag: "Look around",
  look: "Click to look with the mouse",
  map: "Map",
  unlock: "Esc frees the mouse",
  unit: "km/h",
  reverse: "R",
  implant: "Sandevistan",
  // The two bikers (chase-bikers.js), and the screen that shows them.
  fight: "Fight",
  rear: "Rear cam",
  behind: "Roadworks behind",
  riders: ["Tug", "Heron"],
  // The light L goes to.
  light: { night: "Night", day: "Day", dusk: "Dusk" },
};

/** The story (story.js, hud/Story.jsx). */
export const STORY = {
  header: "Edgerunners", title: "The story", on: "Go on with it", leave: "Just drive about", over: "From the beginning", later: "Not yet", past: "Go on without it", call: "holo",
  end: "My Moon My Man", after: "She got there.", left: "left over", stay: "Stay in Night City",
  // What E does, by what a step asks for.
  does: { again: "Try again", out: "Get out of the car", shop: "Open the counter", ticket: "Buy one ticket to the Moon" },
};

/** The Cyberskeleton (heavy.js, hud/Worn.jsx). */
export const WORN = { him: "David", slips: "Slipping", short: "Hold longer", breathe: "Let him breathe" };

/** The money, and what it is for (ticket.js, hud/Moon.jsx). */
export const MOON = { of: "Moon ticket", long: "Lucy's ticket to the Moon is", full: "Enough for the Moon" };

/** The gigs (jobs.js, hud/Gig.jsx). */
export const GIG = { take: "Take it", later: "Not now", again: "Again", leave: "Leave it", best: "New best", gate: "Gate", eye: "Eyes", tap: "Tapped", screens: "Screens", cars: "Cars", soft: "Too gentle", up: "Up", knock: "knock", knocks: "knocks", toGo: "to go", shaken: "Shaken" };

/** What the streets pay for (street.js, hud/Street.jsx). */
export const STREET = { close: "Close", slide: "Sideways", shove: "Slung out", lift: "Two wheels", cracked: "Cracked", past: "Your best", paid: "Paid", lost: "Lost it", record: "Best pot" };

/** The workshop's counter (wares.js, hud/Shop.jsx). */
export const SHOP = { title: "Ali's workshop", who: "Ali's workshop", offer: "Spend it", pitch: "Light, lines, and more Sandevistan.", open: "Open", fitted: "Fitted", owned: "Yours. Fit it", earn: "Gigs pay. So does driving close and sideways.", close: "back to the street", spend: "Spend" };

const LIGHTS = Object.keys(ROAM.light);
/** The light L goes to from this one. */
export const nextLight = (name) => LIGHTS[(LIGHTS.indexOf(name) + 1) % LIGHTS.length];

/** The controls list while roaming (the ? panel). */
export const ROAM_CONTROLS = [
  { keys: ["W", "A", "S", "D"], what: "Drive or walk (the arrows too)" },
  { keys: ["Space"], what: "Drift, with the wheel over; slow, it turns you round" },
  { keys: ["Shift"], what: "Sandevistan, held at the wheel; run, on foot" },
  { keys: ["F"], what: "Get out of the car, or back in beside it" },
  { keys: ["B"], what: "Pick a fight with Roadworks, at the wheel" },
  { keys: ["R"], what: "Back onto the nearest road" },
  { keys: ["C"], what: "The show's camera, or the one behind the car" },
  { keys: ["V"], what: "Capri, along for the ride or not" },
  { keys: ["T"], what: "Up to David and Lucy on the roof, and back down" },
  { keys: ["L"], what: "Night, day or dusk" },
  { keys: ["E"], what: "Take the gig you are offered, or go again. X leaves it" },
  { keys: ["Tab"], what: "The city's map: everybody to find, and the way to them" },
  { keys: ["Mouse"], what: "Look around. Esc frees it, a click on the city takes it back" },
  { keys: ["Hold click"], what: "Scan a highlighted clue" },
  { keys: ["1", "2", "3"], what: "Visual, audio, thermal layer" },
  { keys: ["J"], what: "Journal" },
  { keys: ["P"], what: "Photo mode" },
  { keys: ["M"], what: "Music on or off. The car and the city keep their sound" },
  { keys: ["H"], what: "Hide the interface" },
  { keys: ["G"], what: "Back to the recording" },
];
