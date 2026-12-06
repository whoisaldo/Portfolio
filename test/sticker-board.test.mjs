// test/sticker-board.test.mjs: the arithmetic and the words behind "Leave
// a sticker" (src/front/sticker-board.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST_LINE, KINDS, MOST, OFFLINE_LINE, ON_LID, afterPost, drawnAt, latest, lidPoint, onLid, ordered, randomSpot, readBoard, tiltOf, unique } from "../src/front/sticker-board.js";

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
  const { at: _, ...timeless } = good;
  const bad = [
    timeless,
    { ...good, at: "" },
    { ...good, at: "tomorrow" },
    { ...good, at: 17 },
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

const saved = { id: "5f0c", kind: "heart", x: 0.4, y: 0.6, r: -7, at: "2026-12-05T10:00:00Z" };
const FAILED = { keep: false, closed: false, line: "That didn't stick. Try again." };

test("the line under the sheet says what each answer meant", () => {
  assert.equal(FIRST_LINE, "Pick a sticker and put it on the lid. It stays for everyone.");
  assert.equal(OFFLINE_LINE, "The sticker board is offline right now.");
  assert.deepEqual(afterPost(201, { sticker: saved, left: 2 }), { keep: true, closed: false, line: "Stuck. 2 more today.", sticker: saved });
  assert.deepEqual(afterPost(201, { sticker: saved, left: 1 }), { keep: true, closed: false, line: "Stuck. 1 more today.", sticker: saved });
  assert.deepEqual(afterPost(201, { sticker: saved, left: 0 }), { keep: true, closed: true, line: "That's your three for today.", sticker: saved });
  const said = "You have placed three stickers today.";
  assert.deepEqual(afterPost(429, { error: said, left: 0 }), { keep: false, closed: true, line: said });
  for (const status of [0, 400, 403, 500, 503]) assert.deepEqual(afterPost(status, { error: "Something." }), FAILED);
});

test("a 201 counts only with a sticker in the contract's shape and a whole left of zero or more", () => {
  for (const body of [
    null,
    {},
    "x",
    { left: 2 },
    { sticker: saved },
    { sticker: {}, left: 2 },
    { sticker: saved, left: -1 },
    { sticker: saved, left: 1.5 },
    { sticker: saved, left: "2" },
    { sticker: { ...saved, kind: "rocket" }, left: 2 },
    { sticker: { ...saved, x: 0.01 }, left: 2 },
    { sticker: { ...saved, y: "0.5" }, left: 2 },
    { sticker: { ...saved, r: 16 }, left: 2 },
    { sticker: { ...saved, id: { toString: "no" } }, left: 2 },
    { sticker: { ...saved, id: undefined }, left: 2 },
    // The contract's sticker carries a time.
    { sticker: { ...saved, at: undefined }, left: 2 },
    { sticker: { ...saved, at: null }, left: 2 },
    { sticker: { ...saved, at: "" }, left: 2 },
    { sticker: { ...saved, at: "tomorrow" }, left: 2 },
    { sticker: { ...saved, at: 17 }, left: 2 },
    { sticker: { ...saved, at: {} }, left: 2 },
  ]) {
    assert.deepEqual(afterPost(201, body), FAILED, JSON.stringify(body));
  }
});

test("a 429 without a sentence says that's your three, and the backend's sentence is at most 160 characters", () => {
  const three = { keep: false, closed: true, line: "That's your three for today." };
  for (const body of [null, {}, { error: "" }, { error: "   " }, { error: 7 }, { left: 0 }]) assert.deepEqual(afterPost(429, body), three, JSON.stringify(body));
  const long = "x".repeat(400);
  assert.equal(afterPost(429, { error: long, left: 0 }).line, "x".repeat(160));
  // Characters, not UTF-16 halves: an emoji at the cut is kept whole or left out.
  const line = afterPost(429, { error: `${"a".repeat(159)}😀😀`, left: 0 }).line;
  assert.equal([...line].length, 160);
  assert.ok(line.endsWith("😀"));
  // Shown as text: the sentence is passed on as it is, markup and all.
  assert.equal(afterPost(429, { error: "<b>no</b>", left: 0 }).line, "<b>no</b>");
});

test("an id is kept once, its newest record, when the board is read and when a placement comes back", () => {
  const at = (i) => new Date(Date.UTC(2026, 11, 5) + i * 1000).toISOString();
  const rec = (id, i, kind = KINDS[i % 10]) => ({ id, kind, x: 0.5, y: 0.5, r: 0, at: at(i) });
  // Sixty records, fifty-nine of them one id: two stickers.
  const sixty = [rec("a", 0), ...Array.from({ length: 59 }, (_, i) => rec("b", i + 1))];
  const read = readBoard({ stickers: sixty, total: 60 });
  assert.deepEqual(read.stickers.map((s) => [s.id, s.at]), [["a", at(0)], ["b", at(59)]]);
  // Out of order, still the newest record of each.
  assert.deepEqual(readBoard({ stickers: [...sixty].reverse(), total: 60 }).stickers.map((s) => [s.id, s.at]), [["a", at(0)], ["b", at(59)]]);
  // Kept once before the newest sixty are taken: sixty distinct stickers
  // survive even with duplicates among a longer list.
  const long = [...Array.from({ length: 80 }, (_, i) => rec(`s${i}`, i)), ...Array.from({ length: 20 }, (_, i) => rec(`s${79 - i}`, 80 + i))];
  const kept = readBoard({ stickers: long, total: 100 }).stickers;
  assert.equal(kept.length, 60);
  assert.equal(new Set(kept.map((s) => s.id)).size, 60);
  // A placement coming back with an id already on the lid: the older one leaves.
  assert.deepEqual(unique([rec("a", 0), rec("b", 1), rec("c", 2), rec("b", 3)]).map((s) => s.id), ["a", "c", "b"]);
  assert.deepEqual(unique([rec("a", 0)]).map((s) => s.id), ["a"]);
});

test("the board keeps only the newest sixty, and a placement past sixty makes the oldest leave", () => {
  assert.equal(MOST, 60);
  const many = Array.from({ length: 1507 }, (_, i) => ({ id: `s${i}`, kind: KINDS[i % 10], x: 0.5, y: 0.5, r: 0, at: new Date(Date.UTC(2026, 11, 5) + i * 1000).toISOString() }));
  const read = readBoard({ stickers: many, total: 1507 });
  assert.equal(read.stickers.length, 60);
  assert.equal(read.stickers[0].id, "s1447");
  assert.equal(read.stickers.at(-1).id, "s1506");
  assert.equal(read.total, 1507);
  // Out of order, still the newest sixty, oldest first.
  const shuffled = [...many].reverse();
  assert.deepEqual(readBoard({ stickers: shuffled, total: 1507 }).stickers.map((s) => s.id), read.stickers.map((s) => s.id));
  assert.deepEqual(latest([...read.stickers, { id: "new" }]).map((s) => s.id), [...read.stickers.slice(1).map((s) => s.id), "new"]);
  assert.deepEqual(latest(read.stickers.slice(0, 5)), read.stickers.slice(0, 5));
});

test("a point is on the lid exactly when it is inside its rounded shape, border included, give or take half a pixel outward", () => {
  const box = { left: 100, top: 200.28, width: 624, height: 390 };
  const r = 20;
  // The middle, the edges themselves, and just inside the border.
  for (const [x, y] of [[412, 395], [100, 395], [724, 395], [412, 200.28], [412, 590.28], [100.25, 395], [110, 395]]) assert.ok(onLid(x, y, box, r), `${x},${y}`);
  // Up to half a pixel outside, as Chrome gives a click on the border in
  // whole pixels: the top border's click at 200 when it starts at 200.28.
  for (const [x, y] of [[412, 200], [99.5, 395], [724.5, 395], [412, 199.78], [412, 590.78]]) assert.ok(onLid(x, y, box, r), `${x},${y}`);
  // Further out.
  for (const [x, y] of [[99.4, 395], [724.6, 395], [412, 199.7], [412, 591]]) assert.ok(!onLid(x, y, box, r), `${x},${y}`);
  // The corners' cutouts: inside the box, outside the curve.
  for (const [x, y] of [[102, 202.28], [722, 202.28], [102, 588.28], [722, 588.28], [104, 204.28], [100, 200.28]]) assert.ok(!onLid(x, y, box, r), `${x},${y}`);
  // Inside the curve, and where the curve meets the straight edges.
  for (const [x, y] of [[106, 206.28], [120, 200.28], [100, 220.28], [704, 590.28], [724, 570.28]]) assert.ok(onLid(x, y, box, r), `${x},${y}`);
  // A radius larger than half the box is the browser's: cut to fit.
  assert.ok(onLid(150, 250, { left: 100, top: 200, width: 100, height: 100 }, 999));
  assert.ok(!onLid(106, 206, { left: 100, top: 200, width: 100, height: 100 }, 999));
});
