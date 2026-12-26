// src/braindance/roam/guide.js: the way there.
//
// Over the builder's road graph: the streets a car can take on the ground,
// from where the player is to the kerb nearest whoever they are looking for,
// in the lane they would drive it in; how much of it is left; and which way
// the next turn goes. No three.js in here and nothing drawn (trail.js paints
// it on the road, hud/Guide.jsx says it).
const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
const LANE = 3.6; // metres right of the middle of the street
const ROUND = 7; // metres either side of a corner it is rounded over
export const OFF = 17; // metres from the way before another is found
const BACK = 70; // metres turning round is counted as

/** The streets of the road graph a car can take on the ground: not the deck
 *  and its ramps, and not the street the ramp is built along, which it stands
 *  on. (Whoever finds a way over the graph asks this: chase-bikers.js too.) */
export function groundStreets(graph) {
  const low = (e) => e.points.every(([, y]) => y < 0.5);
  // (What is overhead, by the 3 m square it is over.)
  const over = new Map();
  const square = (x, z, i = 0, j = 0) => (Math.floor(x / 3) + i) * 65536 + Math.floor(z / 3) + j;
  for (const e of graph.edges) if (!low(e)) for (const [x, , z] of e.points) over.set(square(x, z), [...(over.get(square(x, z)) ?? []), x, z]);
  const under = (x, z) => {
    for (let i = -1; i <= 1; i++) {
      for (let j = -1; j <= 1; j++) {
        const at = over.get(square(x, z, i, j)) ?? [];
        for (let k = 0; k < at.length; k += 2) if (Math.abs(at[k] - x) < 3 && Math.abs(at[k + 1] - z) < 3) return true;
      }
    }
    return false;
  };
  const built = (e) => e.points.filter(([x, , z]) => under(x, z)).length > e.points.length / 4;
  return graph.edges.filter((e) => low(e) && !built(e));
}

export function createRoads(graph) {
  // (Nobody is up on the deck to be found.)
  const edges = groundStreets(graph).map((e) => ({ from: e.from, to: e.to, pts: e.points.map(([x, , z]) => [x, z]) }));
  const at = new Map();
  edges.forEach((e, i) => {
    for (const n of [e.from, e.to]) at.set(n, [...(at.get(n) ?? []), i]);
  });
  const nearest = (x, z) => {
    let best = null;
    edges.forEach((e, i) => e.pts.forEach(([a, b], n) => {
      const d = Math.hypot(a - x, b - z);
      if (!best || d < best.d) best = { i, n, d };
    }));
    return best;
  };

  /** From (x, z), facing `heading`, to near (tx, tz): points a metre apart
   *  down the middle of the streets, or null. */
  const middle = ({ x, z, heading = null }, [tx, tz]) => {
    const a = nearest(x, z);
    const b = nearest(tx, tz);
    if (!a || !b) return null;
    const A = edges[a.i];
    const B = edges[b.i];
    // What setting off toward either end of the street costs.
    const turned = (way) => {
      if (heading === null) return 0;
      const p = A.pts[Math.min(Math.max(a.n + way * 2, 0), A.pts.length - 1)];
      const q = A.pts[a.n];
      if (p === q) return 0;
      return Math.abs(wrap(Math.atan2(p[0] - q[0], p[1] - q[1]) - heading)) > Math.PI / 2 ? BACK : 0;
    };
    const cost = new Map();
    const came = new Map();
    const open = new Map();
    const start = (node, way) => {
      const piece = way > 0 ? A.pts.slice(a.n) : A.pts.slice(0, a.n + 1).reverse();
      const c = piece.length + turned(way);
      if (c < (cost.get(node) ?? Infinity)) {
        cost.set(node, c);
        came.set(node, { piece, from: null });
        open.set(node, c);
      }
    };
    let best = null;
    if (a.i === b.i) {
      const way = Math.sign(b.n - a.n) || 1;
      const piece = way > 0 ? A.pts.slice(a.n, b.n + 1) : A.pts.slice(b.n, a.n + 1).reverse();
      best = { c: piece.length + turned(way), pts: piece };
    }
    start(A.to, 1);
    start(A.from, -1);
    while (open.size) {
      const [node, c] = [...open].reduce((s, o) => (o[1] < s[1] ? o : s));
      open.delete(node);
      if (best && c >= best.c) break;
      const trail = () => {
        const pieces = [];
        for (let n = node; n; n = came.get(n).from) pieces.unshift(came.get(n).piece);
        return pieces.flat();
      };
      for (const [end, piece] of [[B.from, () => B.pts.slice(0, b.n + 1)], [B.to, () => B.pts.slice(b.n).reverse()]]) {
        if (end !== node) continue;
        const last = piece();
        if (!best || c + last.length < best.c) best = { c: c + last.length, pts: [...trail(), ...last] };
      }
      for (const i of at.get(node) ?? []) {
        const e = edges[i];
        const on = e.from === node ? e.to : e.from;
        const piece = e.from === node ? e.pts : [...e.pts].reverse();
        const d = c + piece.length;
        if (d < (cost.get(on) ?? Infinity)) {
          cost.set(on, d);
          came.set(on, { piece, from: node });
          open.set(on, d);
        }
      }
    }
    if (!best) return null;
    return best.pts.filter((p, i, l) => !i || Math.hypot(p[0] - l[i - 1][0], p[1] - l[i - 1][1]) > 0.4);
  };

  return {
    nearest,
    /** The way, as `{ pts: [{ x, z, turn }], turns: [{ i, side }] }`: a point a
     *  metre in the right-hand lane, corners rounded, each with the way it
     *  runs (`turn`, a heading). By way of more places than one, in turn, if
     *  it is given more. */
    way(from, ...stops) {
      let mid = [];
      let at_ = from;
      for (const to of stops) {
        const leg = middle(at_, to);
        if (!leg) return null;
        mid = [...mid, ...(mid.length ? leg.slice(1) : leg)];
        const [a, b] = [mid.at(-4) ?? mid[0], mid.at(-1)];
        at_ = { x: b[0], z: b[1], heading: Math.atan2(b[0] - a[0], b[1] - a[1]) };
      }
      if (mid.length < 2) return null;
      const n = mid.length;
      const head = mid.map((_, i) => {
        const p = mid[Math.max(i - ROUND, 0)];
        const q = mid[Math.min(i + ROUND, n - 1)];
        return Math.atan2(q[0] - p[0], q[1] - p[1]);
      });
      const pts = mid.map((_, i) => {
        // The middle of the street, its corner cut, and out to the lane.
        let [x, z] = [0, 0];
        let k = 0;
        for (let j = Math.max(i - ROUND, 0); j <= Math.min(i + ROUND, n - 1); j++, k++) {
          x += mid[j][0];
          z += mid[j][1];
        }
        return { x: x / k - Math.cos(head[i]) * LANE, z: z / k + Math.sin(head[i]) * LANE, turn: head[i] };
      });
      // Where it turns: a corner is a change of heading done in a few metres.
      const turns = [];
      for (let i = 1; i < n - 1; i++) {
        const [p, q] = [mid[Math.max(i - 5, 0)], mid[Math.min(i + 5, n - 1)]];
        const by = wrap(Math.atan2(q[0] - mid[i][0], q[1] - mid[i][1]) - Math.atan2(mid[i][0] - p[0], mid[i][1] - p[1]));
        if (Math.abs(by) > 0.9 && !(turns.length && i - turns.at(-1).i < 20)) turns.push({ i, side: by > 0 ? "left" : "right" });
      }
      return { pts, turns };
    },
  };
}

/** Following a way: how far along it (x, z) is, given how far they were; how
 *  far off it; what is left; the next turn. */
export function along(way, x, z, was = 0) {
  let best = was;
  let off = Infinity;
  for (let i = Math.max(0, was - 12); i < Math.min(way.pts.length, was + 60); i++) {
    const d = Math.hypot(way.pts[i].x - x, way.pts[i].z - z);
    if (d < off) {
      off = d;
      best = i;
    }
  }
  const turn = way.turns.find((t) => t.i > best - 3) ?? null;
  return { i: best, off, left: way.pts.length - 1 - best, turn: turn && { side: turn.side, in: Math.max(turn.i - best, 0) } };
}
