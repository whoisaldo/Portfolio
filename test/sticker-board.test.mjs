// test/sticker-board.test.mjs: the arithmetic and the words behind "Leave
// a sticker" (src/front/sticker-board.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_LINE, KINDS, OFFLINE_LINE, ON_LID, afterPost, drawnAt, lidPoint, ordered, randomSpot, readBoard, tiltOf } from "../src/front/sticker-board.js";

const lid = { left: 100, top: 2000, width: 640, height: 400 };

test("a point on the lid is its fraction of the lid's width and height", () => {
  assert.deepEqual(lidPoint(420, 2200, lid), { x: 0.5, y: 0.5 });
  assert.deepEqual(lidPoint(164, 2100, lid), { x: 0.1, y: 0.25 });
  // Rounded to four places.
  assert.deepEqual(lidPoint(101 + 640 / 3, 2000 + 400 / 3, lid), { x: 0.3349, y: 0.3333 });
});

test("the page keeps a sticker within x 0.08 to 0.92 and y 0.12 to 0.88, inside the backend's 0.05 to 0.95", () => {
  assert.deepEqual(ON_LID, { x: [0.08, 0.92], y: [0.12, 0.88] });
});

test("a point nearer an edge is moved in to x 0.08 to 0.92 and y 0.12 to 0.88", () => {
  assert.deepEqual(lidPoint(100, 2000, lid), { x: 0.08, y: 0.12 });
  assert.deepEqual(lidPoint(740, 2400, lid), { x: 0.92, y: 0.88 });
  assert.deepEqual(lidPoint(-500, 9000, lid), { x: 0.08, y: 0.88 });
  assert.deepEqual(lidPoint(110, 2390, lid), { x: 0.08, y: 0.88 });
  // Only the axis that is past its limit moves.
  assert.deepEqual(lidPoint(420, 2010, lid), { x: 0.5, y: 0.12 });
  assert.deepEqual(lidPoint(730, 2200, lid), { x: 0.92, y: 0.5 });
  // At the limits themselves, nothing moves.
  assert.deepEqual(lidPoint(100 + 0.08 * 640, 2000 + 0.12 * 400, lid), { x: 0.08, y: 0.12 });
  assert.deepEqual(lidPoint(100 + 0.92 * 640, 2000 + 0.88 * 400, lid), { x: 0.92, y: 0.88 });
});

test("a sticker from the backend nearer an edge is drawn at the nearest point in that range", () => {
  assert.deepEqual(drawnAt({ x: 0.5, y: 0.5 }), { x: 0.5, y: 0.5 });
  assert.deepEqual(drawnAt({ x: 0.05, y: 0.05 }), { x: 0.08, y: 0.12 });
  assert.deepEqual(drawnAt({ x: 0.95, y: 0.95 }), { x: 0.92, y: 0.88 });
  assert.deepEqual(drawnAt({ x: 0.06, y: 0.4 }), { x: 0.08, y: 0.4 });
  assert.deepEqual(drawnAt({ x: 0.3, y: 0.9 }), { x: 0.3, y: 0.88 });
  assert.deepEqual(drawnAt({ x: 0.08, y: 0.88 }), { x: 0.08, y: 0.88 });
});

test("a tilt is a whole number from -12 to 12, every one of them reachable", () => {
  assert.equal(tiltOf(() => 0), -12);
  assert.equal(tiltOf(() => 0.5), 0);
  assert.equal(tiltOf(() => 0.9999999), 12);
  const seen = new Set();
  for (let i = 0; i < 2000; i++) {
    const r = tiltOf();
    assert.ok(Number.isInteger(r) && r >= -12 && r <= 12, String(r));
    seen.add(r);
  }
  assert.equal(seen.size, 25);
});

test("a random spot is inside x 0.08 to 0.92 and y 0.12 to 0.88", () => {
  assert.deepEqual(randomSpot(() => 0), { x: 0.08, y: 0.12 });
  assert.deepEqual(randomSpot(() => 0.5), { x: 0.5, y: 0.5 });
  for (let i = 0; i < 2000; i++) {
    const { x, y } = randomSpot();
    assert.ok(x >= 0.08 && x <= 0.92 && y >= 0.12 && y <= 0.88, `${x}, ${y}`);
  }
});

test("the stickers are drawn oldest first, the given order kept between equals", () => {
  const list = [
    { id: "c", at: "2026-12-05T10:00:02Z" },
    { id: "a", at: "2026-12-05T10:00:00Z" },
    { id: "b1", at: "2026-12-05T10:00:01Z" },
    { id: "none", at: "" },
    { id: "b2", at: "2026-12-05T10:00:01.000Z" },
  ];
  assert.deepEqual(ordered(list).map((s) => s.id), ["a", "b1", "b2", "c", "none"]);
  // Already in order, nothing moves.
  const sorted = ordered(list);
  assert.deepEqual(ordered(sorted), sorted);
});

test("the board is read as the contract's shape, and anything else is nothing", () => {
  const good = { id: "1", kind: "lgtm", x: 0.5, y: 0.5, r: -3, at: "2026-12-05T10:00:01Z" };
  const older = { id: "0", kind: "wave", x: 0.05, y: 0.95, r: 15, at: "2026-12-05T10:00:00Z" };
  assert.deepEqual(readBoard({ stickers: [good, older], total: 41 }), { stickers: [older, good], total: 41 });
  assert.deepEqual(readBoard({ stickers: [], total: 0 }), { stickers: [], total: 0 });
  for (const body of [null, {}, { stickers: [] }, { stickers: {}, total: 1 }, { stickers: [], total: -1 }, { stickers: [], total: 1.5 }, "x"]) {
    assert.equal(readBoard(body), null, JSON.stringify(body));
  }
  // A sticker that is not one is left out, the rest kept.
  const bad = [
    { ...good, kind: "rocket" },
    { ...good, x: 0.01 },
    { ...good, y: 1 },
    { ...good, r: 16 },
    { ...good, x: "0.5" },
    { ...good, r: NaN },
    null,
  ];
  assert.deepEqual(readBoard({ stickers: [...bad, good], total: 8 }).stickers, [good]);
});

test("every kind is one of the contract's ten", () => {
  assert.deepEqual(KINDS, ["lgtm", "ship-it", "works", "hello", "ok", "star", "heart", "coffee", "cars", "wave"]);
});

test("the line under the sheet says what each answer meant", () => {
  assert.equal(FIRST_LINE, "Pick a sticker and put it on the lid. It stays for everyone.");
  assert.equal(OFFLINE_LINE, "The sticker board is offline right now.");
  assert.deepEqual(afterPost(201, { sticker: {}, left: 2 }), { keep: true, closed: false, line: "Stuck. 2 more today." });
  assert.deepEqual(afterPost(201, { sticker: {}, left: 1 }), { keep: true, closed: false, line: "Stuck. 1 more today." });
  assert.deepEqual(afterPost(201, { sticker: {}, left: 0 }), { keep: true, closed: true, line: "That's your three for today." });
  assert.deepEqual(afterPost(201, null), { keep: true, closed: false, line: "Stuck." });
  const said = "You have placed three stickers today.";
  assert.deepEqual(afterPost(429, { error: said, left: 0 }), { keep: false, closed: true, line: said });
  assert.deepEqual(afterPost(429, null), { keep: false, closed: true, line: "No more stickers today." });
  for (const status of [0, 400, 403, 500, 503]) {
    assert.deepEqual(afterPost(status, { error: "Something." }), { keep: false, closed: false, line: "That didn't stick. Try again." });
  }
});
