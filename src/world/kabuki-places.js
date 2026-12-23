// src/world/kabuki-places.js: where Kabuki Market is: seventy metres of the
// main road north of the plaza, a stall to every four metres of both its
// pavements, and its gatehouse over the road in the middle of them. Plain
// numbers: the crowd, the map's baker and the tests read them.

/** The houses' line, and the pavement's height. */
export const WALL = 14;
export const PAVE = 0.15;
/** The gatehouse: the middle of it, how deep its bridge is to a side, where
 *  its legs stand (from the road's middle), and what clears it underneath. */
export const GATE = { z: -346, deep: 3, leg: 10.95, legs: [-2.55, 2.55], clear: 7.4 };
/** The ring of screens over its roof. */
export const RING = { r: 5.2, from: 21.2, to: 25 };
/** A tiled roof along the houses, over the stalls: from and to. */
export const ROOFS = [[-385.5, -351.4], [-340.6, -316.4]];
/** Lines of lanterns over the road. */
export const LINES = [-320.5, -328, -335.5, -357, -364.5, -372, -379.5];

/** What there is to buy. */
export const TRADES = ["knj", "edgenet", "gunorama", "buckaslice", "roasters", "fish", "noodles", "yakitori", "fruit", "wreaths", "chrome", "papers", "clinic", "bunraku"];
/** Every stall: which side of the road (-1 west), where along it, how wide,
 *  and its trade. */
const west = ["yakitori", "edgenet", "fruit", "knj", null, "gunorama", "noodles", "wreaths", "fish", "bunraku", "chrome", "papers", "roasters", "fruit"];
export const STALLS = [
  [-1, -320.4, 3.4, "fish"],
  ...west.map((trade, i) => [-1, -330.8 - i * 3.8, 3.35, trade]).filter((s) => s[3]),
  [1, -329.3, 2.9, "papers"], [1, -336.5, 3.3, "buckaslice"], [1, -340.3, 3.3, "chrome"], [1, -347.9, 3.3, "noodles"],
  [1, -358.7, 3.3, "clinic"], [1, -362.7, 3.5, "yakitori"], [1, -369.2, 3.5, "edgenet"], [1, -373.6, 3.6, "fish"], [1, -379.5, 3.2, "knj"],
].map(([side, z, wide, trade]) => ({ side, z, wide, trade }));
const EATS = new Set(["knj", "buckaslice", "noodles", "yakitori", "bunraku", "roasters"]);

/** From along a stall's front (`a`, to the right of whoever faces it), how high
 *  and how far out from the houses, to the world. */
export const at = (side, z, [a, v, w]) => [side * (WALL - w), v, z + side * a];

/** Everybody: a stall's keeper behind it, whoever has stopped at it, and three
 *  up on the bridge. [x, y, z, the way they look, who they are, sitting]. */
export const FOLK = (() => {
  const out = [];
  const roll = (i) => { const v = Math.sin(i * 78.233 + 11.7) * 43758.5453; return v - Math.floor(v); };
  STALLS.forEach(({ side, z, wide, trade }, i) => {
    const toRoad = side > 0 ? -Math.PI / 2 : Math.PI / 2;
    const put = (a, w, yaw, kind, sits = false) => { const [x, y, zz] = at(side, z, [a, PAVE, w]); out.push({ at: [x, y, zz], yaw, kind, sits }); };
    if (trade !== "clinic") put((roll(i) - 0.5) * wide * 0.4, 0.62, toRoad + (roll(i + 40) - 0.5) * 0.5, "keeper");
    if (out.length > 26) return;
    if (EATS.has(trade)) {
      put(-0.75, 2.2, toRoad + Math.PI, "eats", true);
      if (roll(i + 9) > 0.35) put(0.7, 2.2, toRoad + Math.PI + 0.2, "eats", true);
    } else if (roll(i + 3) > 0.3) put((roll(i + 5) - 0.5) * 1.6, 2.25, toRoad + Math.PI + (roll(i + 6) - 0.5) * 0.7, "looks");
  });
  for (const [x, yaw] of [[10.4, 0], [11.5, 0.3], [-10.9, 0]]) out.push({ at: [x, GATE.clear + 0.5, GATE.z + 2.55], yaw, kind: "looks", sits: false });
  return out;
})();

const box = (x0, x1, z0, z1, tall, low = 0) => ({ min: [Math.min(x0, x1), low, Math.min(z0, z1)], max: [Math.max(x0, x1), tall, Math.max(z0, z1)] });
export const KABUKI_SOLIDS = [
  ...STALLS.map(({ side, z, wide }) => box(side * (WALL - 1.0), side * (WALL - 1.85), z - wide / 2, z + wide / 2, 2.6)),
  ...[-1, 1].flatMap((side) => GATE.legs.map((d) => box(side * (GATE.leg - 0.32), side * (GATE.leg + 0.32), GATE.z + d - 0.32, GATE.z + d + 0.32, GATE.clear))),
  ...FOLK.filter((p) => p.at[1] < 1 && Math.abs(p.at[0]) < WALL - 1.9).map(({ at: [x, , z] }) => box(x - 0.3, x + 0.3, z - 0.3, z + 0.3, 1.8)),
];

/** The same stalls as the crowd takes them, whole: from the wall to the front
 *  of the counter, or of the stools before it. (Not in KABUKI_SOLIDS, which
 *  the player's own map is made of: they can get in behind one.) */
export const KABUKI_STALLS = STALLS.map(({ side, z, wide, trade }) => box(side * WALL, side * (WALL - (EATS.has(trade) ? 2.4 : 1.8)), z - wide / 2, z + wide / 2, 2.6));

/** Whether a stall is where somebody of the city's own would stand. */
export const inMarket = (x, z) => Math.abs(x) > 11.5 && Math.abs(x) < 14.4 && STALLS.some((s) => Math.sign(x) === s.side && Math.abs(z - s.z) < s.wide / 2 + 0.35);

/** From where it is drawn: along the main road, from the plaza's end of it to
 *  the block at the top; and its people, nearer. */
export const seenFrom = (x, z) => Math.abs(x) < 70 && z < 60 && z > -760;
export const nearIt = (x, z) => Math.abs(x) < 46 && z > -470 && z < -232;
