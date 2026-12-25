// src/braindance/engine-loops-worker.js: the drive's engine loops, made off the
// page's own thread (engine-loops.js).
import { LOOPS, heldLoop } from "./engine-loops.js";

self.onmessage = ({ data: { rate, tape } }) => {
  for (let n = 0; n < LOOPS; n++) {
    const samples = heldLoop(n, rate, tape);
    self.postMessage({ n, samples }, [samples.buffer]);
  }
  self.close();
};
