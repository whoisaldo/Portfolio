// test/photo-mode.test.mjs: photo mode's camera (src/braindance/camcorder.js)
// and the damage on its tape (createDamage, src/braindance/layers.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { BESIDE, DOWN, DRAWING, UNDER, UP, counter, createRise, pictureRect, seesAt, stampLine } from "../src/braindance/camcorder.js";
import { createDamage } from "../src/braindance/layers.js";
import { bd, resetBd } from "../src/braindance/store.js";

test("the picture is 4:3 in the middle, and the camera's body never lands on it", () => {
  const usual = pictureRect(1440, 900);
  assert.deepEqual(usual, { x: 132, y: 9, w: 1176, h: 882, under: false });
  for (let w = 900; w <= 3840; w += 97) {
    for (let h = 560; h <= 2160; h += 83) {
      const r = pictureRect(w, h);
      const at = `${w}x${h}`;
      assert.ok(Math.abs(r.w / r.h - 4 / 3) < 0.01, at);
      assert.ok(Math.abs(r.x + r.w / 2 - w / 2) <= 1, at);
      assert.ok(r.x >= 7 && r.y >= 0, at);
      if (r.under) assert.ok(r.y + r.h + 8 + UNDER <= h, `${at}: no room under it`);
      else {
        assert.ok(w - r.x - r.w >= BESIDE - 1, `${at}: no room beside it`);
        assert.ok(Math.abs(r.h - h * 0.98) <= 1, at);
      }
    }
  }
});

/** The drawings of a rise at 60 fps, and how long each was up. */
function film(rise, plan) {
  const seen = [];
  for (let i = 0; i < 240; i++) {
    const now = (i * 1000) / 60;
    const n = rise.step(now, plan(now));
    if (seen.at(-1)?.n !== n) seen.push({ n, for: 0 });
    seen.at(-1).for += 1000 / 60;
  }
  return seen;
}

test("it comes up in five drawings at twelve a second and goes back in three", () => {
  const seen = film(createRise(), (now) => now < 1500);
  assert.deepEqual(seen.map((s) => s.n), [1, 2, 3, 4, 5, UP, UP + 1, UP + 2, UP + 3, DOWN]);
  for (const s of seen) if (s.n !== UP && s.n !== DOWN) assert.ok(Math.abs(s.for - DRAWING) < 1, `${s.n} for ${s.for}`);
  assert.deepEqual([1, 2, 3, 4, 5, UP, UP + 1].map(seesAt), [false, false, false, false, true, true, false]);
});

test("put away half way up it just leaves, raised again on its way down it comes up from the start", () => {
  assert.deepEqual(film(createRise(), (now) => now < 200).map((s) => s.n), [1, 2, 3, DOWN]);
  const again = film(createRise(), (now) => now < 1000 || now > 1100).map((s) => s.n);
  assert.deepEqual(again, [1, 2, 3, 4, 5, UP, UP + 1, UP + 2, 1, 2, 3, 4, 5, UP]);
});

test("a slow frame holds a drawing and skips none", () => {
  const rise = createRise();
  assert.deepEqual([0, 400, 800, 1200, 1600, 2000].map((now) => rise.step(now, true)), [1, 2, 3, 4, 5, UP]);
});

test("reduced motion: there at once and gone at once, and the tape is never damaged", () => {
  assert.deepEqual(film(createRise({ reduced: true }), (now) => now < 1000).map((s) => s.n), [UP, DOWN]);
  const damage = createDamage({ reduced: true });
  for (let i = 0; i < 6000; i++) assert.equal(damage.step(1 / 60, 1176, 882), null);
});

test("the tape is damaged at most twice in ten seconds, for two drawings, inside the picture", () => {
  const damage = createDamage();
  const starts = [];
  const kinds = new Set();
  let was = null;
  let held = 0;
  for (let i = 0; i < 60 * 600; i++) {
    const now = damage.step(1 / 60, 1176, 882);
    if (now && now !== was) {
      starts.push(i / 60);
      held = 0;
      if (now.tear) {
        kinds.add("tear");
        assert.equal(now.blocks.length, 0);
      } else {
        kinds.add("blocks");
        assert.ok(now.blocks.length >= 3 && now.blocks.length <= 8);
        for (const [x, y, w] of now.blocks) {
          assert.ok(x % 16 === 0 && y % 16 === 0 && w % 16 === 0);
          assert.ok(x >= 0 && x + w <= 1176 && y >= 0 && y + 16 <= 882);
        }
      }
    }
    if (now) held += 1 / 60;
    else if (was) assert.ok(Math.abs(held - 2 / 12) < 0.03, `up for ${held}`);
    was = now;
  }
  assert.ok(starts.length > 50);
  assert.deepEqual([...kinds].sort(), ["blocks", "tear"]);
  for (let i = 2; i < starts.length; i++) assert.ok(starts[i] - starts[i - 2] > 10);
});

test("the counter runs in frames, every second one, and the stamp says where this is", () => {
  assert.equal(counter(0), "00:00:00:00");
  assert.equal(counter(DRAWING * 5 + 1), "00:00:00:10");
  assert.equal(counter(3_661_000 + 1), "01:01:01:00");
  assert.equal(counter(-5), "00:00:00:00");
  assert.match(stampLine(75), /ALI_YOUNES\.BD .* 01:15 .* ALIYOUNES\.DEV\/BRAINDANCE/);
});

test("photo mode starts on the tape", () => {
  assert.equal(bd.photo.filter, "tape");
  bd.photo = { ...bd.photo, filter: "noir" };
  resetBd();
  assert.equal(bd.photo.filter, "tape");
});
