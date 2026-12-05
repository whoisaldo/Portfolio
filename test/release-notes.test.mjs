// test/release-notes.test.mjs: how scripts/github-snapshot.mjs reads a
// product's release notes into the changes its page lists. No network. Every
// note, tag and address here is made up; an email address is put together at
// run time, so no file holds one.
import { test } from "node:test";
import assert from "node:assert/strict";
import { CLAWTRATE_REPO, MAX_CHANGES, MONITOR_REPO, SnapshotError, clawtrateItems, clawtrateNotes, keptNotes, monitorItems, monitorNotes, plainItem } from "../scripts/github-snapshot.mjs";

const MONITOR_NOTES = `**Recommended update.** Read the [download page](https://example.com/download) first.

\`\`\`
- not an item, inside a code block
\`\`\`

## What's new in v9.1.0

Released today. A paragraph that is not an item.

### Second screen

- The tall screen now **turns** with the tablet.
- A \`config_value\` is read
  across two lines.

### Pairing

* Pairing asks once, see the [guide](https://example.com/guide).
1. A numbered item counts too.

### Known issues

- A known issue is not a change.

### What to test

- Neither is a test.
`;

const clawNotes = (...items) => `Clawtrate 9.0.0-beta.1, a beta for macOS.

SHA-256:

- \`Clawtrate-mac-arm64.zip\`: \`0000\`

What's new:

${items.map((i) => `- ${i}`).join("\n")}

Install it from the website.
`;

const claw = (n, published, items, extra = {}) => ({
  tag_name: `v9.0.0-beta.${n}`,
  html_url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v9.0.0-beta.${n}`,
  published_at: published,
  draft: false,
  prerelease: true,
  body: clawNotes(...items),
  ...extra,
});

const monitorRelease = (extra = {}) => ({
  tag_name: "v9.1.0",
  html_url: `https://github.com/${MONITOR_REPO}/releases/tag/v9.1.0`,
  published_at: "2026-11-25T23:46:14Z",
  draft: false,
  prerelease: false,
  body: MONITOR_NOTES,
  ...extra,
});

test("Eternal Monitor's items are the ones under What's new, in order, up to Known issues", () => {
  assert.deepEqual(monitorItems(MONITOR_NOTES), [
    "The tall screen now **turns** with the tablet.",
    "A `config_value` is read across two lines.",
    "Pairing asks once, see the [guide](https://example.com/guide).",
    "A numbered item counts too.",
  ]);
});

test("Eternal Monitor's section ends at the next heading of its level, and notes without it have none", () => {
  const notes = "## What's new in v1\n\n- One\n\n## Older\n\n- Not this one\n";
  assert.deepEqual(monitorItems(notes), ["One"]);
  assert.deepEqual(monitorItems("- An item, but no heading\n"), []);
  assert.deepEqual(monitorItems(null), []);
});

test("an item becomes plain text: links to their words, no backticks or emphasis, one space", () => {
  assert.equal(plainItem("The tall screen now **turns** with the _tablet_."), "The tall screen now turns with the tablet.");
  assert.equal(plainItem("A `config_value` is read   across\ttwo lines."), "A config_value is read across two lines.");
  assert.equal(plainItem("Pairing asks once, see the [guide](https://example.com/guide)."), "Pairing asks once, see the guide.");
  assert.equal(plainItem("**Encoder:** h264_nvenc stays as it is"), "Encoder: h264_nvenc stays as it is");
  assert.equal(plainItem("Two * three stays"), "Two * three stays");
});

test("an item with an address, an email address or a control character, or too long, is left out, not cut short", () => {
  assert.equal(plainItem("Install it from https://example.com today"), null);
  assert.equal(plainItem("Or from www.example.com"), null);
  assert.equal(plainItem(`Write to ${["help", "example.org"].join("@")} for a copy`), null);
  assert.equal(plainItem("A bell\u0007 in it"), null);
  assert.equal(plainItem("A\u009b sequence"), null);
  assert.equal(plainItem("x".repeat(260)), "x".repeat(260));
  assert.equal(plainItem("x".repeat(261)), null);
  assert.equal(plainItem("* *"), null);
  assert.equal(plainItem(42), null);
});

test("Clawtrate's items are the list after What's new:, without their pull request number", () => {
  const body = clawNotes("Drag a task into a chat (#1835)", "Bots get six more colours", "A note about #12 stays (#7)");
  assert.deepEqual(clawtrateItems(body), ["Drag a task into a chat", "Bots get six more colours", "A note about #12 stays"]);
  assert.deepEqual(clawtrateItems("What's new\n\n- Not exactly the line\n"), []);
  assert.deepEqual(clawtrateItems("Nothing new here."), []);
});

test("Clawtrate's changes run newest first by date, not list order, each text once, at most eight", () => {
  const releases = [
    claw(9, "2026-12-05T09:00:00Z", ["Nine one (#9)", "Shared text (#3)"]),
    claw(13, "2026-12-05T13:00:00Z", ["Thirteen one (#13)", "Shared text (#4)"]),
    claw(10, "2026-12-05T10:00:00Z", ["Ten one", "Ten two", "Ten three", "Ten four", "Ten five", "Ten six", "Ten seven"]),
    claw(8, "2026-12-04T22:00:00Z", [], { body: null }),
  ];
  const { latest, changes } = clawtrateNotes(releases);
  assert.deepEqual(latest, {
    tag: "v9.0.0-beta.13",
    label: "9.0.0-beta.13",
    date: "2026-12-05",
    url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v9.0.0-beta.13`,
    prerelease: true,
  });
  assert.equal(changes.length, MAX_CHANGES);
  assert.deepEqual(changes.map((c) => c.text), ["Thirteen one", "Shared text", "Ten one", "Ten two", "Ten three", "Ten four", "Ten five", "Ten six"]);
  assert.deepEqual(changes[1], { text: "Shared text", date: "2026-12-05", tag: "v9.0.0-beta.13", url: latest.url });
  assert.equal(changes[2].tag, "v9.0.0-beta.10");
});

test("a Clawtrate release that is not whole refuses the page, and a draft is passed over", () => {
  const good = claw(1, "2026-12-05T01:00:00Z", ["One"]);
  for (const bad of [
    { ...good, tag_name: "" },
    { ...good, prerelease: "true" },
    { ...good, draft: undefined },
    { ...good, published_at: "yesterday" },
    { ...good, html_url: "https://example.com/releases/tag/v1" },
    { ...good, body: undefined },
    null,
  ]) {
    assert.throws(() => clawtrateNotes([good, bad]), SnapshotError);
  }
  assert.throws(() => clawtrateNotes({ message: "not a list" }), /Clawtrate releases: incomplete answer/);
  assert.throws(() => clawtrateNotes([]), /no published release/);
  const draft = claw(2, null, ["Unreleased"], { draft: true });
  assert.deepEqual(clawtrateNotes([draft, good]).changes.map((c) => c.text), ["One"]);
});

test("Eternal Monitor's latest release gives its tag as the label and its notes' items as changes", () => {
  const { latest, changes } = monitorNotes(monitorRelease());
  assert.deepEqual(latest, { tag: "v9.1.0", label: "v9.1.0", date: "2026-11-25", url: `https://github.com/${MONITOR_REPO}/releases/tag/v9.1.0`, prerelease: false });
  assert.deepEqual(changes.map((c) => c.text), ["The tall screen now turns with the tablet.", "A config_value is read across two lines.", "Pairing asks once, see the guide.", "A numbered item counts too."]);
  assert.ok(changes.every((c) => c.tag === "v9.1.0" && c.date === "2026-11-25" && c.url === latest.url));
  assert.deepEqual(monitorNotes(monitorRelease({ body: "No list at all." })).changes, []);
  assert.deepEqual(monitorNotes(monitorRelease({ body: null })).changes, []);
  assert.throws(() => monitorNotes(monitorRelease({ prerelease: true })), /Eternal Monitor release notes: incomplete answer/);
  assert.throws(() => monitorNotes(monitorRelease({ body: undefined })), SnapshotError);
});

test("saved notes are kept only in the snapshot's form, and only their own fields", () => {
  const notes = monitorNotes(monitorRelease());
  const saved = { products: [{ repo: MONITOR_REPO.toLowerCase(), stars: 1, ...notes, extra: "x" }] };
  saved.products[0].latest = { ...notes.latest, extra: "x" };
  assert.deepEqual(keptNotes(saved, MONITOR_REPO), notes);
  assert.equal(keptNotes(saved, CLAWTRATE_REPO), undefined);
  assert.equal(keptNotes(null, MONITOR_REPO), undefined);
  const broken = (change) => ({ products: [{ repo: MONITOR_REPO, ...notes, changes: [change] }] });
  assert.equal(keptNotes(broken({ ...notes.changes[0], text: "See https://example.com" }), MONITOR_REPO), undefined);
  assert.equal(keptNotes(broken({ ...notes.changes[0], url: "https://example.com/x" }), MONITOR_REPO), undefined);
  assert.equal(keptNotes(broken({ ...notes.changes[0], date: "soon" }), MONITOR_REPO), undefined);
  const tooMany = { products: [{ repo: MONITOR_REPO, ...notes, changes: Array(MAX_CHANGES + 1).fill(notes.changes[0]) }] };
  assert.equal(keptNotes(tooMany, MONITOR_REPO), undefined);
});
