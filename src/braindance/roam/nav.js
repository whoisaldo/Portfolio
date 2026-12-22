// src/braindance/roam/nav.js: the ground under a car and a walker, asked
// for each frame.
//
// nav-build.js makes the map (when the city is built: scripts/bake-nav.mjs):
// for every quarter-metre column of the city the floors a
// walker or the car can reach from where they start. This is what the
// player's simulation asks of it: how high the ground is here, and where a
// circle on the ground has to be moved to so that it is not over a column
// it cannot stand on. A wall, a kerb the car cannot climb, a rail, a ledge
// and the edge of everything are all the same answer: no floor there for
// you.
import { CELL, TILE, UNIT, NONE, HEAD, WALK, CAR, MORE, WALK_STEP } from "./nav-build.js";
import { blockOf } from "./nav-pack.js";
import { fetchUnpacked } from "../../world/fetched.js";
import { navUrl } from "../../data/nav-asset.js";

export { WALK, CAR, WALK_STEP };

/** Fetch the map and read it in a worker. Resolves with createNav's object. */
export async function loadNav(onProgress = () => {}) {
  const file = await fetchUnpacked(navUrl, (got, total) => total && onProgress(got / total));
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL("./nav-worker.js", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }) => {
      worker.terminate();
      if (data.error) reject(new Error(data.error));
      else resolve(createNav(data.nav));
    };
    worker.onerror = (event) => {
      worker.terminate();
      reject(new Error(event.message || "the map's worker failed"));
    };
    worker.postMessage(file, [file]);
  });
}

export function createNav({ x0, z0, tw, th, tiles: list }) {
  const tiles = new Array(tw * th).fill(null);
  for (const t of list) tiles[t.i] = t;
  // Who may stand on the lowest floors of each block of a tile, and then on
  // those over them: nobody where a district that draws them is not in yet.
  const open = (packs) => {
    for (const t of list) {
      t.may ??= new Uint8Array(32);
      for (let b = 0; b < 32; b++) {
        const n = b < 16 ? b : b + 16;
        t.may[b] = (t.need[n] & ~packs ? 0 : WALK) | (t.need[n + 16] & ~packs ? 0 : CAR);
      }
    }
  };
  open(0);
  const W = tw * TILE;
  const H = th * TILE;
  const inv = 1 / CELL;

  // The headroom over the floor floorAt last returned, metres (Infinity
  // when it is open to the sky as far as the map measures).
  let room = 0;
  /**
   * The floor of column (gx, gz) that `bit` stands on nearest height y,
   * no further from it than tol: metres, or NaN for none.
   */
  const floorAt = (gx, gz, y, bit, tol) => {
    if (gx < 0 || gz < 0 || gx >= W || gz >= H) return NaN;
    const tile = tiles[(gz >> 6) * tw + (gx >> 6)];
    if (!tile) return NaN;
    const cell = (gz & 63) * TILE + (gx & 63);
    const fy = tile.y[cell];
    if (fy === NONE) return NaN;
    const m = tile.m[cell];
    let best = NaN;
    let reach = tol;
    if (m & bit & tile.may[blockOf(cell)]) {
      const h = fy / UNIT;
      const d = Math.abs(h - y);
      if (d <= reach) {
        best = h;
        reach = d;
        room = (m & HEAD) === HEAD ? Infinity : (m & HEAD) * 0.25;
      }
    }
    if (m & MORE && bit & tile.may[16 + blockOf(cell)]) {
      const xc = tile.xc;
      let lo = 0;
      let hi = xc.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (xc[mid] < cell) lo = mid + 1;
        else hi = mid;
      }
      for (; lo < xc.length && xc[lo] === cell; lo++) {
        if (!(tile.xm[lo] & bit)) continue;
        const h = tile.xy[lo] / UNIT;
        const d = Math.abs(h - y);
        if (d <= reach) {
          best = h;
          reach = d;
          room = (tile.xm[lo] & HEAD) === HEAD ? Infinity : (tile.xm[lo] & HEAD) * 0.25;
        }
      }
    }
    return best;
  };
  const col = (v, o) => Math.floor((v - o) * inv);
  // Whether height py over column (gx, gz) is open air: over one of the
  // column's floors (anybody's, or nobody's) and under whatever is over
  // that floor, by `margin`. Past the map there is no saying, so no.
  const airAt = (gx, gz, py, margin) => {
    if (gx < 0 || gz < 0 || gx >= W || gz >= H) return false;
    const tile = tiles[(gz >> 6) * tw + (gx >> 6)];
    if (!tile) return false;
    const cell = (gz & 63) * TILE + (gx & 63);
    const fy = tile.y[cell];
    if (fy === NONE) return false;
    const m = tile.m[cell];
    const over = (y, head) => py >= y / UNIT + margin && (head === HEAD || py <= y / UNIT + head * 0.25 - margin);
    if (over(fy, m & HEAD)) return true;
    if (m & MORE) {
      const xc = tile.xc;
      let lo = 0;
      let hi = xc.length - 1;
      while (lo < hi) {
        const mid = (lo + hi) >> 1;
        if (xc[mid] < cell) lo = mid + 1;
        else hi = mid;
      }
      for (; lo < xc.length && xc[lo] === cell; lo++) if (over(tile.xy[lo], tile.xm[lo] & HEAD)) return true;
    }
    return false;
  };

  const nav = {
    /** Open the floors the city can show so far: a bit a district pack, by
     *  its place in PACKS. The core's own (the avenue) are always open. */
    open,
    bounds: { x0, z0, x1: x0 + W * CELL, z1: z0 + H * CELL },
    /** The floor under (x, z) nearest height y for `bit`, or NaN. */
    floor(x, z, y, bit, tol = 0.75) {
      return floorAt(col(x, x0), col(z, z0), y, bit, tol);
    },
    /** The headroom over the floor `floor` last returned. */
    get room() {
      return room;
    },
    /**
     * The ground's height at (x, z) near y, smoothed between the four
     * columns round the point (so a stair is a slope underfoot and a ramp
     * has no steps in it), or NaN where `bit` has no ground.
     */
    ground(x, z, y, bit, tol = 0.75) {
      const fx = (x - x0) * inv - 0.5;
      const fz = (z - z0) * inv - 0.5;
      const i = Math.floor(fx);
      const k = Math.floor(fz);
      const u = fx - i;
      const v = fz - k;
      let sum = 0;
      let weight = 0;
      for (let c = 0; c < 4; c++) {
        const w = (c & 1 ? u : 1 - u) * (c & 2 ? v : 1 - v);
        if (w < 1e-4) continue;
        const h = floorAt(i + (c & 1), k + (c >> 1), y, bit, tol);
        if (h !== h) continue;
        sum += h * w;
        weight += w;
      }
      return weight > 0 ? sum / weight : NaN;
    },
    /**
     * Move the circle at p (x, z, radius r, standing at height y) off every
     * column `bit` cannot stand on. `tol` is how far from y a column's floor
     * may be. Returns 0 if it touched nothing, 1 if it was touching and is
     * now clear (p.nx, p.nz is the way it was pushed), 2 if it could not be
     * got clear (between two things closer together than it is wide).
     *
     * `feet` is how a walker is held. The map is drawn generously (a column
     * counts as a wall if a wall touches it at all), which is right for a
     * car and too much for a person: a stair 0.9 m wide between two rails
     * leaves two columns in the map. So for feet a column in the way is its
     * middle, not its whole square (a wall is then where it is to within an
     * eighth of a metre either way), and the height a column's floor may
     * be at widens with its distance from the feet's own column (a stair
     * two columns ahead is two steps up).
     */
    resolve(p, r, y, bit, tol = 0.5, feet = false) {
      let touched = 0;
      const rc = r * inv;
      for (let pass = 0; pass < 7; pass++) {
        const cx = (p.x - x0) * inv;
        const cz = (p.z - z0) * inv;
        const ci = Math.floor(cx);
        const ck = Math.floor(cz);
        const i1 = Math.floor(cx + rc);
        const k1 = Math.floor(cz + rc);
        let worst = 1e-4;
        let wx = 0;
        let wz = 0;
        for (let k = Math.floor(cz - rc); k <= k1; k++) {
          for (let i = Math.floor(cx - rc); i <= i1; i++) {
            const qx = feet ? i + 0.5 : cx < i ? i : cx > i + 1 ? i + 1 : cx;
            const qz = feet ? k + 0.5 : cz < k ? k : cz > k + 1 ? k + 1 : cz;
            const dx = cx - qx;
            const dz = cz - qz;
            const d2 = dx * dx + dz * dz;
            if (d2 >= rc * rc) continue;
            const n = feet ? Math.max(1, Math.abs(i - ci), Math.abs(k - ck)) : 1;
            const h = floorAt(i, k, y, bit, tol * n);
            if (h === h) continue;
            if (d2 > 1e-10) {
              const d = Math.sqrt(d2);
              if (rc - d > worst) {
                worst = rc - d;
                wx = dx / d;
                wz = dz / d;
              }
            } else {
              // The centre is over it: out by the nearest side.
              const l = cx - i;
              const t = cz - k;
              const least = Math.min(l, 1 - l, t, 1 - t);
              if (rc + least > worst) {
                worst = rc + least;
                wx = least === l ? -1 : least === 1 - l ? 1 : 0;
                wz = wx ? 0 : least === t ? -1 : 1;
              }
            }
          }
        }
        if (worst <= 1e-4) return touched;
        if (pass === 6) return 2;
        p.x += wx * worst * CELL;
        p.z += wz * worst * CELL;
        p.nx = wx;
        p.nz = wz;
        touched = 1;
      }
      return touched;
    },
    /** Whether height y over (x, z) is open air (see `sight`). */
    air(x, y, z, margin = 0.25) {
      return airAt(col(x, x0), col(z, z0), y, margin);
    },
    /** Whether a circle of radius r at (x, z, y) is clear of everything
     *  (`feet` as in `resolve`). */
    fits(x, z, r, y, bit, tol = 0.5, feet = false) {
      const rc = r * inv;
      const cx = (x - x0) * inv;
      const cz = (z - z0) * inv;
      const i1 = Math.floor(cx + rc);
      const k1 = Math.floor(cz + rc);
      for (let k = Math.floor(cz - rc); k <= k1; k++) {
        for (let i = Math.floor(cx - rc); i <= i1; i++) {
          const qx = feet ? i + 0.5 : cx < i ? i : cx > i + 1 ? i + 1 : cx;
          const qz = feet ? k + 0.5 : cz < k ? k : cz > k + 1 ? k + 1 : cz;
          if ((cx - qx) * (cx - qx) + (cz - qz) * (cz - qz) >= rc * rc) continue;
          const h = floorAt(i, k, y, bit, tol);
          if (h !== h) return false;
        }
      }
      return true;
    },
    /**
     * The nearest place to (x, z) where a circle of radius r stands clear
     * on `bit`'s ground, searched outward in rings to `far` metres. With a
     * finite y only ground within `tol` of it counts; else any level, the
     * lowest first. Returns { x, y, z } or null.
     */
    nearest(x, z, y, bit, r = 0.3, far = 40, tol = 0.75) {
      const gi = col(x, x0);
      const gk = col(z, z0);
      const rings = Math.ceil(far * inv);
      for (let ring = 0; ring <= rings; ring++) {
        let best = null;
        let bestD = Infinity;
        for (let k = -ring; k <= ring; k++) {
          const edge = Math.abs(k) === ring;
          for (let i = -ring; i <= ring; i += edge ? 1 : Math.max(1, ring * 2)) {
            const h = y === y ? floorAt(gi + i, gk + k, y, bit, tol) : floorAt(gi + i, gk + k, 0, bit, 1e4);
            if (h !== h) continue;
            const px = x0 + (gi + i + 0.5) * CELL;
            const pz = z0 + (gk + k + 0.5) * CELL;
            if (!nav.fits(px, pz, r, h, bit, 0.5)) continue;
            const d = (px - x) * (px - x) + (pz - z) * (pz - z);
            if (d < bestD) {
              bestD = d;
              best = { x: px, y: h, z: pz };
            }
          }
        }
        if (best) return best;
      }
      return null;
    },
    /**
     * How far along the line from a to b (points with x, y, z) the way is
     * open air over ground the player could be on: 1 if all of it, else the
     * fraction where it first is not (a wall, a roof, the underside of the
     * deck, the edge of the map). `margin` is kept clear above and below.
     */
    sight(a, b, margin = 0.25) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const dz = b.z - a.z;
      const flat = Math.hypot(dx, dz);
      const steps = Math.max(1, Math.ceil(flat / (CELL * 0.5)));
      // Half a metre to either side of the line, in columns: something in
      // the way with open air on both sides of it is a post (a lamp, a
      // bollard, a sign's leg), and a camera looks past a post.
      const sx = flat > 1e-6 ? Math.round((-dz / flat) * 2) : 0;
      const sz = flat > 1e-6 ? Math.round((dx / flat) * 2) : 0;
      for (let s = 1; s <= steps; s++) {
        const t = s / steps;
        const py = a.y + dy * t;
        const gx = col(a.x + dx * t, x0);
        const gz = col(a.z + dz * t, z0);
        if (airAt(gx, gz, py, margin)) continue;
        if (s < steps && (sx || sz) && airAt(gx + sx, gz + sz, py, margin) && airAt(gx - sx, gz - sz, py, margin)) continue;
        return (s - 1) / steps;
      }
      return 1;
    },
    /** Dev: every floor the map kept for the column at (x, z), lowest first. */
    probe(x, z) {
      const gx = col(x, x0);
      const gz = col(z, z0);
      const tile = gx < 0 || gz < 0 || gx >= W || gz >= H ? null : tiles[(gz >> 6) * tw + (gx >> 6)];
      const out = [];
      if (!tile) return out;
      const cell = (gz & 63) * TILE + (gx & 63);
      const say = (y, m) => out.push({ y: +(y / UNIT).toFixed(3), room: (m & HEAD) === HEAD ? 99 : (m & HEAD) * 0.25, walk: Boolean(m & WALK), car: Boolean(m & CAR) });
      if (tile.y[cell] !== NONE) say(tile.y[cell], tile.m[cell]);
      if (tile.xc) for (let e = 0; e < tile.xc.length; e++) if (tile.xc[e] === cell) say(tile.xy[e], tile.xm[e]);
      return out;
    },
    /** The map as a picture, for looking at it (dev): see play-nav.mjs. */
    paint(ppc = 2) {
      const w = Math.ceil(W / ppc);
      const h = Math.ceil(H / ppc);
      const rgba = new Uint8ClampedArray(w * h * 4);
      for (const tile of list) {
        const tx = (tile.i % tw) * TILE;
        const tz = Math.floor(tile.i / tw) * TILE;
        for (let cell = 0; cell < TILE * TILE; cell++) {
          if (tile.y[cell] === NONE || !(tile.m[cell] & (WALK | CAR))) continue;
          const m = tile.m[cell];
          const o = (Math.floor((tz + (cell >> 6)) / ppc) * w + Math.floor((tx + (cell & 63)) / ppc)) * 4;
          const yv = tile.y[cell] / UNIT;
          const lift = Math.max(0, Math.min(1, (yv + 6) / 16));
          if (m & CAR) {
            rgba[o] = 60 + lift * 120;
            rgba[o + 1] = 110 + lift * 100;
            rgba[o + 2] = 255;
          } else {
            rgba[o] = 40 + lift * 200;
            rgba[o + 1] = 200;
            rgba[o + 2] = 90 + lift * 60;
          }
          if (m & MORE) rgba[o] = 255;
          rgba[o + 3] = 255;
        }
      }
      return { width: w, height: h, rgba, metresPerPixel: CELL * ppc, x0, z0 };
    },
    /** Dev: every reachable floor, for a harness that checks the map. */
    each(fn) {
      for (const tile of list) {
        const tx = (tile.i % tw) * TILE;
        const tz = Math.floor(tile.i / tw) * TILE;
        for (let cell = 0; cell < TILE * TILE; cell++) {
          if (tile.y[cell] === NONE) continue;
          fn(x0 + (tx + (cell & 63) + 0.5) * CELL, tile.y[cell] / UNIT, z0 + (tz + (cell >> 6) + 0.5) * CELL, tile.m[cell]);
        }
        if (tile.xc) for (let e = 0; e < tile.xc.length; e++) fn(x0 + (tx + (tile.xc[e] & 63) + 0.5) * CELL, tile.xy[e] / UNIT, z0 + (tz + (tile.xc[e] >> 6) + 0.5) * CELL, tile.xm[e]);
      }
    },
  };
  return nav;
}
