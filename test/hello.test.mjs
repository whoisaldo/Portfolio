// test/hello.test.mjs: the homepage's greeting in the browser's console.
import { test } from "node:test";
import assert from "node:assert/strict";
import { LINES, hello } from "../src/front/hello.js";

test("the console greeting is the four lines, the first sentence styled", () => {
  const [text, ...styles] = hello();
  assert.equal(styles.length, 2);
  assert.equal(text.replace(/%c/g, ""), LINES.join("\n"));
  assert.ok(text.startsWith("%cHi, I'm Ali.%c You opened the console"));
  assert.match(styles[0], /color:#fcee0a/);
  assert.equal(styles[1], "");
});

test("it points to the playground and the repository, and to the typed easter egg", () => {
  assert.deepEqual(LINES, [
    "Hi, I'm Ali. You opened the console, so here is the short version.",
    "The city behind this site is at https://aliyounes.dev/playground",
    "The code is at https://github.com/whoisaldo/Portfolio",
    "Type us-west-2 on the homepage.",
  ]);
});
