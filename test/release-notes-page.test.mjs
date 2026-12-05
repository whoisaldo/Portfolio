// test/release-notes-page.test.mjs: what "Latest changes" on a product's page
// takes from the snapshot (src/data/release-notes.js). Whatever the snapshot
// holds, the page gets notes it can draw or none, never ones that throw.
// Every tag and text here is made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { readableNotes } from "../src/data/release-notes.js";

const REPO = "sidebandstudio/clawtrate";
const url = (tag) => `https://github.com/${REPO}/releases/tag/${tag}`;
const latest = { tag: "v9.0.0-beta.2", label: "9.0.0-beta.2", date: "2026-12-05", url: url("v9.0.0-beta.2"), prerelease: true };
const change = (text, date = "2026-12-05", tag = latest.tag) => ({ text, date, tag, url: url(tag) });
const product = (extra = {}) => ({ repo: REPO, stars: 3, latest, changes: [change("One"), change("Two", "2026-12-04", "v9.0.0-beta.1")], ...extra });

test("notes the page can draw come with the address of every release, built from the repository's name", () => {
  assert.deepEqual(readableNotes(product(), REPO), { latest, changes: product().changes, all: `https://github.com/${REPO}/releases` });
});

test("a latest release or a change whose date is not a real YYYY-MM-DD day gives no notes, so the section is left out", () => {
  // The review's case: a whole time where the day should be made the page throw.
  for (const date of ["2026-12-05T12:00:00Z", "2026-02-30", "Dec 5", "", null, 20261205]) {
    assert.equal(readableNotes(product({ latest: { ...latest, date } }), REPO), null, `latest ${date}`);
    assert.equal(readableNotes(product({ changes: [change("One"), change("Two", date)] }), REPO), null, `change ${date}`);
  }
});

test("anything else the page reads that is missing or of another kind gives no notes", () => {
  for (const p of [
    null,
    {},
    product({ latest: null }),
    product({ latest: { ...latest, label: 9 } }),
    product({ latest: { ...latest, url: undefined } }),
    product({ latest: { ...latest, prerelease: "yes" } }),
    product({ changes: "One" }),
    product({ changes: [] }),
    product({ changes: [null] }),
    product({ changes: [{ ...change("One"), text: 1 }] }),
    product({ changes: [change("Same"), change("Same")] }),
  ]) {
    assert.equal(readableNotes(p, REPO), null, JSON.stringify(p));
  }
});

test("the committed snapshot's notes are drawn for both products", () => {
  const github = JSON.parse(readFileSync(new URL("../src/data/github.json", import.meta.url), "utf8"));
  for (const repo of ["sidebandstudio/clawtrate", "sidebandstudio/EternalMonitor"]) {
    const p = github.products.find((x) => x.repo === repo);
    assert.deepEqual(readableNotes(p, repo)?.changes, p.changes, repo);
  }
});
