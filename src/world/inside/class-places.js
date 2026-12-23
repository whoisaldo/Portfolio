// src/world/inside/class-places.js: where things are in the class at Arasaka
// Academy, for what is walked round (plans.js) and what is drawn. From the open
// floor behind the seats, metres: the teacher at the far end (-z), the doors
// behind one's back (+z), palms behind glass on either side.
export const HALL = { x: 11, back: -15, front: 7, tall: 9.4 };
export const GLASS = { low: 1.5, high: 6.1, z0: -13.4, z1: 3.6 };
/** The dark floor the seats stand on, its corners cut, and its line of light. */
export const PIT = { x: 8.6, z0: -12.4, z1: -1.4, cut: 1.5 };
const ROWS = [-3.1, -5.3, -7.5, -9.7];
const COLUMNS = [-6.4, -3.2, 0, 3.2, 6.4];
/** David's, in the last row, and Katsuo's next to it. */
export const DAVIDS = [3.2, ROWS[0]];
export const KATSUOS = [0, ROWS[0]];
const is = ([x, z], [a, b]) => x === a && z === b;
export const SEATS = ROWS.flatMap((z) => COLUMNS.map((x) => [x, z]));
export const STUDENTS = SEATS.filter((s) => !is(s, DAVIDS) && !is(s, KATSUOS));
/** How a seat lies: its pan, and its back leaning away from the teacher. */
export const PAN = 0.44;
export const TEACHER = { at: [0, 0.2, -13.1], size: 12.5 };
