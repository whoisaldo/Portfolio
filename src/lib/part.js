// src/lib/part.js: a part of the site in a file of its own, drawn at once
// when that file is already in.
//
// React draws a lazy part twice, its fallback and then the part, even when
// the file has come. And it holds the second back until 300 ms after the
// first (FALLBACK_THROTTLE_MS), so that a page of many parts does not
// flicker. Here that was 300 ms of an empty window at the start of every
// visit, with all of the page's code there. So a page asks for its parts
// before it draws (`ask`), and one that is in is drawn the first time.
import { lazy } from "react";

/** `lazy(load)`, with `ask()` to start on the file and hear when it is in. */
export function part(load) {
  let module = null;
  let coming = null;
  const ask = () => {
    coming ??= load().then(
      (loaded) => (module = loaded),
      (error) => {
        coming = null;
        throw error;
      },
    );
    return coming;
  };
  // One already on its way may only have been asked for in case it was wanted
  // (stale-build.js), so if that fails it is asked for again.
  const want = () => (coming ? coming.catch(ask) : ask());
  const Part = lazy(() => (module ? { then: (done) => done(module) } : want()));
  Part.ask = ask;
  return Part;
}
