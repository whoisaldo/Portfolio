import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { COUNT, FUSE, GIGS, MOST, PAY, createJob, gatesOf, gigOf, medalOf } from "../src/braindance/roam/jobs.js";
import { createRoads } from "../src/braindance/roam/guide.js";
import { CAST, stopOf } from "../src/braindance/roam/people.js";

const roads = createRoads(JSON.parse(readFileSync(new URL("../public/scenes/world/road-graph.json", import.meta.url))));
const run = gigOf("maine");
const way = roads.way({ x: 1.85, z: -170, heading: Math.PI }, stopOf(run.to).at);
const DT = 1 / 60;
const begin = (job, at = { x: 0, z: 0 }) => {
  let n = 0;
  while (job.s.state === "count" && n++ < 1000) job.frame(DT, at);
  assert.equal(job.s.state, "on");
  return job;
};

test("every gig is somebody's who can be found, and can be won, and paid for", () => {
  for (const g of GIGS) {
    assert.ok(stopOf(g.stop), g.id);
    assert.ok(CAST.some((c) => c.id === g.by && c.stop === g.stop), g.id);
    assert.equal(medalOf(g, g.medals[0]), "gold");
    assert.equal(medalOf(g, g.medals[1]), "silver");
    assert.equal(medalOf(g, g.kind === "noise" ? g.need : g.limit), "bronze");
  }
  assert.ok(PAY.gold > PAY.silver && PAY.silver > PAY.bronze);
});

test("Maine's run is won by driving its gates in turn at a pace a person can, and lost by standing", () => {
  const gates = gatesOf(way);
  assert.ok(gates.length >= 5 && gates.length <= 8, `${gates.length} gates`);
  // Twenty metres a second (72 km/h) makes it; that is not gold.
  const job = begin(createJob(run, { way }));
  let d = 0;
  const heard = [];
  while (job.s.state === "on") {
    d = Math.min(way.pts.length - 1, d + 20 * DT);
    heard.push(...job.frame(DT, way.pts[Math.floor(d)]));
  }
  assert.ok(job.s.result.won, `in ${job.s.time}`);
  assert.equal(heard.filter((h) => h === "gate").length, gates.length);
  assert.notEqual(job.s.result.medal, "gold");
  const still = begin(createJob(run, { way }));
  while (still.s.state === "on") still.frame(DT, way.pts[0]);
  assert.equal(still.s.result.won, false);
  assert.ok(Math.abs(still.s.time - run.limit) < 0.1);
});

test("Rebecca pays for sideways and for close, more for one after another, and a crash ends the chain", () => {
  const job = begin(createJob(gigOf("rebecca")));
  job.frame(1, { x: 0, z: 0, vx: 20, slip: 0 });
  assert.equal(job.s.points, 0, "nothing for driving straight");
  for (let i = 0; i < 90; i++) job.frame(DT, { x: 0, z: 0, vx: 20, slip: 0.6 });
  const once = job.s.points;
  assert.ok(once > 150 && job.s.chain > 1);
  job.frame(DT, { x: 0, z: 0, vx: 20, passed: 1 });
  assert.ok(job.s.points - once > 120, "worth more in a chain");
  for (let i = 0; i < 20; i++) job.frame(DT, { x: 0, z: 0, vx: 20, passed: 1 });
  assert.equal(job.s.chain, MOST);
  assert.deepEqual(job.frame(DT, { x: 0, z: 0, vx: 20, hit: true }), ["dropped"]);
  assert.equal(job.s.chain, 1);
});

test("Faraday's is won when they are lost and gone when the car is wrecked", () => {
  const won = begin(createJob(gigOf("faraday")));
  const heard = [];
  for (let wave = 0; wave < 3; wave++) {
    for (let i = 0; i < 600; i++) heard.push(...won.frame(DT, { x: 0, z: 0 }));
    heard.push(...won.frame(DT, { x: 0, z: 0, lost: true }));
  }
  assert.deepEqual(heard, ["shaken", "again", "shaken", "again", "over"]);
  assert.ok(won.s.result.won && won.s.result.medal === "gold");
  const gone = begin(createJob(gigOf("faraday")));
  for (let i = 0; i < 6; i++) gone.frame(DT, { x: 0, z: 0, struck: 1 });
  assert.equal(gone.s.result.why, "Wrecked");
});

test("Smasher's rockets hit whoever drives straight and miss whoever does not", () => {
  const go = (weave) => {
    let seed = 7;
    const random = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    const job = begin(createJob(gigOf("smasher"), { from: [22.6, -490], random }), { x: 2, z: -480 });
    let [x, z, t] = [2, -480, 0];
    while (job.s.state === "on") {
      t += DT;
      const vx = weave ? 11 * Math.sign(Math.sin(t * 2.4)) : 0;
      const vz = weave ? 19 + 7 * Math.sin(t * 3.1) : 21;
      x += vx * DT;
      z += vz * DT;
      job.frame(DT, { x, z, vx, vz });
    }
    return job.s;
  };
  const straight = go(false);
  assert.equal(straight.result.why, "Flatlined");
  assert.ok(straight.time > FUSE * 2, "not at once");
  assert.ok(go(true).result.won, go(true).result.why);
});

test("it counts in before the clock runs", () => {
  const job = createJob(gigOf("rebecca"));
  const heard = [];
  for (let i = 0; i < COUNT * 60 + 2; i++) heard.push(...job.frame(DT, { x: 0, z: 0 }));
  assert.deepEqual(heard, ["tick", "tick", "go"]);
  assert.ok(job.s.time < 0.05);
});
