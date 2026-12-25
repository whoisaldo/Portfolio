// src/braindance/roam/plan.js: a room's own ground: what nav.js is to the
// city, of a few boxes. A walker (walker.js) and a fight (brawl.js) ask it what
// they ask the city's map: how high the floor is, whether somebody fits, and to
// be moved off a wall.
//
// `floors`: { x0, x1, z0, z1, y } each, and for a stair or a ramp `rise`: { z or
// x: the y at its far edge }. `solids`: boxes, { min, max }. World metres.
const REACH = 1.75; // metres a person is tall

export function createPlan({ floors, solids }) {
  const heightAt = (f, x, z) => {
    if (!f.rise) return f.y;
    const t = "z" in f.rise ? (z - f.z0) / (f.z1 - f.z0) : (x - f.x0) / (f.x1 - f.x0);
    return f.y + ((f.rise.z ?? f.rise.x) - f.y) * Math.min(1, Math.max(0, t));
  };
  const floor = (x, z, y, bit, tol = 0.75) => {
    let best = NaN;
    for (const f of floors) {
      if (x < f.x0 || x > f.x1 || z < f.z0 || z > f.z1) continue;
      const h = heightAt(f, x, z);
      if (Math.abs(h - y) <= tol && !(h <= best)) best = h;
    }
    return best;
  };
  /** The boxes in the way of somebody stood at height `y`. */
  const inWay = (y) => solids.filter((b) => b.min[1] < y + REACH && b.max[1] > y + 0.4);
  const off = (b, x, z, r) => {
    const nx = Math.min(Math.max(x, b.min[0]), b.max[0]);
    const nz = Math.min(Math.max(z, b.min[2]), b.max[2]);
    const [dx, dz] = [x - nx, z - nz];
    const d = Math.hypot(dx, dz);
    if (d >= r) return null;
    if (d > 1e-6) return [dx / d, dz / d, r - d];
    // (Inside it: out by the nearest side.)
    const sides = [[-1, 0, x - b.min[0]], [1, 0, b.max[0] - x], [0, -1, z - b.min[2]], [0, 1, b.max[2] - z]].sort((p, q) => p[2] - q[2])[0];
    return [sides[0], sides[1], sides[2] + r];
  };
  const plan = {
    floor,
    room: Infinity,
    ground: floor,
    fits(x, z, r, y, bit, tol) {
      const h = floor(x, z, y, bit, tol);
      return h === h && !inWay(h).some((b) => off(b, x, z, r));
    },
    /** Moves `p` clear of what is in its way: 0 nothing was, 1 it was moved
     *  (the way in p.nx, p.nz), 2 there is no room there. */
    resolve(p, r, y, bit, tol = 0.5) {
      let hit = 0;
      const boxes = inWay(y);
      for (let n = 0; n < 5; n++) {
        let moved = false;
        for (const b of boxes) {
          const o = off(b, p.x, p.z, r);
          if (!o) continue;
          p.x += o[0] * (o[2] + 1e-4);
          p.z += o[1] * (o[2] + 1e-4);
          p.nx = o[0];
          p.nz = o[1];
          moved = true;
          hit = 1;
        }
        if (!moved) {
          const h = floor(p.x, p.z, y, bit, tol);
          return h === h ? hit : 2;
        }
      }
      return 2;
    },
    nearest: () => null,
  };
  return plan;
}
