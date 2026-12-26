// test/prepare.test.mjs: the order the homepage gets the rest of itself ready
// in (src/three/teardown/prepare.js).
import "./dom.mjs";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { loadModule, unload } from "./page.mjs";

let inTurn;
before(async () => {
  ({ inTurn } = await loadModule("/src/three/teardown/prepare.js"));
});
after(unload);

const wait = (ms) => new Promise((go) => setTimeout(go, ms));
/** Steps that say when they are run, each due at once. */
const line = () => {
  const ran = [];
  const step = (name, more = {}) => ({ due: () => true, step: () => ran.push(name), ...more });
  return { ran, step };
};

test("a step whose picture is still coming is passed by the rest, and takes its turn when it is in", async () => {
  const { ran, step } = line();
  let come;
  const all = inTurn([step("photograph", { needs: () => new Promise((go) => (come = go)) }), step("road", { must: true }), step("city", { must: true })], () => true);
  await wait(200);
  assert.deepEqual(ran, ["road", "city"]);
  come();
  await all;
  assert.deepEqual(ran, ["road", "city", "photograph"]);
});

test("they are asked for one at a time, and one that never comes is not the page's end", async () => {
  const { ran, step } = line();
  const asked = [];
  const needs = (name, promise) => () => (asked.push(name), promise);
  inTurn([step("a", { needs: needs("a", Promise.reject(new Error("the line went"))) }), step("b", { needs: needs("b", new Promise(() => {})) }), step("c", { needs: needs("c", Promise.resolve()) })], () => true);
  await wait(200);
  assert.deepEqual([asked, ran], [["a", "b"], ["a"]]);
});

test("the page goes on without a step that fails, unless it cannot", async () => {
  const { ran, step } = line();
  const fails = async () => {
    throw new Error("no");
  };
  await inTurn([step("", { step: fails }), step("after")], () => true);
  assert.deepEqual(ran, ["after"]);
  await assert.rejects(inTurn([step("", { step: fails, must: true }), step("never")], () => true), /no/);
  assert.deepEqual(ran, ["after"]);
});

test("nothing more is done for a page that was left", async () => {
  const { ran, step } = line();
  let here = true;
  await inTurn([step("one", { step: () => ran.push("one") && (here = false) }), step("two")], () => here);
  assert.deepEqual(ran, ["one"]);
});
