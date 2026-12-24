// src/braindance/store.js: the braindance's state, shared without a provider.
//
// The same shape as src/world/stage.js. Two kinds of field, treated
// differently on purpose:
//
//   Per frame   time, speed, car, camera, labels. Written by the engine's
//               loop sixty times a second and read by the parts of the HUD
//               that draw every frame (the playhead, the minimap, the scan
//               labels) off `bd` directly, in their own animation frames.
//               Writing them notifies nobody.
//   Discrete    everything else: playing, the layer, the chapter, the
//               clues found, the mode. Written through set(), which tells
//               subscribers, so React renders when one of them changes and
//               never because a frame went by.
import { useSyncExternalStore } from "react";

export const bd = {
  // ---- per frame ----
  // Seconds into the recording.
  time: 0,
  // The car: where it is on the map and which way it points.
  car: { x: 0, z: 0, heading: 0, speed: 0 },
  // The camera, for the minimap's cone.
  camera: { x: 0, z: 0, yaw: 0 },
  // Screen positions of the clues in view: [{ id, x, y, visible }].
  labels: [],

  // ---- discrete ----
  // "boot" | "loading" | "ready" | "failed"
  status: "boot",
  playing: false,
  // 1 forward, -1 rewinding; and how fast (1, 2, 4).
  direction: 1,
  rate: 1,
  // "visual" | "audio" | "thermal"
  layer: "visual",
  // "play" (the recording's own camera), "edit" (orbiting a paused moment),
  // "photo" (photo mode)
  mode: "play",
  chapter: 0,
  // Ids of the clues scanned, and the one whose card is open.
  found: [],
  open: null,
  // The clue under the pointer, and how far a scan of it has got (0..1).
  hover: null,
  scan: 0,
  // Achievements unlocked this visit and before (ids).
  unlocked: [],
  // Toasts on screen: [{ id, kind, title, line }].
  toasts: [],
  hud: true,
  // A crash is being seen from over the road (roam/overhead.js).
  above: false,
  // A job won is held a moment, from ahead of the car (roam/held.js).
  held: false,
  journal: false,
  help: false,
  muted: false,
  ended: false,
  // Fractions of the load, for the loading line.
  progress: 0,
  // Photo mode: lens change in degrees, roll in degrees, filter, stamp.
  // "tape" is the camera's own picture (createTape, layers.js).
  photo: { fov: 0, roll: 0, filter: "tape", stamp: true },
  // The camera photo mode raises (camcorder.js): the drawing of its rise it
  // is on, the shot it is taking ("" none, "white" the one white drawing,
  // "saving"), where it is, and when it began to count (ms).
  rise: 0,
  shot: "",
  place: "",
  countFrom: 0,
  // The Konami code's reward.
  overdrive: false,
  // The song on the car's radio, or the city alone.
  radio: true,
  // Free roam (src/braindance/roam): "off" (the recording), "drive" (in
  // the S4) or "walk" (on foot). `roamLoading` is how far its first load
  // has got, 0..1, or null when nothing is loading.
  roam: "off",
  // The light over it: "night", "day" or "dusk" (src/world/daylight.js).
  light: "night",
  roamLoading: null,
  // The two bikers are on the S4's tail (roam/chase-bikers.js).
  chase: false,
  // The district the player is in (its label), and what F does here: "out"
  // of the car, "stop" (it is braking to let the player out), "none" (no
  // room beside it to get out), "in" beside it, "far" from it on foot.
  district: "",
  ward: "", // its name in the builder's files, for its colour
  prompt: "",
  // Which camera free roam drives with: the show's (roam/director.js), or
  // the one behind the car.
  show: false,
  // Up on the roof with David and Lucy (roam/rooftop.js), nothing driven.
  roof: false,
  // Whether Capri is riding along (roam/capri.js).
  capri: false,
  // The mouse is the player's head (pointer lock) while this is true.
  locked: false,
  // Whether the guide's way is shown, the stop it leads to (people.js), the
  // stops found so far, and what is up over the city while it waits: its map
  // (true, Tab), "shop" (the workshop's counter) or "menu" (hud/Menu.jsx).
  guided: true,
  goal: null,
  met: [],
  atlas: false,
  // The gig that is offered, waited for (its street is still loading), counted
  // in, on or over ({ id, state, result, fast }: `fast` an offer gone by at speed),
  // or null; what is best so far at each ({ value, medal }) and what they have
  // paid. `job` is its figures now, written every frame without a render.
  gig: null,
  best: {},
  eddies: 0,
  // What the pay has bought, and what of it is on the car (wares.js).
  owned: [],
  fitted: {},
  job: { clock: 3, left: 0, points: 0, chain: 1, alive: 0, gate: 0, gates: 0, lives: 0, wave: 0, far: 0, smashed: 0, soft: 0, over: false, told: 0, nodes: [] },
  // What driving well has in the pot (roam/street.js): "", "on", "paid" or
  // "lost"; and its figures, written every frame without a render. `record` is
  // the most one has paid, and `beat` whether this one is more.
  street: "",
  pot: { pot: 0, chain: 0, alive: 0, what: "", cracked: false, beat: false },
  record: 0,
  // The story (roam/story.js): whether it is being played, the chapter and the
  // step it is at, and the chapters that are over; what the player is to do now
  // ({ goal, stop, face, key }), what is being said ({ who, name, text, call }),
  // what E does here ({ what }), a chapter's name while it is up ({ n, title,
  // line }), whether the picture is black, and whether it has just ended.
  story: { on: true, chapter: 0, step: 0, done: [] },
  task: null,
  said: null,
  use: null,
  card: null,
  dark: false,
  finale: false,
  // The room the player is in ({ id, title }), or null, and what E would do
  // there or at a door ({ what }) (roam/rooms.js).
  room: null,
  near: null,
  // Whose name is across the picture just now: { name, line }, or null.
  cast: null,
  // The guide's own figures, written every frame without a render: how far is
  // left, the next turn, and where on the screen its mark hangs.
  lead: { left: 0, turn: null, behind: false, slow: false, halt: false, x: 0.5, y: 0.5, off: false, angle: 0, shown: false },
  // The fist fight going on: { who, name, count, state }, or null; and its
  // figures, written every frame without a render (roam/brawl.js).
  // What E does to the thing in front of somebody on foot, and what is said
  // near them just now (roam/touch.js).
  touch: null,
  heard: null,
  // The Cyberskeleton, worn: { slips, short }, or null; and how much of what he
  // can take is on him, written every frame without a render (roam/heavy.js).
  worn: null,
  wornNow: { strain: 0 },
  brawl: null,
  brawlNow: { hp: 100, slow: 1, foes: [] },
  // Whether a controller was the last thing used, for the bar's key hints.
  pad: false,
  // How the player likes it (settings.js), kept between visits.
  settings: { music: true, mouse: 1, invert: false, picture: "full", lines: "normal", keys: true },
};

const subs = new Set();
let snapshot = { ...bd };

function notify() {
  snapshot = { ...bd };
  subs.forEach((fn) => fn());
}

export function set(patch) {
  let changed = false;
  for (const [k, v] of Object.entries(patch)) {
    if (bd[k] !== v) {
      bd[k] = v;
      changed = true;
    }
  }
  if (changed) notify();
}

export function subscribe(fn) {
  subs.add(fn);
  return () => subs.delete(fn);
}

/** The discrete fields, rerendering the caller when one of them changes. */
export function useBd() {
  return useSyncExternalStore(subscribe, () => snapshot, () => snapshot);
}

let toastId = 0;
/** A toast for a few seconds: a clue scanned, an achievement, a hint. */
export function toast(kind, title, line = "", ms = 4200) {
  const id = ++toastId;
  set({ toasts: [...bd.toasts, { id, kind, title, line }].slice(-3) });
  window.setTimeout(() => set({ toasts: bd.toasts.filter((t) => t.id !== id) }), ms);
}

/** Put everything back as it was for a fresh visit to the route. */
export function resetBd() {
  Object.assign(bd, {
    time: 0,
    labels: [],
    status: "boot",
    playing: false,
    direction: 1,
    rate: 1,
    layer: "visual",
    mode: "play",
    chapter: 0,
    open: null,
    hover: null,
    scan: 0,
    toasts: [],
    hud: true,
  above: false,
    held: false,
    journal: false,
    help: false,
    ended: false,
    progress: 0,
    photo: { fov: 0, roll: 0, filter: "tape", stamp: true },
    rise: 0,
    shot: "",
    place: "",
    overdrive: false,
    radio: true,
    roam: "off",
    roamLoading: null,
    chase: false,
    district: "",
    ward: "",
    prompt: "",
    show: false,
    roof: false,
    capri: false,
    locked: false,
    goal: null,
    atlas: false,
    street: "",
    cast: null,
    gig: null,
    brawl: null,
    worn: null,
    touch: null,
    heard: null,
    pad: false,
    task: null,
    said: null,
    use: null,
    card: null,
    dark: false,
    finale: false,
    room: null,
    near: null,
  });
  notify();
}

// A few moments the sound wants to hear about (a scan, an achievement)
// without the modules that cause them knowing about it.
const listeners = new Map();
export function on(event, fn) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(fn);
  return () => listeners.get(event)?.delete(fn);
}
export function emit(event, detail) {
  listeners.get(event)?.forEach((fn) => fn(detail));
}
