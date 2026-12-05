// src/front/wifi-engine.js: one of the two engines of "Break the Wi-Fi", the
// app's frame reassembly on the network model of its Wi-Fi test, compiled to
// WebAssembly by scripts/wifi-sim/build.sh. The figure loads one per iPad;
// test/wifi-sim.test.mjs runs both in Node. Shares are in percent.

const EMPTY = new Float64Array(0);

/** An engine from the bytes of its .wasm file. */
export async function engineFrom(bytes) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const e = instance.exports;
  return {
    /** A run from simulated time 0, its random choices drawn from `seed`. */
    start(seed, loss, held) {
      if (!e.start(seed, loss / 100, held / 100)) throw new Error("The engine's clock does not work in this build.");
    },
    setNetwork(loss, held) {
      e.set_network(loss / 100, held / 100);
    },
    /** Runs to `until` (us) and returns the frames whose fates became known,
     *  five numbers each (see wifi-model.js). Read it before the next call. */
    advance(until) {
      const n = e.advance(until);
      return n ? new Float64Array(e.memory.buffer, e.settled(), n * 5) : EMPTY;
    },
    /** The whole run's counts as the project's test counts them: frames,
     *  keyframes sent, keyframes complete, frames decodable, longest time
     *  between decodable frames (us). */
    totals() {
      return [0, 1, 2, 3, 4].map((i) => e.total(i));
    },
  };
}

/** An engine from its file's address. */
export async function loadEngine(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url}: ${res.status}`);
  return engineFrom(await res.arrayBuffer());
}
