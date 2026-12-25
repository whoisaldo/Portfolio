// test/governor.test.mjs: how sharp the homepage's canvas is drawn
// (src/three/teardown/governor.js), on made-up machines.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LEVELS, MOST_PIXELS, govern, sharpness, start } from "../src/three/teardown/governor.js";

const VSYNC = 1000 / 60;

/** `seconds` of drawing on a machine whose graphics card takes `fill` ms for
 *  a full canvas and `fixed` for the rest, a frame shown on the next refresh.
 *  Returns the state and every change of level. */
function run(machine, seconds, state = start, refresh = VSYNC) {
  const changes = [];
  let t = 0;
  while (t < seconds * 1000 && !state.off) {
    const { fill = 4, fixed = 2 } = typeof machine === "function" ? machine(t / 1000) : machine;
    const cost = fixed + fill * LEVELS[state.level] ** 2;
    const ms = Math.max(1, Math.ceil(cost / refresh - 1e-6)) * refresh;
    t += ms;
    const next = govern(state, ms);
    if (next.level !== state.level) changes.push([Math.round(t), next.level]);
    state = next;
  }
  return { state, changes };
}

test("a machine that keeps up is left at full resolution", () => {
  for (const refresh of [VSYNC, 1000 / 120]) {
    const { state, changes } = run({ fill: 9 }, 120, start, refresh);
    assert.equal(state.level, 0);
    assert.deepEqual(changes, []);
  }
});

test("now and then a long frame changes nothing", () => {
  let state = start;
  for (let i = 0; i < 3000; i++) state = govern(state, i % 25 === 0 ? 120 : VSYNC);
  assert.equal(state.level, 0);
});

test("a graphics card with too much to fill gets a smaller canvas within a second or so, and it holds", () => {
  const { state, changes } = run({ fill: 40 }, 600);
  assert.ok(state.level > 0 && !state.off);
  assert.ok(2 + 40 * LEVELS[state.level] ** 2 <= VSYNC * 1.01, "and now it keeps up");
  const settled = changes.find(([, level]) => 2 + 40 * LEVELS[level] ** 2 <= VSYNC);
  assert.ok(settled[0] < 2500, `settled at ${settled[0]} ms`);
});

test("it does not flap: over ten minutes, the steps up it tries get further and further apart", () => {
  const { changes } = run({ fill: 40 }, 600);
  assert.ok(changes.length <= 14, `${changes.length} changes`);
  const late = changes.filter(([t]) => t > 300000);
  assert.ok(late.length <= 2, `${late.length} of them after five minutes`);
});

test("nor on a machine that manages a step up for a window or two and then does not", () => {
  // What a browser with a queue of frames does: the first after a change are quick.
  let state = start;
  let since = 0;
  let t = 0;
  const changes = [];
  while (t < 600000) {
    const quick = state.level >= 3 || (state.level === 2 && since < 700);
    const ms = quick ? VSYNC : since % 2 ? VSYNC * 2 : VSYNC * 1.2;
    t += ms;
    since += ms;
    const next = govern(state, ms);
    if (next.level !== state.level) {
      changes.push(t);
      since = 0;
    }
    state = next;
  }
  assert.ok(changes.length <= 14, `${changes.length} changes`);
  assert.ok(changes.filter((at) => at > 300000).length <= 2);
});

test("a brief load is given way to, and the resolution comes back after it", () => {
  const { state, changes } = run((t) => ({ fill: t > 5 && t < 9 ? 45 : 5 }), 45);
  assert.ok(changes.some(([, level]) => level > 0));
  assert.equal(state.level, 0);
  assert.ok(changes.at(-1)[0] < 40000, `back at ${changes.at(-1)[0]} ms`);
  // Down, then back up one at a time, and no third way.
  const turns = changes.filter(([, level], i) => i > 1 && level > changes[i - 1][1]).length;
  assert.ok(turns <= 1);
});

test("when the pixels are not what is slow it is drawn sharp again and left alone", () => {
  const { state, changes } = run({ fill: 1, fixed: 28 }, 25);
  assert.equal(state.level, 0);
  assert.ok(!state.off);
  assert.ok(changes.at(-1)[0] < 5000, "after a few seconds at most");
});

test("a phone saving power, held to 30 a second, is not given up on", () => {
  const { state } = run({ fill: 3 }, 300, start, 1000 / 30);
  assert.ok(!state.off);
});

test("a machine that cannot do it at any size goes to the pictures, and soon", () => {
  let state = start;
  let t = 0;
  while (!state.off && t < 60000) {
    t += 140;
    state = govern(state, 140);
  }
  assert.ok(state.off);
  assert.ok(t < 8000, `after ${t} ms`);
  assert.equal(govern(state, 16), state, "for good");
});

test("nor is it waited for at a frame every second or two", () => {
  let state = start;
  let t = 0;
  while (!state.off && t < 60000) {
    t += 1800;
    state = govern(state, 1800);
  }
  assert.ok(state.off);
  assert.ok(t <= 12000, `after ${t} ms`);
});

test("a few seconds of trouble do not send it there", () => {
  let state = start;
  for (let t = 0; t < 2500; t += 100) state = govern(state, 100);
  assert.ok(!state.off);
  state = run({ fill: 5 }, 40, state).state;
  assert.equal(state.level, 0);
});

test("a screen's own ratio is kept until the canvas is larger than a 4K one", () => {
  assert.equal(sharpness(1440, 900, 2, 2), 2);
  assert.equal(sharpness(1920, 1080, 2, 2), 2);
  assert.equal(sharpness(3840, 2160, 1, 2), 1);
  assert.equal(sharpness(390, 844, 3, 1.75), 1.75);
  const five = sharpness(2560, 1440, 2, 2);
  assert.ok(five < 2 && Math.abs(2560 * 1440 * five ** 2 - MOST_PIXELS) < 1);
});
