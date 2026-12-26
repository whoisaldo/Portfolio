// src/front/early.js: the homepage's cars, asked for before the code that
// draws them has come.
//
// The deployed page asks for them itself, in its head, once its first picture
// is in (scripts/static-pages.mjs, homeHints), and leaves the request here for
// the scene to read. A page that did not, or whose request came to nothing,
// asks when the scene does.
import carsUrl from "../assets/front/cars.bin.gz?url";

/** A promise of the response. Aborting `signal` stops it. */
export function askForCars(signal) {
  const early = window.early?.cars;
  if (!early) {
    // And the page need not ask later.
    if (window.early) window.early.asked = true;
    return fetch(carsUrl, { signal, priority: "low" });
  }
  // Its body is read once.
  delete window.early.cars;
  signal.addEventListener("abort", () => window.early.stop(), { once: true });
  return early;
}
