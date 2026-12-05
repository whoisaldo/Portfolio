// test/drag.test.mjs: the arithmetic behind the homepage's stickers and
// photos that can be picked up (src/front/drag.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { clampOffset, gestureLock, layoutOf, leanOf, overlapShare, readMoved, readTranslate, refit, throwOf, velocityOf, writeMoved } from "../src/front/drag.js";

test("the layout changes where the items change place, and only there", () => {
  assert.equal(layoutOf(320), "base");
  assert.equal(layoutOf(639), "base");
  assert.equal(layoutOf(640), "sm");
  assert.equal(layoutOf(1279), "sm");
  assert.equal(layoutOf(1280), "xl");
  assert.equal(layoutOf(2560), "xl");
});

test("an item is held inside the page on every side", () => {
  // A 60px item at 100,200 on a 1000 by 3000 page, sitting at offset 10,20.
  const rect = { left: 100, right: 160, top: 200, bottom: 260 };
  const at = { x: 10, y: 20 };
  const page = { width: 1000, height: 3000 };
  // Free to move inside.
  assert.deepEqual(clampOffset({ x: 300, y: 500 }, at, rect, page), { x: 300, y: 500 });
  // Far past the left and top edges: it stops at them.
  assert.deepEqual(clampOffset({ x: -5000, y: -5000 }, at, rect, page), { x: -90, y: -180 });
  // Far past the right and bottom: its right and bottom stop at the edges.
  assert.deepEqual(clampOffset({ x: 5000, y: 9000 }, at, rect, page), { x: 850, y: 2760 });
  // With room kept free at the edges.
  assert.deepEqual(clampOffset({ x: 5000, y: -5000 }, at, rect, page, 8), { x: 842, y: -172 });
});

test("an item wider than the page is held at the left", () => {
  const rect = { left: 0, right: 500, top: 0, bottom: 50 };
  assert.deepEqual(clampOffset({ x: 40, y: 0 }, { x: 0, y: 0 }, rect, { width: 300, height: 400 }), { x: 0, y: 0 });
});

test("velocity is read from the last moments of the drag", () => {
  assert.deepEqual(velocityOf([]), { x: 0, y: 0 });
  assert.deepEqual(velocityOf([{ t: 0, x: 0, y: 0 }]), { x: 0, y: 0 });
  const samples = [
    { t: 0, x: 0, y: 0 },
    { t: 500, x: 0, y: 0 },
    { t: 540, x: 40, y: 0 },
    { t: 580, x: 80, y: -20 },
  ];
  // Only the last 80ms count: 80px across and 20 up in 80ms.
  assert.deepEqual(velocityOf(samples), { x: 1, y: -0.25 });
  // A pause before letting go is no throw.
  assert.deepEqual(velocityOf([{ t: 0, x: 0, y: 0 }, { t: 400, x: 0, y: 0 }]), { x: 0, y: 0 });
});

test("a throw carries a short way, never far, and not at all with reduced motion", () => {
  assert.deepEqual(throwOf({ x: 0.1, y: 0.1 }), { x: 0, y: 0 });
  const small = throwOf({ x: 0.5, y: 0 });
  assert.ok(Math.abs(small.x - 60) < 1e-9 && small.y === 0);
  const big = throwOf({ x: 30, y: 40 });
  assert.ok(Math.abs(Math.hypot(big.x, big.y) - 160) < 1e-9);
  assert.ok(Math.abs(big.x / big.y - 0.75) < 1e-9, "in the direction of travel");
  assert.deepEqual(throwOf({ x: 30, y: 40 }, true), { x: 0, y: 0 });
});

test("the lean follows the travel, stays small, and is off with reduced motion", () => {
  assert.equal(leanOf(0), 0);
  assert.equal(leanOf(0.5), 3);
  assert.equal(leanOf(-0.5), -3);
  assert.equal(leanOf(10), 8);
  assert.equal(leanOf(-10), -8);
  assert.equal(leanOf(1, true), 0);
});

test("the visit remembers moved items in their layout, and nothing else", () => {
  const text = writeMoved({ "xl:sticker:claude": [12.4, -30.6], "xl:photo:aws": [0, 200] }, "xl");
  assert.deepEqual(readMoved(text, "xl"), { "xl:sticker:claude": [12, -31], "xl:photo:aws": [0, 200] });
  // Saved in another layout: nothing.
  assert.deepEqual(readMoved(text, "base"), {});
  // Missing, unreadable or malformed: nothing, and no error.
  for (const bad of [null, "", "{", "[]", "null", '{"layout":"xl"}', '{"layout":"xl","items":null}']) {
    assert.deepEqual(readMoved(bad, "xl"), {}, String(bad));
  }
  // Entries that are not an id and two numbers are dropped one by one.
  const mixed = JSON.stringify({
    layout: "xl",
    items: { good: [1, 2], "bad id": [1, 2], short: [1], words: ["1", 2], huge: [1e9, 0], nan: [null, 1] },
  });
  assert.deepEqual(readMoved(mixed, "xl"), { good: [1, 2] });
});

test("how much of the smaller item the other covers", () => {
  const a = { left: 0, right: 100, top: 0, bottom: 100 };
  // A 50px square half over the edge of a 100px one: half of it covered.
  assert.equal(overlapShare(a, { left: 75, right: 125, top: 0, bottom: 50 }), 0.5);
  assert.equal(overlapShare({ left: 75, right: 125, top: 0, bottom: 50 }, a), 0.5, "either way round");
  // Wholly on top: all of it.
  assert.equal(overlapShare(a, { left: 10, right: 40, top: 10, bottom: 40 }), 1);
  // Touching or apart: none.
  assert.equal(overlapShare(a, { left: 100, right: 150, top: 0, bottom: 50 }), 0);
  assert.equal(overlapShare(a, { left: 300, right: 350, top: 0, bottom: 50 }), 0);
  assert.equal(overlapShare(a, { left: 0, right: 0, top: 0, bottom: 0 }), 0);
});

test("a computed translate reads as two numbers", () => {
  assert.deepEqual(readTranslate("none"), { x: 0, y: 0 });
  assert.deepEqual(readTranslate(""), { x: 0, y: 0 });
  assert.deepEqual(readTranslate("4px"), { x: 4, y: 0 });
  assert.deepEqual(readTranslate("4.5px -2px"), { x: 4.5, y: -2 });
});

test("restored or resized, an item the layout does not show is forgotten and the rest are brought inside the page", () => {
  // The reviewer's case: a photo dropped at the right edge at 1440 wide sits
  // 63px past a 1280px page's edge once its column moves.
  const page = { width: 1280, height: 4000 };
  const boxes = {
    "photo:aws": { left: 1180, right: 1343, top: 300, bottom: 520 },
    "sticker:kiro": { left: 900, right: 980, top: 100, bottom: 180 },
  };
  const shown = new Set(["photo:aws", "sticker:kiro"]);
  const fit = (id, at) => {
    if (!shown.has(id)) return null;
    const c = clampOffset({ x: at[0], y: at[1] }, { x: at[0], y: at[1] }, boxes[id], page, 0);
    return [c.x, c.y];
  };
  const moved = { "photo:aws": [400, 20], "sticker:kiro": [-30, 12], "row:needle": [5, 5], "photo:gone": [1, 1] };
  const next = refit(moved, fit);
  assert.deepEqual(next, { "photo:aws": [337, 20], "sticker:kiro": [-30, 12] });
  // The order, which is the stacking order, is kept.
  assert.deepEqual(Object.keys(next), ["photo:aws", "sticker:kiro"]);
  // Nothing to change: the same object, so nothing renders again.
  assert.equal(refit(next, (id, at) => at), next);
  assert.deepEqual(refit({}, fit), {});
});

test("one gesture at a time on the whole board, ended from outside by a layout change", () => {
  const lock = gestureLock();
  const ended = [];
  const first = lock.begin((why) => ended.push(["first", why]));
  assert.ok(first);
  assert.equal(lock.busy, true);
  // A second finger, or a press on another item, gets nothing.
  assert.equal(lock.begin(() => ended.push(["second"])), null);
  // Released, the board is free again.
  lock.release(first);
  assert.equal(lock.busy, false);
  // A stale token frees nothing.
  const third = lock.begin((why) => ended.push(["third", why]));
  lock.release(first);
  assert.equal(lock.busy, true);
  // A layout change ends the gesture that is on, once.
  lock.abort();
  lock.abort();
  assert.deepEqual(ended, [["third", "abort"]]);
  assert.equal(lock.busy, false);
  lock.release(third);
  assert.ok(lock.begin(() => {}));
});
