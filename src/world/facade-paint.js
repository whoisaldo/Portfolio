// src/world/facade-paint.js: the old blocks' elevations as the show's
// background painters would do them, where the city is drawn (uCel).
//
// The kit's three elevations are photographs of flats at night. Lit by a
// sign, every stain in them was a colour of its own, and a whole street wall
// came out as green and lilac speckle. These are the same flats, storey for
// storey and bay for bay (materials.js deals which rooms are lit by that
// grid), in flat paint: grey walls that take the light's one colour, hard
// shade under every slab, dark glass, and rooms of two or three ambers.
//
// All in metres: a tile is 16 wide and 24 tall, eight storeys of three. `y`
// runs down, as the picture does. elevation() is plain numbers.
import * as THREE from "three";

export const TILE = { w: 16, h: 24, storey: 3 };
/** The bays: where each picture's piers stand, as shares of a tile. The rooms
 *  between two of them are lit together. */
export const CUTS = { facade_t0: [0.36, 0.63], facade_t1: [0.25, 0.5, 0.73], facade_t2: [0.33, 0.75] };

const WALL = "#3a404c";
const PALE = "#4b5260";
const TRIM = "#667080";
const SHADE = "#1e232d";
const DEEP = "#0d1017";
const GLASS = "#141a26";
const SHEEN = "#2a3344";
const ROOM = "#ffc862";
const ROOM_LOW = "#eda244";
const INSIDE = "#4a2a14";
const CLOTH = ["#8b8fa0", "#5e6478", "#a8a5a0", "#3c4256"];

// The same numbers every time: a wall does not change between two visits.
function dealer(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** One elevation: polygons in the order they are painted, each `{ c, p }`
 *  with its colour and its corners [x, y, x, y, ...], and `rooms`, the panes
 *  that can be lit, as [x0, y0, x1, y1]. */
export function elevation(key) {
  const shapes = [];
  const rooms = [];
  const deal = dealer({ facade_t0: 11, facade_t1: 29, facade_t2: 47 }[key]);
  const poly = (c, ...p) => shapes.push({ c, p });
  const box = (c, x0, y0, x1, y1) => poly(c, x0, y0, x1, y0, x1, y1, x0, y1);

  box(WALL, 0, 0, TILE.w, TILE.h);

  // A pane from x0 to x1: its frame, its glass with one slant of sky in it or
  // its room, and what stands in the room.
  const pane = (x0, y0, x1, y1, lit) => {
    box(DEEP, x0 - 0.09, y0 - 0.09, x1 + 0.09, y1 + 0.09);
    const w = x1 - x0;
    const h = y1 - y0;
    if (lit) {
      rooms.push([x0, y0, x1, y1]);
      box(ROOM, x0, y0, x1, y1);
      // The light falls off to the floor, on a slant.
      poly(ROOM_LOW, x0, y0 + h * 0.62, x1, y0 + h * 0.5, x1, y1, x0, y1);
      const how = deal();
      if (how < 0.4) {
        const c = 0.16 + deal() * 0.14;
        poly(ROOM_LOW, x0, y0, x0 + w * c, y0, x0 + w * c * 0.7, y1, x0, y1);
        poly(ROOM_LOW, x1 - w * c, y0, x1, y0, x1, y1, x1 - w * c * 0.7, y1);
      } else if (how < 0.65) {
        for (let y = y0 + 0.1; y < y0 + h * 0.55; y += 0.2) box(ROOM_LOW, x0, y, x1, y + 0.08);
      }
      if (deal() < 0.45) {
        // A plant on the sill.
        const px = x0 + w * (0.2 + deal() * 0.6);
        for (const [dx, dy] of [[-0.3, -0.42], [-0.16, -0.62], [0.05, -0.7], [0.24, -0.52], [0.34, -0.3]]) poly(INSIDE, px - 0.06, y1, px + dx - 0.04, y1 + dy, px + dx + 0.09, y1 + dy + 0.05, px + 0.07, y1);
      } else if (deal() < 0.3) {
        // Somebody at the window.
        const px = x0 + w * (0.3 + deal() * 0.4);
        const top = y1 - Math.min(1.5, h * 0.86);
        poly(INSIDE, ...Array.from({ length: 10 }, (_, i) => [px + 0.13 * Math.cos((i * Math.PI) / 5), top + 0.16 + 0.17 * Math.sin((i * Math.PI) / 5)]).flat());
        poly(INSIDE, px - 0.06, top + 0.28, px + 0.06, top + 0.28, px + 0.08, top + 0.38, px + 0.26, top + 0.45, px + 0.33, top + 0.9, px + 0.22, y1, px - 0.24, y1, px - 0.33, top + 0.85, px - 0.25, top + 0.45, px - 0.08, top + 0.38);
      }
    } else {
      box(GLASS, x0, y0, x1, y1);
      const s = x0 + w * (0.15 + deal() * 0.4);
      poly(SHEEN, s + 0.35, y0, s + 0.75, y0, s + 0.2, y1, s - 0.2, y1);
    }
    // The bars: one upright to a metre or so, and a transom.
    const n = Math.max(2, Math.round(w / 1.1));
    for (let i = 1; i < n; i++) box(DEEP, x0 + (w * i) / n - 0.035, y0, x0 + (w * i) / n + 0.035, y1);
  };

  // A cooler on the wall: a pale case, the round of its fan, its shadow.
  const cooler = (x, y) => {
    poly(SHADE, x + 0.1, y + 0.62, x + 0.98, y + 0.62, x + 1.05, y + 0.95, x + 0.3, y + 0.95);
    box(TRIM, x, y, x + 0.95, y + 0.64);
    box(PALE, x + 0.66, y, x + 0.95, y + 0.64);
    const ring = (r, c) => poly(c, ...Array.from({ length: 12 }, (_, i) => [x + 0.33 + r * Math.cos((i * Math.PI) / 6), y + 0.32 + r * Math.sin((i * Math.PI) / 6)]).flat());
    ring(0.25, SHADE);
    ring(0.08, TRIM);
  };

  // A balcony: the dark behind its rail, a slab with a pale lip, thin bars,
  // and on some the washing.
  const balcony = (x0, x1, top) => {
    const lip = top + 2.62;
    poly(SHADE, x0, lip + 0.2, x1, lip + 0.2, x1 - 0.05, lip + 0.58, x0 + 0.3, lip + 0.5);
    box(PALE, x0 - 0.08, lip - 0.08, x1 + 0.08, lip + 0.22);
    box(TRIM, x0 - 0.08, lip - 0.08, x1 + 0.08, lip);
    box(TRIM, x0, top + 1.62, x1, top + 1.69);
    for (let x = x0 + 0.02; x < x1; x += 0.3) box(PALE, x, top + 1.69, x + 0.045, lip - 0.08);
    if (deal() < 0.5) {
      let x = x0 + 0.3 + deal() * (x1 - x0) * 0.4;
      for (let i = 0; i < 2 + Math.floor(deal() * 3) && x < x1 - 0.6; i++) {
        const w = 0.34 + deal() * 0.24;
        const l = 0.55 + deal() * 0.35;
        poly(CLOTH[Math.floor(deal() * CLOTH.length)], x, top + 1.64, x + w, top + 1.64, x + w - 0.03, top + 1.64 + l, x + 0.05, top + 1.6 + l);
        x += w + 0.1;
      }
    }
  };

  // Wear, as a brush leaves it: a long dark run down from a slab, tapering.
  const run = (x, y, w, l) => poly(SHADE, x, y, x + w, y, x + w * 0.8, y + l * 0.45, x + w * 0.62, y + l, x + w * 0.38, y + l * 0.92, x + w * 0.2, y + l * 0.4);

  // A pipe down the whole wall, lit along one side, with a collar a storey.
  const pipe = (x, w = 0.16) => {
    box(DEEP, x + w, 0, x + w * 1.8, TILE.h);
    box(PALE, x, 0, x + w, TILE.h);
    box(TRIM, x, 0, x + w * 0.35, TILE.h);
    for (let y = 1.1; y < TILE.h; y += TILE.storey) box(TRIM, x - 0.05, y, x + w + 0.05, y + 0.14);
  };

  const storeys = Array.from({ length: TILE.h / TILE.storey }, (_, i) => i * TILE.storey);
  if (key === "facade_t0") {
    // A window, a balcony, a window; piers between.
    for (const top of storeys) {
      box(SHADE, 0, top, TILE.w, top + 0.2);
      if (deal() < 0.5) run(1.4 + deal() * 12, top + 0.2, 0.3, 1 + deal() * 1.2);
      box(PALE, 0, top + 2.86, TILE.w, top + 3);
      box(DEEP, 6, top, 9.9, top + 2.6);
      for (const [x0, x1, side] of [[1.7, 5, 0.55], [11.1, 14.3, 14.6]]) {
        pane(x0, top + 0.62, x1, top + 2.2, true);
        box(TRIM, x0 - 0.2, top + 2.3, x1 + 0.2, top + 2.42);
        poly(SHADE, x0 - 0.2, top + 2.42, x1 + 0.2, top + 2.42, x1 + 0.1, top + 2.62, x0, top + 2.56);
        if (deal() < 0.62) cooler(side, top + 1.5);
      }
      pane(7.1, top + 0.5, 8.9, top + 2.6, true);
      balcony(6.1, 9.8, top);
    }
    for (const x of [5.72, 9.95]) { box(PALE, x, 0, x + 0.3, TILE.h); box(SHADE, x + 0.3, 0, x + 0.42, TILE.h); }
    pipe(10.55);
  } else if (key === "facade_t1") {
    // Four narrow bays between deep piers, some of them balconies.
    const bays = [[0.95, 3.6], [4.9, 7.3], [8.75, 11.15], [12.35, 15.05]];
    for (const top of storeys) {
      box(SHADE, 0, top, TILE.w, top + 0.18);
      if (deal() < 0.6) run(0.9 + deal() * 13, top + 0.18, 0.26, 0.9 + deal() * 1.4);
      box(PALE, 0, top + 2.8, TILE.w, top + 3);
      bays.forEach(([x0, x1], i) => {
        if ((i === 0 && top % 9 === 0) || (i === 3 && top % 6 === 0)) {
          box(DEEP, x0 - 0.15, top + 0.18, x1 + 0.15, top + 2.6);
          pane(x0 + 0.5, top + 0.5, x1 - 0.3, top + 2.6, true);
          balcony(x0 - 0.2, x1 + 0.2, top);
          return;
        }
        pane(x0, top + 0.7, x1, top + 2.15, true);
        box(TRIM, x0 - 0.15, top + 2.25, x1 + 0.15, top + 2.37);
        if (deal() < 0.4) cooler(x0 + deal() * (x1 - x0 - 1), top + 2.3);
      });
    }
    for (const x of [0, 3.98, 7.75, 11.55, 15.5]) { box(PALE, x, 0, x + 0.4, TILE.h); box(SHADE, x + 0.4, 0, x + 0.58, TILE.h); }
    pipe(8.32, 0.2);
  } else {
    // Two long balconies to a storey, and a shaft of pipes between them.
    for (const top of storeys) {
      for (const [x0, x1] of [[0.35, 6.9], [9.0, 15.65]]) {
        box(DEEP, x0, top + 0.12, x1, top + 2.6);
        box(SHADE, x0, top + 1.9, x1, top + 2.6);
      }
      for (const [x0, x1] of [[0.9, 2.9], [3.2, 5.0], [5.65, 6.6], [9.4, 11.7], [12.4, 15.2]]) pane(x0, top + 0.55, x1, top + 2.6, true);
      for (const [x0, x1] of [[0.35, 6.9], [9.0, 15.65]]) {
        balcony(x0, x1, top);
        box(PALE, x0 - 0.08, top + 2.6, x1 + 0.08, top + 3);
        box(TRIM, x0 - 0.08, top + 2.55, x1 + 0.08, top + 2.63);
        if (deal() < 0.7) run(x0 + 0.4 + deal() * 5, top + 2.63, 0.4, 0.36);
      }
      if (deal() < 0.5) cooler(7.25, top + 1.2);
    }
    pipe(8.45, 0.2);
    pipe(8.82, 0.12);
    for (const x of [0, 15.7]) box(PALE, x, 0, x + 0.3, TILE.h);
  }
  return { shapes, rooms };
}

const SCALE = 64;
/** The picture itself, in place of the kit's photograph `map`. */
export function paintElevation(key, map) {
  const canvas = document.createElement("canvas");
  canvas.width = TILE.w * SCALE;
  canvas.height = TILE.h * SCALE;
  const g = canvas.getContext("2d", { willReadFrequently: true });
  g.scale(SCALE, SCALE);
  for (const { c, p } of elevation(key).shapes) {
    g.fillStyle = c;
    g.beginPath();
    for (let i = 0; i < p.length; i += 2) g[i ? "lineTo" : "moveTo"](p[i], p[i + 1]);
    g.fill();
  }
  const t = new THREE.CanvasTexture(canvas);
  t.name = `${key}_painted`;
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.flipY = map.flipY;
  t.anisotropy = map.anisotropy;
  return t;
}
