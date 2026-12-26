// scripts/static-pages.mjs: a real page for every address that gets shared.
//
// GitHub Pages has no server-side routing, so a client-side route falls back
// to 404.html. It renders, but with an HTTP 404 and the homepage's title and
// preview, which means a blog post pasted into X unfurls as the homepage, or
// not at all. This writes dist/<route>/index.html for the playground, the
// blog, each post and each work page: a copy of the built index.html with its
// own title, description, canonical address and Open Graph tags. The preview
// image stays the site's own (index.html). The app itself is unchanged; the
// copy only differs in what a crawler reads before it runs.
//
// The homepage, the blog's pages and the work pages carry their text as well,
// drawn at build time by the same components the site runs
// (prerender-blog.jsx), so they are on the screen before the site's script is
// in, and a reader, a crawler or a link tool without JavaScript gets them. The
// playground and the private blog do not.
//
// From the same pages and posts it writes /sitemap.xml, /robots.txt and
// /feed.xml (site-files.mjs), so a new post is in all of them by being a file,
// unless it says `unlisted: true` (src/front/posts.js).
//
// And from the pages in the sitemap and nothing else, for AI assistants and
// the homepage's question box, /site.json, /llms.txt, /llms-full.txt and
// /resume.json (site-data.mjs): each page's text as its component draws it,
// the homepage's and the work pages' drawn here for that alone.
//
// index.html itself, the homepage, is asked for its own scripts and its first
// picture in its head, once every copy of it has been made (homeHints).
//
// Run after `vite build`:  node scripts/static-pages.mjs dist
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";
import { oldHashes } from "../src/data/site.js";
import { SHORT, WIDEST } from "../src/front/reel-frames.js";
import { atomFeed, builtAssets, fontFiles, leadRatio, loadPrerender, robots, sitemap, stillLead, stylesInPage, themeScript, usedCss, withStaticCopy } from "./site-files.mjs";
import { llmsFullTxt, llmsTxt, pageText, resumeJson, siteJson } from "./site-data.mjs";
import { links, profile } from "../src/data/profile.js";

const dist = process.argv[2] ?? "dist";
const SITE = "https://aliyounes.dev";
const NAME = "Ali Younes";
const template = readFileSync(join(dist, "index.html"), "utf8");

// Which stylesheets a chunk brings, from the manifest the build writes
// (vite.config.js). Its own and those of the chunks it imports, which is
// what Vite links when it loads it. The manifest is for this script only, so
// it does not ship.
const manifestFile = join(dist, ".vite", "manifest.json");
let manifest;
try {
  manifest = JSON.parse(readFileSync(manifestFile, "utf8"));
} catch {
  throw new Error(`static-pages: no ${manifestFile}; run vite build first`);
}
rmSync(join(dist, ".vite"), { recursive: true });
// A lazy chunk whose module something also imports directly (the private
// blog imports BlogPost's PostPage) is listed by its chunk's name, not its
// source, so it is found by either.
function chunkKey(source, name) {
  if (manifest[source]) return source;
  const named = Object.keys(manifest).filter((k) => manifest[k].isDynamicEntry && manifest[k].name === name);
  if (named.length !== 1) throw new Error(`static-pages: no one chunk for ${source} in the build's manifest`);
  return named[0];
}
// A picture the build put in the script instead of in a file of its own, for
// a page's copy, which has it in neither (site-files.mjs, builtAssets).
const writeSmall = (name, bytes) => {
  const [, stem, type] = name.match(/^(.*)\.(\w+)$/);
  const file = `assets/${stem.replace(/[^\w-]+/g, "-")}-${createHash("sha256").update(bytes).digest("hex").slice(0, 8)}.${type}`;
  writeFileSync(join(dist, file), bytes);
  return `/${file}`;
};

// The entry's own stylesheet is in index.html already.
function cssOf(key, seen = new Set()) {
  if (seen.has(key) || manifest[key].isEntry) return [];
  seen.add(key);
  const chunk = manifest[key];
  return [...(chunk.imports ?? []).flatMap((k) => cssOf(k, seen)), ...(chunk.css ?? []).map((f) => `/${f}`)];
}
const frontCss = cssOf(chunkKey("src/front/Front.jsx", "Front"));
const entryScript = `/${manifest["index.html"].file}`;

// What the homepage asks for, and when. All of it at once, each thing would
// wait for every other on a slow line, and the page is on the screen and
// scrolls without any of it. So a few lines of script in its head ask in the
// order a reader needs them:
//
//   1  the first picture, and the faces the words are set in
//   2  the opening's film (src/front/reel.js), which plays it as they scroll
//   3  the site's own script
//   4  the cars, and the code that draws them
//
// A picture that came this soon says the line is a fast one, and then the
// rest is asked for together. The requests for the film and the cars are left for
// what reads them (useStory.js, early.js). Only the homepage has any of this,
// so it goes in after the other pages, and 404.html, are copied.
//
// An old link to a part of the playground (Root.jsx) opens this page only to
// leave it, so it gets the script alone, and is not shown the copy.
const QUICK_MS = 250;
// Neither the picture nor the film is waited for any longer than this. (A slow
// line has the film in about half of its.)
const PATIENCE_MS = 2500;
const FILM_PATIENCE_MS = 6000;
function homeHints() {
  const files = (key, seen = new Set()) => {
    if (seen.has(key) || manifest[key].isEntry) return seen;
    seen.add(key);
    (manifest[key].imports ?? []).forEach((k) => files(k, seen));
    return seen;
  };
  const scripts = files(chunkKey("src/front/Front.jsx", "Front"));
  const drawing = [...files(chunkKey("src/three/teardown/scene.js", "scene"))].filter((key) => !scripts.has(key)).map((key) => `/${manifest[key].file}`);
  const picture = (shape) => {
    const file = manifest[`src/assets/front/teardown/hero-${shape}.webp`]?.file;
    if (!file) throw new Error(`static-pages: no hero-${shape}.webp in the build's manifest`);
    return `/${file}`;
  };
  // The same rule as the page's own <picture> (Slot in FrontHome.jsx).
  const phone = "(max-width: 767px)";
  const built = (source) => {
    const file = manifest[source]?.file;
    if (!file) throw new Error(`static-pages: no ${source} in the build's manifest`);
    return `/${file}`;
  };
  const film = { tall: built("src/assets/front/reel-tall.bin"), wide: built("src/assets/front/reel-wide.bin"), play: `/${manifest[chunkKey("src/front/reel.js", "reel")].file}` };
  const early = `(function(){
var d=document,h=d.head,m=function(q){return matchMedia(q).matches},done=0,w=window.early={},c=new AbortController;
function styles(){var n=${1 + frontCss.length},all=1;${JSON.stringify([`/${entryCss}`, ...frontCss])}.forEach(function(u){var l=d.createElement("link"),on=function(){if(--n)return;[].forEach.call(d.querySelectorAll("link[media=print]"),function(x){x.media="all"});var f=d.getElementById("first-css");all&&f&&f.remove()};l.rel="stylesheet";l.crossOrigin="";l.media="print";l.fetchPriority="high";l.href=u;l.onload=on;l.onerror=function(){all=0;on()};h.insertBefore(l,d.getElementById("first-css"))})}
function ask(f){f.forEach(function(u){var l=d.createElement("link");l.rel="modulepreload";l.crossOrigin="";l.href=u;h.append(l)})}
function site(then){if(done)return;done=1;styles();ask(${JSON.stringify([...scripts].map((key) => `/${manifest[key].file}`))});var s=d.createElement("script");s.type="module";s.crossOrigin="";s.onload=then;s.src="${entryScript}";h.append(s)}
function cars(){if(w.asked)return;w.stop=function(){c.abort()};w.cars=fetch("${built("src/assets/front/cars.bin.gz")}",{priority:"low",signal:c.signal});w.cars.catch(function(){});ask(${JSON.stringify(drawing)})}
if(${JSON.stringify(oldHashes.map((id) => `#${id}`))}.indexOf(location.hash)>=0){h.insertAdjacentHTML("beforeend","<style>#static-copy{display:none}</style>");return site()}
if(m("(prefers-reduced-motion: reduce)")||(navigator.connection&&navigator.connection.saveData))return site();
var p=new Image,t=setTimeout(go,${PATIENCE_MS}),reel=window.VideoDecoder&&!m("(min-aspect-ratio: ${WIDEST})")&&!m("(max-height: ${SHORT}px)"),give,film=w.film=new Promise(function(g){give=g}),play=import("${film.play}");
d.documentElement.dataset.film="";film.catch(function(){});play.catch(function(){});w.start=function(){play.then(function(r){r.play(film)}).catch(function(){})};
function go(){if(!t)return;clearTimeout(t);t=0;
var quick=performance.now()<${QUICK_MS},rest=function(){site(cars)},all;
if(reel)give(fetch(m("(max-aspect-ratio: 86/100)")?"${film.tall}":"${film.wide}").then(function(r){all=r.clone().arrayBuffer();return r}));
if(quick||!reel){site();cars()}else{setTimeout(rest,${FILM_PATIENCE_MS});film.then(function(){return all}).then(rest,rest)}}
p.onload=p.onerror=go;p.src=m("${phone}")?"${picture("tall")}":"${picture("wide")}"})();`.replace(/\n/g, "");
  return [
    `<link rel="preload" as="image" type="image/webp" fetchpriority="high" media="${phone}" href="${picture("tall")}" />`,
    `<link rel="preload" as="image" type="image/webp" fetchpriority="high" media="not all and ${phone}" href="${picture("wide")}" />`,
    // What plays the film is small, and is wanted the moment any of that is in.
    ...[...files(chunkKey("src/front/reel.js", "reel"))].map((key) => `<link rel="modulepreload" crossorigin href="/${manifest[key].file}" />`),
    `<script>${early}</script>`,
  ].map((tag) => `    ${tag}\n`).join("");
}
const workCss = [...new Set([...frontCss, ...cssOf(chunkKey("src/front/WorkPage.jsx", "WorkPage"))])];
const postCss = [...new Set([...frontCss, ...cssOf(chunkKey("src/front/BlogPost.jsx", "BlogPost"))])];

// The faces that set most of the top of a blog page: Chakra Petch 700 for
// the titles, and Barlow 400 for the text. Without them the
// text is drawn first in a system face and wraps again when they come, on
// any connection; each preload more delays the first paint on a slow one,
// as it shares the line with the stylesheets. Barlow 500 and 600, the links
// and the Follow button, are short runs that keep their lines, and load as
// they did before the blog had a copy, as does the code's mono further down.
const entryCss = manifest["index.html"]?.css?.[0];
if (!entryCss) throw new Error("static-pages: the build's manifest names no stylesheet for index.html");
const fonts = fontFiles(readFileSync(join(dist, entryCss), "utf8"), [
  ["Chakra Petch", 700],
  ["Barlow", 400],
]);
// A work page's first words are in Barlow 600 as well, and would wrap again.
const workFonts = fontFiles(readFileSync(join(dist, entryCss), "utf8"), [["Barlow", 600]]);
// A magazine post (MagazinePost.jsx) is set in faces of its own, from its
// chunk's stylesheet: Barlow Condensed 600 for the name and the headline,
// Barlow 700 for the deck and Source Serif 4 for the text. The same reason,
// so its page asks for those instead. Read only if a post needs them.
const magazineFonts = () =>
  fontFiles(postCss.map((href) => readFileSync(join(dist, href), "utf8")).join("\n"), [
    ["Barlow Condensed", 600],
    ["Barlow", 700],
    ["Source Serif 4", 400],
  ]);

// Every page with a file of its own and an address to be found at, for the
// sitemap. The homepage is index.html itself, at its own canonical.
const homepage = template.match(/<link\s+rel="canonical"\s+href="([^"]*)"/)?.[1];
if (!homepage) throw new Error(`static-pages: no canonical link in ${dist}/index.html`);
const listed = [{ url: homepage }];
// The same pages, for site.json and the rest: [{url, kind, slug?, title,
// date?, summary, text}], `url` the path. The homepage's text is drawn
// once the components are loaded, below.
const pages = [];
const unescape = (s) =>
  s.replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
const homeTitle = unescape(template.match(/<title>([^<]*)<\/title>/)?.[1] ?? "");
const homeDescription = unescape(template.match(/<meta\s+name="description"\s+content="([^"]*)"/)?.[1] ?? "");
if (!homeTitle || !homeDescription) throw new Error(`static-pages: no title or description in ${dist}/index.html`);

const escape = (s) =>
  s.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Every tag this rewrites must be there to rewrite. If index.html changes
// shape, the deploy stops here rather than shipping pages that still carry
// the homepage's preview.
function swap(html, pattern, replacement, what) {
  if (!pattern.test(html)) throw new Error(`static-pages: no ${what} in ${dist}/index.html`);
  return html.replace(pattern, replacement);
}

const meta = (attr, key) => new RegExp(`(<meta\\s+${attr}="${key}"\\s+content=")[^"]*(")`);

// `extra` is markup for the end of the <head>, with or without a copy.
// `page` is the page for site.json: its kind, slug and date where it has
// them, its name and its text. Its summary is its description.
function writePage(route, { title, description, type = "website", noindex = false, lastmod, body, head, extra, page }) {
  // GitHub Pages redirects /route to /route/, so that is the address.
  const url = `${SITE}${route}/`;
  const t = escape(title);
  let html = template;
  html = swap(html, /<title>[\s\S]*?<\/title>/, `<title>${t}</title>`, "<title>");
  html = swap(html, /(<link\s+rel="canonical"\s+href=")[^"]*(")/, `$1${url}$2`, "canonical link");
  html = swap(html, meta("property", "og:url"), `$1${url}$2`, "og:url");
  html = swap(html, meta("property", "og:type"), `$1${type}$2`, "og:type");
  html = swap(html, meta("property", "og:title"), `$1${t}$2`, "og:title");
  html = swap(html, meta("name", "twitter:title"), `$1${t}$2`, "twitter:title");
  if (description) {
    const d = escape(description);
    html = swap(html, meta("name", "description"), `$1${d}$2`, "description");
    html = swap(html, meta("property", "og:description"), `$1${d}$2`, "og:description");
    html = swap(html, meta("name", "twitter:description"), `$1${d}$2`, "twitter:description");
  }
  if (noindex) {
    html = html.replace(/<meta\s+name="robots"[^>]*>\s*/g, "");
    html = swap(html, /<\/head>/, `  <meta name="robots" content="noindex,nofollow" />\n  </head>`, "</head>");
  }
  // (It is drawn from the source, where its pictures have other addresses.)
  if (body) html = withStaticCopy(html, builtAssets(body, manifest, writeSmall), head);
  if (extra) html = swap(html, /<\/head>/, () => `${extra}  </head>`, "</head>");
  mkdirSync(join(dist, route), { recursive: true });
  writeFileSync(join(dist, route, "index.html"), html);
  if (!noindex) {
    if (!page) throw new Error(`static-pages: ${route}/ is in the sitemap, so it needs its page for site.json`);
    listed.push({ url, lastmod });
    const { name, ...rest } = page;
    pages.push({ url: `${route}/`, ...rest, title: name, summary: description ?? homeDescription });
  }
  console.log(`static-pages: ${route}/${body ? " (with its text)" : ""}`);
}

// The blog's components, through Vite, as the work pages' data is below.
const prerender = await loadPrerender();
pages.push({ url: "/", kind: "home", title: homeTitle, summary: homeDescription, text: pageText(prerender.renderHome()) });

// Which posts there are, from src/front/posts.js, the module the pages
// themselves are drawn from, and not from a second reading of the files
// here. So one rule decides what is listed: a post kept off the blog by
// `unlisted: true` has no page under /blog, no row in its index and nothing
// in the sitemap or the feed, and is in all four the day the line comes out.
//
//   posts       the listed posts, newest first, as the blog lists them
//   standalone  those, listed or not, also served bare at /read/<slug>
//
// The directory gives the names only; posts.js reads the same files.
const slugs = readdirSync(new URL("../src/blog/", import.meta.url))
  .filter((f) => f.endsWith(".md"))
  .map((f) => f.replace(/\.md$/, ""));
const posts = prerender.posts;
const standalone = slugs.map((slug) => prerender.findStandalone(slug)).filter(Boolean);
for (const post of new Set([...posts, ...standalone])) {
  if (!post.title || !post.summary) throw new Error(`static-pages: ${post.slug}.md needs a title and a summary`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(post.date ?? "")) throw new Error(`static-pages: ${post.slug}.md needs a date, as 2026-10-17`);
}

// The playground keeps the portfolio's own description; only the name and
// the address are its own.
// Its text is what the homepage's card for it says: the playground is drawn
// by WebGL, and has none of its own.
const { module: home } = await runnerImport(fileURLToPath(new URL("../src/data/home.js", import.meta.url)), {
  configFile: false,
  logLevel: "silent",
});
writePage("/playground", {
  title: `${NAME} · Playground`,
  page: { kind: "page", name: "Playground", text: `${home.playgroundCard.title}\n${home.playgroundCard.body}` },
});

const BLOG = "Long write-ups of things I built, mostly the parts that went wrong first.";
writePage("/blog", {
  title: `Writing · ${NAME}`,
  description: BLOG,
  lastmod: posts[0]?.date,
  body: prerender.renderIndex(),
  head: { css: frontCss, fonts },
  page: { kind: "page", name: "Writing", text: pageText(prerender.renderIndex()) },
});

// The private blog: drafts shown to a few people before they are published.
// Its page says nothing about them, and asks not to be indexed. Every word of
// a draft is fetched after sign-in, so there is none to put here.
writePage("/privateblog", {
  title: `Private · ${NAME}`,
  description: "Drafts, shared privately before they are published.",
  noindex: true,
});

// /recruiters was the plain version of the site, and it is the address on the
// résumé. The homepage replaced it, so it forwards there, query string and
// all: a tracked link (stats.aliyounes.dev) carries its ?s= code. Without JavaScript
// the refresh still gets the reader home, minus the code. Deeper addresses
// under it fall through to 404.html, where Root.jsx does the same.
mkdirSync(join(dist, "recruiters"), { recursive: true });
writeFileSync(
  join(dist, "recruiters", "index.html"),
  `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <title>${NAME}</title>
    <link rel="canonical" href="${SITE}/" />
    <meta name="robots" content="noindex" />
    <script>location.replace("/" + location.search + location.hash);</script>
    <noscript><meta http-equiv="refresh" content="0; url=/" /></noscript>
  </head>
  <body><a href="/">aliyounes.dev</a></body>
</html>
`,
);
console.log("static-pages: /recruiters/ -> /");

// A magazine post (MagazinePost.jsx) gets three things in its page besides
// its faces: its lead's shape held before the lead loads (leadRatio), the
// copy drawn light for a reader who chose light (themeScript), and the
// copy's lead video fetching nothing, as React's own plays it (stillLead).
for (const post of posts) {
  const magazine = post.layout === "magazine";
  let body = prerender.renderPost(post.slug);
  const text = pageText(body, "article");
  let extra = "";
  if (magazine) {
    if (post.lead) extra += await leadRatio(dist, post, SITE);
    extra += themeScript(body, prerender.renderPost(post.slug, "light"));
    body = stillLead(body);
  }
  writePage(`/blog/${post.slug}`, {
    title: `${post.title} · ${NAME}`,
    description: post.summary,
    type: "article",
    lastmod: post.date,
    body,
    head: { css: postCss, fonts: magazine ? magazineFonts() : fonts },
    extra,
    page: { kind: "post", slug: post.slug, date: post.date, name: post.title, text },
  });
}

// The copy with nothing of the site around it, for a link handed out by
// hand, listed or not (ReadPost.jsx). Its title and summary only, not its
// text, and kept out of search, the sitemap and the feed. ReadPost draws
// every post as a magazine page, so a lead's shape is held here too.
for (const post of standalone) {
  writePage(`/read/${post.slug}`, {
    title: `${post.title} · ${NAME}`,
    description: post.summary,
    type: "article",
    noindex: true,
    extra: post.lead ? await leadRatio(dist, post, SITE) : "",
  });
}

// The work pages are named from the same data the app reads. work.js imports
// images and leaves off file extensions, which Node cannot load on its own,
// so it goes through Vite, the way the build reads it.
const { module: work } = await runnerImport(fileURLToPath(new URL("../src/data/work.js", import.meta.url)), {
  configFile: false,
  logLevel: "silent",
});
// A project's description is a sentence or two; a role's can be a
// paragraph, so its preview is the first sentence. At least 40 characters
// of one, so "B.S." is not where it stops.
const firstSentence = (s) => s.match(/^.{40,}?[.!?](?=\s|$)/)?.[0] ?? s;
for (const slug of work.workSlugs) {
  const { kind, entry } = work.findWork(slug);
  const drawn = prerender.renderWork(slug);
  writePage(`/work/${slug}`, {
    title: `${work.nameOf(kind, entry)} · ${NAME}`,
    description: kind === "project" ? entry.description : firstSentence(entry.description),
    body: drawn,
    head: { css: workCss, fonts: workFonts },
    page: {
      ...(kind === "project" ? { kind: "project", slug } : { kind: "page" }),
      name: work.nameOf(kind, entry),
      text: pageText(drawn),
    },
  });
}

// /privateblog asks not to be indexed (above), so it is in neither of these,
// and its drafts, fetched after sign-in, are in nothing this writes.
writeFileSync(join(dist, "sitemap.xml"), sitemap(listed));
writeFileSync(join(dist, "robots.txt"), robots(SITE));
writeFileSync(
  join(dist, "feed.xml"),
  atomFeed({ site: SITE, name: NAME, title: `Writing · ${NAME}`, subtitle: BLOG, posts }),
);
console.log(`static-pages: /sitemap.xml (${listed.length} pages), /robots.txt, /feed.xml (${posts.length} posts)`);

// The homepage has a copy of itself too, so it is on the screen and scrolls
// before any of its script is in. A reader who gets no cars has it laid out
// for that from the start (useStory.js, `without`). For the others the film
// starts now that there is something for it to be over.
const still = `<script>if(matchMedia("(prefers-reduced-motion: reduce)").matches||(navigator.connection&&navigator.connection.saveData))document.querySelector(".td").dataset.stage="off";window.early&&early.start&&early.start()</script>`;
// (Its script is asked for by those hints, in its turn.)
const unscripted = swap(template, /\s*<script type="module"[^>]*><\/script>/, "", "entry script");
const drawn = withStaticCopy(swap(unscripted, /<\/head>/, () => `${homeHints().trimStart()}  </head>`, "</head>"), builtAssets(prerender.renderHome(), manifest, writeSmall) + still);
// Its styles go in it too, so that nothing else has to come first: those of
// what is in it, and of what is put over it before they have all come (reel.js).
const styled = `${drawn}<img class="td-reel td-still">`;
const styles = [`/${entryCss}`, ...frontCss].map((href) => usedCss(readFileSync(join(dist, href), "utf8"), styled)).join("\n");
writeFileSync(join(dist, "index.html"), stylesInPage(drawn, styles));
console.log("static-pages: / (with its text and its styles, and its scripts and first picture asked for in its head)");

// The files for assistants, from exactly the pages in the sitemap.
if (pages.map((p) => `${SITE}${p.url}`).join("\n") !== listed.map((p) => p.url).join("\n")) {
  throw new Error("static-pages: site.json's pages are not the sitemap's");
}
const site = {
  name: NAME,
  role: home.headline.join(" "),
  url: SITE,
  links: { github: links.github, x: links.x, linkedin: links.linkedin, resume: `${SITE}/resume.pdf` },
};
const siteFile = siteJson({ built: new Date().toISOString(), site, pages });
writeFileSync(join(dist, "site.json"), siteFile);
const about = { ...site, about: "His own site: where he has worked, what he has built and what he has written." };
writeFileSync(join(dist, "llms.txt"), llmsTxt({ site: about, pages }));
writeFileSync(join(dist, "llms-full.txt"), llmsFullTxt({ site: about, pages }));
writeFileSync(
  join(dist, "resume.json"),
  resumeJson({
    name: profile.name,
    label: site.role,
    url: SITE,
    // The address the homepage's Email link writes to.
    email: links.email.replace(/^mailto:/, ""),
    profiles: [
      { network: "X", url: links.x },
      { network: "GitHub", url: links.github },
      { network: "LinkedIn", url: links.linkedin },
    ],
    timeline: home.timeline,
    school: profile.school,
    projects: work.workSlugs
      .map((slug) => ({ slug, ...work.findWork(slug) }))
      .filter((w) => w.kind === "project")
      .map(({ slug, entry }) => ({ name: entry.title, description: entry.pitch ?? entry.description, url: `${SITE}/work/${slug}/` })),
    pageUrl: (slug) => `${SITE}/work/${slug}/`,
  }),
);
console.log(`static-pages: /site.json (${pages.length} pages, ${Math.ceil(Buffer.byteLength(siteFile) / 1024)} KB), /llms.txt, /llms-full.txt, /resume.json`);
