// src/front/shot-rows.js: how a project page's landscape screens fill its
// two-up grid (src/front/WorkPage.jsx). Kept apart so it can be tested.

/** True when the shot at `i` is a loop straight after a still: its moving version. */
export const pairedLoop = (list, i) => i > 0 && Boolean(list[i]?.video) && Boolean(list[i - 1]?.image);

/**
 * Which shots take a whole row of the two-up grid, in the manifest's order.
 * A still followed by its loop share a row, so the pair starts one. In each
 * run of other shots an odd number would leave a hole at the end, so the
 * run's first takes the whole row instead.
 */
export function wideShots(list) {
  const wide = new Set();
  let run = [];
  const close = () => {
    if (run.length % 2 === 1) wide.add(run[0]);
    run = [];
  };
  list.forEach((shot, i) => {
    if (pairedLoop(list, i)) return;
    if (pairedLoop(list, i + 1)) close();
    else run.push(shot);
  });
  close();
  return wide;
}

/**
 * True when every shot is a still cropped for the page, naming the whole
 * picture the viewer opens (`full`). Such crops are cut to what matters, not
 * to a device's shape, so the page keeps them in one two-up grid in the
 * manifest's order instead of sorting them into landscape and tall groups.
 * A list with a loop, or with any screen shown whole, is laid out as before.
 */
export const cropsOnly = (list) => list.length > 0 && list.every((shot) => Boolean(shot?.image && shot.full?.image));
