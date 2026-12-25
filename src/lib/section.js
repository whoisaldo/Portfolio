// src/lib/section.js: the section being read, for the header.
//
// Chrome.jsx works it out as the page scrolls (it has the index down the
// right edge to light) and says so here; the header marks its own link by it.
import { useSyncExternalStore } from "react";

let current = null;
const subs = new Set();

export function setSection(id) {
  if (id === current) return;
  current = id;
  subs.forEach((fn) => fn());
}

const subscribe = (fn) => {
  subs.add(fn);
  return () => subs.delete(fn);
};

/** A section's id, or null away from the scrolling page. */
export const useSection = () => useSyncExternalStore(subscribe, () => current, () => null);
