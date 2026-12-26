// src/three/teardown/slices.js: long work in short turns, so the page can
// draw and answer in between.

// A turn at the back of the browser's queue. Not a timer: those are held back
// to 4 ms each once they are nested, and to a second in a hidden tab.
export const turn = () =>
  new Promise((go) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      go();
    };
    port2.postMessage(0);
  });

/** A generator's work straight through, for who can wait for it. */
export const drain = (steps) => {
  let step;
  do { step = steps.next(); } while (!step.done);
  return step.value;
};

/** `pace()`, awaited between pieces of work, gives the page a turn once
 *  `budget` ms have gone since the last, and rejects once `signal` aborts.
 *  `pace.run(steps)` runs a generator that way and resolves to what it
 *  returns. */
export function createPace({ budget = 8, signal } = {}) {
  let from = 0;
  const pace = async () => {
    if (performance.now() - from >= budget) {
      await turn();
      from = performance.now();
    }
    signal?.throwIfAborted();
  };
  pace.run = async (steps) => {
    for (;;) {
      await pace();
      const step = steps.next();
      if (step.done) return step.value;
    }
  };
  return pace;
}

/** When the browser has nothing better to do, or soon anyway. */
export const idle = () =>
  new Promise((go) => {
    if (typeof requestIdleCallback === "function") requestIdleCallback(go, { timeout: 600 });
    else setTimeout(go, 50);
  });
