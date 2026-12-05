// test/clock.test.mjs: Boston and Seattle and their local times under the
// name on the homepage (src/front/clock.js), on a fixed clock, and the
// words that fail over from one to the other.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CITIES, FORGET, clockIn, failover, keyed, readOrder, spoken, typed, untilNextMinute } from "../src/front/clock.js";

test("Boston and Seattle, as airport codes, with their zones and regions", () => {
  assert.deepEqual(
    Object.values(CITIES).map((c) => [c.code, c.name, c.zone, c.region]),
    [
      ["BOS", "Boston", "America/New_York", "us-east-1"],
      ["SEA", "Seattle", "America/Los_Angeles", "us-west-2"],
    ],
  );
});

test("each city's time is its own zone's, on the 24-hour clock", () => {
  // 19:05 UTC on a winter day: 14:05 in Boston, 11:05 in Seattle.
  const winter = new Date(Date.UTC(2026, 11, 5, 19, 5, 30));
  assert.equal(clockIn("America/New_York", winter), "14:05");
  assert.equal(clockIn("America/Los_Angeles", winter), "11:05");
  // Summer time moves both by an hour from UTC.
  const summer = new Date(Date.UTC(2026, 6, 4, 19, 5));
  assert.equal(clockIn("America/New_York", summer), "15:05");
  assert.equal(clockIn("America/Los_Angeles", summer), "12:05");
  // Midnight is 00, not 24.
  assert.equal(clockIn("America/New_York", new Date(Date.UTC(2026, 11, 6, 5, 0))), "00:00");
  assert.equal(clockIn("America/Los_Angeles", new Date(Date.UTC(2026, 11, 6, 8, 9))), "00:09");
});

test("every time is five characters, so nothing beside it moves when it changes", () => {
  for (let h = 0; h < 24; h++) {
    assert.match(clockIn("America/New_York", new Date(Date.UTC(2026, 11, 5, h, 7))), /^\d\d:\d\d$/);
  }
});

test("a screen reader hears both cities and their times at load in one sentence, in the order shown", () => {
  const at = new Date(Date.UTC(2026, 11, 5, 19, 5));
  assert.equal(spoken(["BOS", "SEA"], at), "Boston and Seattle. When this page loaded it was 14:05 in Boston and 11:05 in Seattle.");
  assert.equal(spoken(["SEA", "BOS"], at), "Seattle and Boston. When this page loaded it was 11:05 in Seattle and 14:05 in Boston.");
});

test("the clock waits for the start of the next minute", () => {
  assert.equal(untilNextMinute(Date.UTC(2026, 11, 5, 19, 5, 0)), 60_000);
  assert.equal(untilNextMinute(Date.UTC(2026, 11, 5, 19, 5, 59, 900)), 100);
  assert.equal(untilNextMinute(Date.UTC(2026, 11, 5, 19, 5, 30)), 30_000);
});

/** The cities named by typing `keys`, in order. */
function names(keys) {
  let buffer = "";
  const out = [];
  for (const key of keys) {
    const r = typed(buffer, key);
    buffer = r.buffer;
    if (r.city) out.push(r.city);
  }
  return out;
}

test("each region, its short form and its airport code name a city, once", () => {
  assert.deepEqual(names([..."us-east-1"]), ["BOS"]);
  assert.deepEqual(names([..."us east"]), ["BOS"]);
  assert.deepEqual(names([..."bos"]), ["BOS"]);
  assert.deepEqual(names([..."us-west-2"]), ["SEA"]);
  assert.deepEqual(names([..."US-WEST"]), ["SEA"]);
  assert.deepEqual(names([..."sea"]), ["SEA"]);
  assert.deepEqual(names([..."us-west-2 then bos"]), ["SEA", "BOS"]);
  // Shift only changes the next key; other words name nothing.
  assert.deepEqual(names(["u", "s", "Shift", "-", "e", "a", "s", "t"]), ["BOS"]);
  assert.deepEqual(names(["Shift", "U", "S", "-", "Shift", "W", "E", "S", "T"]), ["SEA"]);
  assert.deepEqual(names([..."us-north-1"]), []);
  assert.deepEqual(names([..."b o s"]), ["BOS"], "spaces are dropped");
  // "usea" ends in "sea" on its way to "useast": it waits to see which.
  assert.deepEqual(names([..."usea"]), []);
  assert.deepEqual(names([..."sea"]), ["SEA"]);
  assert.deepEqual(names([..."overseas"]), ["SEA"]);
});

test("only the last dozen characters are kept", () => {
  let buffer = "";
  for (const key of "abcdefghijklmnopqrstuvwxyz") buffer = typed(buffer, key).buffer;
  assert.equal(buffer, "opqrstuvwxyz");
});

test("any key that is not a letter, digit, space or hyphen clears what has been typed", () => {
  assert.deepEqual(typed("abc", "Enter"), { buffer: "", city: null });
  for (const key of ["ArrowLeft", "Escape", "Tab", "Backspace", ".", "/", "_", "é", "", undefined]) {
    assert.deepEqual(names(["u", "s", "w", "e", key, "s", "t"]), [], String(key));
  }
  assert.deepEqual(names(["u", "s", "w", "e", "ArrowLeft", ..."uswest"]), ["SEA"]);
});

/** The cities named by `presses`, each { key, time, blocked }, through keyed(). */
function keyedNames(presses) {
  let state = null;
  const out = [];
  for (const press of presses) {
    const r = keyed(state, press);
    state = r.state;
    if (r.city) out.push(r.city);
  }
  return out;
}
const at = (word, start, step = 100, extra = {}) => [...word].map((key, i) => ({ key, time: start + i * step, ...extra }));

test("what has been typed is forgotten after two seconds without a key", () => {
  assert.equal(FORGET, 2000);
  assert.deepEqual(keyedNames(at("uswest", 0)), ["SEA"]);
  // A pause of 2.5s between "us" and "west".
  assert.deepEqual(keyedNames([...at("us", 0), ...at("west", 2600)]), []);
  // Just under two seconds is not a pause.
  assert.deepEqual(keyedNames([...at("us", 0), ...at("west", 2100)]), ["SEA"]);
  // Slow typing is still typing: each key resets the wait.
  assert.deepEqual(keyedNames(at("uswest", 0, 1900)), ["SEA"]);
});

test("nothing typed while a field has the key, or a dialog is open, counts or names a city", () => {
  // The whole word behind a dialog.
  assert.deepEqual(keyedNames(at("us-west-2", 0, 100, { blocked: true })), []);
  // Begun outside, finished behind the dialog: nothing, and the start is gone.
  assert.deepEqual(keyedNames([...at("us", 0), ...at("we", 200, 100, { blocked: true }), ...at("st", 400)]), []);
  // Begun in a field, finished outside it: nothing.
  assert.deepEqual(keyedNames([...at("uswe", 0, 100, { blocked: true }), ...at("st", 400)]), []);
  assert.deepEqual(keyed(null, { key: "s", time: 5, blocked: true }), { state: { buffer: "", at: 5 }, city: null });
});

test("naming the second city fails over to it; naming the first is a ping", () => {
  assert.deepEqual(failover(["BOS", "SEA"], "SEA"), { order: ["SEA", "BOS"], kind: "failover" });
  assert.deepEqual(failover(["SEA", "BOS"], "BOS"), { order: ["BOS", "SEA"], kind: "failover" });
  assert.deepEqual(failover(["BOS", "SEA"], "BOS"), { order: ["BOS", "SEA"], kind: "ping" });
});

test("the order kept for the visit is Seattle first only when it was saved so", () => {
  assert.deepEqual(readOrder("SEA"), ["SEA", "BOS"]);
  for (const other of ["BOS", null, "", "sea", "{}"]) assert.deepEqual(readOrder(other), ["BOS", "SEA"]);
});
