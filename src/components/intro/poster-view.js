// Where the lens is before the title's painting, and what lights it (poster.js
// draws it, by relief.js).
import { mix } from "./ink.js";
import { ncartAt } from "./overpass.js";

export const PAINTING = [1672, 941];
// How far the lens goes for the pointer: shares of the picture, for all of its
// depth. The nearest of the road moves forty pixels against the moon. (No
// further than the picture goes on past the frame: tested.)
const REACH = [0.03, 0.02];
const MOON = [1187 / 1672, 130 / 941];

/** Where the lens is: `gaze` where it looks (-1 to 1 each way), `open` how much
 *  of that there is yet, `gone` how far in the film has gone, 0 to 1. */
export function posterView(time, { gaze = [0, 0], open = 1, gone = 0 } = {}) {
  const idle = [Math.sin(time * 0.31) * 0.3, Math.sin(time * 0.23 + 1.1) * 0.3];
  const look = [0, 1].map((i) => (gaze[i] + idle[i]) * REACH[i] * open * (1 - 0.7 * gone));
  const rush = gone ** 1.15;
  const train = ncartAt(time);
  return {
    move: [look[0], look[1], 0.05 * open + 1.5 * rush],
    still: mix(0.25, 0.2, rush),
    centre: [mix(0.69, 0.735, rush), mix(0.5, 0.43, rush)],
    zoom: 1 + 0.06 * open + 0.42 * rush,
    alive: time,
    // The moon is behind them: only what turns up and away to it is lit.
    far: { at: [...MOON, -0.16], ink: "#bfe2ff", power: 0.75 * open, step: 0.34 },
    // And the train's lamp, on whatever it passes.
    lamp: train && { at: [train.x / PAINTING[0], train.y / PAINTING[1], 0.2], ink: "#ffe39a", power: 0.9 * train.power * open, step: 0.42, reach: 0.09 + 0.1 * train.size },
  };
}
