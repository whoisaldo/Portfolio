// src/world/ncpd-model.js: the Night City Police Department's cruisers, its
// sign and its barrier, as the show draws them before a corporate court at
// night (season 1): square white cars with NCPD across the bonnet, the boot
// and the doors, a red and blue bar on each roof; a six-metre badge of green
// light on a green pillar; a rail of yellow light on yellow posts.
//
// World metres. Every face carries its own ink (trauma.js, sheet) and, in
// aAt, where on the car or the sign it is, which the shader draws on.
import * as THREE from "three";
import { boxAt, sheet } from "./trauma.js";
import { BARRIER, CRUISERS, SIGN } from "./ncpd-places.js";

export const KINDS = [
  "WHITE", "SIDE_L", "SIDE_R", "HOOD", "BOOT", "ROOF", "NOSE", "TAIL", "SCREEN", "GLASS_L", "GLASS_R",
  "DARK", "TYRE", "HUB", "BAR_RED", "BAR_BLUE", "SIGN", "RIM", "PILLAR", "RAIL", "TUBE", "CAP",
];
export const K = Object.fromEntries(KINDS.map((k, i) => [k, i]));

// The body in ribs from nose to tail: z, then the sill, the belt and the
// deck's edge, each [half width, height].
const RIBS = [
  [2.46, [0.88, 0.36], [0.92, 0.7], [0.84, 0.76]],
  [2.06, [0.96, 0.28], [0.985, 0.77], [0.88, 0.85]],
  [1.0, [0.98, 0.25], [1.0, 0.85], [0.89, 0.95]],
  [-1.62, [0.98, 0.25], [1.0, 0.89], [0.89, 0.985]],
  [-2.1, [0.97, 0.28], [0.99, 0.88], [0.88, 0.965]],
  [-2.48, [0.9, 0.36], [0.94, 0.84], [0.85, 0.9]],
];
/** The wheels: how far fore and aft of the middle, and how big. */
export const WHEEL = [1.46, 0.35];
/** The middle of the bar on its roof, over the car's own ground. */
export const BAR = [0, 1.53, -0.22];

function cruiser(m, { at, yaw }, unit) {
  const place = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
  const v = new THREE.Vector3();
  const put = (pts, k, lines = true, uv = null) => m.face(pts.map((p) => v.fromArray(p).applyMatrix4(place).toArray()), k, lines, uv);
  /** The same on both flanks, `pts` given for the left one (+x). */
  const both = (pts, k, lines = true, uvOf = null) => {
    const n = pts.length;
    put(pts, Array.isArray(k) ? k[0] : k, lines, uvOf && pts.map(uvOf));
    const other = [...pts].reverse();
    put(other.map(([x, y, z]) => [-x, y, z]), Array.isArray(k) ? k[1] : k, Array.isArray(lines) ? lines.map((_, j) => lines[(2 * n - 2 - j) % n]) : lines, uvOf && other.map(uvOf));
  };
  const box = (x0, y0, z0, x1, y1, z1, k, uv) => {
    const f = (...c) => put(c, k, true, uv && c.map(() => uv));
    f([x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]);
    f([x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    f([x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]);
    f([x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    f([x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]);
    f([x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]);
  };
  const side = ([, y, z]) => [z, y];
  for (let i = 0; i + 1 < RIBS.length; i++) {
    const [za, sa, ba, da] = RIBS[i];
    const [zb, sb, bb, db] = RIBS[i + 1];
    const c = ([x, y], z) => [x, y, z];
    const [first, last] = [i === 0, i === RIBS.length - 2];
    both([c(sa, za), c(sb, zb), c(bb, zb), c(ba, za)], [K.SIDE_L, K.SIDE_R], [true, last, true, first], side);
    both([c(ba, za), c(bb, zb), c(db, zb), c(da, za)], K.WHITE, [false, last, true, first], side);
    if (i === 2) continue; // (under the glass)
    const k = i < 2 ? K.HOOD : K.BOOT;
    const deck = [[-da[0], da[1], za], [da[0], da[1], za], [db[0], db[1], zb], [-db[0], db[1], zb]];
    put(deck, k, [first, false, i === 1 || last, false], deck.map(([x, , z]) => (k === K.HOOD ? [x, z] : [-x, z])));
  }
  // The nose and the tail.
  const [zn, sn, bn, dn] = RIBS[0];
  const nose = [[-sn[0], sn[1], zn], [sn[0], sn[1], zn], [bn[0], bn[1], zn], [dn[0], dn[1], zn], [-dn[0], dn[1], zn], [-bn[0], bn[1], zn]];
  put(nose, K.NOSE, true, nose.map(([x, y]) => [x, y]));
  const [zt, st, bt, dt] = RIBS.at(-1);
  const tail = [[st[0], st[1], zt], [-st[0], st[1], zt], [-bt[0], bt[1], zt], [-dt[0], dt[1], zt], [dt[0], dt[1], zt], [bt[0], bt[1], zt]];
  put(tail, K.TAIL, true, tail.map(([x, y]) => [-x, y]));
  // The glass, upright and flat, and the roof.
  const [f0, f1, r0, r1] = [[0.84, 0.95, 1.02], [0.67, 1.41, 0.26], [0.67, 1.42, -1.02], [0.84, 0.98, -1.68]];
  const mirror = ([x, y, z]) => [-x, y, z];
  put([mirror(f0), f0, f1, mirror(f1)], K.SCREEN, true, [[-1, 0], [1, 0], [0.8, 1], [-0.8, 1]]);
  put([r1, mirror(r1), mirror(r0), r0], K.SCREEN, true, [[-1, 0], [1, 0], [0.8, 1], [-0.8, 1]]);
  both([f0, r1, r0, f1], [K.GLASS_L, K.GLASS_R], true, side);
  const roof = [mirror(f1), f1, r0, mirror(r0)];
  put(roof, K.ROOF, true, roof.map(([x, , z]) => [-x, z]));
  // The bar: two red lamps and two blue on a dark rail, each in its clear box.
  const [, by, bz] = BAR;
  box(-0.64, by - 0.1, bz - 0.09, 0.64, by - 0.05, bz + 0.09, K.DARK);
  box(-0.05, by - 0.05, bz - 0.07, 0.05, by + 0.045, bz + 0.07, K.DARK);
  for (const [x0, x1, k] of [[-0.62, -0.36, K.BAR_RED], [-0.33, -0.07, K.BAR_BLUE], [0.07, 0.33, K.BAR_RED], [0.36, 0.62, K.BAR_BLUE]]) box(x0, by - 0.05, bz - 0.095, x1, by + 0.075, bz + 0.095, k, [unit, 0]);
  // Mirrors, the ram bars before its nose, an aerial.
  for (const s of [1, -1]) {
    box(s * 1.04 - 0.09, 0.98, 0.7, s * 1.04 + 0.09, 1.1, 0.8, K.DARK);
    box(s * 0.36 - 0.045, 0.3, 2.47, s * 0.36 + 0.045, 0.93, 2.62, K.DARK);
  }
  box(-0.62, 0.46, 2.5, 0.62, 0.54, 2.6, K.DARK);
  box(-0.62, 0.96, -2.0, -0.6, 1.72, -1.98, K.DARK);
  // The wheels, square in black arches the shader draws.
  const [far, r] = WHEEL;
  const N = 16;
  for (const z of [far, -far]) {
    for (const s of [1, -1]) {
      const ring = Array.from({ length: N }, (_, i) => [Math.cos((i / N) * Math.PI * 2) * r, Math.sin((i / N) * Math.PI * 2) * r]);
      const x = (d) => s * d;
      ring.forEach(([a, b], i) => {
        const [c, d] = ring[(i + 1) % N];
        const q = [[x(0.72), r + b, z + a], [x(1.02), r + b, z + a], [x(1.02), r + d, z + c], [x(0.72), r + d, z + c]];
        put(s > 0 ? q : q.reverse(), K.TYRE, [false, false, false, false]);
      });
      const cap = ring.map(([a, b]) => [x(1.02), r + b, z - s * a]);
      put(cap, K.HUB, true, ring);
    }
  }
}

// The sign's outline, from its lower left round against the clock: cut at the
// top corners and drawn to a blunt point below.
export const BADGE = [[-1, -0.34], [-0.1, -1], [0.1, -1], [1, -0.34], [1, 0.5], [0.6, 1], [-0.6, 1], [-1, 0.5]];
export const HALF = [3.3, 2.5];
const DEEP = 0.75;

function badge(m) {
  const place = new THREE.Matrix4().makeRotationY(SIGN.yaw).setPosition(SIGN.at[0], SIGN.up, SIGN.at[2]);
  const v = new THREE.Vector3();
  const put = (pts, k, lines, uv) => m.face(pts.map((p) => v.fromArray(p).applyMatrix4(place).toArray()), k, lines, uv);
  const at = BADGE.map(([x, y]) => [x * HALF[0], y * HALF[1]]);
  put(at.map(([x, y]) => [x, y, DEEP]), K.SIGN, false, BADGE);
  put([...at].reverse().map(([x, y]) => [x, y, -DEEP]), K.SIGN, false, [...BADGE].reverse().map(([x, y]) => [-x, y]));
  at.forEach(([x, y], i) => {
    const [a, b] = at[(i + 1) % at.length];
    put([[x, y, -DEEP], [a, b, -DEEP], [a, b, DEEP], [x, y, DEEP]], K.RIM, false, [[y, 0], [b, 0], [b, 1], [y, 1]]);
  });
  // Its pillar: a dark foot, a dark collar, and a square of green light.
  const [x, y, z] = SIGN.at;
  const foot = SIGN.up - HALF[1];
  boxAt(m, x - 0.62, y, z - 0.62, x + 0.62, y + 0.42, z + 0.62, K.CAP);
  boxAt(m, x - 0.5, foot - 0.5, z - 0.5, x + 0.5, foot + 0.12, z + 0.5, K.CAP);
  const [w, y0, y1] = [0.42, y + 0.42, foot - 0.5];
  const ring = [[-w, w], [w, w], [w, -w], [-w, -w]];
  ring.forEach(([a, b], i) => {
    const [c, d] = ring[(i + 1) % 4];
    m.face([[x + a, y0, z + b], [x + c, y0, z + d], [x + c, y1, z + d], [x + a, y1, z + b]], K.PILLAR, false, [[i, y0], [i + 1, y0], [i + 1, y1], [i, y1]]);
  });
}

function barrier(m) {
  const y = 0.15;
  const top = y + BARRIER.up;
  for (const line of BARRIER.lines) {
    line.slice(1).forEach(([bx, bz], i) => {
      const [ax, az] = line[i];
      const [x0, x1, z0, z1] = [Math.min(ax, bx), Math.max(ax, bx), Math.min(az, bz), Math.max(az, bz)];
      boxAt(m, x0 - 0.03, top - 0.035, z0 - 0.03, x1 + 0.03, top + 0.035, z1 + 0.03, K.RAIL, false);
      const long = Math.hypot(bx - ax, bz - az);
      const n = Math.max(1, Math.round(long / 2.1));
      for (let j = i ? 1 : 0; j <= n; j++) {
        const [x, z] = [ax + ((bx - ax) * j) / n, az + ((bz - az) * j) / n];
        boxAt(m, x - 0.055, y, z - 0.055, x + 0.055, y + 0.12, z + 0.055, K.CAP);
        for (let s = 0; s < 3; s++) boxAt(m, x - 0.04, y + 0.12 + s * 0.29, z - 0.04, x + 0.04, y + 0.37 + s * 0.29, z + 0.04, K.TUBE);
        boxAt(m, x - 0.055, top - 0.09, z - 0.055, x + 0.055, top + 0.1, z + 0.055, K.CAP);
      }
    });
  }
}

export function postModel() {
  const m = sheet();
  CRUISERS.forEach((c, i) => cruiser(m, c, i));
  badge(m);
  barrier(m);
  return m.done();
}

/** What they throw on the ground and into the air, as cards: where, how
 *  large each way, what light (its colour's number), whose bar, and whether it
 *  lies on the ground (0) or faces the lens (1). */
export function glowModel() {
  const position = [];
  const corner = [];
  const size = [];
  const light = [];
  const index = [];
  const card = (at, [w, h], hue, unit, up) => {
    const o = position.length / 3;
    for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
      position.push(...at);
      corner.push(a, b);
      size.push(w, h);
      light.push(hue, unit, up);
    }
    index.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const v = new THREE.Vector3();
  CRUISERS.forEach(({ at, yaw }, i) => {
    const on = new THREE.Matrix4().makeRotationY(yaw).setPosition(...at);
    const p = (x, y, z) => v.set(x, y, z).applyMatrix4(on).toArray();
    const y = at[1] ? 0.17 : 0.03;
    for (const s of [1, -1]) card([...p(s * 1.7, 0, -0.5)].map((c, j) => (j === 1 ? y : c)), [2.5, 3.0], s > 0 ? 1 : 0, i, 0);
    card(p(0.22, BAR[1], BAR[2]), [1.3, 0.8], 1, i, 1);
    card(p(-0.22, BAR[1], BAR[2]), [1.3, 0.8], 0, i, 1);
  });
  card([SIGN.at[0] - 0.4, 0.17, SIGN.at[2] + 0.4], [4.6, 4.2], 2, 0, 0);
  for (const line of BARRIER.lines) {
    line.slice(1).forEach(([bx, bz], i) => {
      const [ax, az] = line[i];
      card([(ax + bx) / 2, 0.17, (az + bz) / 2], [Math.abs(bx - ax) / 2 + 0.5, Math.abs(bz - az) / 2 + 0.5], 3, 0, 0);
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(position, 3));
  g.setAttribute("aCorner", new THREE.Float32BufferAttribute(corner, 2));
  g.setAttribute("aSize", new THREE.Float32BufferAttribute(size, 2));
  g.setAttribute("aLight", new THREE.Float32BufferAttribute(light, 3));
  g.setIndex(index);
  return g;
}
