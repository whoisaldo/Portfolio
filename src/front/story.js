// src/front/story.js: what the car on the homepage is doing, worked out from
// where the page is scrolled to.
//
// The page is a run of chapters, each a section with a flat ground. As one
// comes up from the bottom of the window the car moves from what it was
// doing in the last to what it does first in this one (`enter`, 0 to 1), and
// while a tall one is held the car moves through it (`hold`, 0 to 1). The two
// alternate down the page and never overlap, so the whole story is one
// number, `place`, and anything smoothed is smoothed on that.
//
// There are two cars, and each has its own part. The S4 is the build: it
// comes apart, and its panels are the products' screens. The S6 is the
// daily: it drives. It leaves the first chapter, comes back to drive the work
// history (road.js), has Virtual Link to itself, and pulls in beside the S4 at
// the end.
//
// Plain functions of numbers: no DOM and no three.js, so
// test/homepage-story.test.mjs can walk the page end to end.

// The S4 whole, in front of you, and the S6 not there. Angles in degrees; `az` round from the
// nose toward the driver's side. `d` is how far off the camera is, in
// metres, `t*` what it looks at, and `w` by `h` how many metres fill the
// chapter's slot.
const WHOLE = {
  burst: 0, // 0 bolted together, 1 every piece out
  away: 0, // the pieces gone, off the page
  lift: 0,
  roll: 0, // metres driven
  shadow: 1,
  lamps: 0,
  s0: 0, // the windscreen, the hood and the back window: 0 on the car, 1 a screen
  s1: 0,
  s2: 0,
  x4: 0, // where the S4 stands, and which way it faces, in degrees
  yaw4: 0,
  // How far along the S6 is: parked on every odd number, away on every even
  // one. It only ever counts up, so it always arrives from behind and
  // leaves forwards.
  six: 0,
  x6: 0,
  z6: 0,
  yaw6: 0,
  hood6: 0,
  beam: 0, // the night, and the S6's headlights in it (beams.js)
  cut: 0, // above 0, the sheet with NIGHT CITY cut out of it (plate.js)
  az: 28,
  el: 5,
  d: 7,
  tx: 0,
  ty: 0.62,
  tz: 0,
  w: 4.3,
  h: 1.62,
};

// The two of them, noses apart, in front of the name.
const PAIR = { ...WHOLE, x4: -1.62, yaw4: -27, six: 1, x6: 1.68, z6: -0.1, yaw6: 27, az: 0, el: 4.5, d: 9, ty: 0.6, tz: 0.4, w: 7.3, h: 1.6 };
// One behind the other, where the window has the height and not the width.
const DEEP = { x4: -0.62, yaw4: -24, x6: 1.15, z6: -3.6, yaw6: 20, el: 13, d: 11, tx: -0.16, ty: 0.62, tz: -0.9, w: 5.6, h: 3.7 };

const APART = { ...WHOLE, six: 2, burst: 1, lift: 0.7, shadow: 0, az: 44, el: 19, d: 15, ty: 1.35, w: 8.1, h: 4.75 };
const GONE = { ...APART, away: 1, az: 70 };
const NIGHT = { ...WHOLE, six: 4, az: 22, el: 9, d: 8, w: 4.5, h: 2.2 };
// Further off, so the whole car is behind a screen that has landed.
const BEHIND = { w: 8.6, h: 4.3 };
// The S6 on the road, from straight above, its nose down the page.
const ROAD = { ...WHOLE, away: 1, lift: 0.7, shadow: 0, six: 3, lamps: 1, beam: 1, az: 0, el: 84, d: 13, ty: 0.7, tz: 1.02, w: 2.2, h: 3 };
const OPEN = { ...ROAD, hood6: 1, el: 60, tz: 1.12, h: 2.55 };
const PARKED = { ...WHOLE, roll: 14, shadow: 0, six: 5, az: 82, el: 3.5, d: 10, ty: 0.7, w: 5.3, h: 1.65 };
const LEFT = { ...PARKED, six: 6 };
// The S4 from behind, on the street.
const STREET = { ...WHOLE, six: 6, cut: 1, lamps: 0.8, az: 180, el: 7, d: 8.5, ty: 0.72, w: 3.4, h: 1.75 };
const NOTHING = { ...GONE, roll: 14, six: 6 };

// Each chapter's states, by how far through it is held. `tall` is laid over
// them on a window taller than it is wide. `ground` is the section's colour,
// which the car is lit by.
export const CHAPTERS = {
  hero: { ground: "volt", keys: [[0, PAIR]], tall: DEEP },
  parts: {
    ground: "volt",
    keys: [
      [0, { ...APART, burst: 0.62, lift: 0.5, az: 36, el: 13, d: 12, w: 7.2, h: 4 }],
      [0.4, APART],
      [1, { ...APART, az: 56, el: 23 }],
    ],
    tall: { w: 6.6, h: 5.2 },
  },
  intro: { ground: "bone", keys: [[0, GONE]] },
  // The road itself is road.js: the car only stays on it. At the last stop
  // its hood goes up and comes down again, and it drives off down the page
  // while the next chapter comes up, gone when that is `off` of the way in.
  work: {
    ground: "ink",
    off: 0.55,
    keys: [[0, ROAD], [0.815, ROAD], [0.875, OPEN], [0.945, OPEN], [1, ROAD]],
    // A phone has the whole car, beside the list of stops.
    tall: { tz: 0, w: 2.3, h: 5.35 },
  },
  "eternal-monitor": {
    ground: "volt",
    keys: [
      [0, NIGHT],
      [0.12, NIGHT],
      [0.62, { ...NIGHT, ...BEHIND, s0: 1, az: 16 }],
      [1, { ...NIGHT, ...BEHIND, s0: 1, az: 16 }],
    ],
  },
  clawtrate: {
    ground: "bone",
    keys: [
      [0, { ...NIGHT, s1: 0.08, az: -6, el: 20 }],
      [0.6, { ...NIGHT, ...BEHIND, s1: 1, az: -14, el: 20 }],
      [1, { ...NIGHT, ...BEHIND, s1: 1, az: -14, el: 20 }],
    ],
  },
  sideband: {
    ground: "ink",
    keys: [
      [0, { ...NIGHT, s2: 0.06, az: -156, el: 16, lamps: 0.5 }],
      [0.6, { ...NIGHT, ...BEHIND, s2: 1, az: -164, el: 16, lamps: 0.5 }],
      [1, { ...NIGHT, ...BEHIND, s2: 1, az: -164, el: 16, lamps: 0.5 }],
    ],
  },
  more: { ground: "ink", keys: [[0, { ...NIGHT, yaw6: 0, az: -218, el: 10, lamps: 0.9, w: 3.8 }]] },
  link: { ground: "volt", keys: [[0, PARKED]], tall: { az: 64, w: 4.9 } },
  // The photographs: the cars are out of the way, and `flight` moves these.
  // Meanwhile, off the page, the S4 goes round to where the city needs it.
  real: {
    ground: "ink",
    keys: [
      [0, LEFT],
      [0.3, { ...LEFT, away: 1 }],
      [0.6, { ...STREET, away: 1, cut: 0 }],
      [1, { ...STREET, away: 1, cut: 0 }],
    ],
  },
  // The way in is cut.js, the lens the film's (scene.js), and in the city the
  // car is a drawing (drawn.js).
  city: { ground: "volt", keys: [[0, STREET], [1, STREET]] },
  // It drives off up the street as the page leaves.
  shop: { ground: "bone", keys: [[0, { ...LEFT, az: 180, el: 7 }]] },
  writing: { ground: "bone", keys: [[0, NOTHING]] },
  // Back from where it drove off to while there is nothing of it to see, so
  // the last chapter's parts do not come in past the camera.
  open: { ground: "ink", keys: [[0, { ...NOTHING, roll: 0 }]] },
  end: {
    ground: "ink",
    keys: [
      [0, { ...APART, six: 6, away: 0.85, az: -58, el: 16, d: 13 }],
      [0.2, { ...APART, six: 6, az: -46, el: 14, d: 13, w: 7.6 }],
      [0.6, { ...PAIR, six: 6, az: -8, el: 5 }],
      [0.86, { ...PAIR, six: 7 }],
      [0.92, { ...PAIR, six: 7, lamps: 1 }],
      [1, { ...PAIR, six: 7, lamps: 1 }],
    ],
    tallKeys: DEEP,
  },
};

const clamp = (n) => Math.min(1, Math.max(0, n));
export const ease = (t) => t * t * (3 - 2 * t);

export function mix(a, b, t) {
  const out = {};
  for (const key of Object.keys(a)) out[key] = a[key] + (b[key] - a[key]) * t;
  return out;
}

/** Chapter `name` held `p` of the way through. */
export function chapterAt(name, p, tall = false) {
  const { keys, tall: over, tallKeys } = CHAPTERS[name];
  let state = keys[keys.length - 1][1];
  for (let i = 1; i < keys.length; i++) {
    const [to, next] = keys[i];
    if (p <= to) {
      const [from, last] = keys[i - 1];
      state = mix(last, next, ease(clamp((p - from) / (to - from))));
      break;
    }
  }
  if (tall && over) return { ...state, ...over };
  // The two cars' places on a tall window, as far as the state is them.
  if (tall && tallKeys) return mix(state, { ...state, ...tallKeys }, ease(clamp((p - 0.2) / 0.4)));
  return { ...state };
}

// A section is held when it is taller than the window by more than a sliver.
const held = (height, view) => height > view * 1.08;

/**
 * Where the page is: `boxes` are the chapters' sections in order, each
 * `{ top, height }` in the window's own pixels. The whole part of the answer
 * is the steps passed; read it back with `stepAt`.
 */
export function placeOf(boxes, view) {
  let place = 0;
  boxes.forEach(({ top, height }, i) => {
    if (i > 0) place += clamp(1 - top / view);
    if (held(height, view)) place += clamp(-top / (height - view));
  });
  return place;
}

/** The steps down a page of these sections, in order: which chapter comes
 *  in, or is held. */
export function stepsOf(boxes, view) {
  return boxes.flatMap(({ height }, i) => [...(i > 0 ? [{ kind: "enter", i }] : []), ...(held(height, view) ? [{ kind: "hold", i }] : [])]);
}

/** `{ kind, i, t }` at `place`: chapter `i` coming in over the one before it,
 *  or held, `t` of the way. */
export function stepAt(steps, place) {
  if (!steps.length) return { kind: "hold", i: 0, t: 0 };
  const n = Math.min(steps.length - 1, Math.max(0, Math.floor(place)));
  return { ...steps[n], t: clamp(place - n) };
}

/** The state at `place`, `names` being the chapters down the page. */
export function stateAt(names, steps, place, tall = false) {
  const { kind, i, t } = stepAt(steps, place);
  if (kind === "hold") return { ...chapterAt(names[i], t, tall), ground: CHAPTERS[names[i]].ground };
  const from = chapterAt(names[i - 1], 1, tall);
  const to = chapterAt(names[i], 0, tall);
  const state = { ...mix(from, to, ease(t)), ground: CHAPTERS[names[t < 0.5 ? i - 1 : i]].ground };
  const { off } = CHAPTERS[names[i - 1]];
  if (off) {
    // Moving from the first pixel, its lights with it, and out of the way of
    // the S4's parts.
    state.six = from.six + (to.six - from.six) * clamp(t / off);
    state.beam = 1 - clamp((t / off - 0.75) / 0.25);
    state.away = from.away + (to.away - from.away) * ease(clamp((t - off * 0.7) / (1 - off * 0.7)));
  }
  return state;
}

/** Whether nothing of either car is on the page. */
export const empty = (s) => (s.away >= 0.98 || Math.abs(s.roll) >= 13.5) && !around(s.six);

/** Whether the S6 is on the page at `six`, parked or on its way. */
export const around = (six) => Math.abs(six - 2 * Math.round(six / 2)) > 0.001;

/** How far the S6 is from where it parks, in metres along its own heading:
 *  behind it as it comes, ahead of it as it goes. */
export function driven(six) {
  const leg = Math.floor(six);
  const t = six - leg;
  // From an even number it is arriving; from an odd one, leaving.
  return leg % 2 === 0 ? -15 * (1 - t) ** 2 : 15 * t ** 2;
}

// The photographs hang one behind the other, this far apart, the first this
// far off. The unit is the distance at which one is its own size. None shows
// until it is within SEEN, and the first starts further off than that, so the
// chapter's title is read before anything is in front of it.
const FIRST = 2.4;
const APART_BY = 0.56;
const SEEN = 2.1;

// How far on the last has come when it is `cover` times its size.
const reach = (n, cover) => FIRST + (n - 1) * APART_BY - (1 / cover - 1);

/** How far through the flight photograph `i` of `n` is its own size, for a
 *  reader who asks for that one. */
export const abreast = (i, n, cover) => (i === n - 1 ? 1 : clamp((FIRST + i * APART_BY) / reach(n, cover)));

/** How far Virtual Link has the S6 down, `p` of the way through its chapter,
 *  until the reader takes the slider. */
export const lowered = (p) => ease(clamp((p - 0.15) / 0.5));

/**
 * Photograph `i` of `n` as the reader flies through them, `p` of the way:
 * how large it is, and how much of it shows. The last is not flown past: it
 * comes up until it is `cover` times its size, which fills the window.
 */
export function flight(i, n, p, cover) {
  const ahead = FIRST + i * APART_BY - p * reach(n, cover);
  if (i === n - 1) return { scale: 1 / (1 + Math.max(ahead, 1 / cover - 1)), shown: clamp((SEEN - ahead) / 0.22) };
  const near = 1 + ahead;
  // They hang far enough out to have left the window before this.
  if (near < 0.24) return { scale: 1 / 0.24, shown: 0 };
  return { scale: 1 / near, shown: clamp((SEEN - ahead) / 0.22) * clamp((near - 0.24) / 0.05) };
}

/** `at` moved toward `to` over `dt` ms: most of the way in a fifth of a
 *  second, so a wheel's notches read as one push. A jump of several steps (a
 *  link in the header) starts a little short of where it lands instead of
 *  playing every chapter in between. */
export function follow(at, to, dt) {
  const near = Math.abs(to - at) > 2.2 ? to - Math.sign(to - at) * 0.6 : at;
  const next = near + (to - near) * (1 - Math.exp(-dt / 95));
  return Math.abs(to - next) < 0.0004 ? to : next;
}

// How long cars that came late take to catch the page up.
const CATCH_MS = 900;

/** How much of what they missed they have caught up, `ms` after they came. */
export const caughtUp = (ms) => 1 - (1 - clamp(ms / CATCH_MS)) ** 3;
