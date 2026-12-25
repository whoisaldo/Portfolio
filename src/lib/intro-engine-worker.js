// src/lib/intro-engine-worker.js: the film's engines and tyres, off the page's
// own thread: a quarter of a second's work the first picture would wait for.
import { CUT } from "./intro-cut.js";
import { samplesOf, vehicles } from "./intro-engine.js";

self.onmessage = ({ data: { rate, tape } }) => {
  for (const [name, spec] of Object.entries(vehicles(CUT))) {
    const samples = samplesOf(rate, spec, tape);
    self.postMessage({ name, samples }, [samples.buffer]);
  }
  self.close();
};
