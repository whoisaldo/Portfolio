// test/gpu-idle.test.mjs: waiting for the graphics card behind the loading
// screen (src/world/gpu-idle.js).
import test from "node:test";
import assert from "node:assert/strict";
import { gpuIdle } from "../src/world/gpu-idle.js";

const card = (reachedAfter, { lost = false, none = false } = {}) => {
  const seen = { looks: 0, flushed: 0, deleted: 0, clock: 0 };
  const gl = {
    SYNC_GPU_COMMANDS_COMPLETE: 1, SYNC_STATUS: 2, SIGNALED: 3, UNSIGNALED: 4,
    fenceSync: () => (none ? null : {}),
    flush: () => seen.flushed++,
    isContextLost: () => lost,
    getSyncParameter: () => (++seen.looks >= reachedAfter ? 3 : 4),
    deleteSync: () => seen.deleted++,
  };
  const wait = async (ms) => void (seen.clock += ms);
  return { gl, seen, options: { wait, now: () => seen.clock } };
};

test("it looks until the card has come to the mark, and tidies up", async () => {
  const { gl, seen, options } = card(5);
  assert.equal(await gpuIdle(gl, options), true);
  assert.deepEqual([seen.looks, seen.flushed, seen.deleted], [5, 1, 1]);
});

test("it never waits for good: not on a slow card, a lost one, or for somebody who left", async () => {
  const slow = card(Infinity);
  assert.equal(await gpuIdle(slow.gl, { ...slow.options, most: 3000 }), false);
  assert.ok(slow.seen.clock >= 3000 && slow.seen.clock < 3200);
  const lost = card(1, { lost: true });
  assert.equal(await gpuIdle(lost.gl, lost.options), false);
  const left = card(Infinity);
  assert.equal(await gpuIdle(left.gl, { ...left.options, stop: () => left.seen.looks > 2 }), false);
  for (const { seen } of [slow, lost, left]) assert.equal(seen.deleted, 1);
  const none = card(1, { none: true });
  assert.equal(await gpuIdle(none.gl, none.options), false);
});
