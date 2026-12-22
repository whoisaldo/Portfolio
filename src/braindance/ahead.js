// src/braindance/ahead.js: what driving needs, fetched before it is asked for.
//
// For the hero's button (src/components/DriveButton.jsx): the braindance's
// code, free roam's, and the map of the streets. The city's own files are
// the page's and already here. Everything keeps its own promise, so the
// braindance finds each done or under way; one that fails is asked for again
// there.
import { loadWorld } from "../world/load";

export function prepareDrive() {
  return Promise.allSettled([
    import("./Braindance"),
    import("./engine.js"),
    import("./roam/roam.js").then((m) => m.preloadRoam()),
    import("./holocall.js").then((m) => m.preloadHolocall()),
    loadWorld("high"),
  ]);
}
