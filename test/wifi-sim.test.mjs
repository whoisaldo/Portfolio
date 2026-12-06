// test/wifi-sim.test.mjs: the two engines of "Break the Wi-Fi", Eternal
// Monitor's frame reassembly from v0.3.4 and from v0.3.6 compiled to
// WebAssembly (scripts/wifi-sim), run here as the figure runs them, for 120
// simulated seconds, and counted by the figure's own rules (wifi-model.js).
//
// With seed 0 the engines draw the project's own random stream, so they must
// repeat what its test (proto/tests/wifi_repair_sim.rs) recorded for the
// change: 148 of 390 keyframes complete before and a longest freeze of 3.4 s;
// 394 of 399 and 0.61 s after. Each preset then runs on three other seeds,
// and the table it prints is the one the figure's numbers come from.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { engineFrom } from "../src/front/wifi-engine.js";
import { PRESETS, advanceSide, newSide, openGap } from "../src/front/wifi-model.js";

const SECONDS = 120;
const load = async (name) => engineFrom(await readFile(new URL(`../src/assets/wifi-sim/${name}.wasm`, import.meta.url)));
const engines = { before: await load("before"), after: await load("after") };

/** Runs one engine as the page does, a 60th of a second at a time. */
function run(engine, seed, loss, held) {
  engine.start(seed, loss, held);
  const side = newSide();
  let first = null;
  for (let f = 1; f <= SECONDS * 60; f++) {
    const t = Math.round((f * 1e6) / 60);
    const settled = engine.advance(t);
    for (let i = 4; first === null && i < settled.length; i += 5) if (settled[i]) first = settled[i - 1];
    advanceSide(side, settled, t);
  }
  const { tally } = side;
  return { whole: tally.whole, keyframes: tally.keyframes, longest: tally.longest / 1e6, over: tally.over, first, open: openGap(side), totals: engine.totals() };
}

const row = (r) => `${r.whole} of ${r.keyframes}, longest ${r.longest.toFixed(2)} s, ${r.over} over 1 s`;

/** The figure's longest freeze is the project's own measure: the longest
 *  time between two frames shown. The engine counts a gap when it closes,
 *  and counts the wait for the first frame as one; the figure also counts
 *  the gap still open at the end, and not that wait. So they agree unless
 *  the wait was the longest the engine saw, and then the figure's is
 *  shorter than the wait. */
function sameLongest(r, what) {
  const gap = Math.max(r.totals[4], r.open);
  if (r.first < gap) assert.equal(r.longest, gap > 100_000 ? gap / 1e6 : 0, what);
  else assert.ok(r.longest * 1e6 <= r.first, `${what}: ${r.longest} s, the first picture at ${r.first} us`);
}

test("with the project's own random stream, each engine repeats what the project recorded", () => {
  const runs = [run(engines.before, 0, 10, 30), run(engines.after, 0, 10, 30)];
  runs.forEach((r, i) => sameLongest(r, `seed 0, ${i ? "after" : "before"}`));
  const [before, after] = runs.map((r) => r.totals);
  // Frames, keyframes sent, keyframes complete, longest time between
  // decodable frames.
  assert.deepEqual([before[0], before[1], before[2], Math.round(before[4] / 1e5) / 10], [7201, 390, 148, 3.4]);
  assert.deepEqual([after[0], after[1], after[2], Math.round(after[4] / 1e4) / 100], [7201, 399, 394, 0.61]);
});

test("the site serves Eternal Monitor's MIT notice with the binaries, at /licenses/eternal-monitor.txt", async () => {
  const text = await readFile(new URL("../public/licenses/eternal-monitor.txt", import.meta.url), "utf8");
  const words = text.replace(/\s+/g, " ");
  assert.match(text, /^MIT License\n/);
  assert.match(text, /^Copyright \(c\) 2026 Sideband Studio$/m);
  assert.ok(
    words.includes(
      "Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the \"Software\"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions: The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.",
    ),
    "the permission notice",
  );
  assert.ok(words.includes('THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND'), "the disclaimer");
});

for (const preset of PRESETS) {
  test(`${preset.name} (${preset.loss}% lost, ${preset.held}% held up), 120 s on three seeds`, (t) => {
    for (const seed of [1, 2, 3]) {
      const before = run(engines.before, seed, preset.loss, preset.held);
      const after = run(engines.after, seed, preset.loss, preset.held);
      t.diagnostic(`seed ${seed}: 0.3.4 ${row(before)} | 0.3.6 ${row(after)}`);
      sameLongest(before, `seed ${seed}, before`);
      sameLongest(after, `seed ${seed}, after`);
      if (preset.loss === 0) {
        // Nothing to repair: both receivers see the same stream.
        assert.deepEqual(before, after, `seed ${seed}`);
        continue;
      }
      assert.ok(before.whole / before.keyframes <= after.whole / after.keyframes, `seed ${seed} keyframes`);
      assert.ok(before.longest >= after.longest, `seed ${seed} longest freeze`);
      assert.ok(before.over >= after.over, `seed ${seed} freezes over 1 s`);
      if (preset.name === "Bad Wi-Fi") {
        // The case the project measured: clearly worse before, as recorded.
        assert.ok(before.whole < before.keyframes / 2 && after.whole >= after.keyframes * 0.95, `seed ${seed}: ${row(before)} | ${row(after)}`);
        assert.ok(before.longest > 2 && after.longest < 1, `seed ${seed}: ${row(before)} | ${row(after)}`);
        assert.ok(before.over >= 10 && after.over === 0, `seed ${seed}: ${row(before)} | ${row(after)}`);
      }
    }
  });
}
