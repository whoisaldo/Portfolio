// The play menu: what is next to what, which chapters are open and by what
// light, how the player likes it, and the controller's own buttons.
import assert from "node:assert/strict";
import { test } from "node:test";
import { nextOf } from "../src/braindance/hud/menu-move.js";
import { MOUSE, tidy } from "../src/braindance/settings.js";
import { createPad } from "../src/braindance/gamepad.js";
import { CHAPTERS, lightAt, reachedOf } from "../src/braindance/roam/story-script.js";
import { ROAM_CONTROLS, CONTROLS_OF } from "../src/braindance/roam/words.js";

// A list down the left, and what it opened on the right: two columns of two.
const box = (x, y, w = 100, h = 40) => ({ x, y, w, h });
const LIST = [box(0, 0), box(0, 50), box(0, 100), box(200, 0), box(320, 0), box(200, 50), box(320, 50)];

test("the arrows go to what is that way, and stay where there is nothing", () => {
  assert.equal(nextOf(LIST, 0, 0, 1), 1);
  assert.equal(nextOf(LIST, 2, 0, -1), 1);
  assert.equal(nextOf(LIST, 1, 1, 0), 5, "straight across, not up a row");
  assert.equal(nextOf(LIST, 5, 1, 0), 6);
  assert.equal(nextOf(LIST, 5, -1, 0), 1);
  assert.equal(nextOf(LIST, 0, 0, -1), 0);
  assert.equal(nextOf(LIST, 6, 1, 0), 6);
  assert.equal(nextOf(LIST, -1, 0, 1), 0, "nothing chosen yet");
  assert.equal(nextOf([], -1, 0, 1), -1);
});

test("settings: only what there is, each of its own kind", () => {
  const plain = tidy(null);
  assert.deepEqual(tidy({ picture: "huge", lines: 3, music: "yes", nonsense: true, mouse: NaN }), plain);
  assert.equal(tidy({ mouse: 99 }).mouse, MOUSE[1]);
  assert.equal(tidy({ mouse: 0 }).mouse, MOUSE[0]);
  assert.deepEqual(tidy({ picture: "fast", lines: "wait", music: false }), { ...plain, picture: "fast", lines: "wait", music: false });
});

test("a chapter is open once the one before it is done, and stays open", () => {
  assert.equal(reachedOf({ chapter: 0, done: [] }), 0);
  assert.equal(reachedOf({ chapter: 3, done: [] }), 3);
  assert.equal(reachedOf({ chapter: 0, done: CHAPTERS.slice(0, 5).map((c) => c.id) }), 5, "back in the first, the rest are still there");
  assert.equal(reachedOf({ chapter: 9, done: CHAPTERS.map((c) => c.id) }), CHAPTERS.length - 1);
});

test("a chapter begins by the light the story has there", () => {
  assert.equal(lightAt(0, 0), "night");
  CHAPTERS.forEach((c, n) => {
    const light = lightAt(n, c.steps.length - 1);
    if (CHAPTERS[n + 1] && CHAPTERS[n + 1].steps[0].do !== "light") assert.equal(lightAt(n + 1, 0), light, c.title);
  });
});

test("every key is under a heading there is", () => {
  for (const c of ROAM_CONTROLS) assert.ok(CONTROLS_OF[c.of], c.what);
});

test("a controller talks, opens doors, fights, runs and pauses", () => {
  const did = [];
  let used = 0;
  const note = (what) => (...a) => did.push([what, ...a].join(" "));
  const player = { analog: () => {}, drag: () => {}, toggleCar: note("car"), reset: note("reset"), toggleShow: note("show"), toggleRoof: note("roof"), key: note("key"), openMenu: note("menu"), toggleMap: note("map"), brawl: { punch: note("punch"), guard: note("guard") }, heavy: { hold: note("hold") } };
  const pad = { connected: true, mapping: "standard", index: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  const it = createPad({ roam: () => player, pads: () => [pad], onUse: () => used++ });
  const press = (i) => {
    did.length = 0;
    pad.buttons[i] = { pressed: true, value: 1 };
    it.poll(0.016, { afoot: true });
    it.poll(0.016, { afoot: true });
    pad.buttons[i] = { pressed: false, value: 0 };
    it.poll(0.016, { afoot: true });
    return [...did];
  };
  it.poll(0.016, { afoot: true });
  assert.deepEqual(press(2), ["key KeyE true"]);
  assert.deepEqual(press(14), ["key KeyX true"]);
  assert.ok(press(7).includes("punch"));
  assert.deepEqual(press(6).filter((d) => d.startsWith("guard")), ["guard true", "guard false"]);
  assert.deepEqual(press(12), ["key KeyB true"], "up on the pad picks a fight, on foot");
  used = 0;
  press(7);
  press(6);
  assert.ok(used >= 2, "the triggers alone are a controller in the hand");
  assert.deepEqual(press(9), ["menu"]);
  // With the menu up it is the menu's, and a button held through is no press.
  did.length = 0;
  pad.buttons[2] = { pressed: true, value: 1 };
  it.poll(0.016, { afoot: true, menu: true });
  it.poll(0.016, { afoot: true });
  assert.deepEqual(did, []);
});
