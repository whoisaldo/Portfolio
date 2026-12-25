import test from "node:test";
import assert from "node:assert/strict";
import { trainAt } from "../src/world/ncart.js";

test("the train crosses one way, rests out of sight, and comes back the other", () => {
  const seen = [];
  for (let t = 0; t < 70; t += 0.25) {
    const at = trainAt(t, {});
    seen.push(at && { t, ...at });
  }
  const runs = seen.filter(Boolean);
  assert.deepEqual([...new Set(runs.map((r) => r.dir))].sort(), [-1, 1]);
  assert.ok(seen.some((s) => s === null), "it goes out of sight between runs");
  // Never a jump while it is in view, and always the way it faces.
  for (let i = 1; i < seen.length; i++) {
    const [a, b] = [seen[i - 1], seen[i]];
    if (!a || !b || a.dir !== b.dir) continue;
    assert.ok(Math.sign(b.x - a.x) === b.dir && Math.abs(b.x - a.x) < 3, `jump at ${b.t}`);
  }
  // Over the avenue, whole, on every run.
  for (const dir of [1, -1]) assert.ok(runs.some((r) => r.dir === dir && Math.abs(r.x) < 2));
});
