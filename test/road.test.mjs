// The homepage's work history as a road (src/front/road.js), and the car on it
// (the `work` chapter in src/front/story.js).
import test from "node:test";
import assert from "node:assert/strict";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { LEAVES, drive, stopAt } from "../src/front/road.js";
import { chapterAt, driven } from "../src/front/story.js";

const { module: home } = await runnerImport(fileURLToPath(new URL("../src/data/home.js", import.meta.url)), { configFile: false, logLevel: "silent" });
const { module: work } = await runnerImport(fileURLToPath(new URL("../src/data/work.js", import.meta.url)), { configFile: false, logLevel: "silent" });
const N = home.timeline.length;

test("the car goes one way down the road, from the first stop to past the last", () => {
  assert.equal(drive(0, N).at, 0);
  let last = 0;
  for (let p = 0; p <= 1; p += 0.0005) {
    const { at, pace } = drive(p, N);
    assert.ok(at >= last - 1e-9 && at - last < 0.02, `at ${p}: ${last} to ${at}`);
    assert.ok(pace >= 0 && pace <= 1);
    last = at;
  }
  assert.ok(drive(1, N).at > N - 1 + 0.3, "the last stop is left behind");
});

test("it stands still at every stop for as long as it takes to reach the next", () => {
  for (let i = 0; i < N; i++) {
    const p = stopAt(i, N);
    assert.equal(drive(p, N).at, i);
    assert.equal(drive(p, N).pace, 0);
  }
  let still = 0;
  let steps = 0;
  for (let p = stopAt(1, N); p < stopAt(2, N); p += 0.0002, steps++) if (drive(p, N).pace === 0) still++;
  assert.ok(still / steps > 0.45, `${((still / steps) * 100).toFixed(0)}%`);
});

test("the hood is shut on the road, up only at the last stop, and shut again before it drives off", () => {
  for (let p = 0; p <= 1; p += 0.001) {
    const { hood6, six, beam } = chapterAt("work", p);
    if (hood6 > 0) assert.equal(drive(p, N).at, N - 1, `at ${p}`);
    if (p < LEAVES) assert.equal(driven(six), 0, `at ${p}`);
    else assert.ok(hood6 < 1e-9, `at ${p}`);
    assert.equal(beam, 1);
  }
  assert.equal(chapterAt("work", stopAt(N - 1, N) + 0.08).hood6, 1);
});

test("Amazon and Philips are there twice, and every stop has what the section shows", () => {
  const count = (org) => home.timeline.filter((s) => s.org === org).length;
  assert.deepEqual([count("Amazon"), count("Philips")], [2, 2]);
  assert.ok(home.timeline.some((s) => s.org === "Philips" && /to now$/.test(s.when)));
  for (const s of home.timeline) {
    assert.ok(s.sign && s.when && s.year && s.role && s.note && s.figure.value && s.figure.label, s.org);
    if (s.slug) assert.ok(work.hasWorkPage(s.slug), s.slug);
  }
  const launch = home.timeline.flatMap((s) => s.links ?? []).find((l) => /cloudformation-registry-org-sharing/.test(l.href));
  assert.ok(launch, "the launch at AWS is linked");
});

test("the roles' pages walk the work history once, and one that has left it leads back in", () => {
  const seen = [];
  for (let slug = "pinnatec-auto"; slug; slug = work.neighbours(slug).next?.slug) seen.push(slug);
  assert.deepEqual(seen, ["pinnatec-auto", "philips-zero-touch", "aws-cloudformation", "top-choice-realty", "northeastern"]);
  for (const slug of ["pawtograder", "robert-defalco-realty"]) assert.equal(work.neighbours(slug).next.slug, "pinnatec-auto");
});
