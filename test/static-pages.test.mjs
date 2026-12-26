// test/static-pages.test.mjs: scripts/static-pages.mjs, run on a copy of
// the site's source with two made-up posts added to src/blog/, against a
// made-up build. Which posts get a page, a row in the blog's index, a place
// in the sitemap and the feed, and a bare copy at /read/, all decided by
// src/front/posts.js. Then again with every `unlisted: true` line taken out,
// the published ones' included, as the day Ali takes it out. Nothing leaves
// the process but the script it runs; the copy is deleted after.
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { execFile } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { promisify } from "node:util";
import { Window } from "happy-dom";
import sharp from "sharp";
import { parsePost } from "../src/front/frontmatter.js";
import { THEME_KEY, loadPrerender } from "../scripts/site-files.mjs";

const repo = fileURLToPath(new URL("..", import.meta.url));
const SITE = "https://aliyounes.dev";

// The made-up build: index.html with every tag the script rewrites, the
// manifest it reads the chunks' stylesheets from, and the entry's stylesheet
// it finds the faces in.
const TEMPLATE = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>Home</title>
    <meta name="description" content="The home page." />
    <link rel="canonical" href="${SITE}/" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${SITE}/" />
    <meta property="og:title" content="Home" />
    <meta property="og:description" content="The home page." />
    <meta name="twitter:title" content="Home" />
    <meta name="twitter:description" content="The home page." />
    <script type="module" crossorigin src="/assets/index-a.js"></script>
    <link rel="stylesheet" crossorigin href="/assets/index-a.css">
  </head>
  <body class="bg-ink">
    <div id="root"></div>
  </body>
</html>
`;
const MANIFEST = {
  "index.html": { file: "assets/index-a.js", isEntry: true, css: ["assets/index-a.css"] },
  "src/front/Front.jsx": { file: "assets/Front-b.js", name: "Front", isDynamicEntry: true, css: ["assets/Front-b.css"] },
  "src/assets/front/teardown/hero-wide.webp": { file: "assets/hero-wide-d.webp" },
  "src/assets/front/teardown/hero-tall.webp": { file: "assets/hero-tall-e.webp" },
  "src/assets/front/cars.bin.gz": { file: "assets/cars.bin-f.gz" },
  "src/assets/front/reel-wide.bin": { file: "assets/reel-wide-i.bin" },
  "src/assets/front/reel-tall.bin": { file: "assets/reel-tall-j.bin" },
  "src/front/reel.js": { file: "assets/reel-k.js", name: "reel", isDynamicEntry: true, imports: ["_opening-l.js"] },
  "_opening-l.js": { file: "assets/opening-l.js" },
  "src/three/teardown/scene.js": { file: "assets/scene-g.js", name: "scene", isDynamicEntry: true, imports: ["_three-h.js", "index.html"] },
  "_three-h.js": { file: "assets/three-h.js" },
  "src/front/WorkPage.jsx": { file: "assets/WorkPage-m.js", name: "WorkPage", isDynamicEntry: true },
  "src/front/BlogPost.jsx": { file: "assets/BlogPost-c.js", name: "BlogPost", isDynamicEntry: true, css: ["assets/BlogPost-c.css"] },
};
const ENTRY_CSS =
  "@font-face{font-family:'Chakra Petch';font-weight:700;src:url(/assets/chakra-600.woff2) format(\"woff2\")}" +
  "@font-face{font-family:Barlow;font-weight:400;src:url(/assets/barlow-400.woff2) format(\"woff2\")}" +
  "@font-face{font-family:Barlow;font-weight:600;src:url(/assets/barlow-600.woff2) format(\"woff2\")}";

// The post chunk's, with the magazine page's faces.
const POST_CSS =
  "@font-face{font-family:'Barlow Condensed';font-weight:600;src:url(/assets/condensed-600.woff2) format(\"woff2\")}" +
  "@font-face{font-family:Barlow;font-weight:700;src:url(/assets/barlow-700.woff2) format(\"woff2\")}" +
  "@font-face{font-family:'Source Serif 4';font-weight:400;src:url(/assets/serif-400.woff2) format(\"woff2\")}";

// A plain post, a magazine one kept off the blog and served bare, and a
// listed magazine one whose lead is a picture.
const PLAIN = `---
title: Harbour Lights
date: 2026-03-01
summary: A ledger of the lamps along the quay.
---

The keeper lit the first lamp at dusk and walked the quay end to end.

## The second lamp

It burned until the tide turned.
`;
const MAGAZINE = `---
title: The Quiet Tide Rises Again
date: 2026-05-09
summary: Notes from a ferry that keeps no timetable at all.
layout: magazine
rubric: Field Notes
section: Coastal Engineering
lead: /blog/quiet-tide/ferry.mp4
leadPoster: /blog/quiet-tide/ferry.jpg
leadAlt: A ferry crossing grey water under low cloud
standalone: true
unlisted: true
---

Gulls followed the ferry past the breakwater and out into open water.

## Where the timetable went

Nobody on board could say when it would come back.
`;

const PICTURE = `---
title: Paper Boats on the Canal
date: 2026-04-12
summary: Folding a fleet from old timetables and watching which ones float.
layout: magazine
rubric: Workshop
section: Small Craft
lead: /blog/paper-boats/fleet.png
leadAlt: Six paper boats in a row on dark water
---

Every boat began as a page torn from an old timetable.

## The ones that sank

Wet ink weighs more than you would think.
`;
// The made-up posts' leads, at sizes of their own, written into the build
// as Vite would copy them from public/.
const LEADS = { "blog/quiet-tide/ferry.jpg": [800, 450], "blog/paper-boats/fleet.png": [640, 400] };

let tmp;
let hidden; // dist with the posts as written
let shown; // dist with every unlisted line taken out
let blog; // the copy's src/blog
const run = promisify(execFile);

/** Every .md in the copy's src/blog, by slug, as written now. */
const read = () =>
  readdirSync(blog)
    .filter((f) => f.endsWith(".md"))
    .map((f) => ({ slug: f.replace(/\.md$/, ""), ...parsePost(readFileSync(join(blog, f), "utf8")) }));

async function build(name, prepare) {
  const dist = join(tmp, name);
  mkdirSync(join(dist, ".vite"), { recursive: true });
  mkdirSync(join(dist, "assets"));
  // The published posts' files from public/, as the build copies them, and
  // the made-up posts' pictures.
  cpSync(join(repo, "public", "blog"), join(dist, "blog"), { recursive: true });
  for (const [path, [width, height]] of Object.entries(LEADS)) {
    mkdirSync(join(dist, path, ".."), { recursive: true });
    const image = sharp({ create: { width, height, channels: 3, background: "#335577" } });
    await (path.endsWith(".png") ? image.png() : image.jpeg()).toFile(join(dist, path));
  }
  await prepare?.(dist);
  writeFileSync(join(dist, "index.html"), TEMPLATE);
  writeFileSync(join(dist, ".vite", "manifest.json"), JSON.stringify(MANIFEST));
  writeFileSync(join(dist, "assets", "index-a.css"), ENTRY_CSS);
  writeFileSync(join(dist, "assets", "Front-b.css"), "");
  writeFileSync(join(dist, "assets", "BlogPost-c.css"), POST_CSS);
  await run(process.execPath, ["scripts/static-pages.mjs", name], { cwd: tmp, maxBuffer: 1 << 24 });
  return dist;
}

let unlisted; // the posts written unlisted: [{slug, meta, body}]
before(
  async () => {
    tmp = mkdtempSync(join(tmpdir(), "static-pages-"));
    cpSync(join(repo, "src"), join(tmp, "src"), { recursive: true });
    mkdirSync(join(tmp, "scripts"));
    for (const f of ["static-pages.mjs", "site-files.mjs", "site-data.mjs", "prerender-blog.jsx"]) cpSync(join(repo, "scripts", f), join(tmp, "scripts", f));
    cpSync(join(repo, "package.json"), join(tmp, "package.json"));
    symlinkSync(join(repo, "node_modules"), join(tmp, "node_modules"), "dir");
    blog = join(tmp, "src", "blog");
    writeFileSync(join(blog, "harbour-lights.md"), PLAIN);
    writeFileSync(join(blog, "quiet-tide.md"), MAGAZINE);
    writeFileSync(join(blog, "paper-boats.md"), PICTURE);

    unlisted = read().filter((p) => p.meta.unlisted === "true");
    hidden = await build("dist-hidden");

    for (const { slug } of unlisted) {
      const file = join(blog, `${slug}.md`);
      writeFileSync(file, readFileSync(file, "utf8").replace(/^unlisted: true\n/m, ""));
    }
    shown = await build("dist-shown");
  },
  { timeout: 240_000 },
);
after(() => tmp && rmSync(tmp, { recursive: true, force: true }));

const file = (dist, path) => readFileSync(join(dist, path), "utf8");
const page = (dist, route) => join(dist, route, "index.html");
/** Every file the script leaves in a dist, relative to it. */
function files(dir, at = "") {
  return readdirSync(join(dir, at), { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(dir, join(at, e.name)) : [join(at, e.name)],
  );
}
/** A post's first words as a page shows them, its links' text in place of the links. */
const firstWords = (body) =>
  body.trim().split("\n")[0].replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").slice(0, 60);
const html = (source) => new new Window().DOMParser().parseFromString(source, "text/html");

test("the made-up magazine post is among the unlisted ones this runs on", () => {
  assert.ok(unlisted.some((p) => p.slug === "quiet-tide"));
});

test("an unlisted post has no page, no row in the index, and is in neither the sitemap nor the feed", () => {
  const sitemap = file(hidden, "sitemap.xml");
  const feed = file(hidden, "feed.xml");
  const index = file(hidden, "blog/index.html");
  for (const { slug, meta } of unlisted) {
    // Its folder may hold its pictures (public/blog/<slug>/); there is no page in it.
    assert.equal(existsSync(page(hidden, `blog/${slug}`)), false, `${slug}: no /blog/${slug}/`);
    assert.ok(!sitemap.includes(`/blog/${slug}/`), `${slug}: not in the sitemap`);
    assert.ok(!feed.includes(`/blog/${slug}/`), `${slug}: not in the feed`);
    assert.ok(!index.includes(`href="/blog/${slug}"`), `${slug}: no row in the index`);
    assert.ok(!feed.includes(meta.title) && !index.includes(meta.title), `${slug}: its title in neither`);
  }
  // The listed ones are, the made-up plain post among them.
  assert.ok(existsSync(page(hidden, "blog/harbour-lights")));
  assert.ok(sitemap.includes(`${SITE}/blog/harbour-lights/`));
  assert.ok(feed.includes(`<id>${SITE}/blog/harbour-lights/</id>`));
  assert.ok(index.includes('href="/blog/harbour-lights"'));
});

test("an unlisted post's words are in no file but its /read/ page's title and description", () => {
  for (const { slug, meta, body } of unlisted) {
    const words = [meta.title, meta.summary, firstWords(body)];
    for (const path of files(hidden)) {
      const text = file(hidden, path);
      for (const w of words) {
        if (path === join("read", slug, "index.html") && w !== firstWords(body)) continue;
        assert.ok(!text.includes(w), `${slug}: "${w}" is in ${path}`);
      }
    }
  }
});

// The four files for assistants and the question box (site-data.mjs).
const FOUR = ["site.json", "llms.txt", "llms-full.txt", "resume.json"];
const locs = (dist) => [...file(dist, "sitemap.xml").matchAll(/<loc>([^<]*)<\/loc>/g)].map((m) => m[1]);
/** Every string in a JSON value, joined: what a reader of the file reads. */
const strings = (v) => (typeof v === "string" ? v : Array.isArray(v) ? v.map(strings).join("\n") : v && typeof v === "object" ? Object.values(v).map(strings).join("\n") : "");
/** Each file as words, JSON's strings unescaped, spaces collapsed. */
const words = (dist, name) => {
  const text = file(dist, name);
  return (name.endsWith(".json") ? strings(JSON.parse(text)) : text).replace(/\s+/g, " ");
};
/** A post's sentences as its page shows them: its links' and emphasis's words,
 *  no headings, lists or markup, the long ones only. */
const sentences = (body) =>
  body
    .split(/\n\s*\n/)
    .filter((para) => !/^\s*(#|[-*] |\d+\. |<|```|>|\|)/.test(para))
    .map((para) => para.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/[*_`]/g, "").replace(/\s+/g, " ").trim())
    .flatMap((para) => para.split(/(?<=[.!?])\s+(?=[A-Z“"])/))
    .filter((s) => s.length >= 30);

test("the four files are built from the sitemap's pages, in its order, as the contract has them", () => {
  for (const dist of [hidden, shown]) {
    const site = JSON.parse(file(dist, "site.json"));
    assert.equal(site.version, 1);
    assert.ok(!Number.isNaN(Date.parse(site.built)) && site.built.endsWith("Z"), "built is an ISO time");
    assert.deepEqual(Object.keys(site.site), ["name", "role", "url", "links"]);
    assert.equal(site.site.url, SITE);
    assert.equal(site.site.role, "Software Engineer, applied AI and systems");
    assert.deepEqual(Object.keys(site.site.links), ["github", "x", "linkedin", "resume"]);
    assert.deepEqual(site.pages.map((p) => `${SITE}${p.url}`), locs(dist), "every page in the sitemap, in its order, and no other");
    assert.ok(Buffer.byteLength(file(dist, "site.json")) <= 600 * 1024);
    for (const p of site.pages) {
      assert.match(p.url, /^\/(?:.*\/)?$/, p.url);
      assert.ok(["home", "project", "post", "page"].includes(p.kind), p.url);
      assert.equal("slug" in p, p.kind === "project" || p.kind === "post", `${p.url}: a slug for projects and posts only`);
      assert.equal("date" in p, p.kind === "post", `${p.url}: a date for posts only`);
      if (p.date) assert.match(p.date, /^\d{4}-\d{2}-\d{2}$/);
      for (const k of ["title", "summary", "text"]) assert.ok(typeof p[k] === "string" && p[k].length > 0, `${p.url}: ${k}`);
    }
    assert.equal(site.pages[0].kind, "home");
    assert.equal(site.pages[0].summary, "The home page.", "the homepage's own description");
    const post = site.pages.find((p) => p.url === "/blog/harbour-lights/");
    assert.deepEqual([post.kind, post.slug, post.title, post.date, post.summary], ["post", "harbour-lights", "Harbour Lights", "2026-03-01", "A ledger of the lamps along the quay."]);
    assert.ok(post.text.includes("The keeper lit the first lamp at dusk and walked the quay end to end.\n\nThe second lamp\nIt burned until the tide turned."));
    assert.ok(site.pages.find((p) => p.url === "/work/eternal-monitor/").text.includes("Why I built it"));

    // llms.txt: one link a page, and the three files under More.
    const llms = file(dist, "llms.txt");
    assert.ok(llms.startsWith("# Ali Younes\n\n> Software Engineer, applied AI and systems. "));
    const sections = [...llms.matchAll(/^## (.+)$/gm)].map((m) => m[1]);
    assert.deepEqual(sections, ["Projects", "Writing", "More"]);
    const linked = [...llms.matchAll(/^- \[[^\]]+\]\(([^)]+)\): \S/gm)].map((m) => m[1]);
    assert.deepEqual(linked.slice(0, -3).sort(), locs(dist).sort());
    assert.deepEqual(linked.slice(-3), [`${SITE}/llms-full.txt`, `${SITE}/site.json`, `${SITE}/resume.json`]);

    // llms-full.txt: every page's title, address and text.
    const full = file(dist, "llms-full.txt");
    for (const p of site.pages) assert.ok(full.includes(`# ${p.title}\n\nURL: ${SITE}${p.url}\n\n${p.text}\n`), p.url);

    // resume.json: the JSON Resume schema, no date but the site's words.
    const resume = JSON.parse(file(dist, "resume.json"));
    assert.deepEqual(Object.keys(resume), ["$schema", "basics", "work", "education", "projects"]);
    assert.equal(resume.basics.label, site.site.role);
    assert.doesNotMatch(file(dist, "resume.json"), /"(?:startDate|endDate)"/);
    assert.deepEqual(resume.projects.map((p) => p.url), site.pages.filter((p) => p.kind === "project").map((p) => `${SITE}${p.url}`));
  }
});

test("an unlisted post, the published essay among them, is in none of the four: no title, slug, summary or sentence", () => {
  const essay = unlisted.find((p) => p.slug === "ai-can-write-the-fix");
  assert.ok(essay, "the real essay is read from src/blog and is unlisted");
  assert.ok(sentences(essay.body).length > 30, "its sentences, to look for");
  for (const name of FOUR) {
    const text = words(hidden, name);
    for (const { slug, meta, body } of unlisted) {
      for (const w of [slug, meta.title, meta.summary, ...sentences(body)]) assert.ok(!text.includes(w), `${slug}: "${w.slice(0, 60)}" is in ${name}`);
    }
  }
});

test("the day the unlisted line comes out, the post is in site.json, llms.txt and llms-full.txt", () => {
  const site = JSON.parse(file(shown, "site.json"));
  for (const { slug, meta, body } of unlisted) {
    const page = site.pages.find((p) => p.url === `/blog/${slug}/`);
    assert.ok(page, `${slug}: a page in site.json`);
    assert.deepEqual([page.kind, page.slug, page.title, page.date, page.summary], ["post", slug, meta.title, meta.date, meta.summary]);
    const said = sentences(body);
    const text = page.text.replace(/\s+/g, " ");
    assert.deepEqual(said.filter((w) => !text.includes(w)), [], `${slug}: every sentence in its text`);
    assert.ok(file(shown, "llms.txt").includes(`- [${meta.title}](${SITE}/blog/${slug}/): ${meta.summary}`), `${slug}: in llms.txt`);
    assert.ok(words(shown, "llms-full.txt").includes(said[0]), `${slug}: in llms-full.txt`);
  }
  // The homepage lists the newest posts, so its text names the essay too.
  assert.ok(site.pages[0].text.includes("AI Can Write the Fix. You Still Have to Own It."));
});

test("a standalone post gets a bare page at /read/ that asks not to be indexed, and nothing else", () => {
  const sitemap = file(hidden, "sitemap.xml");
  for (const dist of [hidden, shown]) {
    const read = file(dist, "read/quiet-tide/index.html");
    const doc = html(read);
    assert.equal(doc.querySelector("title").textContent, "The Quiet Tide Rises Again · Ali Younes");
    assert.equal(doc.querySelector('meta[name="description"]').getAttribute("content"), "Notes from a ferry that keeps no timetable at all.");
    assert.equal(doc.querySelector('meta[property="og:type"]').getAttribute("content"), "article");
    assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute("href"), `${SITE}/read/quiet-tide/`);
    assert.equal(doc.querySelectorAll('meta[name="robots"]').length, 1);
    assert.equal(doc.querySelector('meta[name="robots"]').getAttribute("content"), "noindex,nofollow");
    assert.equal(doc.getElementById("static-copy"), null, "not drawn with its text");
    assert.ok(!read.includes("Gulls followed"));
    assert.ok(!file(dist, "sitemap.xml").includes("/read/"), "not in the sitemap");
    assert.ok(!file(dist, "feed.xml").includes("/read/"), "not in the feed");
    assert.ok(!file(dist, "robots.txt").includes("/read/"), "robots.txt does not name it");
  }
  assert.ok(!sitemap.includes("quiet-tide"));
  // A post that is neither has no /read/ page.
  assert.equal(existsSync(join(hidden, "read", "harbour-lights")), false);
});

test("the day the unlisted line comes out, the post is in its page, the index, the sitemap and the feed", () => {
  const sitemap = file(shown, "sitemap.xml");
  const feed = file(shown, "feed.xml");
  const index = html(file(shown, "blog/index.html"));
  for (const { slug, meta } of unlisted) {
    assert.ok(existsSync(page(shown, `blog/${slug}`)), `${slug}: /blog/${slug}/`);
    assert.ok(sitemap.includes(`<loc>${SITE}/blog/${slug}/</loc>\n    <lastmod>${meta.date}</lastmod>`), `${slug}: in the sitemap`);
    assert.ok(feed.includes(`<id>${SITE}/blog/${slug}/</id>`), `${slug}: in the feed`);
    const row = index.querySelector(`#static-copy a[href="/blog/${slug}"]`);
    assert.ok(row, `${slug}: a row in the index`);
    assert.equal(row.querySelector("h3").textContent, meta.title);
    // Its page is the post's own, with its preview.
    const doc = html(file(shown, `blog/${slug}/index.html`));
    assert.equal(doc.querySelector("title").textContent, `${meta.title} · Ali Younes`);
    assert.equal(doc.querySelector('link[rel="canonical"]').getAttribute("href"), `${SITE}/blog/${slug}/`);
    assert.equal(doc.querySelector('meta[name="robots"]'), null);
  }
});

test("a listed magazine post is drawn in its page as MagazinePost draws it, every part of it", () => {
  for (const { slug, meta, body } of unlisted.filter((p) => p.meta.layout === "magazine")) {
    const doc = html(file(shown, `blog/${slug}/index.html`));
    const copy = doc.getElementById("static-copy");
    assert.ok(copy, `${slug}: drawn with its text`);
    assert.equal(copy.nextElementSibling.tagName, "SCRIPT");
    assert.equal(doc.getElementById("root").innerHTML, "", "#root is left for React");
    const mag = copy.querySelector(".mag");
    assert.ok(mag, `${slug}: the magazine page`);
    assert.equal(mag.querySelector("h1.mag-title").textContent, meta.title);
    assert.equal(mag.querySelector(".mag-rubric").textContent, meta.rubric);
    assert.ok(mag.querySelector(".mag-meta").textContent.includes(meta.section), `${slug}: its section`);
    assert.equal(mag.querySelector(".mag-meta time").getAttribute("datetime"), meta.date);
    assert.equal(mag.querySelector(".mag-deck").textContent, meta.summary);
    const lead = mag.querySelector(".mag-lead-art .mag-lead-media");
    assert.ok(lead, `${slug}: its lead`);
    if (/\.(mp4|webm)$/i.test(meta.lead)) {
      assert.equal(lead.tagName, "VIDEO");
      assert.equal(lead.getAttribute("src"), meta.lead);
      assert.equal(lead.getAttribute("poster"), meta.leadPoster);
      assert.equal(lead.getAttribute("aria-label"), meta.leadAlt);
      // The copy's fetches nothing and has nothing to start; React's own
      // element fetches the video and plays it, once.
      assert.equal(lead.getAttribute("preload"), "none");
      assert.equal(lead.hasAttribute("autoplay"), false);
      assert.equal(lead.hasAttribute("controls"), false);
    } else {
      assert.equal(lead.getAttribute("src"), meta.lead);
    }
    const text = mag.querySelector(".mag-body");
    assert.ok(text.textContent.includes(firstWords(body).slice(0, 40)), `${slug}: its text`);
    assert.equal(text.querySelectorAll("h2").length, (body.match(/^## /gm) ?? []).length, `${slug}: its headings`);
    assert.ok(text.querySelector(".mag-lead"), `${slug}: its opening words set apart`);
    // The rest of the site around it, the other posts on the rail.
    assert.ok(mag.querySelectorAll('.mag-rail a[href^="/blog/"]').length > 0, `${slug}: the other posts`);
    assert.ok(copy.querySelector("footer"));
    // Its stylesheets linked in the head, the post chunk's among them, and
    // the faces its top is set in asked for at once.
    assert.ok(doc.querySelector('link[rel="stylesheet"][href="/assets/BlogPost-c.css"]'));
    const preloads = [...doc.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.getAttribute("href"));
    assert.deepEqual(preloads, ["/assets/condensed-600.woff2", "/assets/barlow-700.woff2", "/assets/serif-400.woff2"]);
  }
});

test("a plain post's page and the homepage are as they were", () => {
  const doc = html(file(shown, "blog/harbour-lights/index.html"));
  assert.equal(doc.querySelector("#static-copy main article h1").textContent, "Harbour Lights");
  assert.match(doc.querySelector("#static-copy .post-body").innerHTML, /<h2[^>]*>The second lamp<\/h2>/);
  const preloads = [...doc.querySelectorAll('link[rel="preload"][as="font"]')].map((l) => l.getAttribute("href"));
  assert.deepEqual(preloads, ["/assets/chakra-600.woff2", "/assets/barlow-400.woff2"]);
});

test("the homepage is in its own HTML, with the styles it needs, and only it is", () => {
  const home = html(file(shown, "index.html"));
  assert.match(home.querySelector("#static-copy h1").textContent, /Ali\s+Younes/);
  assert.equal(home.querySelector("#root").childNodes.length, 0);
  // Drawn from the source, its pictures are where the build put them.
  assert.equal(home.querySelector("#static-copy .td-poster").getAttribute("src"), "/assets/hero-wide-d.webp");
  assert.doesNotMatch(file(shown, "index.html"), /\/src\/assets/);
  // Nothing in its head is waited for before it is drawn.
  assert.equal(home.querySelectorAll('link[rel="stylesheet"], script[src]').length, 0);
  assert.match(home.querySelector("#first-css").textContent, /Chakra Petch/);
  const asked = [...home.querySelectorAll('link[rel="modulepreload"], link[rel="preload"]')].map((l) => [l.getAttribute("href"), l.getAttribute("media")]);
  assert.deepEqual(asked, [
    ["/assets/hero-tall-e.webp", "(max-width: 767px)"],
    ["/assets/hero-wide-d.webp", "not all and (max-width: 767px)"],
    ["/assets/reel-k.js", null],
    ["/assets/opening-l.js", null],
  ]);
  for (const route of ["playground", "blog", "blog/harbour-lights", "privateblog"]) {
    assert.doesNotMatch(file(shown, `${route}/index.html`), /modulepreload|hero-|first-css/, route);
    assert.match(file(shown, `${route}/index.html`), /<script type="module" crossorigin src="\/assets\/index-a\.js">/, route);
  }
});

test("a work page is in its own HTML too, its pictures files of the build's", () => {
  const page = html(file(shown, "work/eternal-monitor/index.html"));
  assert.match(page.querySelector("#static-copy h1").textContent, /Eternal\s+Monitor/);
  assert.equal(page.querySelector('link[rel="stylesheet"][href="/assets/Front-b.css"]') !== null, true);
  assert.doesNotMatch(file(shown, "work/eternal-monitor/index.html"), /\/src\/assets|data:image\/(?:avif|webp|png|jpeg)/);
  const [small] = file(shown, "work/eternal-monitor/index.html").match(/\/assets\/[\w-]+-[0-9a-f]{8}\.(?:avif|webp|png|jpg)/);
  assert.ok(readFileSync(join(shown, small)).length > 0, `${small} is there`);
  // The blog's as well.
  assert.doesNotMatch(file(shown, "blog/index.html"), /\/src\/assets/);
});

test("its head asks for things in the order they are wanted, all together on a quick line", async () => {
  // (import() is the page's; here it is told of like the rest.)
  const script = file(shown, "index.html").match(/<script>(\(function\(\)\{var d=document[^\n]*?)<\/script>/)[1].replaceAll("import(", "load(");
  const visit = ({ phone = false, tall = false, wide = false, short = false, still = false, saving = false, hash = "", after = 100 } = {}) => {
    const asked = [];
    const pictures = [];
    const tags = [];
    const played = [];
    const filmIn = [];
    const timers = [];
    const said = [];
    const link = (tag) => ({ tag, remove() {} });
    const add = (el) => {
      tags.push(el);
      asked.push(el.href ?? el.src);
    };
    const window = { VideoDecoder: function VideoDecoder() {} };
    new Function("window", "matchMedia", "navigator", "Image", "document", "fetch", "performance", "setTimeout", "clearTimeout", "location", "load", script)(
      window,
      (query) => ({ matches: query.includes("reduced-motion") ? still : query.includes("max-height: 544px") ? short : query.includes("min-aspect") ? wide : query.includes("aspect") ? tall : phone }),
      { connection: { saveData: saving } },
      function Image() {
        pictures.push(this);
      },
      { documentElement: { dataset: {} }, createElement: link, getElementById: () => link("style"), querySelectorAll: () => [], head: { append: add, insertBefore: add, insertAdjacentHTML: (_, more) => said.push(more) } },
      (url, options) => {
        asked.push(options ? `${url} ${options.priority}` : url);
        return new Promise((done, no) => {
          options?.signal.addEventListener("abort", () => no(options.signal.reason));
          // As a response is: once it is being read there is no copying it.
          if (url.includes("reel")) {
            const film = { reading: false, clone: () => (film.reading ? no(new TypeError("being read")) : { arrayBuffer: () => new Promise((all) => filmIn.push(all)) }) };
            done(film);
          }
        });
      },
      { now: () => after },
      (run, ms) => timers.push({ run, ms }),
      () => {},
      { hash },
      async (url) => {
        asked.push(url);
        return {
          play: (film) => {
            played.push("playing");
            film.then((response) => (response.reading = true));
          },
        };
      },
    );
    // The page's copy is in.
    window.early.start?.();
    return { window, asked, pictures, tags, played, filmIn, timers, said };
  };
  const soon = () => new Promise((go) => setTimeout(go, 5));
  const site = ["/assets/index-a.css", "/assets/Front-b.css", "/assets/Front-b.js", "/assets/index-a.js"];
  const cars = ["/assets/cars.bin-f.gz low", "/assets/scene-g.js", "/assets/three-h.js"];

  const quick = visit();
  assert.deepEqual([quick.pictures[0].src, quick.asked], ["/assets/hero-wide-d.webp", ["/assets/reel-k.js"]]);
  quick.pictures[0].onload();
  assert.deepEqual(quick.asked.slice(1), ["/assets/reel-wide-i.bin", ...site, ...cars]);
  await soon();
  assert.ok(quick.played.includes("playing"));
  quick.window.early.stop();
  await assert.rejects(quick.window.early.cars);

  const slow = visit({ phone: true, tall: true, after: 1500 });
  assert.equal(slow.pictures[0].src, "/assets/hero-tall-e.webp");
  slow.pictures[0].onload();
  assert.deepEqual(slow.asked.slice(1), ["/assets/reel-tall-j.bin"], "the film has the line to itself");
  await soon();
  assert.equal(slow.asked.length, 2, "until all of it is in");
  slow.filmIn.forEach((all) => all());
  await soon();
  assert.deepEqual(slow.asked.slice(2), site, "then the site's script");
  slow.tags.find((t) => t.tag === "script").onload();
  assert.deepEqual(slow.asked.slice(2 + site.length), cars, "and then the cars");

  const wide = visit({ wide: true, after: 1500 });
  wide.pictures[0].onload();
  assert.deepEqual(wide.asked.slice(1), [...site, ...cars], "no film is wide enough");

  // Nor for a phone on its side, which has no film to wait for.
  const side = visit({ short: true, after: 1500 });
  side.pictures[0].onload();
  assert.deepEqual(side.asked.slice(1), [...site, ...cars]);

  // One that starts and then stops coming is not waited for for ever.
  const stuck = visit({ after: 1500 });
  stuck.pictures[0].onload();
  await soon();
  assert.equal(stuck.asked.length, 2);
  const { run, ms } = stuck.timers.at(-1);
  assert.ok(ms > 3000 && ms <= 8000, `${ms} ms`);
  run();
  assert.deepEqual(stuck.asked.slice(2), site);

  // An old link to a part of the playground is not shown the homepage.
  const old = visit({ hash: "#garage" });
  assert.deepEqual([old.asked, old.pictures.length], [site, 0]);
  assert.match(old.said.join(), /#static-copy\{display:none\}/);
  assert.deepEqual(visit({ hash: "#career" }).said, []);

  // Neither of these readers gets the cars, or a film of them.
  for (const reader of [{ still: true }, { saving: true }]) assert.deepEqual(visit(reader).asked, site);
});

test("its stylesheets take over together, and one that never comes leaves what was in the page", () => {
  const script = file(shown, "index.html").match(/<script>(\(function\(\)\{var d=document[^\n]*?)<\/script>/)[1].replaceAll("import(", "load(");
  const visit = () => {
    const links = [];
    const kept = { first: true };
    const document = {
      documentElement: { dataset: {} },
      createElement: (tag) => ({ tag }),
      getElementById: () => ({ remove: () => (kept.first = false) }),
      querySelectorAll: () => links.filter((l) => l.media === "print"),
      head: { append() {}, insertBefore: (l) => links.push(l) },
    };
    new Function("window", "matchMedia", "navigator", "document", "location", script)({}, () => ({ matches: true }), {}, document, { hash: "" });
    return { links, kept };
  };
  const well = visit();
  assert.equal(well.links.length, 2);
  well.links[0].onload();
  assert.deepEqual([well.links.map((l) => l.media), well.kept.first], [["print", "print"], true]);
  well.links[1].onload();
  assert.deepEqual([well.links.map((l) => l.media), well.kept.first], [["all", "all"], false]);
  const badly = visit();
  badly.links[0].onerror();
  badly.links[1].onload();
  assert.deepEqual([badly.links.map((l) => l.media), badly.kept.first], [["all", "all"], true]);
});

/** A JPEG's size from its frame header, read here without the build's tools. */
function jpegSize(buf) {
  for (let i = 2; i + 9 < buf.length; ) {
    assert.equal(buf[i], 0xff, "a JPEG marker");
    const marker = buf[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return [buf.readUInt16BE(i + 7), buf.readUInt16BE(i + 5)];
    }
    i += 2 + buf.readUInt16BE(i + 2);
  }
  throw new Error("no frame header");
}
const ratioRule = (doc) => [...doc.head.querySelectorAll("style")].map((s) => s.textContent).find((t) => t.includes("mag-lead-media"));
const hasLead = (meta) => Boolean(meta.lead);

test("a lead's shape is in its page's head, from the picture's own size, and in its /read/ page's", () => {
  // The published essay's poster, read here on its own; the made-up ones as written.
  const essay = parsePost(readFileSync(join(repo, "src", "blog", "ai-can-write-the-fix.md"), "utf8")).meta;
  const expected = {
    "quiet-tide": LEADS["blog/quiet-tide/ferry.jpg"],
    "paper-boats": LEADS["blog/paper-boats/fleet.png"],
    "ai-can-write-the-fix": jpegSize(readFileSync(join(repo, "public", essay.leadPoster))),
  };
  assert.deepEqual(expected["ai-can-write-the-fix"], [1440, 1080]);
  // Each rule names its own lead by its address, so a reader who goes from
  // one post to another, keeping the first one's head, never gets the first
  // lead's shape on the second.
  const leads = { "quiet-tide": "/blog/quiet-tide/ferry.mp4", "paper-boats": "/blog/paper-boats/fleet.png", "ai-can-write-the-fix": essay.lead };
  const rule = (slug) => {
    const [w, h] = expected[slug];
    return `.mag .mag-lead-media[src="${leads[slug]}"]{aspect-ratio:${w} / ${h};height:auto}`;
  };
  const pages = [
    [hidden, "blog/paper-boats", "paper-boats"],
    [hidden, "read/quiet-tide", "quiet-tide"],
    [hidden, "read/ai-can-write-the-fix", "ai-can-write-the-fix"],
    [shown, "blog/quiet-tide", "quiet-tide"],
    [shown, "blog/ai-can-write-the-fix", "ai-can-write-the-fix"],
    [shown, "read/ai-can-write-the-fix", "ai-can-write-the-fix"],
  ];
  for (const [dist, route, slug] of pages) {
    const doc = html(file(dist, `${route}/index.html`));
    assert.equal(ratioRule(doc), rule(slug), `${route}: the lead's shape`);
    // The rule reaches this page's own lead and no other post's.
    const selector = ratioRule(doc).split("{")[0];
    const own = doc.querySelector("#static-copy .mag-lead-media");
    if (own) assert.ok(own.matches(selector), `${route}: its own lead`);
    for (const other of Object.keys(leads).filter((s) => s !== slug)) {
      const probe = doc.createElement("div");
      probe.innerHTML = `<div class="mag"><img class="mag-lead-media" src="${leads[other]}"></div>`;
      assert.equal(probe.querySelector(selector), null, `${route}: not ${other}'s lead`);
    }
    assert.equal(doc.querySelector("#static-copy style"), null, `${route}: in the head, not the copy`);
  }
  // A page without a lead has none.
  for (const route of ["blog/harbour-lights", "blog", "playground"]) {
    assert.equal(ratioRule(html(file(shown, `${route}/index.html`))), undefined, route);
  }
});

test("a magazine page carries the theme script in its head; a plain page, the index and /read/ do not", () => {
  for (const route of ["blog/quiet-tide", "blog/paper-boats", "blog/ai-can-write-the-fix"]) {
    const doc = html(file(shown, `${route}/index.html`));
    const scripts = [...doc.head.querySelectorAll("script")].filter((s) => s.textContent.includes(THEME_KEY));
    assert.equal(scripts.length, 1, `${route}: the theme script`);
  }
  for (const route of ["blog/harbour-lights", "blog", "read/quiet-tide", "read/ai-can-write-the-fix"]) {
    assert.ok(!file(shown, `${route}/index.html`).includes(THEME_KEY), `${route}: no theme script`);
  }
  // The key is MagazinePost's own.
  const source = readFileSync(join(repo, "src", "front", "MagazinePost.jsx"), "utf8");
  assert.match(source, new RegExp(`const THEME = "${THEME_KEY}";`));
});

test("the theme script draws the copy as MagazinePost draws the page for the reader's stored choice", async () => {
  const prerender = await loadPrerender(join(tmp, "scripts", "prerender-blog.jsx"));
  const nav = (markup) => html(markup).querySelector(".mag-nav").outerHTML;
  const want = { light: nav(prerender.renderPost("quiet-tide", "light")), dark: nav(prerender.renderPost("quiet-tide")) };
  assert.notEqual(want.light, want.dark);
  // Its stylesheets and scripts by address are not loaded; its own run.
  const page = file(shown, "blog/quiet-tide/index.html").replace(/<link rel="(?:stylesheet|preload)"[^>]*>/g, "");
  for (const [stored, theme] of [["light", "light"], [null, "dark"], ["dark", "dark"], ["throws", "dark"]]) {
    const window = new Window({
      url: "https://example.test/blog/quiet-tide/",
      settings: { enableJavaScriptEvaluation: true, suppressInsecureJavaScriptEnvironmentWarning: true, disableJavaScriptFileLoading: true, disableCSSFileLoading: true },
    });
    if (stored === "throws") Object.defineProperty(window, "localStorage", { get: () => { throw new Error("blocked"); } });
    else if (stored) window.localStorage.setItem(THEME_KEY, stored);
    window.document.write(page);
    await new Promise((r) => setTimeout(r, 20));
    const mag = window.document.querySelector("#static-copy .mag");
    assert.equal(mag.getAttribute("data-theme"), theme, `stored ${stored}`);
    // The same header, the switch in it, that React will draw.
    const copyNav = html(mag.querySelector(".mag-nav").outerHTML).querySelector(".mag-nav").outerHTML;
    assert.equal(copyNav, want[theme], `stored ${stored}: the switch MagazinePost draws`);
    assert.equal(window.document.querySelectorAll(".mag-theme").length, 1);
    await window.happyDOM.close();
  }
});

test("only the copy's lead video is set to fetch nothing; React's own fetches and plays it", async () => {
  const prerender = await loadPrerender(join(tmp, "scripts", "prerender-blog.jsx"));
  for (const slug of ["quiet-tide", "ai-can-write-the-fix"]) {
    const copy = html(file(shown, `blog/${slug}/index.html`)).querySelectorAll("#static-copy video");
    assert.equal(copy.length, 1);
    assert.equal(copy[0].getAttribute("preload"), "none");
    assert.equal(copy[0].hasAttribute("autoplay") || copy[0].hasAttribute("controls"), false);
    const own = html(prerender.renderPost(slug)).querySelector("video");
    assert.equal(own.getAttribute("preload"), "auto", `${slug}: MagazinePost's as it draws it`);
  }
});

test("a lead that cannot be read as a picture stops the build, naming the post", { timeout: 240_000 }, async () => {
  const bad = (lead) => `---
title: The Leaky Lighthouse
date: 2026-02-02
summary: A lamp that never quite turned on.
layout: magazine
rubric: Repairs
${lead}
leadAlt: A lighthouse in fog
---

The lamp flickered once and then stayed dark.
`;
  const post = join(blog, "leaky-lighthouse.md");
  const cases = [
    ["a poster that is not a picture", "lead: /blog/leaky/beam.mp4\nleadPoster: /blog/leaky/beam.jpg", (dist) => {
      mkdirSync(join(dist, "blog", "leaky"), { recursive: true });
      writeFileSync(join(dist, "blog", "leaky", "beam.jpg"), "not a picture at all");
    }],
    ["a picture that is not there", "lead: /blog/leaky/gone.png", undefined],
    ["a video with no poster", "lead: /blog/leaky/beam.mp4", undefined],
  ];
  try {
    for (const [name, lead, prepare] of cases) {
      writeFileSync(post, bad(lead));
      await assert.rejects(build(`dist-bad-${cases.findIndex((c) => c[0] === name)}`, prepare), (error) => {
        assert.match(error.stderr, /static-pages: leaky-lighthouse\.md: .*cannot be read as a picture/, name);
        return true;
      });
    }
  } finally {
    rmSync(post, { force: true });
  }
});
