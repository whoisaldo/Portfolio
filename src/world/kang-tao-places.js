// src/world/kang-tao-places.js: where Kang Tao's tower stands: at the east end
// of the corporate boulevard, across the T, square in the eye of whoever
// drives down it. Plain numbers: the crowd, the map's baker and the tests read
// them.

/** The middle of its front, on the lots' line. It looks west. */
export const TOWER = [452, 0.15, -330];
/** From how far along the front (`u`, to the right of whoever faces it), how
 *  high and how far out of it, to the world. */
export const place = (u, v, w) => [TOWER[0] - w, v, TOWER[2] + u];

/** Its two slabs, open like a book toward the road: their inner and outer
 *  edges (u, w), how tall each is (north, south), and how far back they go. */
export const SLAB = { inner: [6.6, 2.35], outer: [14.3, 4.2], tall: [124, 133], from: 12, back: -18.2 };
/** The wall they stand over: how far out, and how high it goes straight up.
 *  (Past every board and awning of the block that is behind it: they hang out
 *  to 1.96.) */
export const FOOT = { w: 2.05, tall: 8 };
/** The spine between them, and the name across the foot of it. */
export const SPINE = { half: 6.6, from: 41.6, to: 117, w: 1.6 };
export const SIGN = { half: 8.35, from: 36.2, to: 41.6, w: 3.4 };
export const DOOR = { half: 5.4, tall: 6.2, w: 2.0 };

/** Palms at the kerb: u, w, height. (The one at the north end is the street's.) */
export const PALMS = [[-7.3, 3.62, 7.6], [7.3, 3.62, 8.1], [14.9, 3.62, 7.1]];
/** Two pillars with the name down them. */
export const PILLARS = [-5.95, 5.95].map((u) => [u, 3.72]);
/** Their guards: u, w, and how far each is turned from facing the road. */
export const POSTS = { left: [-4.35, 2.6, 0.22], right: [4.35, 2.6, -0.3], medic: [2.6, 2.95, -0.55] };

const box = (u, w, hu, hw, tall) => {
  const [x, , z] = place(u, 0, w);
  return { min: [x - hw, 0, z - hu], max: [x + hw, tall, z + hu] };
};
export const KANG_TAO_SOLIDS = [
  // (In lengths: the crowd takes no solid for more than a metre across.)
  ...[-10.45, 0, 10.45].map((u) => box(u, 1.55, u ? 3.9 : 6.6, 0.5, 12)),
  ...PALMS.map(([u, w]) => box(u, w, 0.45, 0.4, 6)),
  ...PILLARS.map(([u, w]) => box(u, w, 0.5, 0.3, 6)),
  ...Object.values(POSTS).map(([u, w]) => box(u, w, 0.32, 0.32, 1.9)),
];

/** From where any of it is drawn: the whole east of the city, which it stands
 *  over. Not from the avenue, where the film goes: it is behind the plaza. */
export const seenFrom = (x, z) => x > 118 && Math.hypot(x - TOWER[0], z - TOWER[2]) < 460;
/** And its guards. */
export const nearIt = (x, z) => Math.hypot(x - TOWER[0], z - TOWER[2]) < 85;
