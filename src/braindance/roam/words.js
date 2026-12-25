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
  menu: "Menu",
  getOut: "Get out",
  stopping: "Stopping to let you out",
  noRoom: "No room to get out here",
  getIn: "Get in",
  getInFar: "Get in, from beside the car",
  camera: "Camera",
  // In a room (rooms.js).
  hold: "Take hold of what you look at",
  jump: "Jump, a long way",
  // V: Capri, who comes along (capri.js).
  capri: "Capri",
  // T: David and Lucy's roof, and back down from it.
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
  slow: "slow down, hold S", slowPad: "slow down", halt: "stop here, hold S", haltPad: "stop here",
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
  map: "Map",
  unit: "km/h",
  reverse: "R",
  implant: "Sandevistan",
  // The two bikers (chase-bikers.js), and the screen that shows them.
  rear: "Rear cam",
  behind: "Roadworks behind",
  riders: ["Tug", "Heron"],
  // The light L goes to.
  light: { night: "Night", day: "Day", dusk: "Dusk" },
};

/** The story (story.js, hud/Story.jsx). */
export const STORY = {
  header: "Edgerunners", title: "The story", on: "Go on with it", leave: "Just drive about", over: "From the beginning", past: "Go on without it", call: "holo",
  end: "My Moon My Man", after: "She got there.", left: "left over", stay: "Stay in Night City",
  // What E does, by what a step asks for.
  does: { again: "Try again", out: "Get out of the car", shop: "Open the counter", ticket: "Buy one ticket to the Moon" },
};

/** The Cyberskeleton (heavy.js, hud/Worn.jsx). */
export const WORN = { him: "David", slips: "Slipping", short: "Hold longer", breathe: "Let him breathe" };

/** The money, and what it is for (ticket.js, hud/Moon.jsx). */
export const MOON = { of: "Moon ticket", long: "Lucy's ticket to the Moon is", full: "Enough for the Moon" };

/** The gigs (jobs.js, hud/Gig.jsx). */
export const GIG = { take: "Take it", later: "Not now", again: "Again", leave: "Leave it", best: "New best", gate: "Gate", eye: "Eyes", tap: "Tapped", chips: "Chips", screens: "Screens", cars: "Cars", soft: "Too gentle", felt: "Too fast", hasty: "Easy. No hurry.", loading: "That part of town is still loading. It begins when it is in.", up: "Up", knock: "knock", knocks: "knocks", toGo: "to go", shaken: "Shaken" };

/** A fist fight (brawl.js, hud/Brawl.jsx): what each hand does, by [key, the
 *  controller's, what]; and how it goes. */
export const BRAWL = {
  keys: [["Click", "RT", "Punch, three in a row"], ["Right button", "LT", "Guard, just in time stuns"], ["Shift", "LB", "Slow them down"]],
  more: (n) => `${n} of them`,
  down: "Down", won: "Out cold", men: (n) => (n === 1 ? "one down" : `${n} down`),
};

/** What the streets pay for (street.js, hud/Street.jsx). */
export const STREET = { close: "Close", slide: "Sideways", shove: "Slung out", lift: "Two wheels", cracked: "Cracked", past: "Your best", paid: "Paid", lost: "Lost it", record: "Best pot" };

/** The workshop's counter (wares.js, hud/Shop.jsx). */
export const SHOP = { title: "Ali's workshop", who: "Ali's workshop", offer: "Spend it", pitch: "Light, lines, and more Sandevistan.", open: "Open", fitted: "Fitted", owned: "Yours. Fit it", earn: "Gigs pay. So does driving close and sideways.", close: "back to the street", spend: "Spend" };

const LIGHTS = Object.keys(ROAM.light);
/** The light L goes to from this one. */
export const nextLight = (name) => LIGHTS[(LIGHTS.indexOf(name) + 1) % LIGHTS.length];

/** The play menu (hud/Menu.jsx). */
export const MENU = {
  label: "Play Night City", paused: "Paused", loading: "Loading the city", failed: "This browser could not build the city",
  play: "Play the story", go: "Continue", resume: "Resume", again: "From the beginning",
  chapters: "Chapters", chapter: "Chapter", start: "Play from here", carry: "Go on from where you are", over: "Done", now: "You are here",
  free: "Free drive", freeLine: "The whole city and nobody waiting. Pick a light.", lights: { night: "Rain, neon and a wet road", dusk: "The towers catch the last of it", day: "Everything it hides at night" },
  gigs: "Gigs", gigsLine: "A minute each, and a time to beat. Whoever has one is in the city too.", best: "Best",
  settings: "Settings", controls: "Controls", map: "City map", back: "Back", page: "Back to the page", recording: "Back to the recording",
  hints: { move: "Choose", yes: "Select", back: "Back" },
};
export const SETTINGS = {
  volume: "Volume", music: "Music", mouse: "Look speed", invert: "Look up and down", picture: "Picture", lines: "What people say stays up", keys: "Keys along the bottom", screen: "Full screen",
  on: "On", off: "Off", straight: "As it goes", turned: "Turned over", full: "Sharp", fast: "Faster", normal: "As written", long: "Longer", wait: "Until I press E",
  forget: "Start over", forgetLine: "Everybody found, every gig, the money and the story: gone.", sure: "Yes, all of it", keep: "Keep it",
};

/** The controls (the play menu, and the ? panel): `of` where they are for. */
export const ROAM_CONTROLS = [
  { of: "wheel", keys: ["W", "A", "S", "D"], what: "Drive (the arrows too)" },
  { of: "wheel", keys: ["Space"], what: "Drift, with the wheel over" },
  { of: "wheel", keys: ["Shift"], what: "Sandevistan, held at the wheel" },
  { of: "wheel", keys: ["F"], what: "Get out" },
  { of: "wheel", keys: ["C"], what: "The show's camera, or the one behind" },
  { of: "wheel", keys: ["R"], what: "Back onto the road" },
  { of: "wheel", keys: ["B"], what: "Pick a fight with Roadworks" },
  { of: "wheel", keys: ["V"], what: "Capri, along or not" },
  { of: "foot", keys: ["W", "A", "S", "D"], what: "Walk" },
  { of: "foot", keys: ["Shift"], what: "Run; in a fight, slow it all down" },
  { of: "foot", keys: ["E"], what: "Doors, people, what they say next" },
  { of: "foot", keys: ["F"], what: "Back into the car" },
  { of: "foot", keys: ["B"], what: "Pick a fight" },
  { of: "foot", keys: ["Click"], what: "Punch; the right button guards" },
  { of: "city", keys: ["Esc"], what: "This menu" },
  { of: "city", keys: ["Tab"], what: "The map, and who is on it" },
  { of: "city", keys: ["E", "X"], what: "Take a gig, or leave it" },
  { of: "city", keys: ["T"], what: "Up to David and Lucy on the roof, and down" },
  { of: "city", keys: ["L"], what: "Night, day or dusk" },
  { of: "city", keys: ["M"], what: "Music on or off" },
  { of: "city", keys: ["P"], what: "Photo mode" },
  { of: "city", keys: ["H"], what: "Hide the interface" },
  { of: "city", keys: ["1", "2", "3"], what: "Visual, audio, thermal" },
  { of: "city", keys: ["Hold click"], what: "Scan a clue" },
  { of: "city", keys: ["J"], what: "Journal" },
];
/** The same on a controller. */
export const PAD_CONTROLS = [
  { keys: ["RT", "LT"], what: "Drive, brake; punch, guard" },
  { keys: ["LS", "RS"], what: "Steer or walk, look" },
  { keys: ["A"], what: "Handbrake" },
  { keys: ["LB"], what: "Sandevistan; run, on foot; in a fight, slow it" },
  { keys: ["X"], what: "Doors, people, what they say next" },
  { keys: ["B"], what: "Out of the car, or in" },
  { keys: ["Y"], what: "Back onto the road" },
  { keys: ["↑", "↓"], what: "Camera, or on foot a fight; the roof" },
  { keys: ["View", "Menu"], what: "The map, the play menu" },
];
export const CONTROLS_OF = { wheel: "At the wheel", foot: "On foot", city: "Anywhere", pad: "Controller" };
