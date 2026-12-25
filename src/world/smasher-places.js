// src/world/smasher-places.js: where Adam Smasher stands: at the head of the
// steps to Arasaka's court, before its gates, facing the avenue. Plain numbers: the
// map's baker, the crowd and the tests read them.
export const SMASHER = { at: [22.6, 0.77, -490], faces: -Math.PI / 2 };
/** Where the court ends and its steps go down (x). */
export const STEPS = 20.22;
/** How far round him nobody else stands. */
export const BERTH = 5.4;
export const SMASHER_SOLIDS = [{ min: [21.85, 0, -490.95], max: [23.4, 4, -489.05] }];
/** A flat list of people (x, y, z, the way they look, a pose) without the
 *  ones who would be standing under him. */
export const clearOfHim = (stand) => {
  const out = [];
  for (let i = 0; i + 4 < stand.length; i += 5) if (Math.hypot(stand[i] - SMASHER.at[0], stand[i + 2] - SMASHER.at[2]) > BERTH) out.push(...stand.slice(i, i + 5));
  return out;
};
