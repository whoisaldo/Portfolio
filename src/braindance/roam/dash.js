// src/braindance/roam/dash.js: the S4's gear and revs, as the bar and the
// engine's sound read them. The car says both itself; one that does not is
// read off its speed (gearing, src/braindance/sounds.js).
import { gearing } from "../sounds.js";

/** The gear as the bar shows it ("1" to "6", or "R"), and the revs. */
export function dash(car) {
  const told = gearing(car.v);
  const back = car.gear === undefined ? car.v < -0.3 : car.gear === 0;
  return { gear: back ? "R" : String(car.gear ?? told.gear), rpm: car.rpm ?? told.rpm };
}

// Where each of the bar's segments lights: ten from idle up to the red, and
// the two in it.
export const RED_LINE = 6400;
const LIT_AT = [...Array.from({ length: 10 }, (_, i) => 900 + i * 550), RED_LINE, 6700];
export const SEGMENTS = LIT_AT.length;
export const isRed = (i) => LIT_AT[i] >= RED_LINE;
/** How many segments are lit at `rpm`. */
export const revsLit = (rpm) => LIT_AT.filter((at) => rpm >= at).length;

// The Sandevistan's charge, as a spine: how many of its bars are lit, a bar
// going out only once all of its share is spent.
export const VERTEBRAE = 9;
export const spineLit = (charge) => Math.ceil(Math.min(1, Math.max(0, charge)) * VERTEBRAE - 1e-6);
