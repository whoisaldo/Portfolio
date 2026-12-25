import test from "node:test";
import assert from "node:assert/strict";
import { ALIVE, LINKS, createStreet } from "../src/braindance/roam/street.js";
import { MOST } from "../src/braindance/roam/jobs.js";

const DT = 1 / 60;
const go = (street, seconds, what = {}) => {
  const heard = [];
  for (let t = 0; t < seconds; t += DT) heard.push(...street.frame(DT, { pace: 20, ...what }));
  return heard;
};

test("one close pass is nobody's business; a second in a row makes a pot, and it is paid when it is left be", () => {
  const street = createStreet();
  assert.deepEqual(street.frame(DT, { pace: 20, shaved: 1 }), []);
  assert.equal(street.s.state, "");
  assert.deepEqual(go(street, 1), []);
  assert.deepEqual(street.frame(DT, { pace: 20, shaved: 1 }), ["close"]);
  assert.equal(street.s.pot, LINKS.close * 3);
  assert.deepEqual(go(street, ALIVE + 0.1), ["paid"]);
  assert.equal(street.s.pot, LINKS.close * 3, "what it paid is still to be read");
  go(street, 2);
  assert.equal(street.s.state, "");
  assert.equal(street.s.pot, 0);
});

test("one alone is forgotten, and pays nothing", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 1 });
  assert.deepEqual(go(street, ALIVE + 0.1), []);
  assert.equal(street.s.chain, 0);
});

test("the first hard hit costs half the pot and half the chain, and what is left is still paid", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 4 });
  assert.equal(street.s.pot, LINKS.close * 10);
  assert.deepEqual(street.frame(DT, { pace: 20, hit: true }), ["cracked"]);
  assert.deepEqual([street.s.state, street.s.pot, street.s.chain], ["on", LINKS.close * 5, 2]);
  assert.deepEqual(street.frame(DT, { pace: 20, shaved: 1 }), ["close"]);
  assert.equal(street.s.pot, LINKS.close * 8);
  assert.deepEqual(go(street, ALIVE + 0.1), ["paid"]);
  assert.equal(street.s.pot, LINKS.close * 8);
  street.frame(DT, { pace: 20, shaved: 2 });
  assert.equal(street.s.cracked, false, "the next one is whole");
});

test("the smallest pot, cracked at its last moment, is up long enough to be read, and pays", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 2 });
  go(street, ALIVE - 0.1);
  street.frame(DT, { pace: 20, hit: true });
  assert.deepEqual(go(street, 1.5), []);
  assert.deepEqual(go(street, 1), ["paid"]);
  assert.ok(street.s.pot > 0 && street.s.pot % 10 === 0);
});

test("a second hard hit loses the pot, once, and the next chain begins with nothing", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 3 });
  street.frame(DT, { pace: 20, hit: true });
  assert.deepEqual(street.frame(DT, { pace: 20, hit: true }), ["lost"]);
  assert.equal(street.s.pot, LINKS.close * 3, "what was lost is still to be read");
  assert.deepEqual(street.frame(DT, { pace: 20, hit: true }), []);
  assert.deepEqual(street.frame(DT, { pace: 20, shaved: 2 }), ["close"]);
  assert.equal(street.s.pot, LINKS.close * 3);
});

test("whatever ends the driving pays what was in the pot, and only once", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 1 });
  assert.equal(street.settle(), 0, "one alone is not a pot");
  street.frame(DT, { pace: 20, shaved: 2 });
  assert.equal(street.settle(), LINKS.close * 3);
  assert.equal(street.settle(), 0);
  street.frame(DT, { pace: 20, shaved: 2 });
  go(street, ALIVE + 0.1);
  assert.equal(street.s.state, "paid");
  assert.equal(street.settle(), 0, "it has been paid");
  street.frame(DT, { pace: 20, shaved: 2 });
  street.frame(DT, { pace: 20, hit: true });
  street.frame(DT, { pace: 20, hit: true });
  assert.equal(street.settle(), 0, "it was lost");
});

test("a corner taken sideways is a link, a slide that is held is more, and it keeps the chain alive", () => {
  const street = createStreet();
  assert.deepEqual(go(street, 0.5, { slip: 0.5 }), []);
  assert.equal(street.s.chain, 1);
  street.frame(DT, { pace: 20 });
  assert.deepEqual(street.frame(DT, { pace: 20, fired: 0.6 }), ["shove"]);
  const held = createStreet();
  go(held, 6, { slip: 0.5 });
  assert.equal(held.s.chain, 6);
  assert.equal(held.s.state, "on");
});

test("the most a link is worth is the most a chain is worth in a gig", () => {
  const street = createStreet();
  street.frame(DT, { pace: 20, shaved: 20 });
  const before = street.s.pot;
  street.frame(DT, { pace: 20, lifted: true });
  assert.equal(street.s.pot - before, LINKS.lift * MOST);
});
