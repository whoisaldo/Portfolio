// src/world/inside/openings.js: gaps in the city's own walls, for what is
// built here to stand in. The kit draws a wall or a rail end to end as one box,
// by its corners: those at its far end are brought back to where the gap
// begins. What stands in the gap itself (a post, a pier and its lamp, a pole)
// has all its corners there, and goes under the ground. Whoever stands in the
// gap builds what is past it.
import { GAP } from "./doc-places.js";

/** The works street's yard: its low wall and the two rails on it, from and to,
 *  and what of the street stands before the clinic. */
export const GAPS = [{
  pack: "santo",
  from: 340,
  to: 384,
  gap: GAP,
  bars: [{ z: [-12.55, -12.25], y: [0, 0.9] }, { z: [-12.4], y: [1.49, 1.53, 2.04, 2.1] }],
  clear: { z: [-12.8, -11.8], tall: 9.3 },
}];
const near = (v, list) => list.some((q) => Math.abs(v - q) < 0.02);

/** Told each of `count` corners by `at(i)`, says by `set(i, [x, y, z])` where
 *  those that are in the way go instead. How many. */
export function open(pack, count, at, set) {
  let n = 0;
  for (const { pack: its, to, gap: [a, b], bars, clear } of GAPS) {
    if (its !== pack) continue;
    for (let i = 0; i < count; i++) {
      const [x, y, z] = at(i);
      if (Math.abs(x - to) < 0.02 && bars.some((q) => near(z, q.z) && near(y, q.y))) set(i, [a, y, z]);
      else if (x > a + 0.1 && x < b + 0.1 && z > clear.z[0] && z < clear.z[1] && y > -0.1 && y < clear.tall) set(i, [x, -3, z]);
      else continue;
      n += 1;
    }
  }
  return n;
}

/** The map's boxes, with the gaps in them: a wall's box ends where it does. */
export const opened = (boxes) => boxes.map((b) => {
  const w = GAPS.find((q) => Math.abs(b.min[0] - q.from) < 0.1 && Math.abs(b.max[0] - q.to) < 0.1 && b.max[2] < q.clear.z[1] && b.min[2] > q.clear.z[0]);
  return w ? { ...b, max: [w.gap[0], b.max[1], b.max[2]] } : b;
});
