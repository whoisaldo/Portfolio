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
    for (const f of ["static-pages.mjs", "site-files.mjs", "prerender-blog.jsx"]) cpSync(join(repo, "scripts", f), join(tmp, "scripts", f));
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
  assert.equal(file(shown, "index.html"), TEMPLATE, "the homepage is the build's, untouched");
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
