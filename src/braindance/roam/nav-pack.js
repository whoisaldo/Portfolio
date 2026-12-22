// src/braindance/roam/nav-pack.js: the finished map as a file.
//
// nav-build.js takes seconds and the whole city's triangles, so it is run
// once, when the city is built (scripts/bake-nav.mjs), and free roam fetches
// what it made. packNav writes the file, unpackNav reads it back (in
// nav-worker.js). What gzip is given: the second bytes as they are, and each
// height as its distance from what its neighbours say it should be, low
// bytes and then high ones, so level ground is a run of noughts.
//
// Each tile also carries `need`: which districts draw the floors in each four
// metres of it, for opening the map a district at a time (nav.js, `open`).
import { TILE, UNIT, NONE, HEAD, WALK, CAR, MORE } from "./nav-build.js";

const N = TILE * TILE;
/** `need`: a bit a pack for each four-metre block of a tile (sixteen), four
 *  times over: its lowest floors on foot and on wheels, then those above. */
export const NEED = 64;
/** The block of a tile a cell is in. */
export const blockOf = (cell) => ((cell >> 10) << 2) | ((cell & 63) >> 4);
// Numbers a tile: its place, how many extra floors, `need`.
const ROW = 2 + NEED;
// The chase camera is never further than this from the player, up or
// across (chase.js: 14.4 m of reach over a point 1.2 m up the car).
const CAMERA = 16;

/**
 * The map without what nothing can ask of it: a column nobody can stand on
 * is there for the camera, and one whose top is further over the ground than
 * the camera goes answers it as an empty one does. Changes `nav` in place.
 */
export function trimNav(nav) {
  const top = new Map();
  for (const t of nav.tiles) {
    let most = -Infinity;
    for (let c = 0; c < N; c++) if (t.m[c] & (WALK | CAR)) most = Math.max(most, t.y[c]);
    for (const y of t.xy ?? []) most = Math.max(most, y);
    top.set(t.i, most);
  }
  for (const t of nav.tiles) {
    let cap = -Infinity;
    for (let k = -1; k <= 1; k++) for (let i = -1; i <= 1; i++) cap = Math.max(cap, top.get(t.i + k * nav.tw + i) ?? -Infinity);
    cap += CAMERA * UNIT;
    for (let c = 0; c < N; c++) {
      if (t.m[c] & (WALK | CAR | MORE) || (t.m[c] & HEAD && t.y[c] <= cap)) continue;
      t.y[c] = NONE;
      t.m[c] = 0;
    }
  }
  return nav;
}

// What the cells to the left of and above cell c say its height is.
const guess = (y, c, last) => {
  const left = c & 63 ? y[c - 1] : NONE;
  const up = c > 63 ? y[c - 64] : NONE;
  if (left === NONE) return up === NONE ? last : up;
  if (up === NONE) return left;
  const corner = y[c - 65];
  if (corner === NONE) return left;
  const plane = left + up - corner;
  const a = Math.abs(plane - left);
  const b = Math.abs(plane - up);
  const d = Math.abs(plane - corner);
  return a <= b && a <= d ? left : b <= d ? up : corner;
};

/** A trimmed map (every tile with its `need`) as bytes. */
export function packNav({ x0, z0, tw, th, tiles }) {
  const extra = tiles.reduce((n, t) => n + (t.xc?.length ?? 0), 0);
  const head = Int32Array.of(x0, z0, tw, th, tiles.length, extra);
  const rows = new Uint16Array(tiles.length * ROW);
  const xc = new Uint16Array(extra);
  const xy = new Int16Array(extra);
  const xm = new Uint8Array(extra);
  const m = new Uint8Array(tiles.length * N);
  const low = [];
  const high = [];
  let e = 0;
  for (const [n, t] of tiles.entries()) {
    rows.set([t.i, t.xc?.length ?? 0, ...t.need], n * ROW);
    m.set(t.m, n * N);
    if (t.xc) {
      xc.set(t.xc, e);
      xy.set(t.xy, e);
      xm.set(t.xm, e);
      e += t.xc.length;
    }
    let last = 0;
    for (let c = 0; c < N; c++) {
      if (!t.m[c]) continue;
      const off = ((t.y[c] - guess(t.y, c, last)) << 16) >> 16;
      const v = (off << 1) ^ (off >> 15);
      low.push(v & 255);
      high.push((v >> 8) & 255);
      last = t.y[c];
    }
  }
  const parts = [head, rows, xc, xy, xm, m, Uint8Array.from(low), Uint8Array.from(high)];
  const out = new Uint8Array(parts.reduce((n, p) => n + p.byteLength, 0));
  let at = 0;
  for (const p of parts) {
    out.set(new Uint8Array(p.buffer), at);
    at += p.byteLength;
  }
  return out;
}

/** The map back from its bytes (an ArrayBuffer), as createNav takes it. */
export function unpackNav(buffer) {
  const [x0, z0, tw, th, count, extra] = new Int32Array(buffer, 0, 6);
  let at = 24;
  const take = (Type, n) => {
    const part = new Type(buffer, at, n);
    at += part.byteLength;
    return part;
  };
  const rows = take(Uint16Array, count * ROW);
  const xc = take(Uint16Array, extra);
  const xy = take(Int16Array, extra);
  const xm = take(Uint8Array, extra);
  const m = take(Uint8Array, count * N);
  const left = (buffer.byteLength - at) / 2;
  const low = take(Uint8Array, left);
  const high = take(Uint8Array, left);
  const ys = new Int16Array(count * N).fill(NONE);
  const tiles = [];
  let e = 0;
  let r = 0;
  for (let n = 0; n < count; n++) {
    const row = rows.subarray(n * ROW, (n + 1) * ROW);
    const y = ys.subarray(n * N, (n + 1) * N);
    const tm = m.subarray(n * N, (n + 1) * N);
    let last = 0;
    for (let c = 0; c < N; c++) {
      if (!tm[c]) continue;
      const v = low[r] | (high[r] << 8);
      r++;
      last = y[c] = guess(y, c, last) + ((v >>> 1) ^ -(v & 1));
    }
    const more = row[1];
    const part = (a) => (more ? a.subarray(e, e + more) : null);
    tiles.push({ i: row[0], need: row.subarray(2), y, m: tm, xc: part(xc), xy: part(xy), xm: part(xm) });
    e += more;
  }
  return { x0, z0, tw, th, tiles };
}
