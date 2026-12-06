// test/garage-view.test.mjs: the homepage's two cars, as numbers
// (src/front/garage-view.js): where they stand, the camera's fit in each
// layout, what the angle is called, and what a drag, a fling, the drift, a
// key and a click do.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  BLEED,
  BLINK,
  DRAG,
  FOOTPRINT,
  VIEW,
  blinkLevel,
  bleedFor,
  boxFor,
  coast,
  createControl,
  drift,
  driftWeight,
  flung,
  fit,
  isClick,
  layoutFor,
  onStage,
  placement,
  releaseSpeed,
  ringSpan,
  valueText,
  wrapDegrees,
} from "../src/front/garage-view.js";

const near = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const RAD = Math.PI / 180;

/** A car's footprint corners on the ground, as placement() sets it. */
function corners(kind, half) {
  const p = placement()[kind];
  const c = Math.cos(p.yaw * RAD);
  const s = Math.sin(p.yaw * RAD);
  const [z0, z1] = FOOTPRINT[kind].z;
  return [
    [-half, z0],
    [half, z0],
    [half, z1],
    [-half, z1],
  ].map(([x, z]) => [p.x + x * c + z * s, p.z - x * s + z * c]);
}

test("the S4 stands on the left, 0.45 m ahead, the pair toed in 7 degrees", () => {
  const p = placement();
  assert.ok(p.s4.x < 0 && p.s6.x > 0);
  assert.ok(near(p.s4.x, -p.s6.x));
  assert.ok(near(p.s4.z - p.s6.z, 0.45));
  // Noses toward each other: the S4's toward +X, the S6's toward -X.
  assert.equal(p.s4.yaw, 7);
  assert.equal(p.s6.yaw, -7);
});

test("their flanks come no nearer than 0.75 m", () => {
  const a = corners("s4", FOOTPRINT.s4.body);
  const b = corners("s6", FOOTPRINT.s6.body);
  // The nearest corner of either to the other's facing flank: the S4's
  // right-hand corners against the S6's left flank, and the other way.
  const gap = (p, [q, r]) => {
    const dx = r[0] - q[0];
    const dz = r[1] - q[1];
    const t = Math.max(0, Math.min(1, ((p[0] - q[0]) * dx + (p[1] - q[1]) * dz) / (dx * dx + dz * dz)));
    return Math.hypot(p[0] - q[0] - t * dx, p[1] - q[1] - t * dz);
  };
  const edges = (c) => c.map((p, i) => [p, c[(i + 1) % 4]]);
  let least = Infinity;
  for (const p of a) for (const e of edges(b)) least = Math.min(least, gap(p, e));
  for (const p of b) for (const e of edges(a)) least = Math.min(least, gap(p, e));
  assert.ok(near(least, 0.75, 1e-4), `nearest ${least}`);
});

test("the ring holds both cars, mirrors and all, with 0.45 m to spare", () => {
  const { ring } = placement();
  let reach = 0;
  for (const kind of ["s4", "s6"]) {
    const half = Math.max(-FOOTPRINT[kind].x[0], FOOTPRINT[kind].x[1]);
    for (const [x, z] of corners(kind, half)) reach = Math.max(reach, Math.hypot(x, z));
  }
  assert.ok(near(ring, reach + 0.45));
});

test("the box is the layout's: 72rem by 400 from 1280, the column at 16:9, the screen at 3:2", () => {
  assert.equal(layoutFor(1920), "wide");
  assert.equal(layoutFor(1280), "wide");
  assert.equal(layoutFor(1279), "column");
  assert.equal(layoutFor(640), "column");
  assert.equal(layoutFor(639), "phone");
  assert.equal(layoutFor(320), "phone");
  assert.deepEqual(boxFor(1440), { layout: "wide", width: 1152, height: 400 });
  assert.deepEqual(boxFor(1280), { layout: "wide", width: 1152, height: 400 });
  assert.deepEqual(boxFor(834), { layout: "column", width: 624, height: 351 });
  assert.equal(boxFor(640).width, 592);
  assert.deepEqual(boxFor(390), { layout: "phone", width: 390, height: 260 });
});

test("the ring spans 84% of the wide stage and 96% of the narrow ones", () => {
  const { ring } = placement();
  for (const vw of [1920, 1440, 1280, 1000, 834, 640, 639, 390, 320]) {
    const { layout, width, height } = boxFor(vw);
    const d = fit(layout, width, height);
    assert.ok(near(ringSpan(ring, d, width / height), layout === "wide" ? 0.84 : 0.96, 1e-4), `${vw}`);
  }
  // The same picture at any size of one layout: the distance follows the
  // shape, not the pixels.
  assert.ok(near(fit("phone", 320, 320 / 1.5), fit("phone", 639, 639 / 1.5), 1e-6));
});

test("the ground under the look-at point sits 58% down the wide stage and 62% down the others, at any angle and tilt", () => {
  for (const vw of [1440, 834, 390]) {
    const { layout, width, height } = boxFor(vw);
    const distance = fit(layout, width, height);
    for (const [azimuth, elevation] of [
      [VIEW.azimuth, VIEW.elevation],
      [118, 3],
      [208, 22],
    ]) {
      const [x, y] = onStage([0, 0, 0], { layout, azimuth, elevation, distance, width, height });
      assert.ok(near(x, width / 2, 1e-6));
      assert.ok(near(y, height * (layout === "wide" ? 0.58 : 0.62), 1e-6), `${vw} ${azimuth} ${elevation}`);
    }
  }
});

test("the canvas reaches far enough below the box for every angle, and nothing goes above it", () => {
  for (const layout of ["wide", "column", "phone"]) assert.ok(bleedFor(layout) <= BLEED[layout], `${layout}: ${bleedFor(layout)}`);
  // The CSS has the same shares as the canvas's height.
  const jsx = readFileSync(new URL("../src/front/Garage.jsx", import.meta.url), "utf8");
  assert.ok(jsx.includes(`h-[${Math.round((1 + BLEED.phone) * 100)}%]`));
  assert.ok(jsx.includes(`sm:h-[${Math.round((1 + BLEED.column) * 100)}%]`));
  assert.ok(jsx.includes(`xl:h-[${Math.round((1 + BLEED.wide) * 100)}%]`));
});

test("the angle is called by the nearest of eight, going round to the left from the front", () => {
  assert.equal(valueText(0), "From the front");
  assert.equal(valueText(22), "From the front");
  assert.equal(valueText(VIEW.azimuth), "From the front left");
  assert.equal(valueText(90), "From the left");
  assert.equal(valueText(135), "From the rear left");
  assert.equal(valueText(180), "From the rear");
  assert.equal(valueText(225), "From the rear right");
  assert.equal(valueText(270), "From the right");
  assert.equal(valueText(315), "From the front right");
  assert.equal(valueText(338), "From the front");
  assert.equal(valueText(-90), "From the right");
  assert.equal(valueText(720 + 90), "From the left");
  assert.equal(wrapDegrees(-1), 359);
  assert.equal(wrapDegrees(359.6), 0);
  assert.equal(wrapDegrees(1000), 280);
});

test("a drag turns 0.3 degrees a pixel and tilts 0.12, between 3 and 22 degrees up", () => {
  const c = createControl();
  c.down(100, 100, 0);
  c.move(200, 100, 16);
  let v = c.view(16);
  assert.ok(near(v.azimuth, VIEW.azimuth + 30));
  assert.ok(near(v.elevation, VIEW.elevation));
  c.move(200, 150, 32);
  assert.ok(near(c.view(32).elevation, VIEW.elevation + 6));
  c.move(200, 1000, 48);
  assert.equal(c.view(48).elevation, 22);
  c.move(200, -1000, 64);
  assert.equal(c.view(64).elevation, 3);
  // Any number of turns.
  c.move(100 + 2400, 100, 80);
  v = c.view(80);
  assert.ok(near(v.azimuth, VIEW.azimuth + 720));
});

test("a finger only turns", () => {
  const c = createControl();
  c.down(100, 100, 0, { tilt: false });
  c.move(140, 300, 16);
  const v = c.view(16);
  assert.ok(near(v.azimuth, VIEW.azimuth + 12));
  assert.equal(v.elevation, VIEW.elevation);
});

test("a touch the page takes to scroll, and a click, leave the view and its drift as they were", () => {
  const c = createControl();
  c.start(0);
  c.down(100, 100, 4000, { tilt: false });
  c.move(110, 160, 4016);
  assert.equal(c.up(110, 160, 4032, { cancel: true }), false);
  assert.equal(c.angle, VIEW.azimuth);
  assert.ok(near(c.view(6500).azimuth, VIEW.azimuth + drift(6.5)));
  c.down(100, 100, 7000);
  assert.equal(c.up(102, 100, 7100), true);
  assert.equal(c.angle, VIEW.azimuth);
  assert.ok(near(c.view(7200).azimuth, VIEW.azimuth + drift(7.2)));
});

test("a press that went further than the slop is no click, even let go where it started", () => {
  const c = createControl({ reduced: true });
  c.down(100, 100, 0);
  c.move(180, 100, 60);
  c.move(100, 100, 120);
  assert.equal(c.up(100, 100, 160), false);
  // Within the slop all the way, out and back, it is one.
  c.down(100, 100, 1000);
  c.move(105, 100, 1050);
  c.move(100, 100, 1100);
  assert.equal(c.up(100, 100, 1150), true);
  // And too long a press is none.
  c.down(100, 100, 2000);
  assert.equal(c.up(100, 100, 2400), false);
});

test("let go mid-drag, it coasts on, halving its speed every 0.4 s, and stops", () => {
  assert.ok(near(coast(100, 0.4), 50));
  assert.ok(near(coast(100, 0.8), 25));
  // Fast at the end: 10px every 16ms is 187.5 degrees a second.
  const samples = [
    [0, 0],
    [16, 10],
    [32, 20],
    [48, 30],
  ];
  assert.ok(near(releaseSpeed(samples, 50), 187.5));
  // Held still before letting go: nothing left.
  assert.equal(releaseSpeed(samples, 200), 0);
  // No faster than two turns a second.
  assert.equal(releaseSpeed([[0, 0], [10, 400]], 12), DRAG.maxSpeed);
  assert.equal(releaseSpeed([[0, 400], [10, 0]], 12), -DRAG.maxSpeed);

  const c = createControl();
  c.down(0, 0, 0);
  for (let t = 16, x = 10; t <= 160; t += 16, x += 10) c.move(x, 0, t);
  c.up(100, 0, 162);
  const at = c.angle;
  let v;
  for (let t = 178; t < 6000; t += 16) v = c.view(t);
  const travel = c.angle - at;
  // Nearly all of it: the speed over the half-life's integral, 187.5 * 0.4
  // / ln 2, less the few degrees left when it stops.
  assert.ok(travel > 95 && travel < 110, `${travel}`);
  // And stopped within three seconds even from the fastest fling (the
  // drift is back, so the view still moves, but round a fixed angle).
  const a = c.angle;
  c.view(6100);
  assert.equal(c.angle, a);
  assert.ok(v.moving);
  assert.ok(DRAG.halfLife * Math.log2(DRAG.maxSpeed / DRAG.stopSpeed) < 3);
});

test("a fling goes by the clock: the same angle at the same moment whatever the frames", () => {
  const fling = (frame) => {
    const c = createControl();
    c.down(0, 0, 0);
    for (let t = 16, x = 10; t <= 160; t += 16, x += 10) c.move(x, 0, t);
    c.up(100, 0, 162);
    for (let t = 162 + frame; t < 1200; t += frame) c.view(t);
    return c.view(1200).azimuth;
  };
  assert.ok(near(fling(16), fling(250), 1e-9));
  assert.ok(near(flung(100, 0).travel, 0));
  assert.equal(flung(DRAG.stopSpeed, 0).over, true);
});

test("the drift is 5 degrees either way over 26 s, from where the view rests", () => {
  assert.equal(drift(0), 0);
  assert.ok(near(drift(6.5), 5));
  assert.ok(near(drift(19.5), -5));
  assert.ok(near(drift(26), 0, 1e-9));
  const c = createControl();
  c.start(1000);
  assert.equal(c.view(1000).azimuth, VIEW.azimuth);
  assert.ok(near(c.view(1000 + 6500).azimuth, VIEW.azimuth + 5));
});

test("after a drag the drift waits 1.5 s and eases back in over 1", () => {
  assert.equal(driftWeight(0), 0);
  assert.equal(driftWeight(1.5), 0);
  assert.ok(near(driftWeight(2), 0.5));
  assert.equal(driftWeight(2.5), 1);
  const c = createControl();
  c.start(0);
  c.down(0, 0, 3000);
  c.move(30, 0, 3100);
  const held = c.view(3150).azimuth;
  c.up(30, 0, 3200);
  // Nothing moves for 1.5 s, and the drift starts again from that angle.
  assert.equal(c.view(4600).azimuth, held);
  assert.ok(c.view(5200).azimuth !== held);
});

test("Left and Right turn 15 degrees over 250ms, Home goes back to rest", () => {
  const c = createControl();
  c.start(0);
  // From wherever the drift had it.
  const a0 = c.view(1000).azimuth;
  c.key(1, 1000);
  // The slider says where a key is taking it at once.
  assert.ok(near(c.angle, a0 + 15));
  assert.ok(c.view(1125).azimuth > a0 && c.view(1125).azimuth < a0 + 15);
  assert.ok(near(c.view(1250).azimuth, a0 + 15));
  // Two quick presses go two steps from where the first was going.
  c.key(-1, 1300);
  c.key(-1, 1310);
  assert.ok(near(c.view(1600).azimuth, a0 - 15));
  // Home: the rest angle, the shortest way round.
  const d = createControl();
  d.down(0, 0, 0);
  d.move(1200, 300, 16);
  d.up(1200, 300, 600);
  d.key(0, 700);
  const v = d.view(1000);
  assert.ok(near(((v.azimuth % 360) + 360) % 360, VIEW.azimuth, 1e-9));
  assert.ok(Math.abs(v.azimuth - d.angle) < 1e-9);
  assert.equal(v.elevation, VIEW.elevation);
  assert.ok(Math.abs(v.azimuth - (VIEW.azimuth + 360)) < 1e-9);
});

test("under reduced motion: no drift, no coasting, and keys turn at once", () => {
  const c = createControl({ reduced: true });
  c.start(0);
  assert.equal(c.view(6500).azimuth, VIEW.azimuth);
  assert.equal(c.view(6500).moving, false);
  c.key(1, 7000);
  assert.equal(c.view(7000).azimuth, VIEW.azimuth + 15);
  c.down(0, 0, 8000);
  for (let t = 8016, x = 10; t <= 8160; t += 16, x += 10) c.move(x, 0, t);
  c.up(100, 0, 8162);
  const at = c.view(8162).azimuth;
  assert.equal(c.view(9000).azimuth, at);
  assert.equal(c.view(9000).moving, false);
  // A drag still turns it.
  assert.equal(at, VIEW.azimuth + 15 + 30);
});

test("a press that barely moves and lifts soon is a click", () => {
  assert.ok(isClick(Math.hypot(3, 3), 150));
  assert.ok(!isClick(6, 150));
  assert.ok(!isClick(0, DRAG.clickMs));
  const c = createControl();
  c.down(10, 10, 0);
  c.move(12, 11, 50);
  assert.equal(c.up(12, 11, 120), true);
  c.down(10, 10, 200);
  c.move(40, 10, 250);
  assert.equal(c.up(40, 10, 300), false);
});

test("a click blinks the lamps twice, holds them full for 6 s and eases back over 1", () => {
  const { step, hold, fade } = BLINK;
  assert.equal(blinkLevel(0), -1);
  assert.equal(blinkLevel(step), 1);
  assert.equal(blinkLevel(step * 2 + 1), -1);
  assert.equal(blinkLevel(step * 3 + 1), 1);
  assert.equal(blinkLevel(step * 4 + hold - 1), 1);
  assert.ok(near(blinkLevel(step * 4 + hold + fade / 2), 0.5));
  assert.equal(blinkLevel(step * 4 + hold + fade + 1), null);
  // Reduced motion: straight to full and back, no blinks.
  assert.equal(blinkLevel(0, true), 1);
  assert.equal(blinkLevel(step, true), 1);
  assert.equal(blinkLevel(hold + fade + 1, true), null);
});
