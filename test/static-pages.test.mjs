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
import { parsePost } from "../src/front/frontmatter.js";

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
  "src/front/BlogPost.jsx": { file: "assets/BlogPost-c.js", name: "BlogPost", isDynamicEntry: true, css: ["assets/BlogPost-c.css"] },
};
const ENTRY_CSS =
  "@font-face{font-family:'Chakra Petch';font-weight:600;src:url(/assets/chakra-600.woff2) format(\"woff2\")}" +
  "@font-face{font-family:Barlow;font-weight:400;src:url(/assets/barlow-400.woff2) format(\"woff2\")}";

// The post chunk's, with the magazine page's faces.
const POST_CSS =
  "@font-face{font-family:'Barlow Condensed';font-weight:600;src:url(/assets/condensed-600.woff2) format(\"woff2\")}" +
  "@font-face{font-family:Barlow;font-weight:700;src:url(/assets/barlow-700.woff2) format(\"woff2\")}" +
  "@font-face{font-family:'Source Serif 4';font-weight:400;src:url(/assets/serif-400.woff2) format(\"woff2\")}";

// A plain post, and a magazine one kept off the blog and served bare.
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

async function build(name) {
  const dist = join(tmp, name);
  mkdirSync(join(dist, ".vite"), { recursive: true });
  mkdirSync(join(dist, "assets"));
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
    for (const f of ["static-pages.mjs", "site-files.mjs", "prerender-blog.jsx"]) cpSync(join(repo, "scripts", f), join(tmp, "scripts", f));
    cpSync(join(repo, "package.json"), join(tmp, "package.json"));
    symlinkSync(join(repo, "node_modules"), join(tmp, "node_modules"), "dir");
    blog = join(tmp, "src", "blog");
    writeFileSync(join(blog, "harbour-lights.md"), PLAIN);
    writeFileSync(join(blog, "quiet-tide.md"), MAGAZINE);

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
    assert.equal(existsSync(join(hidden, "blog", slug)), false, `${slug}: no /blog/${slug}/`);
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
      // It waits for the page's script to start it, so React's starts it once.
      assert.equal(lead.hasAttribute("autoplay"), false);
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
  assert.equal(file(shown, "index.html"), TEMPLATE, "the homepage is the build's, untouched");
});
