// src/front/garage-view.js: the homepage's two cars, as numbers.
//
// Where the S4 and the S6 stand, the ring round them, where the camera is
// and how far back, and what a drag, a fling, the drift, a key and a click
// do to the view. No three.js here: the stage (src/front/Garage.jsx) needs
// the angle's words before anything loads, and the scene
// (src/three/garage-home.js) takes the rest. Metres and degrees; +Y up,
// the cars' noses toward +Z, where the viewer stands at rest.

const RAD = Math.PI / 180;

// Each car's footprint in its own space, from its model's bounds
// (public/models/ali-*.glb): `x` across the mirrors, `body` across the
// flanks without them, `z` tail to nose.
export const FOOTPRINT = {
  s4: { x: [-1.01, 1.009], body: 0.913, z: [-2.454, 2.327] },
  s6: { x: [-1.056, 1.046], body: 0.941, z: [-2.559, 2.374] },
};

// The pair: 0.75 m between their flanks where they come nearest, the S4
// 0.45 m further forward, each toed in 7 degrees toward the other.
const GAP = 0.75;
const STAGGER = 0.45;
const TOE = 7;
// The ring holds both cars with this much to spare.
const RING_SPARE = 0.45;

export const VIEW = {
  // At rest: 28 degrees round to the viewer's left of straight ahead, 7 up.
  azimuth: 28,
  elevation: 7,
  minElevation: 3,
  maxElevation: 22,
  fov: 22,
  lookY: 0.62,
};

/** A footprint's corners on the ground, turned `yaw` degrees and set at
 *  (x, z). `half` is half its width. */
function corners({ z }, half, yaw, x0, z0) {
  const c = Math.cos(yaw * RAD);
  const s = Math.sin(yaw * RAD);
  return [
    [-half, z[0]],
    [half, z[0]],
    [half, z[1]],
    [-half, z[1]],
  ].map(([x, zz]) => [x0 + x * c + zz * s, z0 - x * s + zz * c]);
}

function segmentDistance(p, a, b) {
  const dx = b[0] - a[0];
  const dz = b[1] - a[1];
  const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz)));
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dz);
}

/** The nearest two convex outlines on the ground come (0 if they touch). */
function outlineDistance(a, b) {
  let d = Infinity;
  for (const [from, to] of [
    [a, b],
    [b, a],
  ])
    for (const p of from) for (let i = 0; i < to.length; i++) d = Math.min(d, segmentDistance(p, to[i], to[(i + 1) % to.length]));
  return d;
}

/**
 * Where each car stands, `{ s4, s6, ring }`: each `{ x, z, yaw }` (yaw in
 * degrees about +Y), the point between them at the origin, and the ring's
 * radius. The S4 is on the viewer's left (-X), nose toward +X a little; the
 * S6 on the right, nose toward -X.
 */
export function placement() {
  const at = (spread) => ({
    s4: { x: -spread / 2, z: STAGGER / 2, yaw: TOE },
    s6: { x: spread / 2, z: -STAGGER / 2, yaw: -TOE },
  });
  const flanks = (p) => outlineDistance(corners(FOOTPRINT.s4, FOOTPRINT.s4.body, p.s4.yaw, p.s4.x, p.s4.z), corners(FOOTPRINT.s6, FOOTPRINT.s6.body, p.s6.yaw, p.s6.x, p.s6.z));
  let lo = 0;
  let hi = 8;
  for (let i = 0; i < 60; i++) {
    const mid = (lo + hi) / 2;
    if (flanks(at(mid)) < GAP) lo = mid;
    else hi = mid;
  }
  const p = at(hi);
  // Mirrors and all, for the ring.
  let reach = 0;
  for (const kind of ["s4", "s6"]) {
    const f = FOOTPRINT[kind];
    const { x, z, yaw } = p[kind];
    for (const [cx, cz] of corners({ z: f.z }, Math.max(-f.x[0], f.x[1]), yaw, x, z)) reach = Math.max(reach, Math.hypot(cx, cz));
  }
  return { ...p, ring: reach + RING_SPARE };
}

/** The camera's position for an orbit of `distance` at `azimuth` degrees
 *  round to the viewer's left and `elevation` up, looking at the point
 *  between the cars. */
export function cameraAt(azimuth, elevation, distance) {
  const a = azimuth * RAD;
  const e = elevation * RAD;
  return [-Math.sin(a) * Math.cos(e) * distance, VIEW.lookY + Math.sin(e) * distance, Math.cos(a) * Math.cos(e) * distance];
}

/** A point in the camera's eye space: [right, up, -forward]. */
function toEye(p, eye) {
  const target = [0, VIEW.lookY, 0];
  const f = norm(sub(target, eye));
  const r = norm(cross(f, [0, 1, 0]));
  const u = cross(r, f);
  const v = sub(p, eye);
  return [dot(v, r), dot(v, u), -dot(v, f)];
}

/** Where `p` lands on the stage, as normalised device coordinates before
 *  the vertical shift (x and y, -1 to 1 across the frustum). */
function project(p, eye, aspect) {
  const [x, y, z] = toEye(p, eye);
  const t = Math.tan((VIEW.fov / 2) * RAD);
  return [x / (-z * t * aspect), y / (-z * t)];
}

/** How far the picture is moved up the stage (in normalised device units)
 *  so the ground under the look-at point sits `groundAt` of the way down. */
export function shiftFor(azimuth, elevation, distance, aspect, groundAt) {
  const [, y] = project([0, 0, 0], cameraAt(azimuth, elevation, distance), aspect);
  return 1 - 2 * groundAt - y;
}

const ringPoints = (radius, n = 360) => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * 2 * Math.PI) * radius, 0, Math.sin((i / n) * 2 * Math.PI) * radius]);

/** The share of the stage's width the ring spans from `distance`. */
export function ringSpan(radius, distance, aspect, elevation = VIEW.elevation) {
  const eye = cameraAt(VIEW.azimuth, elevation, distance);
  let lo = Infinity;
  let hi = -Infinity;
  for (const p of ringPoints(radius)) {
    const [x] = project(p, eye, aspect);
    lo = Math.min(lo, x);
    hi = Math.max(hi, x);
  }
  return (hi - lo) / 2;
}

/** The camera's distance at which the ring spans `share` of the width. */
export function distanceFor(radius, aspect, share) {
  let lo = radius * 1.05;
  let hi = radius * 200;
  for (let i = 0; i < 80; i++) {
    const mid = (lo + hi) / 2;
    if (ringSpan(radius, mid, aspect) > share) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

// The stage's three layouts (the page's breakpoints): how wide the ring is
// in each, how far down the stage the ground under the look-at point sits,
// and the box's shape, which CSS sets (src/front/Garage.jsx).
export const LAYOUTS = {
  wide: { min: 1280, share: 0.84, groundAt: 0.58 },
  column: { min: 640, share: 0.96, groundAt: 0.62, aspect: 16 / 9 },
  phone: { min: 0, share: 0.96, groundAt: 0.62, aspect: 3 / 2 },
};

export function layoutFor(viewportWidth) {
  if (viewportWidth >= LAYOUTS.wide.min) return "wide";
  if (viewportWidth >= LAYOUTS.column.min) return "column";
  return "phone";
}

/** The box's size in CSS pixels for a viewport `vw` wide, as the CSS has
 *  it: 72rem or the viewport less 4rem, 400 high, from 1280; the column
 *  (42rem less its 1.5rem gutters) at 16:9 from 640; the viewport at 3:2
 *  under that. */
export function boxFor(vw) {
  const layout = layoutFor(vw);
  if (layout === "wide") return { layout, width: Math.min(1152, vw - 64), height: 400 };
  if (layout === "column") {
    const width = Math.min(672, vw) - 48;
    return { layout, width, height: width / LAYOUTS.column.aspect };
  }
  return { layout, width: vw, height: vw / LAYOUTS.phone.aspect };
}

/** The camera's distance for a box `width` by `height` in `layout`. */
export function fit(layout, width, height, radius = placement().ring) {
  return distanceFor(radius, width / height, LAYOUTS[layout].share);
}

// How far below the box the canvas reaches, as a share of the box's
// height. Looked at from 22 degrees up the ring's near side and the
// reflection come down past the box's bottom (in the wide layout, nearly
// half its height), and a canvas cut off at the box would show its edge
// there. The canvas is taller instead; what it draws past the box is the
// ring and the reflection's tail, over the caption's line and the gap
// under it. Nothing is drawn above the box at any angle. The CSS has these
// as the canvas's height (src/front/Garage.jsx); the tests hold them to
// bleedFor.
export const BLEED = { wide: 0.48, column: 0.21, phone: 0.1 };

/** What reaches lowest on the stage for any angle and tilt, as a share of
 *  the box's height below its bottom: each car's box down to its
 *  reflection's end, and the ring with its glow. */
export function bleedFor(layout) {
  const width = 1000;
  const height = width / (LAYOUTS[layout].aspect ?? 1152 / 400);
  const p = placement();
  const distance = fit(layout, width, height, p.ring);
  const points = ringPoints(p.ring + 0.12, 180);
  for (const kind of ["s4", "s6"]) {
    const f = FOOTPRINT[kind];
    const { x, z, yaw } = p[kind];
    for (const [cx, cz] of corners({ z: f.z }, Math.max(-f.x[0], f.x[1]), yaw, x, z)) points.push([cx, -0.9, cz]);
  }
  let bottom = 0;
  for (let elevation = VIEW.minElevation; elevation <= VIEW.maxElevation; elevation += 0.5)
    for (let azimuth = 0; azimuth < 360; azimuth += 3)
      for (const q of points) bottom = Math.max(bottom, onStage(q, { layout, azimuth, elevation, distance, width, height })[1]);
  return bottom / height - 1;
}

// ---- the angle -----------------------------------------------------------

const WORDS = ["From the front", "From the front left", "From the left", "From the rear left", "From the rear", "From the rear right", "From the right", "From the front right"];

/** Degrees, 0 to 359, whole. */
export const wrapDegrees = (deg) => ((Math.round(deg) % 360) + 360) % 360;

/** What the angle is called: the nearest of eight, going round to the left
 *  from the front. */
export function valueText(deg) {
  return WORDS[Math.round(wrapDegrees(deg) / 45) % 8];
}

// ---- a drag ---------------------------------------------------------------

export const DRAG = {
  turnPerPixel: 0.3,
  tiltPerPixel: 0.12,
  // A press that moves less and lifts sooner than this is a click.
  clickSlop: 6,
  clickMs: 400,
  // The fling's speed halves in this long, and the drift comes back this
  // long after the pointer lets go, easing in over `driftEase`.
  halfLife: 0.4,
  // A fling no faster than two turns a second, and over once it is down to
  // a few degrees a second, a hundredth of one a frame.
  maxSpeed: 720,
  stopSpeed: 4,
  driftAfter: 1.5,
  driftEase: 1,
  key: 15,
  keyMs: 250,
};

/** The view after a drag of (dx, dy) pixels from `start`: dragging right
 *  turns the cars' noses right (the camera goes round to the left), dragging
 *  down looks from higher up. A touch only turns. */
export function dragged(start, dx, dy, { tilt = true } = {}) {
  const elevation = tilt ? Math.min(VIEW.maxElevation, Math.max(VIEW.minElevation, start.elevation + dy * DRAG.tiltPerPixel)) : start.elevation;
  return { azimuth: start.azimuth + dx * DRAG.turnPerPixel, elevation };
}

/** A fling's speed (degrees a second) `dt` seconds later. */
export const coast = (speed, dt) => speed * 0.5 ** (dt / DRAG.halfLife);

/** How far a fling at `speed` has carried the view `dt` seconds later,
 *  and the second it is over (its speed down to DRAG.stopSpeed). By the
 *  clock, so a slow frame does not slow it down. */
export function flung(speed, dt) {
  const H = DRAG.halfLife;
  const end = Math.abs(speed) > DRAG.stopSpeed ? H * Math.log2(Math.abs(speed) / DRAG.stopSpeed) : 0;
  const t = Math.min(dt, end);
  return { travel: ((speed * H) / Math.LN2) * (1 - 0.5 ** (t / H)), over: dt >= end };
}

/** The speed of the last stretch of a drag, in degrees a second, from the
 *  pointer's [ms, x] samples: over the 150ms before its last move. */
export function releaseSpeed(samples, now) {
  if (samples.length < 2) return 0;
  const [t1, x1] = samples[samples.length - 1];
  const [t0, x0] = samples.find(([t]) => t1 - t <= 150);
  // A pointer held still before letting go has no speed left.
  if (now - t1 > 80 || t1 - t0 < 8) return 0;
  const speed = ((x1 - x0) * DRAG.turnPerPixel * 1000) / (t1 - t0);
  return Math.max(-DRAG.maxSpeed, Math.min(DRAG.maxSpeed, speed));
}

/** Whether a press was a click: it never went further than the slop from
 *  where it went down (`far`, in pixels) and lifted soon. */
export const isClick = (far, ms) => far < DRAG.clickSlop && ms < DRAG.clickMs;

// ---- on its own ----------------------------------------------------------

export const DRIFT = { amplitude: 5, period: 26 };

/** The drift's offset in degrees, `t` seconds after it started, `weight`
 *  of the way in. It starts at the angle it was left at. */
export const drift = (t, weight = 1) => DRIFT.amplitude * Math.sin((2 * Math.PI * t) / DRIFT.period) * weight;

/** How far the drift has come back in, `t` seconds after the pointer let
 *  go: nothing for DRAG.driftAfter, then eased in over DRAG.driftEase. */
export function driftWeight(t) {
  const k = Math.max(0, Math.min(1, (t - DRAG.driftAfter) / DRAG.driftEase));
  return k * k * (3 - 2 * k);
}

/** The ease of a key's turn, 0 to 1 over DRAG.keyMs. */
export function keyEase(ms) {
  const t = Math.max(0, Math.min(1, ms / DRAG.keyMs));
  return 1 - (1 - t) ** 3;
}

/**
 * The view as the reader moves it, over time: `view(now)` gives the angle,
 * the tilt and whether anything is still to move. A drag holds the drift and
 * turns from where the view was; let go, it coasts to a stop and the drift
 * comes back round the new angle. A key turns 15 degrees in 250ms (at once
 * under reduced motion, which has no drift and no coasting either). `angle`
 * is the turn the reader has given it, without the drift, which is what the
 * slider says.
 */
export function createControl({ reduced = false } = {}) {
  let azimuth = VIEW.azimuth;
  let elevation = VIEW.elevation;
  // A fling: when it was let go, how fast and from where.
  let fling = null;
  // The drift runs from `driftFrom` (null until start(), and while held).
  // After a drag or a key it waits and eases back in from `released`.
  let driftFrom = null;
  let released = null;
  let press = null;
  let turn = null;

  const offset = (t) => {
    if (driftFrom === null) return 0;
    if (released === null) return drift((t - driftFrom) / 1000);
    const since = (t - released) / 1000;
    return drift(Math.max(0, since - DRAG.driftAfter), driftWeight(since));
  };
  const coastTo = (t) => {
    const { travel, over } = flung(fling.speed, (t - fling.t) / 1000);
    azimuth = fling.from + travel;
    if (over) fling = null;
  };
  // Fold the drift into the angle and stop it and any fling, for something
  // to move from.
  const hold = (t) => {
    if (fling) {
      coastTo(t);
      fling = null;
    }
    azimuth += offset(t);
    driftFrom = null;
    released = null;
  };
  const resume = (t) => {
    if (reduced) return;
    driftFrom = t;
    released = t;
  };

  return {
    get angle() {
      return turn ? turn.to.azimuth : azimuth;
    },
    get held() {
      return press !== null;
    },
    /** The drift starts here, from the angle the view is at, unless the
     *  reader has it in hand. */
    start(t) {
      if (reduced || press || turn || driftFrom !== null) return;
      driftFrom = t;
    },
    /** A press on the stage, at (x, y) in pixels. */
    down(x, y, t, { tilt = true } = {}) {
      const before = { azimuth, driftFrom, released };
      hold(t);
      turn = null;
      press = { x, y, t, tilt, before, from: { azimuth, elevation }, samples: [[t, x]], far: 0 };
    },
    /** The pointer moved; true when the view changed. */
    move(x, y, t) {
      if (!press) return false;
      const next = dragged(press.from, x - press.x, y - press.y, { tilt: press.tilt });
      press.samples.push([t, x]);
      press.far = Math.max(press.far, Math.hypot(x - press.x, y - press.y));
      if (press.samples.length > 12) press.samples.shift();
      const changed = next.azimuth !== azimuth || next.elevation !== elevation;
      azimuth = next.azimuth;
      elevation = next.elevation;
      return changed;
    },
    /** Let go at (x, y): whether it was a click. A click, and a press
     *  cancelled (a touch the page took to scroll), leave the view as the
     *  press found it, drifting on as it was. */
    up(x, y, t, { cancel = false } = {}) {
      if (!press) return false;
      const p = press;
      press = null;
      // As far as it ever went, so out and back again is a drag.
      const click = !cancel && isClick(Math.max(p.far, Math.hypot(x - p.x, y - p.y)), t - p.t);
      if (cancel || click) {
        ({ azimuth, driftFrom, released } = p.before);
        elevation = p.from.elevation;
        return click;
      }
      const speed = reduced ? 0 : releaseSpeed(p.samples, t);
      if (speed) fling = { t, speed, from: azimuth };
      resume(t);
      return false;
    },
    /** Left (-1) or right (+1) by a step, or home (0). */
    key(step, t) {
      hold(t);
      const from = { azimuth, elevation };
      let to;
      if (step === 0) {
        // Home: the rest angle the shortest way round.
        to = { azimuth: azimuth + ((((VIEW.azimuth - azimuth) % 360) + 540) % 360) - 180, elevation: VIEW.elevation };
      } else {
        const base = turn ? turn.to.azimuth : azimuth;
        to = { azimuth: base + step * DRAG.key, elevation };
      }
      turn = reduced ? null : { from, to, t };
      if (reduced) {
        azimuth = to.azimuth;
        elevation = to.elevation;
      }
      resume(t);
    },
    /** Where to look from at `t`, and whether anything is still moving. */
    view(t) {
      if (turn) {
        const k = keyEase(t - turn.t);
        azimuth = turn.from.azimuth + (turn.to.azimuth - turn.from.azimuth) * k;
        elevation = turn.from.elevation + (turn.to.elevation - turn.from.elevation) * k;
        if (k >= 1) turn = null;
        // The drift waits for the turn to end.
        if (!reduced) released = t;
      }
      if (fling) coastTo(t);
      return {
        azimuth: azimuth + offset(t),
        elevation,
        moving: driftFrom !== null || fling !== null || turn !== null,
      };
    },
  };
}

// ---- the lamps ------------------------------------------------------------

// A click on a car: dark, full, dark, full (120ms each), full for six
// seconds, and back to the rest level over one.
export const BLINK = { step: 120, hold: 6000, fade: 1000 };

/** How far the lamps are between their rest level (0) and full (1), `ms`
 *  after the click, and below rest (-1) while dark. Reduced motion skips
 *  the blinks. Null once it is over. */
export function blinkLevel(ms, reduced = false) {
  const { step, hold, fade } = BLINK;
  const lead = reduced ? 0 : step * 4;
  if (ms < 0) return 0;
  if (ms < lead) return Math.floor(ms / step) % 2 === 0 ? -1 : 1;
  if (ms < lead + hold) return 1;
  if (ms < lead + hold + fade) {
    const t = (ms - lead - hold) / fade;
    return 1 - t * t * (3 - 2 * t);
  }
  return null;
}

// ---- the little vector maths the camera needs ----------------------------

function sub(a, b) {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}
function dot(a, b) {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
function cross(a, b) {
  return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
}
function norm(a) {
  const l = Math.hypot(...a);
  return [a[0] / l, a[1] / l, a[2] / l];
}

/** Where a world point lands on a box `width` by `height` in `layout` for
 *  the view `azimuth`, `elevation` from `distance`, in pixels from its top
 *  left, with the vertical shift. For the tests and the check of what fits. */
export function onStage(p, { layout, azimuth, elevation, distance, width, height }) {
  const aspect = width / height;
  const eye = cameraAt(azimuth, elevation, distance);
  const [x, y] = project(p, eye, aspect);
  const yy = y + shiftFor(azimuth, elevation, distance, aspect, LAYOUTS[layout].groundAt);
  return [((x + 1) / 2) * width, ((1 - yy) / 2) * height];
}
