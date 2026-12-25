// src/front/road.js: the work history as a road at night.
//
// Seen from straight above, the S6 stays where it is in the window and the
// road goes by under it: the companies' names, painted on it as large as a
// lane's own lettering, and at each one what the job was. Scrolling drives.
// The car slows into a stop, waits there for the first half of the scroll to
// the next, and pulls away. Its headlights are in the canvas
// (src/three/teardown/beams.js); this moves the page's own words.

// How much of the way from one stop to the next is spent at a stop, and how
// much more of that the last one gets, for the hood to go up and come down.
const REST = 0.52;
const LAST = 1.2;
// Then the car drives off down the page and the last stop is left behind in
// the dark (story.js has the car's side of this).
export const LEAVES = 0.95;
const BEHIND = 0.4;
// How far apart two stops are, in windows.
const APART = 1.2;

const clamp = (n) => Math.min(1, Math.max(0, n));
const ease = (t) => t * t * (3 - 2 * t);

/** Which stop the car is at, `p` of the way down a road of `n`: a whole
 *  number at a stop, between two on the way, and a little past the last. `pace` is how fast it is going,
 *  0 to 1. */
export function drive(p, n) {
  const at = Math.min(n - 1, Math.max(0, clamp(p) * (n - 1 + REST + LAST) - REST / 2));
  const stop = Math.floor(at);
  const t = clamp((at - stop - REST / 2) / (1 - REST));
  const off = BEHIND * ease(clamp((p - LEAVES) / (1 - LEAVES)));
  return { at: stop + ease(t) + off, pace: 4 * t * (1 - t) };
}

/** How far down the road stop `i` of `n` is, in the middle of its rest. */
export const stopAt = (i, n) => (i + REST / 2) / (n - 1 + REST + LAST);

/** The road's words in `section`, moved to where the drive is. */
export function createRoad(section) {
  const signs = [...section.querySelectorAll("[data-sign]")];
  const stops = [...section.querySelectorAll("[data-stop]")];
  const links = [...section.querySelectorAll("[data-to]")];
  let sized = "";
  let drawn = -1;

  // A name too long for the window is set smaller, and then as tall as the
  // rest, the way lettering on a road is: stretched along it.
  const measure = (width, view) => {
    const key = `${width},${view}`;
    if (key === sized) return;
    sized = key;
    drawn = -1;
    const size = (el) => parseFloat(getComputedStyle(el).fontSize);
    const tall = signs.map((sign) => Math.min(2.4, size(sign) / size(sign.firstElementChild)));
    signs.forEach((sign, i) => sign.style.setProperty("--tall", tall[i].toFixed(3)));
  };

  return {
    count: stops.length,
    /** Which stop `el` belongs to, or -1. */
    stopOf: (el) => stops.findIndex((stop) => stop.contains(el)),
    linkOf: (el) => links.findIndex((link) => link.contains(el)),
    span: (view) => view * APART,
    move(at, width, view) {
      measure(width, view);
      if (at === drawn) return;
      drawn = at;
      const here = Math.min(stops.length - 1, Math.round(at));
      stops.forEach((stop, i) => {
        const away = i - at;
        const y = `translate3d(0, ${(away * view * APART).toFixed(1)}px, 0)`;
        const sign = signs[i];
        sign.style.visibility = Math.abs(away) < 1 ? "visible" : "hidden";
        if (Math.abs(away) < 1) sign.style.transform = y;
        // Behind the car it is dark.
        sign.style.opacity = clamp(1 + (away + 0.04) / 0.2).toFixed(3);
        const shown = clamp(1.15 - Math.abs(away) / 0.13);
        stop.style.opacity = shown.toFixed(3);
        // Out of sight, not out of the page: a keyboard still gets to it.
        stop.toggleAttribute("data-far", shown < 0.5);
        if (shown > 0) stop.style.transform = y;
        if (links[i]) {
          if (i === here) links[i].setAttribute("aria-current", "true");
          else links[i].removeAttribute("aria-current");
        }
      });
    },
    undo() {
      for (const el of [...signs, ...stops]) for (const name of ["transform", "opacity", "visibility"]) el.style.removeProperty(name);
      for (const stop of stops) stop.removeAttribute("data-far");
      for (const link of links) link.removeAttribute("aria-current");
      sized = "";
    },
  };
}
