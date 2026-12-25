// test/github-snapshot.test.mjs: what scripts/github-snapshot.mjs keeps and
// drops. No network. Every repository, owner and title here is made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import {
  CALENDAR_QUERY, CLAWTRATE_REPO, LEVELS, MONITOR_REPO, PRODUCT_REPOS, SnapshotError, allProducts, calendarFrom, calendarRange, avatarOwners, downloadAvatar, imageType, isPublic, isWholeImage, keptCalendar, keptNotes, keptStarTotal, keptStudioStars, nextLink, reposAll, starTotalFrom, studioStarsFrom,
  main, monitorStats, productStats, refuseEmptied, saveAvatars, searchAll, summarize, validate, writeSnapshot,
} from "../scripts/github-snapshot.mjs";
import { readCalendar } from "../src/front/github-year.js";

// The day every run below takes for today, so no test depends on the real
// date: the made-up calendars end on it.
const NOW = new Date("2026-12-05T12:00:00Z");
// The environment of a run inside GitHub Actions, the deploy's: the only one
// in which a calendar is taken. Every run here is in it unless it says not.
const DEPLOY = { GITHUB_ACTIONS: "true" };

const pr = (repo, number, merged, title = `Change ${number}`) => ({
  repository_url: `https://api.github.com/repos/${repo}`,
  html_url: `https://github.com/${repo}/pull/${number}`,
  number,
  title,
  user: { login: "whoisaldo" },
  pull_request: { merged_at: merged },
});

const repo = (full_name, stars, extra = {}) => ({
  full_name,
  html_url: `https://github.com/${full_name}`,
  stargazers_count: stars,
  private: false,
  visibility: "public",
  ...extra,
});

// A minimal Eternal Monitor block and product list that pass validate().
const latestV1 = { id: 1, tag_name: "v1", published_at: "2026-01-01T00:00:00Z" };
const someMonitor = () => monitorStats(repo("a/b", 1, { forks_count: 0 }), [{ ...latestV1, draft: false, assets: [] }], latestV1);
const someProducts = () => PRODUCT_REPOS.map((_, i) => productStats(repo(`example-org/product-${i}`, i)));

test("a repository the API reports as private is dropped, whatever the search said", () => {
  const items = [
    pr("example-org/open-widget", 1, "2026-01-02T00:00:00Z"),
    pr("example-org/closed-widget", 2, "2026-01-03T00:00:00Z", "Secret title"),
    pr("example-org/internal-widget", 3, "2026-01-04T00:00:00Z"),
  ];
  const repos = {
    "example-org/open-widget": repo("example-org/open-widget", 10),
    "example-org/closed-widget": repo("example-org/closed-widget", 0, { private: true, visibility: "private" }),
    "example-org/internal-widget": repo("example-org/internal-widget", 0, { visibility: "internal" }),
  };
  const out = summarize(items, repos);
  assert.deepEqual(out.map((g) => g.repo), ["example-org/open-widget"]);
  const text = JSON.stringify(out);
  assert.ok(!text.includes("closed-widget"));
  assert.ok(!text.includes("Secret title"));
  assert.ok(!text.includes("internal-widget"));
});

test("a repository that could not be looked up, or is missing, is dropped", () => {
  const items = [pr("example-org/gone", 1, "2026-01-02T00:00:00Z"), pr("example-org/unasked", 2, "2026-01-02T00:00:00Z")];
  assert.deepEqual(summarize(items, { "example-org/gone": null }), []);
});

test("isPublic needs an explicit private: false", () => {
  assert.equal(isPublic(undefined), false);
  assert.equal(isPublic({}), false);
  assert.equal(isPublic({ private: "false" }), false);
  assert.equal(isPublic({ private: false }), true);
  assert.equal(isPublic({ private: false, visibility: "private" }), false);
});

test("his own repositories and the studio's are left out, in any case", () => {
  const items = [
    pr("whoisaldo/side-thing", 1, "2026-01-02T00:00:00Z"),
    pr("WhoIsAldo/other-thing", 2, "2026-01-02T00:00:00Z"),
    pr("sidebandstudio/product", 3, "2026-01-02T00:00:00Z"),
    pr("example-org/open-widget", 4, "2026-01-02T00:00:00Z"),
  ];
  const repos = {
    "whoisaldo/side-thing": repo("whoisaldo/side-thing", 1),
    "WhoIsAldo/other-thing": repo("WhoIsAldo/other-thing", 1),
    "sidebandstudio/product": repo("sidebandstudio/product", 1),
    "example-org/open-widget": repo("example-org/open-widget", 1),
  };
  assert.deepEqual(summarize(items, repos).map((g) => g.repo), ["example-org/open-widget"]);
});

test("unmerged pull requests and other authors' are left out", () => {
  const open = { ...pr("example-org/open-widget", 1, null), pull_request: { merged_at: null } };
  const theirs = { ...pr("example-org/open-widget", 2, "2026-01-02T00:00:00Z"), user: { login: "someone-else" } };
  assert.deepEqual(summarize([open, theirs], { "example-org/open-widget": repo("example-org/open-widget", 1) }), []);
});

test("groups by repository: most merged first, then stars; newest pull request first", () => {
  const items = [
    pr("example-org/small", 1, "2026-03-01T10:00:00Z"),
    pr("example-org/big", 5, "2026-01-01T10:00:00Z"),
    pr("example-org/busy", 7, "2026-02-01T10:00:00Z"),
    pr("example-org/busy", 9, "2026-04-01T10:00:00Z"),
  ];
  const repos = {
    "example-org/small": repo("example-org/small", 5),
    "example-org/big": repo("example-org/big", 900),
    "example-org/busy": repo("example-org/busy", 50),
  };
  const out = summarize(items, repos);
  assert.deepEqual(out.map((g) => [g.repo, g.merged]), [["example-org/busy", 2], ["example-org/big", 1], ["example-org/small", 1]]);
  assert.deepEqual(out[0].pulls, [
    { number: 9, title: "Change 9", url: "https://github.com/example-org/busy/pull/9", merged: "2026-04-01" },
    { number: 7, title: "Change 7", url: "https://github.com/example-org/busy/pull/7", merged: "2026-02-01" },
  ]);
  assert.equal(out[0].stars, 50);
  assert.doesNotThrow(() => validate({ contributions: out, eternalMonitor: someMonitor(), products: someProducts() }));
});

test("release numbers add every asset of every published release", () => {
  const releases = [
    { id: 3, tag_name: "v2.0.0", draft: false, assets: [{ download_count: 3 }, { download_count: 4 }] },
    { id: 2, tag_name: "v1.0.0", draft: false, assets: [] },
    { id: 4, tag_name: "v3.0.0", draft: true, assets: [{ download_count: 100 }] },
  ];
  const m = monitorStats(repo("example-org/display", 12, { forks_count: 2 }), releases, {
    id: 3,
    tag_name: "v2.0.0",
    published_at: "2026-05-06T07:08:09Z",
    html_url: "https://github.com/example-org/display/releases/tag/v2.0.0",
  });
  assert.equal(m.stars, 12);
  assert.equal(m.forks, 2);
  assert.equal(m.releases, 2);
  assert.equal(m.downloads, 7);
  assert.deepEqual(m.latest, { tag: "v2.0.0", date: "2026-05-06", url: "https://github.com/example-org/display/releases/tag/v2.0.0" });
});

test("a snapshot with missing numbers is refused, so the last good file stays", () => {
  assert.throws(() => validate({ contributions: [], eternalMonitor: { stars: 1, forks: 1, releases: 1, latest: { tag: "v1", date: "2026-01-01" } } }));
  assert.throws(() => validate({ contributions: [{ repo: "a/b", url: "u", stars: 1, merged: 2, pulls: [] }], eternalMonitor: { stars: 1, forks: 1, releases: 1, downloads: 1, latest: { tag: "v1", date: "2026-01-01" } } }));
});

test("a repository on the skip list is left out, in any case", () => {
  const items = [pr("example-org/link-list", 1, "2026-01-02T00:00:00Z"), pr("example-org/open-widget", 2, "2026-01-02T00:00:00Z")];
  const repos = {
    "example-org/link-list": repo("example-org/link-list", 9000),
    "example-org/open-widget": repo("example-org/open-widget", 1),
  };
  assert.deepEqual(summarize(items, repos, ["Example-Org/Link-List"]).map((g) => g.repo), ["example-org/open-widget"]);
});

test("a search is taken only when every reported result arrived", async () => {
  const full = (n) => Array.from({ length: n }, (_, i) => ({ number: i }));
  const pages = (list) => async (n) => list[n - 1];

  const two = await searchAll(pages([{ total_count: 130, items: full(100) }, { total_count: 130, items: full(30) }]));
  assert.equal(two.length, 130);
  assert.deepEqual(await searchAll(pages([{ total_count: 0, items: [] }])), []);

  // Thirteen reported and none sent.
  await assert.rejects(searchAll(pages([{ total_count: 13, items: [] }])), SnapshotError);
  // More than the API pages through.
  await assert.rejects(searchAll(pages([{ total_count: 1001, items: full(100) }])), SnapshotError);
  await assert.rejects(searchAll(pages([{ total_count: 5, items: full(5), incomplete_results: true }])), SnapshotError);
  await assert.rejects(searchAll(pages([{ message: "not a search answer" }])), SnapshotError);

  // A result repeated on the next page counts once, so the one it pushed out
  // is still owed.
  const at = (n) => ({ html_url: `https://github.com/example-org/open-widget/pull/${n}` });
  const repeated = [{ total_count: 3, items: [at(1), at(2)] }, { total_count: 3, items: [at(2)] }];
  await assert.rejects(searchAll(pages([...repeated, { total_count: 3, items: [] }])), SnapshotError);
  const whole = await searchAll(pages([...repeated, { total_count: 3, items: [at(3)] }]));
  assert.deepEqual(whole.map((i) => i.html_url), [at(1), at(2), at(3)].map((i) => i.html_url));
});

test("a snapshot with no contributions does not replace one that has some", () => {
  const empty = { contributions: [] };
  assert.throws(() => refuseEmptied(empty, { contributions: [{ repo: "example-org/open-widget" }] }), SnapshotError);
  assert.equal(refuseEmptied(empty, null), empty);
  assert.equal(refuseEmptied(empty, { contributions: [] }), empty);
});

test("the file is written whole, and a write that fails leaves the old one", () => {
  const dir = mkdtempSync(join(tmpdir(), "github-snapshot-"));
  const file = join(dir, "github.json");
  try {
    writeSnapshot(file, { a: 1 });
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { a: 1 });
    assert.deepEqual(readdirSync(dir), ["github.json"]);

    // The neighbour it writes first cannot be written: a folder has its name.
    mkdirSync(`${file}.tmp`);
    assert.throws(() => writeSnapshot(file, { a: 2 }), SnapshotError);
    assert.deepEqual(JSON.parse(readFileSync(file, "utf8")), { a: 1 });
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("a warning never repeats an error's own text, which can quote an unchecked answer", async () => {
  const dir = mkdtempSync(join(tmpdir(), "github-snapshot-"));
  const file = join(dir, "github.json");
  const kept = '{"kept":true}\n';
  const realFetch = globalThis.fetch;
  const realWarn = console.warn;
  const warned = [];
  console.warn = (line) => warned.push(String(line));
  try {
    // An answer cut off mid-way: the parser's own message quotes it.
    writeFileSync(file, kept);
    globalThis.fetch = async () => new Response('{"items":[{"repository_url":"https://api.github.com/repos/example-org/closed-widget"', { status: 200 });
    await main(file);
    // A request that fails with a message naming a repository.
    globalThis.fetch = async () => {
      throw new Error("could not reach example-org/closed-widget");
    };
    await main(file);
  } finally {
    globalThis.fetch = realFetch;
    console.warn = realWarn;
  }
  try {
    assert.equal(warned.length, 2);
    assert.match(warned[0], /pull request search: unreadable answer/);
    assert.match(warned[1], /pull request search: no answer/);
    assert.ok(warned.every((line) => !line.includes("closed-widget")));
    assert.equal(readFileSync(file, "utf8"), kept);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test("the co-founder's calendar repository is on the skip list, so it is not listed as someone else's", () => {
  const items = [pr("alitleis123/NEU-Academic-Calendar-ICS", 1, "2026-01-02T00:00:00Z"), pr("example-org/open-widget", 2, "2026-01-02T00:00:00Z")];
  const repos = {
    "alitleis123/NEU-Academic-Calendar-ICS": repo("alitleis123/NEU-Academic-Calendar-ICS", 0),
    "example-org/open-widget": repo("example-org/open-widget", 1),
  };
  assert.deepEqual(summarize(items, repos).map((g) => g.repo), ["example-org/open-widget"]);
});

test("a product's stars come only from a repository the API reports as public", () => {
  assert.equal(PRODUCT_REPOS.length, 3);
  assert.deepEqual(productStats(repo("example-org/app", 7)), { repo: "example-org/app", url: "https://github.com/example-org/app", stars: 7 });
  assert.equal(productStats(repo("example-org/app", 7, { private: true, visibility: "private" })), null);
  assert.equal(productStats(null), null);
});

test("a snapshot with a product missing its stars, or missing altogether, is refused", () => {
  const m = someMonitor();
  const [a, b] = someProducts();
  assert.doesNotThrow(() => validate({ contributions: [], eternalMonitor: m, products: someProducts() }));
  assert.throws(() => validate({ contributions: [], eternalMonitor: m, products: [a, b, { repo: "a/b", url: "u" }] }), SnapshotError);
  assert.throws(() => validate({ contributions: [], eternalMonitor: m, products: [a, b, { repo: "a/b", url: "u", stars: -1 }] }), SnapshotError);
  assert.throws(() => validate({ contributions: [], eternalMonitor: m, products: [a, b] }), SnapshotError);
  assert.throws(() => validate({ contributions: [], eternalMonitor: m }), SnapshotError);
});

test("every product needs one complete, public answer, or none of them is taken", () => {
  const good = PRODUCT_REPOS.map((name, i) => repo(name, i + 1));
  assert.deepEqual(allProducts(good).map((p) => p.stars), [1, 2, 3]);
  // An HTTP 200 with an empty object for one product.
  assert.throws(() => allProducts([good[0], {}, good[2]]), SnapshotError);
  assert.throws(() => allProducts([good[0], good[1], repo(PRODUCT_REPOS[2], 4, { private: true, visibility: "private" })]), SnapshotError);
  assert.throws(() => allProducts([good[0], good[1], { ...good[2], stargazers_count: undefined }]), SnapshotError);
  assert.throws(() => allProducts(good.slice(0, 2)), SnapshotError);
});

test("Eternal Monitor's totals need a public repository and a release list that holds the latest release", () => {
  const releases = [{ id: 7, tag_name: "v0.3.6", draft: false, assets: [{ download_count: 5 }] }];
  const latest = { id: 7, tag_name: "v0.3.6", published_at: "2026-11-25T00:00:00Z" };
  assert.equal(monitorStats(repo(MONITOR_REPO, 1), releases, latest).downloads, 5);
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1, { private: true, visibility: "private" }), releases, latest), SnapshotError);
  assert.throws(() => monitorStats({}, releases, latest), SnapshotError);
  // A list cut short before the latest release, or one that answered for
  // another repository.
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1), [], latest), SnapshotError);
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1), [{ ...releases[0], id: 8 }], latest), SnapshotError);
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1), [{ ...releases[0], draft: true }], latest), SnapshotError);
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1), {}, latest), SnapshotError);
  assert.throws(() => monitorStats(repo(MONITOR_REPO, 1), releases, {}), SnapshotError);
});

test("a repository renamed or moved since the pull request is judged by its name today", () => {
  const items = [
    pr("example-org/moved-home", 1, "2026-01-02T00:00:00Z"),
    pr("example-org/moved-to-studio", 2, "2026-01-02T00:00:00Z"),
    pr("example-org/old-list-name", 3, "2026-01-02T00:00:00Z"),
    pr("example-org/old-widget-name", 4, "2026-01-02T00:00:00Z"),
    pr("example-org/open-widget", 5, "2026-01-03T00:00:00Z"),
  ];
  const repos = {
    "example-org/moved-home": repo("WhoIsAldo/moved-home", 3),
    "example-org/moved-to-studio": repo("sidebandstudio/moved-to-studio", 3),
    "example-org/old-list-name": repo("Example-Org/Link-List", 900),
    // Renamed onto a repository that is also listed under its new name: one
    // group, under the name GitHub gives it today.
    "example-org/old-widget-name": repo("example-org/open-widget", 7),
    "example-org/open-widget": repo("example-org/open-widget", 7),
  };
  const out = summarize(items, repos, ["example-org/link-list"]);
  assert.deepEqual(out.map((g) => [g.repo, g.merged]), [["example-org/open-widget", 2]]);
  const text = JSON.stringify(out);
  assert.ok(!/moved|link-list/i.test(text));
  // A lookup with no name of its own is not trusted either.
  assert.deepEqual(summarize([pr("example-org/nameless", 1, "2026-01-02T00:00:00Z")], { "example-org/nameless": { ...repo("x/y", 1), full_name: undefined } }), []);
  // The avatar is found under the name the group carries.
  repos["example-org/old-widget-name"].owner = { avatar_url: "https://avatars.githubusercontent.com/u/9?v=4" };
  assert.deepEqual(avatarOwners(out, { "example-org/old-widget-name": repos["example-org/old-widget-name"] }), [
    { login: "example-org", url: "https://avatars.githubusercontent.com/u/9?v=4" },
  ]);
});

// Real, decodable pictures: noise, so a cut anywhere loses pixels.
const noise = (seed) => {
  const px = new Uint8Array(48 * 48 * 3);
  let x = seed;
  for (let i = 0; i < px.length; i++) px[i] = (x = (x * 1103515245 + 12345) >>> 0) >>> 24;
  return sharp(px, { raw: { width: 48, height: 48, channels: 3 } });
};
const PNG = new Uint8Array(await noise(1).png().toBuffer());
const PNG2 = new Uint8Array(await noise(2).png().toBuffer());
const JPG = new Uint8Array(await noise(3).jpeg({ quality: 90 }).toBuffer());
// The reviewer's stub: a PNG signature and three bytes.
const STUB = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2, 3]);
const avatar = (id) => `https://avatars.githubusercontent.com/u/${id}?v=4`;

test("an avatar is a PNG or a JPEG by its first bytes, nothing else", () => {
  assert.equal(imageType(PNG), "png");
  assert.equal(imageType(JPG), "jpg");
  assert.equal(imageType(new TextEncoder().encode("<html>not found</html>")), null);
  assert.equal(imageType(undefined), null);
});

test("only a picture that decodes whole counts as one", async () => {
  assert.equal(await isWholeImage(PNG, "png"), true);
  assert.equal(await isWholeImage(JPG, "jpg"), true);
  assert.equal(await isWholeImage(STUB, "png"), false);
  assert.equal(await isWholeImage(PNG.slice(0, Math.floor(PNG.length / 2)), "png"), false);
  assert.equal(await isWholeImage(PNG.slice(0, PNG.length - 12), "png"), false);
  assert.equal(await isWholeImage(JPG.slice(0, Math.floor(JPG.length / 2)), "jpg"), false);
  // A whole JPEG is not a PNG because its name says so.
  assert.equal(await isWholeImage(JPG, "png"), false);
});

test("a truncated HTTP 200 avatar, or a stub, leaves the saved one byte for byte", async () => {
  const dir = mkdtempSync(join(tmpdir(), "github-avatars-"));
  const realFetch = globalThis.fetch;
  try {
    writeFileSync(join(dir, "cut.png"), PNG);
    writeFileSync(join(dir, "stub.png"), PNG);
    writeFileSync(join(dir, "cutjpg.jpg"), JPG);
    const bodies = {
      [avatar(1)]: PNG2.slice(0, Math.floor(PNG2.length * 0.6)),
      [avatar(2)]: STUB,
      [avatar(3)]: JPG.slice(0, Math.floor(JPG.length * 0.6)),
    };
    globalThis.fetch = async (url) => new Response(bodies[String(url).replace(/&s=96$/, "")], { status: 200 });
    const saved = await saveAvatars(dir, [
      { login: "cut", url: avatar(1) },
      { login: "stub", url: avatar(2) },
      { login: "cutjpg", url: avatar(3) },
    ], downloadAvatar);
    assert.equal(saved, 0);
    assert.deepEqual(readdirSync(dir).sort(), ["cut.png", "cutjpg.jpg", "stub.png"]);
    assert.ok(readFileSync(join(dir, "cut.png")).equals(Buffer.from(PNG)));
    assert.ok(readFileSync(join(dir, "stub.png")).equals(Buffer.from(PNG)));
    assert.ok(readFileSync(join(dir, "cutjpg.jpg")).equals(Buffer.from(JPG)));
  } finally {
    globalThis.fetch = realFetch;
    rmSync(dir, { recursive: true, force: true });
  }
});

test("each owner is named once, lower case, with the avatar its repository's lookup gave", () => {
  const groups = [{ repo: "Example-Org/one" }, { repo: "example-org/two" }, { repo: "other/three" }];
  const repos = {
    "Example-Org/one": { owner: { avatar_url: avatar(1) } },
    "example-org/two": { owner: { avatar_url: avatar(1) } },
    "other/three": null,
  };
  assert.deepEqual(avatarOwners(groups, repos), [
    { login: "example-org", url: avatar(1) },
    { login: "other", url: undefined },
  ]);
});

test("avatars are saved from GitHub's avatar host only; a failed download keeps the copy there, and owners no longer listed lose theirs", async () => {
  const dir = mkdtempSync(join(tmpdir(), "github-avatars-"));
  try {
    writeFileSync(join(dir, "kept.png"), "old");
    writeFileSync(join(dir, "gone.png"), "old");
    writeFileSync(join(dir, "switched.png"), "old");
    writeFileSync(join(dir, "notes.txt"), "not an avatar");
    const asked = [];
    const answers = { [avatar(1)]: PNG, [avatar(3)]: JPG, [avatar(4)]: new TextEncoder().encode("<html>"), [avatar(5)]: STUB };
    const download = async (url) => {
      asked.push(url);
      const bytes = answers[url.replace(/&s=96$/, "")];
      if (!bytes) throw new Error("could not reach example-org");
      return bytes;
    };
    const saved = await saveAvatars(dir, [
      { login: "fresh", url: avatar(1) },
      { login: "kept", url: avatar(2) },
      { login: "switched", url: avatar(3) },
      { login: "not-an-image", url: avatar(4) },
      { login: "stubbed", url: avatar(5) },
      { login: "elsewhere", url: "https://example.com/a.png" },
      { login: "../escape", url: avatar(1) },
    ], download);
    assert.equal(saved, 2);
    assert.ok(asked.every((url) => url.startsWith("https://avatars.githubusercontent.com/") && url.endsWith("&s=96")));
    assert.deepEqual(readdirSync(dir).sort(), ["fresh.png", "kept.png", "notes.txt", "switched.jpg"]);
    assert.ok(asked.some((url) => url.startsWith(avatar(5))));
    assert.deepEqual([...readFileSync(join(dir, "fresh.png"))], [...PNG]);
    assert.equal(readFileSync(join(dir, "kept.png"), "utf8"), "old");
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

// A made-up GraphQL answer for the contribution calendar: `weeks` weeks from
// `from` (a Sunday), the last one `last` days long, each day's count from
// `n(i)` for the i-th day. Levels follow the count the way GitHub's do. The
// token it was asked with is `viewer`'s, by default a deploy's, not his, and
// `restricted` is how many of his contributions GitHub says that viewer may
// not see, by default none.
function calendarAnswer({ from = "2025-11-30", weeks = 53, last = 7, n = (i) => (i % 3 === 0 ? 0 : i % 7), viewer = "github-actions[bot]", restricted = 0 } = {}) {
  const start = Date.parse(`${from}T00:00:00Z`);
  let i = 0;
  const level = (c) => LEVELS[c === 0 ? 0 : Math.min(4, Math.ceil(c / 2))];
  const out = Array.from({ length: weeks }, (_, w) => ({
    contributionDays: Array.from({ length: w === weeks - 1 ? last : 7 }, () => {
      const date = new Date(start + i * 86_400_000).toISOString().slice(0, 10);
      const contributionCount = n(i++);
      return { date, contributionCount, contributionLevel: level(contributionCount) };
    }),
  }));
  const total = out.flatMap((w) => w.contributionDays).reduce((s, d) => s + d.contributionCount, 0);
  return { data: { viewer: { login: viewer }, user: { contributionsCollection: { restrictedContributionsCount: restricted, contributionCalendar: { totalContributions: total, weeks: out } } } } };
}

// One repository in an owner's list, as the API lists it. Names are made up:
// the studio's that count are lanterns, which the file may name, and every
// other one is a quiet harbour, which nothing may.
const listed = (id, stars, owner = "whoisaldo", extra = {}) => ({
  id,
  full_name: `${owner}/${owner === "sidebandstudio" && !extra.fork && !extra.archived && !extra.private ? "Lantern" : "quiet-harbour"}-${id}`,
  owner: { login: owner },
  fork: false,
  archived: false,
  private: false,
  visibility: "public",
  stargazers_count: stars,
  ...extra,
});
// His list and the studio's: 5 and 12 and 20 count; a fork, an archived
// one and a private one do not. 37 stars on 3 repositories.
const ownList = () => [listed(1, 5), listed(2, 100, "whoisaldo", { fork: true }), listed(3, 50, "whoisaldo", { archived: true })];
const studioList = () => [listed(10, 12, "sidebandstudio"), listed(11, 20, "sidebandstudio"), listed(12, 999, "sidebandstudio", { private: true, visibility: "private" })];
const USER_REPOS = "/users/whoisaldo/repos";
const ORG_REPOS = "/orgs/sidebandstudio/repos";

// The answer's days, to change one in place.
const daysOf = (answer) => answer.data.user.contributionsCollection.contributionCalendar.weeks.flatMap((w) => w.contributionDays);
const calendarOf = (answer) => answer.data.user.contributionsCollection.contributionCalendar;

// Release notes for the made-up GitHub: Eternal Monitor's latest release
// and a page of Clawtrate's betas.
const monitorLatest = (extra = {}) => ({
  id: 9,
  tag_name: "v0.3.6",
  draft: false,
  prerelease: false,
  published_at: "2026-11-25T00:00:00Z",
  html_url: `https://github.com/${MONITOR_REPO}/releases/tag/v0.3.6`,
  body: "## What's new in v0.3.6\n\n- The tablet screen turns upright.\n\n### Known issues\n\n- Not this one.\n",
  ...extra,
});
const clawRelease = (n, items) => ({
  tag_name: `v0.1.1-beta.${n}`,
  draft: false,
  prerelease: true,
  published_at: `2026-12-05T0${n}:00:00Z`,
  html_url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v0.1.1-beta.${n}`,
  body: `A beta.\n\nWhat's new:\n\n${items.map((i) => `- ${i}`).join("\n")}\n`,
});
const clawReleases = () => [clawRelease(1, ["Older change (#1)"]), clawRelease(2, ["Newer change (#2)"])];

// The whole run against a made-up GitHub. `over` replaces the answer for a
// path, or gives a function that answers by the query, such as the page;
// every repository, owner and number is made up.
function fakeGitHub(over = {}) {
  const asked = [];
  const queries = [];
  const answers = {
    "/search/issues": { total_count: 1, incomplete_results: false, items: [pr("example-org/open-widget", 4, "2026-02-01T00:00:00Z")] },
    "/repos/example-org/open-widget": repo("example-org/open-widget", 5, { owner: { avatar_url: avatar(1) } }),
    [`/repos/${MONITOR_REPO}`]: repo(MONITOR_REPO, 12, { forks_count: 2 }),
    [`/repos/${MONITOR_REPO}/releases`]: [{ id: 9, tag_name: "v0.3.6", draft: false, assets: [{ download_count: 40 }] }],
    [`/repos/${MONITOR_REPO}/releases/latest`]: monitorLatest(),
    [`/repos/${CLAWTRATE_REPO}/releases`]: clawReleases(),
    ...Object.fromEntries(PRODUCT_REPOS.filter((n) => n !== MONITOR_REPO).map((n, i) => [`/repos/${n}`, repo(n, 20 + i)])),
    "/graphql": calendarAnswer(),
    [USER_REPOS]: ownList(),
    [ORG_REPOS]: studioList(),
    ...over,
  };
  const fetch = async (url, init) => {
    const u = new URL(String(url));
    asked.push(u.pathname);
    if (u.pathname === "/graphql" && init?.body) queries.push(JSON.parse(init.body));
    if (u.hostname === "avatars.githubusercontent.com") return new Response(PNG, { status: 200 });
    if (!(u.pathname in answers)) return new Response("{}", { status: 404 });
    const answer = answers[u.pathname];
    const body = typeof answer === "function" ? answer(u.searchParams) : answer;
    if (body instanceof Response) return body;
    return new Response(typeof body === "string" ? body : JSON.stringify(body), { status: 200 });
  };
  return { fetch, asked, queries };
}

async function runMain(gh, previous, now = NOW, env = DEPLOY) {
  const dir = mkdtempSync(join(tmpdir(), "github-snapshot-"));
  const file = join(dir, "github.json");
  if (previous !== undefined) writeFileSync(file, previous);
  const realFetch = globalThis.fetch;
  const realWarn = console.warn;
  const realLog = console.log;
  const said = [];
  console.warn = (line) => said.push(String(line));
  console.log = (line) => said.push(String(line));
  globalThis.fetch = gh.fetch;
  try {
    await main(file, join(dir, "avatars"), now, env);
    return { text: readFileSync(file, "utf8"), said };
  } finally {
    globalThis.fetch = realFetch;
    console.warn = realWarn;
    console.log = realLog;
    rmSync(dir, { recursive: true, force: true });
  }
}

const previous = `${JSON.stringify({ kept: true })}\n`;

test("a complete answer writes all three products", async () => {
  const { text } = await runMain(fakeGitHub(), previous);
  const snap = JSON.parse(text);
  assert.equal(snap.products.length, 3);
  assert.deepEqual(snap.products.map((p) => p.repo), PRODUCT_REPOS);
  assert.equal(snap.eternalMonitor.downloads, 40);
  assert.deepEqual(snap.contributions.map((g) => g.repo), ["example-org/open-widget"]);
});

test("an HTTP 200 with {} for one product keeps the old file", async () => {
  const { text, said } = await runMain(fakeGitHub({ [`/repos/${PRODUCT_REPOS[2]}`]: {} }), previous);
  assert.equal(text, previous);
  assert.match(said.join("\n"), /warning: product repository: not a complete public answer; kept the last snapshot/);
});

test("a product answered as private keeps the old file and is named nowhere", async () => {
  const name = PRODUCT_REPOS[0];
  const { text, said } = await runMain(fakeGitHub({ [`/repos/${name}`]: repo(name, 99, { private: true, visibility: "private", description: "Secret plans" }) }), previous);
  assert.equal(text, previous);
  assert.ok(said.every((line) => !line.includes("Secret plans") && !line.includes("99")));
});

test("Eternal Monitor answered as private is not asked for its releases, and the old file stays", async () => {
  const gh = fakeGitHub({ [`/repos/${MONITOR_REPO}`]: repo(MONITOR_REPO, 12, { private: true, visibility: "private" }) });
  const { text } = await runMain(gh, previous);
  assert.equal(text, previous);
  assert.ok(!gh.asked.some((p) => p.includes("/releases")));
});

test("a release list without the latest release keeps the old file", async () => {
  const { text } = await runMain(fakeGitHub({ [`/repos/${MONITOR_REPO}/releases`]: [] }), previous);
  assert.equal(text, previous);
  const { text: other } = await runMain(fakeGitHub({ [`/repos/${MONITOR_REPO}/releases`]: { message: "not a list" } }), previous);
  assert.equal(other, previous);
});

// Runs against a made-up GitHub whose answer is wrong in one way, and checks
// the old file stays byte for byte and the only line printed is the one fixed
// warning, so nothing from the answer, `secret` included, is repeated.
async function keepsOld(over, warning, secret) {
  const { text, said } = await runMain(fakeGitHub(over), previous);
  assert.equal(text, previous);
  assert.deepEqual(said, [`github-snapshot: warning: ${warning}; kept the last snapshot in src/data/github.json`]);
  assert.ok(!said[0].includes(secret));
}

const RELEASES = `/repos/${MONITOR_REPO}/releases`;
const latestRelease = { id: 9, tag_name: "v0.3.6", draft: false, name: "Quiet harbour build" };

test("a release list without assets keeps the old file", async () => {
  await keepsOld({ [RELEASES]: [latestRelease] }, "Eternal Monitor releases: incomplete answer", "Quiet harbour");
});

test("an asset without a download count keeps the old file", async () => {
  const releases = [{ ...latestRelease, assets: [{ name: "quiet-harbour.zip" }] }];
  await keepsOld({ [RELEASES]: releases }, "Eternal Monitor releases: incomplete answer", "quiet-harbour");
});

test("a download count that is not a whole number of zero or more keeps the old file", async () => {
  for (const download_count of [2.5, -3, "40", null]) {
    const releases = [{ ...latestRelease, assets: [{ name: "quiet-harbour.zip", download_count }] }];
    await keepsOld({ [RELEASES]: releases }, "Eternal Monitor releases: incomplete answer", "quiet-harbour");
  }
});

test("a release listed twice keeps the old file", async () => {
  const once = { ...latestRelease, assets: [{ name: "quiet-harbour.zip", download_count: 40 }] };
  await keepsOld({ [RELEASES]: [once, once] }, "Eternal Monitor releases: the same release listed twice", "quiet-harbour");
});

test("a release listing that did not finish keeps the old file", async () => {
  // Full pages with no end: page n holds releases 100(n-1)+1 to 100n.
  const fullPage = (q) => {
    const n = Number(q.get("page"));
    return Array.from({ length: 100 }, (_, i) => ({ id: (n - 1) * 100 + i + 1, tag_name: n === 1 && i === 8 ? "v0.3.6" : `v-quiet-${n}-${i}`, draft: false, assets: [{ download_count: 1 }] }));
  };
  await keepsOld({ [RELEASES]: fullPage }, "Eternal Monitor releases: more pages than it reads", "v-quiet");
  // A full first page, then a page that fails.
  const failsAfterOne = (q) => (q.get("page") === "1" ? fullPage(q) : new Response('{"message":"v-quiet broke"}', { status: 502 }));
  await keepsOld({ [RELEASES]: failsAfterOne }, "Eternal Monitor releases: HTTP 502", "v-quiet");
});

test("three product answers for the same repository keep the old file", async () => {
  const same = repo(PRODUCT_REPOS[0], 31337, { forks_count: 1, description: "Quiet harbour twin" });
  const over = Object.fromEntries(PRODUCT_REPOS.map((n) => [`/repos/${n}`, same]));
  await keepsOld(over, "product repository: not the repository asked for", "Quiet harbour");
});

test("a product answer for another repository than the one asked for keeps the old file", async () => {
  const name = PRODUCT_REPOS[2];
  await keepsOld({ [`/repos/${name}`]: repo("example-org/quiet-harbour", 7) }, "product repository: not the repository asked for", "quiet-harbour");
});

test("a complete answer over two release pages, with product names in another case, still writes", async () => {
  const page = (q) =>
    q.get("page") === "1"
      ? Array.from({ length: 100 }, (_, i) => ({ id: 100 + i, tag_name: `v0.1.${i}`, draft: false, assets: [{ download_count: 2 }, { download_count: 0 }] }))
      : [{ id: 9, tag_name: "v0.3.6", draft: false, assets: [{ download_count: 40 }] }, { id: 8, tag_name: "v0.3.5", draft: true, assets: [{ download_count: 5 }] }];
  const upper = PRODUCT_REPOS[0].toUpperCase();
  const { text, said } = await runMain(fakeGitHub({ [RELEASES]: page, [`/repos/${PRODUCT_REPOS[0]}`]: repo(upper, 4) }), previous);
  const snap = JSON.parse(text);
  assert.equal(snap.eternalMonitor.releases, 101);
  assert.equal(snap.eternalMonitor.downloads, 240);
  assert.deepEqual(snap.products.map((p) => p.repo), [upper, ...PRODUCT_REPOS.slice(1)]);
  assert.equal(said.length, 1);
  assert.match(said[0], /101 releases, 240 downloads; 3 products/);
});

test("a complete calendar is written as dates, a total, and each day's count and level", async () => {
  const answer = calendarAnswer({ last: 6, n: (i) => (i === 3 ? 12 : i % 5) });
  // A Friday: the year ends a day before the made-up calendars usually do.
  const { text, said } = await runMain(fakeGitHub({ "/graphql": answer }), previous, new Date("2026-12-04T09:30:00Z"));
  const { calendar } = JSON.parse(text);
  const days = daysOf(answer);
  assert.equal(days.length, 370);
  assert.equal(calendar.from, "2025-11-30");
  assert.equal(calendar.to, days.at(-1).date);
  assert.equal(calendar.total, days.reduce((s, d) => s + d.contributionCount, 0));
  assert.equal(calendar.counts, days.map((d) => d.contributionCount).join(","));
  assert.equal(calendar.levels, days.map((d) => LEVELS.indexOf(d.contributionLevel)).join(""));
  assert.match(said.join("\n"), new RegExp(`${calendar.total} contributions in the last year`));
});

test("a calendar of 54 weeks, which a year that starts on a Saturday spans, is whole", () => {
  const cal = calendarFrom(calendarAnswer({ from: "2025-12-07", weeks: 54, last: 1 }), calendarRange(new Date("2026-12-13T12:00:00Z")), DEPLOY);
  assert.equal(cal.counts.split(",").length, 372);
  assert.equal(cal.levels.length, 372);
});

const CAL = "/graphql";

// The calendar a saved file holds: a different year from the one the made-up
// GitHub answers, so a test can tell which one was written.
const savedCalendar = calendarFrom(calendarAnswer({ from: "2025-11-23", n: (i) => i % 4 }), calendarRange(new Date("2026-11-28T12:00:00Z")), DEPLOY);
const withCalendar = `${JSON.stringify({ kept: true, calendar: savedCalendar })}\n`;

// Runs against a made-up GitHub whose calendar answer is wrong in one way,
// and checks that everything else is written as usual, the saved calendar is
// written again (or none, from a file that has none), and the only lines
// printed are the summary and the one fixed warning, so nothing from the
// answer, `secret` included, is repeated.
async function keepsCalendar(over, warning, secret, env = DEPLOY) {
  const { text, said } = await runMain(fakeGitHub(over), withCalendar, NOW, env);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.calendar, savedCalendar);
  assert.ok(!("kept" in snap), "the whole file is replaced");
  assert.deepEqual(snap.contributions.map((g) => g.repo), ["example-org/open-widget"]);
  assert.deepEqual(snap.products.map((p) => p.repo), PRODUCT_REPOS);
  assert.equal(snap.eternalMonitor.downloads, 40);
  assert.equal(said.length, 2);
  assert.match(said[0], new RegExp(`^github-snapshot: 1 merged pull requests .*; ${savedCalendar.total} contributions in the last year;`));
  assert.equal(said[1], `github-snapshot: warning: ${warning}; kept the last calendar in src/data/github.json`);
  assert.ok(!text.includes(secret));
  assert.ok(said.every((line) => !line.includes(secret)));

  const none = await runMain(fakeGitHub(over), previous, NOW, env);
  const bare = JSON.parse(none.text);
  assert.ok(!("calendar" in bare));
  assert.equal(bare.products.length, 3);
  assert.match(none.said[0], /; no calendar; /);
  assert.equal(none.said[1], `github-snapshot: warning: ${warning}; wrote no calendar, since the last snapshot had none`);
  assert.ok(none.said.every((line) => !line.includes(secret)));
}

test("a calendar that failed, or did not answer, writes the rest and keeps the saved calendar", async () => {
  await keepsCalendar({ [CAL]: () => new Response('{"message":"quiet-harbour broke"}', { status: 502 }) }, "contribution calendar: HTTP 502", "quiet-harbour");
  await keepsCalendar({ [CAL]: '{"data":{"user":{"contributionsCollection":{"contributionCalendar":{"quiet-harbour"' }, "contribution calendar: unreadable answer", "quiet-harbour");
  const errors = { data: null, errors: [{ message: "Could not resolve to a User with the login of quiet-harbour" }] };
  await keepsCalendar({ [CAL]: errors }, "contribution calendar: incomplete answer", "quiet-harbour");
  await keepsCalendar({ [CAL]: { ...calendarAnswer(), errors: [{ message: "quiet-harbour timed out" }] } }, "contribution calendar: incomplete answer", "quiet-harbour");
  await keepsCalendar({ [CAL]: {} }, "contribution calendar: incomplete answer", "quiet-harbour");
});

test("a calendar short of a year, or with a week cut short, writes the rest and keeps the saved calendar", async () => {
  await keepsCalendar({ [CAL]: calendarAnswer({ weeks: 52 }) }, "contribution calendar: not a year of weeks", "quiet");
  await keepsCalendar({ [CAL]: calendarAnswer({ weeks: 55, last: 1 }) }, "contribution calendar: not a year of weeks", "quiet");
  const cut = calendarAnswer();
  calendarOf(cut).weeks[20].contributionDays.pop();
  await keepsCalendar({ [CAL]: cut }, "contribution calendar: not a year of weeks", "quiet");
  const empty = calendarAnswer();
  calendarOf(empty).weeks[52].contributionDays = [];
  await keepsCalendar({ [CAL]: empty }, "contribution calendar: not a year of weeks", "quiet");
  // 53 weeks from a Sunday with one day in the last: 365 days, a day short.
  await keepsCalendar({ [CAL]: calendarAnswer({ last: 1 }) }, "contribution calendar: not a year of days", "quiet");
});

test("dates with a gap, a repeat, out of order, not from a Sunday or not real days write the rest and keep the saved calendar", async () => {
  const change = (edit) => {
    const answer = calendarAnswer();
    edit(daysOf(answer));
    return answer;
  };
  const order = "contribution calendar: dates out of order";
  await keepsCalendar({ [CAL]: change((d) => (d[100].date = d[101].date)) }, order, "quiet");
  await keepsCalendar({ [CAL]: change((d) => (d[200].date = "2026-06-29")) }, order, "quiet");
  await keepsCalendar({ [CAL]: change((d) => ([d[40].date, d[41].date] = [d[41].date, d[40].date])) }, order, "quiet");
  await keepsCalendar({ [CAL]: calendarAnswer({ from: "2025-12-01" }) }, order, "quiet");
  const notDay = "contribution calendar: a date that is not a day";
  await keepsCalendar({ [CAL]: change((d) => (d[90].date = "2026-02-30")) }, notDay, "quiet");
  await keepsCalendar({ [CAL]: change((d) => (d[90].date = "quiet-harbour")) }, notDay, "quiet-harbour");
  await keepsCalendar({ [CAL]: change((d) => (d[90].date = 20260228)) }, notDay, "quiet");
  const missing = calendarAnswer();
  calendarOf(missing).weeks[12].contributionDays[6] = null;
  await keepsCalendar({ [CAL]: missing }, notDay, "quiet");
});

test("a calendar count that is not a whole number of zero or more writes the rest and keeps the saved calendar", async () => {
  for (const bad of [2.5, -1, "4", null, undefined]) {
    const answer = calendarAnswer();
    const d = daysOf(answer)[77];
    d.contributionCount = bad;
    d.contributionLevel = "FIRST_QUARTILE";
    await keepsCalendar({ [CAL]: answer }, "contribution calendar: a count that is not a whole number", "quiet");
  }
});

test("a level GitHub does not name, or one that disagrees with its count, writes the rest and keeps the saved calendar", async () => {
  for (const [count, level, why] of [
    [3, "FIFTH_QUARTILE", "an unknown level"],
    [3, "quiet-harbour", "an unknown level"],
    [3, null, "an unknown level"],
    [3, "NONE", "a level that disagrees with its count"],
    [0, "FIRST_QUARTILE", "a level that disagrees with its count"],
    [0, "FOURTH_QUARTILE", "a level that disagrees with its count"],
  ]) {
    const answer = calendarAnswer({ n: () => 1 });
    Object.assign(daysOf(answer)[150], { contributionCount: count, contributionLevel: level });
    // Keep the total right, so only the level is wrong.
    calendarOf(answer).totalContributions = daysOf(answer).reduce((s, d) => s + d.contributionCount, 0);
    await keepsCalendar({ [CAL]: answer }, `contribution calendar: ${why}`, "quiet-harbour");
  }
});

test("a total that is not the sum of the days writes the rest and keeps the saved calendar", async () => {
  for (const total of [calendarOf(calendarAnswer()).totalContributions + 1, -1, 1.5, "1", null]) {
    const answer = calendarAnswer();
    calendarOf(answer).totalContributions = total;
    await keepsCalendar({ [CAL]: answer }, "contribution calendar: a total that is not the sum of its days", "quiet");
  }
});

// scripts/check-sensitive.py's phone pattern, as JavaScript.
const PHONE = /(?<![\w.])(?:\+\d{1,3}[\s.-]*)?(?:\(\d{3}\)|\d{3})[\s.-]*\d{3}[\s.-]\d{4}(?![\w.])|tel:\+?\d[\d().-]*/i;

test("a calendar of busy days written to the file never reads as a phone number", async () => {
  // Three- and four-digit counts side by side, the shape a number would have.
  const busy = [617, 555, 1234, 212, 867, 5309, 0, 1, 4004, 999];
  const { text } = await runMain(fakeGitHub({ [CAL]: calendarAnswer({ n: (i) => busy[i % busy.length] }) }), previous);
  assert.ok(JSON.parse(text).calendar.counts.includes("617,555,1234"));
  assert.ok(!PHONE.test(text));
  // The pattern does catch the same digits with spaces, so the test can
  // fail. Joined here so this file has no such run in it either.
  assert.ok(PHONE.test(busy.slice(0, 3).join(" ")));
});

test("a saved calendar is kept only in the snapshot's form, and only its own fields", () => {
  assert.deepEqual(keptCalendar({ calendar: { ...savedCalendar, note: "quiet-harbour" } }), savedCalendar);
  assert.equal(keptCalendar(null), undefined);
  assert.equal(keptCalendar({}), undefined);
  assert.equal(keptCalendar({ calendar: "quiet-harbour" }), undefined);
  for (const bad of [
    { from: "2026-02-30" },
    { to: undefined },
    { total: -1 },
    { total: 1.5 },
    { counts: "1, 2" },
    // Spaces, not commas. Joined here so this file has no such run in it.
    { counts: [617, 555, 1234].join(" ") },
    { levels: "5" },
    { levels: savedCalendar.levels.slice(1) },
  ]) {
    assert.equal(keptCalendar({ calendar: { ...savedCalendar, ...bad } }), undefined, JSON.stringify(bad));
  }
});

test("a saved calendar that is not in the snapshot's form is not written again", async () => {
  const broken = `${JSON.stringify({ calendar: { ...savedCalendar, levels: "9" } })}\n`;
  const { text, said } = await runMain(fakeGitHub({ [CAL]: {} }), broken);
  assert.ok(!("calendar" in JSON.parse(text)));
  assert.equal(said[1], "github-snapshot: warning: contribution calendar: incomplete answer; wrote no calendar, since the last snapshot had none");
});

test("a failed calendar does not loosen anything else: a failed product still keeps the old file", async () => {
  const { text } = await runMain(fakeGitHub({ [CAL]: {}, [`/repos/${PRODUCT_REPOS[2]}`]: {} }), withCalendar);
  assert.equal(text, withCalendar);
});

test("a calendar that throws something unexpected is named only as that", async () => {
  const gh = fakeGitHub();
  const fetch = async (url) => (new URL(String(url)).pathname === CAL ? { ok: true, json: async () => { throw new TypeError("quiet-harbour"); } } : gh.fetch(url));
  const { text, said } = await runMain({ fetch }, withCalendar);
  assert.deepEqual(JSON.parse(text).calendar, savedCalendar);
  assert.equal(said[1], "github-snapshot: warning: contribution calendar: unreadable answer; kept the last calendar in src/data/github.json");
});

test("the star total counts his public repositories and the studio's, not forks, archived or private ones", async () => {
  const gh = fakeGitHub();
  const { text, said } = await runMain(gh, previous);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.starTotal, { total: 37, repositories: 3 });
  assert.match(said[0], /; 37 stars on 3 repositories; 32 of them on the studio's 2; /);
  assert.equal(said.length, 1);
  // No name from his own list, nor of one that does not count.
  assert.ok(!text.includes("quiet-harbour"));
  assert.ok(said.every((line) => !line.includes("quiet-harbour")));
  assert.ok(gh.asked.includes(USER_REPOS) && gh.asked.includes(ORG_REPOS));
});

// An owner's list over several pages, each but the last naming the next in
// its Link header the way GitHub does; `next(n)` can give page n another
// next address.
const linked = (path, pages, next = (n) => `https://api.github.com${path}?type=owner&per_page=100&page=${n + 1}`) => (q) => {
  const n = Number(q.get("page") ?? 1);
  const last = `<https://api.github.com${path}?type=owner&per_page=100&page=${pages.length}>; rel="last"`;
  const link = n < pages.length ? `<${next(n)}>; rel="next", ${last}` : `<https://api.github.com${path}?page=1>; rel="first"`;
  return new Response(JSON.stringify(pages[n - 1] ?? []), { status: 200, headers: { link } });
};

test("each list is read to its end, a page at a time", async () => {
  const full = Array.from({ length: 100 }, (_, i) => listed(1000 + i, 1));
  const { text } = await runMain(fakeGitHub({ [USER_REPOS]: linked(USER_REPOS, [full, [listed(2000, 7)]]) }), previous);
  assert.deepEqual(JSON.parse(text).starTotal, { total: 100 + 7 + 32, repositories: 103 });
});

test("a list is read by its Link header: past a short page that names a next one, and past ten pages, and no further than the last", async () => {
  // Twelve pages, the fourth short, the twelfth full and naming no next.
  const pages = Array.from({ length: 12 }, (_, p) => Array.from({ length: p === 3 ? 30 : 100 }, (_, i) => listed(10_000 + p * 100 + i, 1)));
  const gh = fakeGitHub({ [USER_REPOS]: linked(USER_REPOS, pages) });
  const { text, said } = await runMain(gh, previous);
  assert.deepEqual(JSON.parse(text).starTotal, { total: 1130 + 32, repositories: 1132 });
  assert.equal(said.length, 1);
  assert.equal(gh.asked.filter((p) => p === USER_REPOS).length, 12);
  // The studio's list is paged the same way.
  const studio = [[listed(20, 10, "sidebandstudio")], [listed(21, 20, "sidebandstudio")]];
  const both = await runMain(fakeGitHub({ [ORG_REPOS]: linked(ORG_REPOS, studio) }), previous);
  assert.deepEqual(JSON.parse(both.text).starTotal, { total: 5 + 30, repositories: 3 });
});

test("a Link header's next page is read only from rel=next", () => {
  const api = "https://api.github.com/user/1/repos";
  assert.equal(nextLink(`<${api}?page=2>; rel="next", <${api}?page=5>; rel="last"`), `${api}?page=2`);
  assert.equal(nextLink(`<${api}?page=1>; rel="prev", <${api}?page=1>; rel="first"`), null);
  assert.equal(nextLink(`<${api}?page=3>; rel="prev next"`), `${api}?page=3`);
  assert.equal(nextLink(`<${api}?page=3>; rel="nextish"`), null);
  assert.equal(nextLink(null), null);
  assert.equal(nextLink(""), null);
});

test("one repository listed twice, or in both lists, is refused rather than counted twice", () => {
  assert.throws(() => starTotalFrom({ whoisaldo: [listed(1, 5), listed(1, 5)] }), /star total: the same repository listed twice/);
  // A repository listed under the other owner is not that owner's.
  assert.throws(() => starTotalFrom({ whoisaldo: [listed(1, 5)], sidebandstudio: [listed(1, 5)] }), /star total: a repository of another owner/);
  assert.deepEqual(starTotalFrom({ whoisaldo: [listed(1, 5)], sidebandstudio: [listed(2, 6, "sidebandstudio")] }), { total: 11, repositories: 2 });
});

test("a list that comes back to a page it has read, or sends the next page elsewhere, is refused", async () => {
  const first = "https://api.github.com/users/whoisaldo/repos?type=owner&per_page=100";
  await assert.rejects(reposAll(first, async () => ({ body: [listed(1, 1)], next: first })), /star total: a list that does not end/);
  await assert.rejects(reposAll(first, async () => ({ body: [listed(1, 1)], next: "https://example.com/quiet-harbour" })), /star total: a next page somewhere else/);
  await assert.rejects(reposAll(first, async () => ({ body: { message: "quiet-harbour" }, next: null })), /star total: incomplete answer/);
  assert.equal((await reposAll(first, async () => ({ body: Array.from({ length: 100 }, (_, i) => listed(i, 1)), next: null }))).length, 100);
});

const savedStars = { total: 4321, repositories: 9 };
const withStars = `${JSON.stringify({ kept: true, starTotal: savedStars })}\n`;

// Runs against a made-up GitHub whose repository lists are wrong in one way,
// and checks that everything else is written, the saved total is written
// again (or none, from a file with none), and the only lines printed are the
// summary and the one fixed warning, so nothing from the answer is repeated.
async function keepsStarTotal(over, warning) {
  const { text, said } = await runMain(fakeGitHub(over), withStars);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.starTotal, savedStars);
  assert.ok(!("kept" in snap));
  assert.equal(snap.products.length, 3);
  assert.ok(snap.calendar);
  // The studio's stars are read from the same list as its share of the
  // total, and warn for themselves; see below.
  const lines = said.filter((line) => !line.includes("warning: studio stars:"));
  assert.equal(lines.length, 2);
  assert.equal(said.length, ORG_REPOS in over ? 3 : 2);
  assert.match(said[0], /; 4321 stars on 9 repositories; /);
  assert.equal(lines[1], `github-snapshot: warning: ${warning}; kept the last star total in src/data/github.json`);
  assert.ok(!text.includes("quiet-harbour") && said.every((line) => !line.includes("quiet-harbour")));

  const none = await runMain(fakeGitHub(over), previous);
  assert.ok(!("starTotal" in JSON.parse(none.text)));
  assert.match(none.said[0], /; no star total; /);
  assert.equal(none.said[1], `github-snapshot: warning: ${warning}; wrote no star total, since the last snapshot had none`);
}

test("a list that failed, or is not a list, writes the rest and keeps the saved total", async () => {
  await keepsStarTotal({ [USER_REPOS]: () => new Response('{"message":"quiet-harbour broke"}', { status: 502 }) }, "star total: HTTP 502");
  await keepsStarTotal({ [ORG_REPOS]: { message: "quiet-harbour" } }, "star total: incomplete answer");
  await keepsStarTotal({ [ORG_REPOS]: "[{\"id\":1,\"name\":\"quiet-harbour\"" }, "star total: unreadable answer");
  await keepsStarTotal({ [USER_REPOS]: linked(USER_REPOS, [ownList(), ownList()], () => `https://api.github.com${USER_REPOS}?type=owner&per_page=100`) }, "star total: a list that does not end");
  // A full first page that names a second, and a second that fails.
  const fails = (q) => (q.get("page") === "2" ? new Response('{"message":"quiet-harbour broke"}', { status: 502 }) : linked(USER_REPOS, [ownList(), []])(q));
  await keepsStarTotal({ [USER_REPOS]: fails }, "star total: HTTP 502");
});

test("an entry that is not a whole answer writes the rest and keeps the saved total", async () => {
  const bad = (edit) => {
    const list = ownList();
    edit(list[0]);
    return list;
  };
  await keepsStarTotal({ [USER_REPOS]: bad((r) => delete r.fork) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: bad((r) => (r.archived = "no")) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: bad((r) => delete r.id) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: bad((r) => delete r.private) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: bad((r) => delete r.visibility) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: bad((r) => (r.private = "false")) }, "star total: incomplete answer");
  await keepsStarTotal({ [USER_REPOS]: [...ownList(), null] }, "star total: incomplete answer");
  for (const stars of [-1, 2.5, "5", null]) {
    await keepsStarTotal({ [USER_REPOS]: bad((r) => (r.stargazers_count = stars)) }, "star total: a count that is not a whole number");
  }
  await keepsStarTotal({ [USER_REPOS]: bad((r) => (r.owner.login = "quiet-harbour")) }, "star total: a repository of another owner");
  await keepsStarTotal({ [USER_REPOS]: [...ownList(), listed(1, 5)] }, "star total: the same repository listed twice");
  await keepsStarTotal({ [USER_REPOS]: [], [ORG_REPOS]: [] }, "star total: no repositories");
});

test("a saved star total is kept only in the snapshot's form", () => {
  assert.deepEqual(keptStarTotal({ starTotal: { ...savedStars, note: "quiet-harbour" } }), savedStars);
  for (const bad of [null, {}, { starTotal: 5 }, { starTotal: { total: -1, repositories: 2 } }, { starTotal: { total: 5, repositories: 0 } }, { starTotal: { total: "5", repositories: 2 } }]) {
    assert.equal(keptStarTotal(bad), undefined, JSON.stringify(bad));
  }
});

test("a failed star total does not loosen anything else: a failed product still keeps the old file", async () => {
  const { text } = await runMain(fakeGitHub({ [USER_REPOS]: {}, [`/repos/${PRODUCT_REPOS[1]}`]: {} }), withStars);
  assert.equal(text, withStars);
});

// The studio's own stars, repository by repository.
const LANTERN = (id) => `sidebandstudio/Lantern-${id}`;
const savedStudio = { total: 12, repositories: 3, repos: [{ repo: LANTERN(1), stars: 9 }, { repo: LANTERN(2), stars: 3 }, { repo: LANTERN(3), stars: 0 }] };
const withStudio = `${JSON.stringify({ kept: true, studioStars: savedStudio })}\n`;

test("the studio's stars are its public repositories, not forks, archived or private ones, most stars first, and their sum", async () => {
  const org = [
    ...studioList(),
    listed(13, 0, "sidebandstudio"),
    listed(14, 20, "sidebandstudio"),
    listed(15, 70, "sidebandstudio", { fork: true }),
    listed(16, 80, "sidebandstudio", { archived: true }),
  ];
  const { text, said } = await runMain(fakeGitHub({ [ORG_REPOS]: linked(ORG_REPOS, [org.slice(0, 3), org.slice(3)]) }), previous);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.studioStars, {
    total: 52,
    repositories: 4,
    // The same number of stars: by name.
    repos: [{ repo: LANTERN(11), stars: 20 }, { repo: LANTERN(14), stars: 20 }, { repo: LANTERN(10), stars: 12 }, { repo: LANTERN(13), stars: 0 }],
  });
  assert.deepEqual(snap.starTotal, { total: 52 + 5, repositories: 5 }, "and his own account's are the rest of the star total");
  assert.equal(said.length, 1);
  assert.ok(!text.includes("quiet-harbour") && !said[0].includes("Lantern"));
});

// As keepsStarTotal: everything else is written, the saved stars are written
// again, or none from a file with none, and nothing from the answer is said.
async function keepsStudioStars(list, warning) {
  const { text, said } = await runMain(fakeGitHub({ [ORG_REPOS]: list }), withStudio);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.studioStars, savedStudio, warning);
  assert.ok(!("kept" in snap) && snap.calendar && snap.products.length === 3);
  assert.match(said[0], /; 12 of them on the studio's 3; /);
  assert.equal(said.at(-1), `github-snapshot: warning: studio stars: ${warning}; kept the last studio stars in src/data/github.json`);
  assert.ok(!text.includes("quiet-harbour") && said.every((line) => !/quiet-harbour|Lantern/.test(line)));

  const none = await runMain(fakeGitHub({ [ORG_REPOS]: list }), previous);
  assert.ok(!("studioStars" in JSON.parse(none.text)));
  assert.match(none.said[0], /; no studio stars; /);
  assert.equal(none.said.at(-1), `github-snapshot: warning: studio stars: ${warning}; wrote no studio stars, since the last snapshot had none`);
}

test("a studio list that failed, or with an entry that is not a whole answer, writes the rest and keeps the saved stars", async () => {
  await keepsStudioStars(() => new Response('{"message":"quiet-harbour broke"}', { status: 502 }), "HTTP 502");
  await keepsStudioStars({ message: "quiet-harbour" }, "incomplete answer");
  await keepsStudioStars([], "no repositories");
  await keepsStudioStars([listed(12, 9, "sidebandstudio", { private: true, visibility: "private" })], "no repositories");
  await keepsStudioStars([...studioList(), listed(10, 12, "sidebandstudio")], "the same repository listed twice");
  await keepsStudioStars([...studioList(), listed(1, 5)], "a repository of another owner");
  for (const stars of [-1, 2.5, "5", null]) await keepsStudioStars([...studioList(), listed(20, stars, "sidebandstudio")], "a count that is not a whole number");
  for (const key of ["id", "fork", "archived", "private", "visibility", "full_name"]) {
    const list = studioList();
    delete list[0][key];
    await keepsStudioStars(list, "incomplete answer");
  }
  // Two ids under one name, and a name the page could not link.
  await keepsStudioStars([...studioList(), listed(21, 1, "sidebandstudio", { full_name: LANTERN(10) })], "the same repository listed twice");
  for (const full_name of ["sidebandstudio/..", "sidebandstudio/a/b", "sidebandstudio/a b", "example-org/quiet-harbour"]) {
    await keepsStudioStars([...studioList(), listed(22, 1, "sidebandstudio", { full_name })], "incomplete answer");
  }
});

test("his own account's list failing does not hold back the studio's stars", async () => {
  const { text } = await runMain(fakeGitHub({ [USER_REPOS]: {} }), `${JSON.stringify({ starTotal: savedStars, studioStars: savedStudio })}\n`);
  const snap = JSON.parse(text);
  assert.deepEqual(snap.starTotal, savedStars);
  assert.equal(snap.studioStars.total, 32);
});

test("saved studio stars are kept only whole, in their order and with their own sum, and only their own fields", () => {
  const noted = { ...savedStudio, note: "quiet-harbour", repos: savedStudio.repos.map((r) => ({ ...r, note: "quiet-harbour" })) };
  assert.deepEqual(keptStudioStars({ studioStars: noted }), savedStudio);
  const { repos } = savedStudio;
  for (const bad of [
    undefined, null, 5, {},
    { ...savedStudio, total: 13 },
    { ...savedStudio, repositories: 2 },
    { ...savedStudio, repos: [] },
    { total: 0, repositories: 0, repos: [] },
    { ...savedStudio, repos: [repos[1], repos[0], repos[2]] },
    { ...savedStudio, repos: [...repos.slice(0, 2), { repo: repos[0].repo.toUpperCase(), stars: 0 }] },
    { ...savedStudio, repos: [...repos.slice(0, 2), { repo: "example-org/quiet-harbour", stars: 0 }] },
    { ...savedStudio, repos: [...repos.slice(0, 2), { repo: repos[2].repo, stars: "0" }] },
  ]) assert.equal(keptStudioStars({ studioStars: bad }), undefined, JSON.stringify(bad));
  assert.deepEqual(studioStarsFrom([listed(3, 2, "sidebandstudio")]), { total: 2, repositories: 1, repos: [{ repo: LANTERN(3), stars: 2 }] });
});

test("the committed snapshot's studio stars pass the saved check whole, and add up", () => {
  const saved = JSON.parse(readFileSync(new URL("../src/data/github.json", import.meta.url), "utf8"));
  assert.deepEqual(keptStudioStars(saved), saved.studioStars);
  assert.ok(saved.studioStars.total <= saved.starTotal.total && saved.studioStars.repositories <= saved.starTotal.repositories);
  // Eternal Monitor and Clawtrate are among them.
  for (const repo of [MONITOR_REPO, CLAWTRATE_REPO]) assert.ok(saved.studioStars.repos.some((r) => r.repo.toLowerCase() === repo.toLowerCase()), repo);
});

test("an entry whose visibility is empty, unknown, or disagrees with its private flag keeps the saved sum and count together", async () => {
  // The reviewer's case: 10 and 20 stars on two repositories, the second
  // with an empty visibility, once came out as 10 stars on one.
  const empty = [listed(1, 10), listed(2, 20, "whoisaldo", { visibility: "" })];
  const { text } = await runMain(fakeGitHub({ [USER_REPOS]: empty, [ORG_REPOS]: [] }), withStars);
  assert.deepEqual(JSON.parse(text).starTotal, savedStars);
  const bad = (extra) => [listed(1, 10), listed(2, 20, "whoisaldo", extra)];
  for (const extra of [
    { visibility: "" },
    { visibility: "secret" },
    { visibility: "Public" },
    { visibility: "public", private: true },
    { visibility: "private", private: false },
    { visibility: "internal", private: false },
  ]) {
    assert.throws(() => starTotalFrom({ whoisaldo: bad(extra) }), /star total: incomplete answer/, JSON.stringify(extra));
    await keepsStarTotal({ [USER_REPOS]: bad(extra) }, "star total: incomplete answer");
  }
  // The values GitHub uses, each with the private flag that goes with it.
  assert.deepEqual(starTotalFrom({ whoisaldo: bad({ visibility: "private", private: true }) }), { total: 10, repositories: 1 });
  assert.deepEqual(starTotalFrom({ whoisaldo: bad({ visibility: "internal", private: true }) }), { total: 10, repositories: 1 });
  assert.deepEqual(starTotalFrom({ whoisaldo: bad({}) }), { total: 30, repositories: 2 });
});

test("an entry that does not say whether it is public keeps the saved sum and count together, not a short total", async () => {
  // The reviewer's case: 10 and 20 stars on two repositories, one of them
  // missing its private field, once came out as 20 stars on one.
  const two = [listed(1, 10), listed(2, 20)];
  delete two[0].private;
  const { text } = await runMain(fakeGitHub({ [USER_REPOS]: two, [ORG_REPOS]: [] }), withStars);
  assert.deepEqual(JSON.parse(text).starTotal, savedStars);
  // Whole, the same lists count both.
  const whole = await runMain(fakeGitHub({ [USER_REPOS]: [listed(1, 10), listed(2, 20)], [ORG_REPOS]: [] }), withStars);
  assert.deepEqual(JSON.parse(whole.text).starTotal, { total: 30, repositories: 2 });
  // A saved total whose count is broken is not written at all, rather than
  // a new count beside an old sum or the other way round.
  const broken = `${JSON.stringify({ starTotal: { total: 4321, repositories: 0 } })}\n`;
  const none = await runMain(fakeGitHub({ [USER_REPOS]: two, [ORG_REPOS]: [] }), broken);
  assert.ok(!("starTotal" in JSON.parse(none.text)));
});

test("the calendar is asked for the year ending today, with whose token it is in the same query", async () => {
  const gh = fakeGitHub();
  await runMain(gh, previous);
  assert.equal(gh.queries.length, 1);
  const [{ query, variables }] = gh.queries;
  assert.equal(query, CALENDAR_QUERY);
  assert.match(query, /viewer \{ login \}/);
  assert.match(query, /contributionsCollection\(from: \$from, to: \$to\) \{ restrictedContributionsCount /);
  assert.match(query, /contributionsCollection\(from: \$from, to: \$to\)/);
  assert.deepEqual(variables, { login: "whoisaldo", from: "2025-12-05T12:00:00.000Z", to: "2026-12-05T12:00:00.000Z" });
});

test("the year asked for runs a year to the second, and its calendar from the Sunday of its first week to today", () => {
  assert.deepEqual(calendarRange(NOW), { from: "2025-12-05T12:00:00.000Z", to: "2026-12-05T12:00:00.000Z", first: "2025-11-30", last: "2026-12-05" });
  // A Sunday starts its own week.
  assert.equal(calendarRange(new Date("2026-12-07T01:00:00Z")).first, "2025-12-07");
  // A leap day a year on is the first of March.
  assert.deepEqual(calendarRange(new Date("2028-02-29T00:00:00Z")), { from: "2027-03-01T00:00:00.000Z", to: "2028-02-29T00:00:00.000Z", first: "2027-02-28", last: "2028-02-29" });
});

test("a calendar asked for with his own token is not used: the saved one is kept, with a fixed warning", async () => {
  for (const viewer of ["whoisaldo", "WhoIsAldo"]) {
    await keepsCalendar({ [CAL]: calendarAnswer({ viewer, n: () => 7 }) }, "contribution calendar: refreshed only by the deploy's own token", "quiet");
  }
  // Without knowing whose token it was, it is not used either.
  const unknown = calendarAnswer();
  delete unknown.data.viewer;
  await keepsCalendar({ [CAL]: unknown }, "contribution calendar: incomplete answer", "quiet");
  const nameless = calendarAnswer({ viewer: "" });
  await keepsCalendar({ [CAL]: nameless }, "contribution calendar: incomplete answer", "quiet");
});

test("a calendar asked for with the deploy's token is written", async () => {
  const answer = calendarAnswer({ n: (i) => (i % 2) * 3 });
  const { text } = await runMain(fakeGitHub({ [CAL]: answer }), withCalendar);
  const { calendar } = JSON.parse(text);
  assert.notDeepEqual(calendar, savedCalendar);
  assert.equal(calendar.counts, daysOf(answer).map((d) => d.contributionCount).join(","));
});

test("only a run inside GitHub Actions with the deploy's own token refreshes the calendar; every other run keeps the saved one", async () => {
  const refused = "contribution calendar: refreshed only by the deploy's own token";
  // Inside Actions, with the deploy's token as the viewer: written.
  const bot = calendarAnswer({ viewer: "github-actions[bot]", n: (i) => (i % 2) * 3 });
  const { text, said } = await runMain(fakeGitHub({ [CAL]: bot }), withCalendar, NOW, { GITHUB_ACTIONS: "true" });
  assert.equal(JSON.parse(text).calendar.counts, daysOf(bot).map((d) => d.contributionCount).join(","));
  assert.equal(said.length, 1);
  // Inside Actions, with a person's token, or another bot's or app's: kept.
  // The reviewer's case is the second kind: any login ending in "[bot]".
  for (const viewer of ["quiet-harbour", "whoisaldo", "bot", "quiet[bot]-harbour", "quiet-harbour[bot]", "dependabot[bot]", "github-actions", "GitHub-Actions[bot]", "github-actions[bot] ", "x-github-actions[bot]"]) {
    await keepsCalendar({ [CAL]: calendarAnswer({ viewer, n: () => 7 }) }, refused, "quiet", { GITHUB_ACTIONS: "true" });
  }
  // Outside Actions, with a bot's token or his own: kept.
  for (const env of [{}, { GITHUB_ACTIONS: "false" }, { GITHUB_ACTIONS: "1" }, { GITHUB_ACTIONS: "TRUE" }]) {
    await keepsCalendar({ [CAL]: calendarAnswer({ viewer: "github-actions[bot]", n: () => 7 }) }, refused, "quiet", env);
  }
  await keepsCalendar({ [CAL]: calendarAnswer({ viewer: "whoisaldo", n: () => 7 }) }, refused, "quiet", {});
  // The rest of the snapshot is refreshed either way: keepsCalendar checks
  // it, and the star total is the made-up GitHub's, not a saved one.
  const outside = await runMain(fakeGitHub({ [CAL]: calendarAnswer({ n: () => 7 }) }), withCalendar, NOW, {});
  assert.deepEqual(JSON.parse(outside.text).starTotal, { total: 37, repositories: 3 });
  assert.deepEqual(JSON.parse(outside.text).calendar, savedCalendar);
});

test("a calendar that counts contributions the deploy's token cannot see is not used, nor one that does not say", async () => {
  // The reviewer's case: the deploy's own token inside Actions, and a
  // profile that shares its private counts, so the year holds more than the
  // public one.
  for (const restricted of [1, 412]) {
    await keepsCalendar({ [CAL]: calendarAnswer({ restricted, n: () => 7 }) }, "contribution calendar: it counts contributions that are not public", "quiet");
  }
  // Without the count, or with one that is not a count, it is not used.
  for (const restricted of [undefined, null, "0", -1, 0.5, false]) {
    const answer = calendarAnswer({ n: () => 7 });
    if (restricted === undefined) delete answer.data.user.contributionsCollection.restrictedContributionsCount;
    else answer.data.user.contributionsCollection.restrictedContributionsCount = restricted;
    await keepsCalendar({ [CAL]: answer }, "contribution calendar: incomplete answer", "quiet");
  }
  // Whose token it is comes first: his own, with nothing restricted, is
  // still refused for being his.
  await keepsCalendar({ [CAL]: calendarAnswer({ viewer: "whoisaldo", restricted: 0, n: () => 7 }) }, "contribution calendar: refreshed only by the deploy's own token", "quiet");
});

test("a calendar cut short at either end, with its total made to match, is refused and the saved one kept", async () => {
  // The reviewer's case: the last five days taken off and the sum lowered.
  const short = calendarAnswer();
  calendarOf(short).weeks.at(-1).contributionDays.splice(2, 5);
  calendarOf(short).totalContributions = daysOf(short).reduce((s, d) => s + d.contributionCount, 0);
  assert.equal(daysOf(short).length, 366);
  await keepsCalendar({ [CAL]: short }, "contribution calendar: not the year asked for", "quiet");
  // A week late at the start, and so a week past today at the end.
  await keepsCalendar({ [CAL]: calendarAnswer({ from: "2025-12-07" }) }, "contribution calendar: not the year asked for", "quiet");
  // A week early at the start and ending today: more than a year.
  await keepsCalendar({ [CAL]: calendarAnswer({ from: "2025-11-23", weeks: 54 }) }, "contribution calendar: not a year of days", "quiet");
});

// Seven days of nothing, each drawn at the brightest level.
const BRIGHT_WEEK = { from: "2026-11-29", to: "2026-12-05", total: 0, counts: Array(7).fill(0).join(","), levels: "4444444" };

test("one check refuses a seven-day calendar of zero counts at the brightest level, wherever it is read", async () => {
  // The page.
  assert.equal(readCalendar(BRIGHT_WEEK), null);
  // The script's fallback to the saved calendar.
  assert.equal(keptCalendar({ calendar: BRIGHT_WEEK }), undefined);
  const saved = `${JSON.stringify({ calendar: BRIGHT_WEEK })}\n`;
  const { text, said } = await runMain(fakeGitHub({ [CAL]: {} }), saved);
  assert.ok(!("calendar" in JSON.parse(text)));
  assert.equal(said[1], "github-snapshot: warning: contribution calendar: incomplete answer; wrote no calendar, since the last snapshot had none");
  // The script reading an answer.
  const week = calendarAnswer({ from: "2026-11-29", weeks: 1, n: () => 0 });
  for (const d of daysOf(week)) d.contributionLevel = "FOURTH_QUARTILE";
  assert.throws(() => calendarFrom(week, calendarRange(NOW), DEPLOY), SnapshotError);
});

test("one check refuses a whole year in which a day with no contributions has a level, wherever it is read", () => {
  const answer = calendarAnswer();
  const day = daysOf(answer).find((d) => d.contributionCount === 0);
  day.contributionLevel = "FOURTH_QUARTILE";
  assert.throws(() => calendarFrom(answer, calendarRange(NOW), DEPLOY), /a level that disagrees with its count/);
  const lit = { ...savedCalendar, levels: savedCalendar.levels.replace("0", "4") };
  assert.equal(keptCalendar({ calendar: lit }), undefined);
  assert.equal(readCalendar(lit), null);
  // A day with some and the empty level, the other way round.
  const dark = { ...savedCalendar, levels: savedCalendar.levels.replace(/[1-4]/, "0") };
  assert.equal(keptCalendar({ calendar: dark }), undefined);
  assert.equal(readCalendar(dark), null);
  assert.ok(readCalendar(savedCalendar));
});

test("the committed snapshot's calendar passes the check", () => {
  const committed = JSON.parse(readFileSync(new URL("../src/data/github.json", import.meta.url), "utf8"));
  assert.ok(readCalendar(committed.calendar));
  assert.deepEqual(keptCalendar(committed), committed.calendar);
});

const CLAW_RELEASES = `/repos/${CLAWTRATE_REPO}/releases`;
const LATEST = `/repos/${MONITOR_REPO}/releases/latest`;
const notesOf = (snap, repo) => snap.products.find((p) => p.repo === repo);

test("a complete answer writes each product's latest release and changes, and none for the third", async () => {
  const gh = fakeGitHub();
  const { text, said } = await runMain(gh, previous);
  const snap = JSON.parse(text);
  const claw = notesOf(snap, CLAWTRATE_REPO);
  assert.deepEqual(claw.latest, { tag: "v0.1.1-beta.2", label: "0.1.1-beta.2", date: "2026-12-05", url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v0.1.1-beta.2`, prerelease: true });
  assert.deepEqual(claw.changes.map((c) => [c.text, c.tag]), [["Newer change", "v0.1.1-beta.2"], ["Older change", "v0.1.1-beta.1"]]);
  const monitor = notesOf(snap, MONITOR_REPO);
  assert.deepEqual(monitor.latest, { tag: "v0.3.6", label: "v0.3.6", date: "2026-11-25", url: `https://github.com/${MONITOR_REPO}/releases/tag/v0.3.6`, prerelease: false });
  assert.deepEqual(monitor.changes.map((c) => c.text), ["The tablet screen turns upright."]);
  assert.ok(!("latest" in snap.products[2]) && !("changes" in snap.products[2]));
  // One page of Clawtrate's releases, and nothing more of Eternal Monitor's.
  assert.equal(gh.asked.filter((p) => p === CLAW_RELEASES).length, 1);
  assert.equal(said.length, 1);
  assert.match(said[0], /; 3 changes from release notes; /);
});

test("notes with no items write an empty list of changes", async () => {
  const { text } = await runMain(fakeGitHub({ [LATEST]: monitorLatest({ body: "Nothing listed." }), [CLAW_RELEASES]: [clawRelease(1, [])] }), previous);
  const snap = JSON.parse(text);
  assert.deepEqual(notesOf(snap, MONITOR_REPO).changes, []);
  assert.deepEqual(notesOf(snap, CLAWTRATE_REPO).changes, []);
  assert.equal(notesOf(snap, CLAWTRATE_REPO).latest.tag, "v0.1.1-beta.1");
});

// A saved file whose notes differ from the made-up GitHub's, so a test can
// tell which were written.
const savedNotes = {
  [CLAWTRATE_REPO]: {
    latest: { tag: "v0.0.9", label: "0.0.9", date: "2026-11-01", url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v0.0.9`, prerelease: true },
    changes: [{ text: "A saved change", date: "2026-11-01", tag: "v0.0.9", url: `https://github.com/${CLAWTRATE_REPO}/releases/tag/v0.0.9` }],
  },
  [MONITOR_REPO]: {
    latest: { tag: "v0.3.5", label: "v0.3.5", date: "2026-11-20", url: `https://github.com/${MONITOR_REPO}/releases/tag/v0.3.5`, prerelease: false },
    changes: [{ text: "A saved monitor change", date: "2026-11-20", tag: "v0.3.5", url: `https://github.com/${MONITOR_REPO}/releases/tag/v0.3.5` }],
  },
};
const withNotes = `${JSON.stringify({ kept: true, products: PRODUCT_REPOS.map((repo) => ({ repo, stars: 1, ...savedNotes[repo] })) })}\n`;

// Runs against a made-up GitHub whose answer for one product's notes is wrong
// in one way, and checks the rest is written as usual, that product's saved
// notes are written again (or none, from a file that has none), the other's
// are new, and the only lines printed are the summary and the one fixed
// warning, so nothing from the answer, `secret` included, is repeated.
async function keepsNotes(over, repo, warning, secret) {
  const other = repo === MONITOR_REPO ? CLAWTRATE_REPO : MONITOR_REPO;
  const { text, said } = await runMain(fakeGitHub(over), withNotes);
  const snap = JSON.parse(text);
  assert.ok(!("kept" in snap), "the whole file is replaced");
  assert.equal(snap.eternalMonitor.downloads, 40);
  const { latest, changes } = notesOf(snap, repo);
  assert.deepEqual({ latest, changes }, savedNotes[repo]);
  assert.notDeepEqual(notesOf(snap, other).latest, savedNotes[other].latest);
  assert.equal(said.length, 2);
  assert.equal(said[1], `github-snapshot: warning: ${warning}; kept the last release notes in src/data/github.json`);
  assert.ok(!text.includes(secret));
  assert.ok(said.every((line) => !line.includes(secret)));

  const none = await runMain(fakeGitHub(over), previous);
  const bare = notesOf(JSON.parse(none.text), repo);
  assert.ok(!("latest" in bare) && !("changes" in bare));
  assert.equal(none.said[1], `github-snapshot: warning: ${warning}; wrote no release notes, since the last snapshot had none`);
}

test("Clawtrate releases that cannot be read whole keep its saved notes and write the rest", async () => {
  const whole = clawReleases();
  await keepsNotes({ [CLAW_RELEASES]: () => new Response('{"message":"harbour-gull broke"}', { status: 502 }) }, CLAWTRATE_REPO, "Clawtrate releases: HTTP 502", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: { message: "harbour-gull" } }, CLAWTRATE_REPO, "Clawtrate releases: incomplete answer", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: [whole[0], { ...whole[1], body: undefined, name: "harbour-gull" }] }, CLAWTRATE_REPO, "Clawtrate releases: incomplete answer", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: [] }, CLAWTRATE_REPO, "Clawtrate releases: no published release", "harbour-gull");
});

test("Eternal Monitor's latest release without its notes keeps its saved notes and writes the rest", async () => {
  await keepsNotes({ [LATEST]: monitorLatest({ body: undefined, name: "harbour-gull" }) }, MONITOR_REPO, "Eternal Monitor release notes: incomplete answer", "harbour-gull");
  await keepsNotes({ [LATEST]: monitorLatest({ prerelease: "harbour-gull" }) }, MONITOR_REPO, "Eternal Monitor release notes: incomplete answer", "harbour-gull");
});

test("failed notes do not loosen anything else: a failed product still keeps the old file", async () => {
  await keepsOld({ [CLAW_RELEASES]: { message: "not a list" }, [`/repos/${PRODUCT_REPOS[2]}`]: {} }, "product repository: not a complete public answer", "not a list");
});

test("notes saved by one run survive a failed fetch in the next, as they were saved", async () => {
  // The review's case: nested emphasis, saved, then a failed fetch.
  const fresh = await runMain(fakeGitHub({ [CLAW_RELEASES]: [clawRelease(1, ["***_Window recovery_***"])] }), previous);
  const saved = notesOf(JSON.parse(fresh.text), CLAWTRATE_REPO);
  assert.deepEqual(saved.changes.map((c) => c.text), ["Window recovery"]);
  const failed = await runMain(fakeGitHub({ [CLAW_RELEASES]: () => new Response("{}", { status: 502 }) }), fresh.text);
  const kept = notesOf(JSON.parse(failed.text), CLAWTRATE_REPO);
  assert.deepEqual({ latest: kept.latest, changes: kept.changes }, { latest: saved.latest, changes: saved.changes });
  assert.equal(failed.said[1], "github-snapshot: warning: Clawtrate releases: HTTP 502; kept the last release notes in src/data/github.json");
});

// A first page of 100 Clawtrate betas that names a second, and the second.
const firstPage = Array.from({ length: 100 }, (_, i) => ({ ...clawRelease(1, i === 0 ? ["Same usable change"] : []), tag_name: `v0.2.0-beta.${100 - i}`, published_at: "2026-12-05T12:00:00Z" }));
const secondPage = [{ ...clawRelease(1, ["Older change one", "Older change two"]), tag_name: "v0.1.9", published_at: "2026-12-04T12:00:00Z" }];
const NEXT = `<https://api.github.com${CLAW_RELEASES}?per_page=100&page=2>; rel="next", <https://api.github.com${CLAW_RELEASES}?per_page=100&page=2>; rel="last"`;
const paged = (second) => (q) =>
  q.get("page") === "2" ? second() : new Response(JSON.stringify(firstPage), { status: 200, headers: { link: NEXT } });

test("every page of Clawtrate's releases is read", async () => {
  const gh = fakeGitHub({ [CLAW_RELEASES]: paged(() => secondPage) });
  const { text, said } = await runMain(gh, previous);
  const claw = notesOf(JSON.parse(text), CLAWTRATE_REPO);
  assert.equal(gh.asked.filter((p) => p === CLAW_RELEASES).length, 2);
  assert.deepEqual(claw.changes.map((c) => c.text), ["Same usable change", "Older change one", "Older change two"]);
  assert.equal(said.length, 1);
});

test("a Clawtrate page that fails, or a listing that repeats a release, keeps its saved notes and writes the rest", async () => {
  await keepsNotes({ [CLAW_RELEASES]: paged(() => new Response('{"message":"harbour-gull"}', { status: 502 })) }, CLAWTRATE_REPO, "Clawtrate releases: HTTP 502", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: paged(() => ({ message: "harbour-gull" })) }, CLAWTRATE_REPO, "Clawtrate releases: incomplete answer", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: paged(() => [firstPage[5]]) }, CLAWTRATE_REPO, "Clawtrate releases: the same release listed twice", "harbour-gull");
});

test("the release addresses written are GitHub's, built from the repository and the tag, whatever the answer says", async () => {
  // The review's case: dot segments under the right prefix, and a repository
  // whose own address is elsewhere.
  const away = { ...clawRelease(1, ["One"]), tag_name: "v1", html_url: `https://github.com/${CLAWTRATE_REPO}/releases/../../EternalMonitor/releases/tag/v1` };
  const { text } = await runMain(fakeGitHub({ [CLAW_RELEASES]: [away], [`/repos/${CLAWTRATE_REPO}`]: repo(CLAWTRATE_REPO, 3, { html_url: "https://example.invalid/clawtrate" }) }), previous);
  const claw = notesOf(JSON.parse(text), CLAWTRATE_REPO);
  assert.equal(claw.latest.url, `https://github.com/${CLAWTRATE_REPO}/releases/tag/v1`);
  assert.ok(claw.changes.every((c) => c.url === claw.latest.url));
  await keepsNotes({ [CLAW_RELEASES]: [{ ...away, tag_name: "v1/../../harbour-gull" }] }, CLAWTRATE_REPO, "Clawtrate releases: incomplete answer", "harbour-gull");
});

test("a Link header's rel=next is read quoted or not, and one that names a next page it gives no address for is refused", () => {
  const api = "https://api.github.com/repositories/1/releases";
  assert.equal(nextLink(`<${api}?page=2>; rel=next`), `${api}?page=2`);
  assert.equal(nextLink(`<${api}?page=2>; REL=Next, <${api}?page=5>; rel=last`), `${api}?page=2`);
  assert.equal(nextLink(`<${api}?page=1>; rel=prev, <${api}?page=1>; rel=first`), null);
  for (const header of [`<>; rel="next"`, `${api}?page=2; rel="next"`, `<${api}?page=2>; rel='next'`, `<${api}?page=2>; title="next"`]) {
    assert.throws(() => nextLink(header), (err) => err instanceof SnapshotError && err.message === "a next page that cannot be read", header);
  }
});

// Clawtrate's first page, naming its second as `link` does.
const pagedBy = (link, second) => (q) =>
  q.get("page") === "2" ? second() : new Response(JSON.stringify(firstPage), { status: 200, headers: { link } });
const PAGE_TWO = `https://api.github.com${CLAW_RELEASES}?per_page=100&page=2`;

test("an unquoted rel=next is followed, so page one alone never stands for the list", async () => {
  // The review's case: page one was taken whole and the saved notes replaced.
  const gh = fakeGitHub({ [CLAW_RELEASES]: pagedBy(`<${PAGE_TWO}>; rel=next`, () => secondPage) });
  const claw = notesOf(JSON.parse((await runMain(gh, previous)).text), CLAWTRATE_REPO);
  assert.equal(gh.asked.filter((p) => p === CLAW_RELEASES).length, 2);
  assert.deepEqual(claw.changes.map((c) => c.text), ["Same usable change", "Older change one", "Older change two"]);
  await keepsNotes({ [CLAW_RELEASES]: pagedBy(`<${PAGE_TWO}>; rel=next`, () => new Response("{}", { status: 502 })) }, CLAWTRATE_REPO, "Clawtrate releases: HTTP 502", "harbour-gull");
});

test("a Link header that names a next page in a form that cannot be read keeps the saved notes and writes the rest", async () => {
  await keepsNotes({ [CLAW_RELEASES]: pagedBy(`${PAGE_TWO}; rel="next"`, () => secondPage) }, CLAWTRATE_REPO, "Clawtrate releases: a next page that cannot be read", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: pagedBy(`<${PAGE_TWO}>; rel='next'`, () => secondPage) }, CLAWTRATE_REPO, "Clawtrate releases: a next page that cannot be read", "harbour-gull");
});

test("one release id on two pages under two tags, or a publish time that is not a whole ISO time, keeps the saved notes", async () => {
  const ided = firstPage.map((r, i) => ({ ...r, id: 5000 + i }));
  const renamed = [{ ...secondPage[0], id: 5003 }];
  const gh = (second) => ({ [CLAW_RELEASES]: (q) => (q.get("page") === "2" ? second : new Response(JSON.stringify(ided), { status: 200, headers: { link: NEXT } })) });
  await keepsNotes(gh(renamed), CLAWTRATE_REPO, "Clawtrate releases: the same release listed twice", "harbour-gull");
  await keepsNotes({ [CLAW_RELEASES]: [{ ...clawRelease(1, ["One"]), published_at: "2026-12-05Tbogus", name: "harbour-gull" }, clawRelease(2, ["Two"])] }, CLAWTRATE_REPO, "Clawtrate releases: incomplete answer", "harbour-gull");
  const fine = await runMain(fakeGitHub(gh([{ ...secondPage[0], id: 6000 }])), previous);
  assert.equal(notesOf(JSON.parse(fine.text), CLAWTRATE_REPO).changes.length, 3);
});

test("a failed fetch keeps each saved change that passes today's rules and leaves out the rest", async () => {
  const saved = savedNotes[CLAWTRATE_REPO];
  const good = saved.changes[0];
  // The review's case: one valid note and one with //example.invalid/guide.
  const changes = [good, { ...good, text: "See //example.invalid/guide" }, { ...good, text: "A second saved change", date: "2026-11-01T00:00:00Z" }];
  const file = `${JSON.stringify({ products: PRODUCT_REPOS.map((repo) => ({ repo, stars: 1, ...savedNotes[repo], ...(repo === CLAWTRATE_REPO ? { changes } : {}) })) })}\n`;
  const { text, said } = await runMain(fakeGitHub({ [CLAW_RELEASES]: () => new Response("{}", { status: 502 }) }), file);
  const claw = notesOf(JSON.parse(text), CLAWTRATE_REPO);
  assert.deepEqual({ latest: claw.latest, changes: claw.changes }, { latest: saved.latest, changes: [good] });
  assert.equal(said[1], "github-snapshot: warning: Clawtrate releases: HTTP 502; kept the last release notes in src/data/github.json");
});

test("a saved latest release whose date is not a day is not written again: the page would not be able to read it", async () => {
  // The review's case: 2026-12-05T12:00:00Z passed a check of its first ten characters.
  const bad = { ...savedNotes[CLAWTRATE_REPO], latest: { ...savedNotes[CLAWTRATE_REPO].latest, date: "2026-11-01T12:00:00Z" } };
  const file = `${JSON.stringify({ products: PRODUCT_REPOS.map((repo) => ({ repo, stars: 1, ...(repo === CLAWTRATE_REPO ? bad : savedNotes[repo]) })) })}\n`;
  const { text, said } = await runMain(fakeGitHub({ [CLAW_RELEASES]: () => new Response("{}", { status: 502 }) }), file);
  const claw = notesOf(JSON.parse(text), CLAWTRATE_REPO);
  assert.ok(!("latest" in claw) && !("changes" in claw));
  assert.equal(said[1], "github-snapshot: warning: Clawtrate releases: HTTP 502; wrote no release notes, since the last snapshot had none");
});

test("the committed snapshot's release notes pass the saved check whole", () => {
  const committed = JSON.parse(readFileSync(new URL("../src/data/github.json", import.meta.url), "utf8"));
  for (const repo of [CLAWTRATE_REPO, MONITOR_REPO]) {
    const { latest, changes } = notesOf(committed, repo);
    assert.ok(changes.length > 0, repo);
    assert.deepEqual(keptNotes(committed, repo), { latest, changes }, repo);
  }
});
