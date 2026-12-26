// scripts/site-files.mjs: what scripts/static-pages.mjs writes besides the
// pages' heads, as plain functions of the pages and posts it already has, so
// test/site-files.test.mjs can check them without a build.
//
//   withStaticCopy  a blog page's text in its HTML, for a reader without
//                   JavaScript (scripts/prerender-blog.jsx draws it)
//   sitemap         /sitemap.xml, every page with a file and a canonical
//   robots          /robots.txt
//   atomFeed        /feed.xml, every post in full
//   loadPrerender   scripts/prerender-blog.jsx, loaded as the built site runs
//   leadRatio       a magazine lead's box, held at its size before it loads
//   themeScript     a magazine copy in the theme its reader chose
//   stillLead       a magazine copy's lead video, fetching nothing
//   usedCss         the part of a stylesheet that a page's markup uses
//   builtAssets     a copy's pictures, at the addresses the build gave them
//   stylesInPage    a page's styles in its head, and their files after
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { readFileSync } from "node:fs";
import { marked } from "marked";
import postcss from "postcss";
import sharp from "sharp";
import { runnerImport } from "vite";

export const escapeXml = (s) =>
  String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

// A post's embed (src/front/embeds/) is a placeholder BlogPost fills once the
// page runs. Without JavaScript it stays empty, so it gets a line instead.
const EMBED = /<div\s+data-embed="[^"]*"[^>]*>\s*<\/div>/g;
export const hasEmbed = (html) => new RegExp(EMBED.source).test(html);

/**
 * A blog page's own markup, put ahead of #root where the browser draws it
 * before any script runs. It is the page as React draws it, so the page
 * looks the same when React's copy replaces it (src/front/lib.js,
 * useStaticCopyGone).
 *
 * `css` are the stylesheets the front site's chunks bring, linked in the head
 * here so the copy is styled from the first paint. Vite finds them already
 * there when the chunk loads, and adds none twice.
 *
 * `fonts` are the files of the faces the top of the page is set in. The
 * browser would ask for them only once it has laid the text out, and show
 * it in a system face until they came, then reflow it. Asked for at once,
 * they come with the stylesheets, and the first paint is in them.
 *
 * The copy lies over #root rather than above it in the flow, out of the
 * flow at the top of the page, where React's page will be. #root is there
 * from the start, empty, and does not move when the copy goes. Above it in
 * the flow, the copy would push #root a page's height down, and its going
 * would move #root to the top: no different to see, but a layout shift of
 * the whole viewport to the browser, which Chrome reports as one (CLS).
 *
 * An embed's placeholder stays as it is, holding its box for the reader whose
 * page is about to run; the line after it only shows without JavaScript, and
 * so does the rule that lets the empty box go.
 */
export function withStaticCopy(html, markup, { css = [], fonts = [] } = {}) {
  const embed = hasEmbed(markup);
  const copy = markup.replace(
    EMBED,
    (slot) => `${slot}<noscript><p><em>An interactive demo goes here. It needs JavaScript.</em></p></noscript>`,
  );
  const head =
    fonts.map((href) => `    <link rel="preload" as="font" type="font/woff2" crossorigin href="${escapeXml(href)}">\n`).join("") +
    css.map((href) => `    <link rel="stylesheet" crossorigin href="${escapeXml(href)}">\n`).join("") +
    (embed ? `    <noscript><style>.post-body [data-embed] { display: none; }</style></noscript>\n` : "");
  if (!/<\/head>/.test(html) || !/<body class="/.test(html) || !/<div id="root"><\/div>/.test(html)) {
    throw new Error("static-pages: index.html has no </head>, <body class> or empty #root to put a page in");
  }
  return html
    .replace(/<\/head>/, () => `${head}  </head>`)
    // Front.jsx sets this as it mounts: the playground's scanlines off.
    .replace(/<body class="/, '<body class="front ')
    .replace(
      /<div id="root"><\/div>/,
      () => `<div id="static-copy" style="position:absolute;top:0;left:0;right:0">${copy}</div>\n    <script>${RELOAD_PLACE}</script>\n    <div id="root"></div>`,
    );
}

// On a reload the reader was somewhere down the page, and src/front/Front.jsx
// puts them back there once it runs (its SAVED places, kept in the tab's
// sessionStorage by history entry). Until then the copy would show from the
// top and then jump. This puts the copy at that place as soon as it is laid
// out, all of it (teardown.css), from the same store, so Front finds the
// reader already there. (Its `land` says what the anchor is about. The copy is
// out of the flow, so it has one of its own.)
export const RELOAD_PLACE =
  `(function(){try{` +
  `if(performance.getEntriesByType("navigation")[0].type!=="reload")return;` +
  `var k=(history.state&&history.state.key)||"default",p=JSON.parse(sessionStorage.getItem("front:places"))||[];` +
  `for(var i=p.length-1;i>=0;i--)if(p[i][0]===k){var y=p[i][1],c=document.getElementById("static-copy");` +
  `if(y){c.dataset.whole="";c.style.overflowAnchor="none"}window.scrollTo(0,y);return}` +
  `}catch(e){}})();`;

const classesIn = (selector) => [...selector.matchAll(/\.((?:\\.|[\w-])+)/g)].map(([, name]) => name.replace(/\\(.)/g, "$1"));

// Whether something with none but the classes in `used` could match `selector`.
// One of those in :is() or :where() is enough, and what is in :not(), :has() or
// :nth-child() does not have to be there.
const NOBODY = "in-no-page";
function could(selector, used) {
  let left = selector;
  for (let was = ""; was !== left; ) {
    was = left;
    left = left.replace(/:([\w-]+)\(([^()]*)\)/g, (_, name, list) => (!/^(is|where)$/.test(name) || list.split(",").some((one) => could(one, used)) ? "" : `.${NOBODY}`));
  }
  return classesIn(left).every((name) => used.has(name));
}

/** The rules of `css` that something in `html` could match, by its classes,
 *  in their order, with the faces and the animations those name. What only
 *  an event, a width or a state brings out is kept too. */
export function usedCss(css, html) {
  const used = new Set([...html.matchAll(/\sclass="([^"]*)"/g)].flatMap(([, names]) => names.split(/\s+/)));
  const root = postcss.parse(css);
  root.walkRules((rule) => {
    if (/keyframes$/.test(rule.parent.name ?? "")) return;
    const kept = rule.selectors.filter((s) => could(s, used));
    if (kept.length) rule.selectors = kept;
    else rule.remove();
  });
  const named = new Set();
  root.walkDecls(/^animation(-name)?$/, ({ value }) => value.split(/[\s,]+/).forEach((name) => named.add(name)));
  root.walkAtRules(/keyframes$/, (rule) => {
    if (!named.has(rule.params)) rule.remove();
  });
  root.walkAtRules((rule) => {
    if (rule.nodes?.length === 0) rule.remove();
  });
  return root.toString();
}

/** `markup` with each picture in it at its built address, by the build's
 *  `manifest`. It is drawn from the source, where they have others. One small
 *  enough that the build put it in the script has no file, so `write(name,
 *  bytes)` makes it one and says where: in the page they would all come
 *  before the page did, and hardly any is in its first sight. */
export function builtAssets(markup, manifest, write) {
  return markup.replace(/\/(src\/assets\/[^"'\s,)?]+)/g, (_, address) => {
    const path = decodeURIComponent(address);
    if (manifest[path]) return `/${manifest[path].file}`;
    const name = path.split("/").pop();
    if (!/\.(avif|jpg|png|svg|webp)$/.test(name)) throw new Error(`static-pages: ${path} is on a page and not in the build`);
    return write(name, readFileSync(join(fileURLToPath(new URL("..", import.meta.url)), path)));
  });
}

/** `html` with `css`, all the styles its first sight needs, in its head, so it
 *  is drawn as soon as it is in itself, and its stylesheets out of it. Those
 *  are asked for with the site's script, and take over together once they are
 *  all in (static-pages.mjs, homeHints): they say the same, and more, in the
 *  same order. */
export function stylesInPage(html, css) {
  const without = html.replace(/ *<link rel="stylesheet"[^>]*>\n?/g, "");
  if (without === html) throw new Error("static-pages: index.html links no stylesheet");
  return without.replace(/<\/head>/, () => `  <style id="first-css">${css.replace(/<\/style/gi, "<\\/style")}</style>\n  </head>`);
}

/**
 * The woff2 file of each [family, weight] in a stylesheet's @font-face rules,
 * or an error naming the one it does not have.
 */
export function fontFiles(css, faces) {
  const rules = css.match(/@font-face\s*{[^}]*}/g) ?? [];
  return faces.map(([family, weight]) => {
    const rule = rules.find(
      (r) => new RegExp(`font-family:\\s*["']?${family}["']?\\s*;`).test(r) && new RegExp(`font-weight:\\s*${weight}\\s*[;}]`).test(r),
    );
    const url = rule?.match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1];
    if (!url) throw new Error(`static-pages: no ${family} ${weight} woff2 in the stylesheet`);
    return url;
  });
}

/** pages: [{url, lastmod?}], each url absolute and the page's canonical. */
export function sitemap(pages) {
  const urls = pages.map(
    ({ url, lastmod }) =>
      `  <url>\n    <loc>${escapeXml(url)}</loc>\n${lastmod ? `    <lastmod>${lastmod}</lastmod>\n` : ""}  </url>\n`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("")}</urlset>\n`;
}

export function robots(site) {
  return `User-agent: *\nDisallow: /privateblog\n\nSitemap: ${site}/sitemap.xml\n`;
}

// The attributes whose value is an address, in what marked writes and in any
// HTML a post carries as it is. srcset is a list of them.
const URL_ATTRS = new Set(["href", "src", "srcset", "poster", "cite", "action", "formaction"]);
// A start tag: its name, then attributes, a quoted value holding any > it has.
const TAG = /<[a-zA-Z][^\s/>]*(?:"[^"]*"|'[^']*'|[^"'>])*>/g;
// One attribute in a tag: its name, and a value double, single or not quoted.
const ATTR = /(\s)([^\s"'>/=]+)(\s*=\s*)(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/g;
// An address with a scheme of its own (https:, mailto:) is left as it is.
const HAS_SCHEME = /^[a-zA-Z][a-zA-Z\d+.-]*:/;
// Attribute values as marked writes them, and the few entities raw HTML uses.
const ENTITY = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };
const unescapeAttr = (v) =>
  v.replace(/&(?:#(\d+)|#x([\da-f]+)|(amp|quot|apos|lt|gt));/gi, (m, dec, hex, name) =>
    dec ? String.fromCodePoint(+dec) : hex ? String.fromCodePoint(parseInt(hex, 16)) : ENTITY[name.toLowerCase()],
  );
const escapeAttr = (v) => v.replace(/&/g, "&amp;").replace(/"/g, "&quot;");

function absolute(value, base) {
  const v = value.trim();
  if (HAS_SCHEME.test(v)) return value;
  try {
    return new URL(v, base).href;
  } catch {
    return value;
  }
}

/**
 * `html` with every address in its tags' attributes made absolute against
 * `base`, the page it was written for: /x, ./x, x, #x and //host/x alike,
 * as a browser on that page would read them. One with a scheme of its own
 * (https:, mailto:) stays as it is. Text, code included, is not touched:
 * marked writes a < in it as &lt;, so no tag is found there.
 */
export function absoluteUrls(html, base) {
  return html.replace(TAG, (tag) =>
    tag.replace(ATTR, (attr, space, name, eq, dq, sq, bare) => {
      const key = name.toLowerCase();
      if (!URL_ATTRS.has(key)) return attr;
      const value = unescapeAttr(dq ?? sq ?? bare);
      const out =
        key !== "srcset"
          ? absolute(value, base)
          : /^\s*data:/i.test(value)
            ? // A data: address holds commas of its own; there is nothing to resolve in it.
              value
            : // Candidates are "address [descriptor]", split by commas.
              value.replace(/(^|,)(\s*)([^\s,]+)/g, (m, comma, ws, url) => comma + ws + absolute(url, base));
      return `${space}${name}${eq}"${escapeAttr(out)}"`;
    }),
  );
}

// A post has a date and no time. Noon UTC, so no reader's timezone shows the
// day before, as src/front/posts.js does for the page.
const timestamp = (date) => `${date}T12:00:00Z`;

/**
 * An Atom 1.0 feed of every post, newest first, each in full.
 *
 *   site   "https://aliyounes.dev"
 *   posts  [{slug, title, date, summary, body}], body the Markdown
 *
 * An entry's id is the post's own address, which is its canonical too, so
 * it stays the same for as long as the post does. Its text is the one the
 * page renders (marked, with its defaults, as in BlogPost.jsx), with
 * addresses made absolute against the post's own (absoluteUrls), because a
 * reader shows it away from the site, and an embed turned into a link to the
 * post, where it runs.
 */
export function atomFeed({ site, name, title, subtitle, posts }) {
  const sorted = [...posts].sort((a, b) => b.date.localeCompare(a.date));
  const entries = sorted.map((post) => {
    const url = `${site}/blog/${post.slug}/`;
    const rendered = marked
      .parse(post.body)
      .replace(EMBED, () => `<p><em><a href="${url}">An interactive demo is here in the post.</a></em></p>`);
    const html = absoluteUrls(rendered, url);
    return `  <entry>
    <title>${escapeXml(post.title)}</title>
    <link rel="alternate" type="text/html" href="${escapeXml(url)}"/>
    <id>${escapeXml(url)}</id>
    <published>${timestamp(post.date)}</published>
    <updated>${timestamp(post.date)}</updated>
    <summary>${escapeXml(post.summary)}</summary>
    <content type="html">${escapeXml(html)}</content>
  </entry>
`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <title>${escapeXml(title)}</title>
  <subtitle>${escapeXml(subtitle)}</subtitle>
  <link rel="self" type="application/atom+xml" href="${site}/feed.xml"/>
  <link rel="alternate" type="text/html" href="${site}/blog/"/>
  <id>${site}/blog/</id>
  <updated>${sorted.length ? timestamp(sorted[0].date) : "1970-01-01T00:00:00Z"}</updated>
  <author>
    <name>${escapeXml(name)}</name>
    <uri>${site}/</uri>
  </author>
${entries.join("")}</feed>
`;
}

/**
 * scripts/prerender-blog.jsx, through Vite, because the components are JSX
 * and posts.js globs src/blog/, with the two differences a page drawn here
 * needs from one in the dev server:
 *
 *  - It runs as the built site does: import.meta.env.DEV is false, so
 *    posts.js's findPost finds a post `unlisted: true` keeps off the blog no
 *    more than the site does. Vite's runner says DEV in any mode.
 *  - A stylesheet a component imports (MagazinePost.jsx's faces and
 *    magazine.css) is nothing. The runner cannot load one, and the page
 *    links the build's own (static-pages.mjs, cssOf).
 *  - The homepage's question box is never drawn (VITE_SITE_API unset). It
 *    is a lazy part, which a render to a string cannot draw, and it is a
 *    control, which is not in a page's text.
 *
 * `file` is prerender-blog.jsx's path, by default the one beside this file;
 * a test points it at a copy.
 */
export async function loadPrerender(file = fileURLToPath(new URL("./prerender-blog.jsx", import.meta.url))) {
  const NO_CSS = "\0prerender-no-css";
  const { module } = await runnerImport(file, {
    configFile: false,
    logLevel: "silent",
    define: { "import.meta.env.DEV": "false", "import.meta.env.PROD": "true", "import.meta.env.VITE_SITE_API": "undefined" },
    plugins: [
      {
        name: "prerender-no-css",
        enforce: "pre",
        resolveId: (source) => (/\.css$/.test(source) ? NO_CSS : undefined),
        load: (id) => (id === NO_CSS ? "export default {};" : undefined),
      },
    ],
  });
  return module;
}

// The lead of a post that names one (MagazinePost.jsx): a picture, or a video
// by the same test MagazinePost uses, shown first as its poster.
const VIDEO_LEAD = /\.(mp4|webm)$/i;

/** `value` as a quoted CSS string that is also safe inside <style> in HTML:
 *  anything but plain address characters is written as a CSS escape, so no
 *  quote, backslash, angle bracket or line break is left as itself. */
const cssString = (value) =>
  `"${String(value).replace(/[^A-Za-z0-9/._~:?#&=%+,;@!$()*-]/g, (c) => `\\${c.codePointAt(0).toString(16)} `)}"`;

/**
 * A <style> for a page's <head> that gives the lead its own shape before any
 * of it has loaded, so the text under it is laid out where it will stay. The
 * size is the poster's for a video and the picture's own otherwise, read from
 * the built file in `dist`. In the head rather than on the copy's element, so
 * it holds for React's element too, which takes the copy's place.
 *
 * The rule names its own lead by its address (the element's `src`, which
 * MagazinePost writes as the post gives it). The head outlives the page: a
 * reader who follows a link to another post keeps this rule, and it must not
 * give that post's lead this one's shape.
 *
 * A lead that cannot be read as a picture stops the build, naming the post:
 * a guessed shape is worse than none. `site` is the site's own origin; an
 * address written out in full under it is read from `dist` like any other.
 */
export async function leadRatio(dist, post, site) {
  const video = VIDEO_LEAD.test(post.lead);
  const given = video ? post.leadPoster : post.lead;
  const what = video ? "the poster of its lead (leadPoster)" : "its lead";
  const src = typeof given === "string" && site && given.startsWith(`${site}/`) ? given.slice(site.length) : given;
  let width, height;
  try {
    if (typeof src !== "string" || !src.startsWith("/") || src.startsWith("//")) throw new Error("not an address on this site");
    const meta = await sharp(join(dist, decodeURIComponent(src.split(/[?#]/)[0]))).metadata();
    // A photo turned by its EXIF orientation is drawn on its side.
    [width, height] = meta.orientation >= 5 ? [meta.height, meta.width] : [meta.width, meta.height];
    if (!(width > 0 && height > 0)) throw new Error("no size in it");
  } catch (error) {
    throw new Error(`static-pages: ${post.slug}.md: ${what}, ${given}, cannot be read as a picture (${error.message})`);
  }
  return `    <style>.mag .mag-lead-media[src=${cssString(post.lead)}]{aspect-ratio:${width} / ${height};height:auto}</style>\n`;
}

// MagazinePost.jsx keeps a reader's light/dark choice under this key.
export const THEME_KEY = "mag:theme-choice";
const SWITCH = /<button\b[^>]*\bclass="mag-theme"[^>]*>[\s\S]*?<\/button>/;
const DARK_PAGE = /(<div class="mag" data-theme=")dark(")/;

/**
 * A <script> for a magazine page's <head>: for a reader whose stored choice
 * is light, the copy is drawn light from its first paint, as MagazinePost
 * will draw it, and not dark until React takes over. No stored choice, or
 * storage that throws, is dark, as in MagazinePost, and nothing is changed.
 *
 * `dark` and `light` are the page drawn for each choice. They must differ in
 * the theme on .mag and the switch alone, which is all this changes; anything
 * else stops the build. The switch is the light page's own markup.
 *
 * Why it cannot paint dark first: it watches the document from the head, so
 * its callback runs after each piece the parser adds, at the microtask
 * checkpoint that ends that parsing task, and the browser only paints after
 * that checkpoint. However the HTML arrives, .mag is light, and the switch is
 * the light one, before any frame that holds them.
 *
 * While the page is still arriving, the part not yet in shows Front's dark
 * ground (the copy's outer <div>), which the finished page keeps only under
 * the note and the footer. Until the copy's <main> is whole, that ground is
 * the light paper, read from magazine.css (a script in the head runs once the
 * stylesheets before it are in), so a slow page is light from the top down.
 * Then the rule goes and the page is exactly React's. On a page that arrives
 * at once, both happen before the first paint.
 */
export function themeScript(dark, light) {
  const lightSwitch = light.match(SWITCH)?.[0];
  if (!lightSwitch || !SWITCH.test(dark) || !DARK_PAGE.test(dark)) {
    throw new Error("static-pages: a magazine page has no .mag in dark or no theme switch");
  }
  if (dark.replace(SWITCH, () => lightSwitch).replace(DARK_PAGE, "$1light$2") !== light) {
    throw new Error("static-pages: a magazine page drawn light differs from dark in more than its theme and its switch");
  }
  const json = (v) => JSON.stringify(v).replace(/</g, "\\u003c");
  return (
    `    <script>(function(){` +
    `try{if(localStorage.getItem(${json(THEME_KEY)})!=="light")return}catch(e){return}` +
    `var B=${json(lightSwitch)},done=null,d=document,` +
    `p=d.createElement("div");p.className="mag";p.setAttribute("data-theme","light");p.hidden=true;` +
    `d.documentElement.appendChild(p);var paper=getComputedStyle(p).getPropertyValue("--paper").trim();p.remove();` +
    `var cover=d.createElement("style");if(paper){cover.textContent="#static-copy>div{background-color:"+paper+"}";d.head.appendChild(cover)}` +
    `function apply(){var m=d.querySelector("#static-copy .mag");if(!m)return false;` +
    `if(m.getAttribute("data-theme")!=="light")m.setAttribute("data-theme","light");` +
    `var s=m.querySelector(".mag-theme");` +
    `if(s&&s!==done){var t=d.createElement("template");t.innerHTML=B;done=t.content.firstChild;s.replaceWith(done)}` +
    `var main=m.querySelector(".mag-paper");if(!main||!main.nextElementSibling)return false;cover.remove();return true}` +
    `var o=new MutationObserver(function(){if(apply())o.disconnect()});` +
    `o.observe(d.documentElement,{childList:true,subtree:true});` +
    `d.addEventListener("DOMContentLoaded",function(){apply();cover.remove();o.disconnect()})` +
    `})();</script>\n`
  );
}

/**
 * A magazine copy's lead video, set to fetch nothing: the copy shows its
 * poster, and React's own element, which takes its place, fetches the video
 * and plays it, once. The copy's has no autoplay and no controls, as
 * MagazinePost draws it, so a reader has nothing to start in it.
 */
export function stillLead(markup) {
  return markup.replace(/(<figure class="mag-lead-art"><video\b)([^>]*)>/, (tag, open, attrs) => `${open}${attrs.replace(/\s+preload="[^"]*"/, "")} preload="none">`);
}
