// test/pull-title.test.mjs: a pull request's title as a kind and its words,
// and its date, for the homepage's Open source list (src/front/pull-title.js).
// The titles are made up, in the shapes real ones take.
import { test } from "node:test";
import assert from "node:assert/strict";
import { FIRST, kindLabel, shortDate, splitTitle } from "../src/front/pull-title.js";

test("a conventional prefix becomes a kind and a scope, and the words after it are kept as written", () => {
  assert.deepEqual(splitTitle("fix(web): Select All then Copy copies the whole file"), {
    kind: "fix",
    scope: "web",
    breaking: false,
    text: "Select All then Copy copies the whole file",
  });
  assert.deepEqual(splitTitle("feat(chart): nightly backups, checked by verify and the drill (#1192)"), {
    kind: "feat",
    scope: "chart",
    breaking: false,
    text: "nightly backups, checked by verify and the drill (#1192)",
  });
  assert.deepEqual(splitTitle("docs(operations): runbook for staging"), { kind: "docs", scope: "operations", breaking: false, text: "runbook for staging" });
  assert.deepEqual(splitTitle("test(e2e): wait for the form"), { kind: "test", scope: "e2e", breaking: false, text: "wait for the form" });
  assert.deepEqual(splitTitle("fix(provider-cursor): say when a plan is rejected"), { kind: "fix", scope: "provider-cursor", breaking: false, text: "say when a plan is rejected" });
});

test("a prefix with no scope, or a breaking one, is a kind too", () => {
  assert.deepEqual(splitTitle("fix: recognize image input"), { kind: "fix", scope: null, breaking: false, text: "recognize image input" });
  assert.deepEqual(splitTitle("feat!: drop the old API"), { kind: "feat", scope: null, breaking: true, text: "drop the old API" });
  assert.deepEqual(splitTitle("Chore(deps): bump a thing"), { kind: "Chore", scope: "deps", breaking: false, text: "bump a thing" });
});

test("a ticket code becomes a kind, letter suffix and all", () => {
  assert.deepEqual(splitTitle("CW-17b: Coder workspace template"), { kind: "CW-17b", scope: null, breaking: false, text: "Coder workspace template" });
  assert.deepEqual(splitTitle("CW-10: Repository host picker (2/2)"), { kind: "CW-10", scope: null, breaking: false, text: "Repository host picker (2/2)" });
  assert.deepEqual(splitTitle("ABC2-7: a fix"), { kind: "ABC2-7", scope: null, breaking: false, text: "a fix" });
});

test("a title with no prefix it knows is shown whole", () => {
  for (const title of [
    "Make the sidebar remember its width",
    "Note: this changes the default",
    "wip(web): not a kind it knows",
    "fix(web):no space after the colon",
    "fix(): an empty scope",
    "cw-10: a ticket in lower case",
    "CW-: no number",
    "",
  ]) {
    assert.deepEqual(splitTitle(title), { kind: null, scope: null, breaking: false, text: title }, title);
  }
  assert.deepEqual(splitTitle(undefined), { kind: null, scope: null, breaking: false, text: "" });
});

test("the words are never changed, whatever the prefix", () => {
  for (const title of ["fix(web): A  double  space", "CW-14: accept push webhooks from Forgejo", "feat: émigré café"]) {
    const { kind, scope, text } = splitTitle(title);
    assert.ok(title.endsWith(text));
    assert.ok(title.startsWith(kind));
    if (scope) assert.ok(title.includes(`(${scope})`));
  }
});

test("a date reads as month and day, with the year only when it is another year", () => {
  const now = new Date(2026, 11, 5);
  assert.equal(shortDate("2026-11-25", now), "Nov 25");
  assert.equal(shortDate("2026-01-03", now), "Jan 3");
  assert.equal(shortDate("2025-12-31", now), "Dec 31, 2025");
  assert.equal(shortDate("not a date", now), "not a date");
});

test("the list opens on the newest five", () => {
  assert.equal(FIRST, 5);
});

test("the kind reads as type and scope joined by a middle dot, or as the ticket code", () => {
  assert.equal(kindLabel(splitTitle("fix(web): a fix")), "fix · web");
  assert.equal(kindLabel(splitTitle("docs(operations): a runbook")), "docs · operations");
  assert.equal(kindLabel(splitTitle("test(e2e): a wait")), "test · e2e");
  assert.equal(kindLabel(splitTitle("feat: a thing")), "feat");
  assert.equal(kindLabel(splitTitle("CW-17b: a template")), "CW-17b");
  assert.equal(kindLabel(splitTitle("A title with no prefix")), "");
  // A breaking change keeps its mark, after the scope.
  assert.deepEqual(splitTitle("feat(api)!: Drop the old API"), { kind: "feat", scope: "api", breaking: true, text: "Drop the old API" });
  assert.equal(kindLabel(splitTitle("feat(api)!: Drop the old API")), "feat · api !");
  assert.equal(kindLabel(splitTitle("feat!: Drop the old API")), "feat !");
  assert.equal(kindLabel(splitTitle("fix(web)!:no space after the colon")), "");
  // A part marker stays in the title.
  assert.equal(splitTitle("CW-10: add assignment provider and GitHub guards (1/2)").text, "add assignment provider and GitHub guards (1/2)");
});
