// scripts/site-data.mjs: the four files scripts/static-pages.mjs writes for
// AI assistants and for the homepage's question box (src/front/Ask.jsx), as
// plain functions of the pages it already has, so test/site-data.test.mjs
// can check them without a build.
//
//   pageText     a page's readable text, from its markup
//   siteJson     /site.json, every page the sitemap lists, with its text
//   llmsTxt      /llms.txt, the llmstxt.org index of those pages
//   llmsFullTxt  /llms-full.txt, every page's text one after another
//   resumeJson   /resume.json, the homepage's facts in the JSON Resume schema
//
// The stats service (stats.aliyounes.dev) answers questions from site.json,
// and refuses one over MAX_SITE_JSON, so the build stops first.
import { Window } from "happy-dom";

export const MAX_SITE_JSON = 600 * 1024;

// What a page's text leaves out: the ways around the site, controls, media,
// anything a visitor never sees (below), anything drawn twice for a phone
// (`sm:hidden`, beside the wider screen's own), and anything marked
// data-nosnippet, the standard mark for text not to be quoted (a clock's
// time, a "Read" on a card). An <aside> is about something else (the note
// under a post, a magazine post's "More from"), except a work page's rail,
// "Details", whose links and stack are the page's own facts.
const SKIP = new Set([
  "NAV", "BUTTON", "FORM", "INPUT", "SELECT", "TEXTAREA", "SCRIPT", "STYLE", "TEMPLATE", "NOSCRIPT",
  "IMG", "PICTURE", "VIDEO", "AUDIO", "SVG", "CANVAS", "IFRAME",
]);
// Hidden at every width: the `hidden` attribute, an inline display:none or
// visibility:hidden, or Tailwind's `hidden` or `invisible` with no class on
// the same element that shows it again from a breakpoint up or below one
// (`md:block`, `max-md:block`, `lg:visible`).
const UNSHOWN = /(?:^|;)\s*(?:display\s*:\s*none|visibility\s*:\s*hidden)\s*(?:!\s*important\s*)?(?:;|$)/i;
const DISPLAYS_AGAIN = /^(?:max-)?(?:sm|md|lg|xl|2xl):(?:block|inline|inline-block|flex|inline-flex|grid|inline-grid|contents|table|table-row|table-cell|list-item)$/;
const VISIBLE_AGAIN = /^(?:max-)?(?:sm|md|lg|xl|2xl):visible$/;
function hidden(el) {
  if (el.hasAttribute("hidden") || UNSHOWN.test(el.getAttribute("style") ?? "")) return true;
  const cls = [...el.classList];
  return (cls.includes("hidden") && !cls.some((c) => DISPLAYS_AGAIN.test(c))) || (cls.includes("invisible") && !cls.some((c) => VISIBLE_AGAIN.test(c)));
}
// An <svg>'s tagName is in lower case.
const skipped = (el) =>
  // A heading that selects a product still names it in the text version.
  (SKIP.has(el.tagName.toUpperCase()) && !(el.tagName === "BUTTON" && HEADING.test(el.parentElement?.tagName))) ||
  (el.tagName.toUpperCase() === "ASIDE" && el.getAttribute("aria-label") !== "Details") ||
  hidden(el) ||
  el.hasAttribute("data-nosnippet") ||
  el.getAttribute("aria-hidden") === "true" ||
  el.classList.contains("sm:hidden");
const HEADING = /^H[1-6]$/;
const BLOCK = new Set([
  "ADDRESS", "ARTICLE", "ASIDE", "BLOCKQUOTE", "DIV", "DL", "FIGCAPTION", "FIGURE", "HEADER", "FOOTER", "HR", "LI", "MAIN",
  "OL", "P", "PRE", "SECTION", "TABLE", "TR", "UL",
]);
// A span or a link the page lays out as a block of its own (Tailwind's
// display classes, with or without a breakpoint), and one set apart from
// the words before it by a margin ("ADC" then "Incoming").
const DISPLAYED = /(?:^|\s)(?:[a-z]+:)?(?:block|flex|grid)(?=\s|$)/;
const SPACED = /(?:^|\s)(?:m[lx]-|inline-(?:flex|block)(?=\s|$))/;

/**
 * The readable text of the first element `root` finds in `markup`: one line
 * a paragraph, a heading on a line of its own (after a blank one, outside a
 * list), a list item starting "- " (the lines of a long one under it), a
 * term and its value ("Downloads: 5,000") on one line, a link's words
 * without its address, and code as it is written. Spaces are collapsed.
 */
// The text of code as it is written, but for the parts of it left out.
const shown = (node) =>
  [...node.childNodes].map((c) => (c.nodeType === 3 ? c.textContent : c.nodeType === 1 && !skipped(c) ? shown(c) : "")).join("");

export function pageText(markup, root = "main") {
  const { document } = new Window();
  document.body.innerHTML = markup;
  const top = document.querySelector(root);
  if (!top) throw new Error(`site-data: no ${root} in the page's markup`);
  const lines = [];
  let line = "";
  let item = ""; // "- " until a list item's first line is out
  let depth = 0; // list items open
  const flush = () => {
    const done = line.replace(/\s+/g, " ").trim();
    line = "";
    if (!done) return;
    lines.push(item + done);
    item = "";
  };
  const children = (node) => {
    for (const child of node.childNodes) walk(child);
  };
  const walk = (node) => {
    if (node.nodeType === 3) {
      line += node.textContent;
      return;
    }
    if (node.nodeType !== 1 || skipped(node)) return;
    const tag = node.tagName;
    const cls = node.getAttribute("class") ?? "";
    if (tag === "BR") return flush();
    if (tag === "PRE") {
      flush();
      for (const l of shown(node).replace(/\s+$/, "").split("\n")) lines.push(l.replace(/\s+$/, ""));
      return;
    }
    if (HEADING.test(tag)) {
      flush();
      if (!depth) lines.push("");
      children(node);
      return flush();
    }
    // A term, then its value on the same line.
    if (tag === "DT") {
      flush();
      children(node);
      line = `${line.trim()}: `;
      return;
    }
    if (tag === "DD") {
      children(node);
      return flush();
    }
    if (tag === "LI") {
      flush();
      item = "- ";
      depth++;
      children(node);
      flush();
      depth--;
      item = "";
      return;
    }
    const block = BLOCK.has(tag) || DISPLAYED.test(cls);
    if (block) flush();
    else if (SPACED.test(cls)) line += " ";
    children(node);
    if (block) flush();
  };
  walk(top);
  flush();
  // No blank line first or last, and none twice.
  return lines
    .filter((l, i) => l !== "" || (i > 0 && lines[i - 1] !== ""))
    .join("\n")
    .trim();
}

/**
 * /site.json, as the contract with the stats service has it: the site, then
 * every page in sitemap order. `pages` are [{url, kind, slug?, title,
 * date?, summary, text}], `url` the path ("/", "/work/x/"). Over
 * MAX_SITE_JSON, the build stops.
 */
export function siteJson({ built, site, pages }) {
  const json = JSON.stringify({
    version: 1,
    built,
    site,
    pages: pages.map(({ url, kind, slug, title, date, summary, text }) => ({ url, kind, slug, title, date, summary, text })),
  });
  const size = Buffer.byteLength(json);
  if (size > MAX_SITE_JSON) {
    throw new Error(`static-pages: site.json is ${Math.ceil(size / 1024)} KB, over the ${MAX_SITE_JSON / 1024} KB the stats service reads`);
  }
  return json;
}

const oneLine = (s) => String(s).replace(/\s+/g, " ").trim();
const link = (site, page) => `- [${page.title}](${site.url}${page.url}): ${oneLine(page.summary)}`;
const about = (site) => `> ${site.role}. ${site.about}`;

/**
 * /llms.txt (llmstxt.org): the name, a line on who and what this is, the
 * project pages, the writing, then the rest: the homepage, the other pages,
 * and the three files with everything in them.
 */
export function llmsTxt({ site, pages }) {
  const projects = pages.filter((p) => p.kind === "project");
  const writing = pages.filter((p) => p.kind === "post" || p.url === "/blog/");
  const more = pages.filter((p) => !projects.includes(p) && !writing.includes(p));
  return `# ${site.name}

${about(site)}

## Projects

${projects.map((p) => link(site, p)).join("\n")}

## Writing

${writing.map((p) => link(site, p)).join("\n")}

## More

${more.map((p) => link(site, p)).join("\n")}
- [Every page in full](${site.url}/llms-full.txt): The title, address and text of each page above, in one file.
- [site.json](${site.url}/site.json): The same pages as JSON, with each one's kind, summary and text.
- [Résumé](${site.url}/resume.json): Work, education and projects in the JSON Resume schema.
`;
}

/** /llms-full.txt: every page's title, address and text, in sitemap order. */
export function llmsFullTxt({ site, pages }) {
  const each = pages.map((p) => `# ${p.title}\n\nURL: ${site.url}${p.url}\n\n${p.text}\n`);
  return `# ${site.name}\n\n${about(site)}\n\n---\n\n${each.join("\n---\n\n")}`;
}

/**
 * /resume.json in the JSON Resume schema (jsonresume.org), from what the
 * homepage and the project pages already say and nothing else. Every date
 * on the site is words ("Jun to Sep 2026", "Starts Jul 2027"), so none is
 * turned into a startDate or an endDate: the words go in `period`, beside
 * where those would be.
 *
 *   timeline  src/data/home.js's, newest first; the school's entry is the education
 *   school    the name of that entry's org
 *   profiles  [{network, url}], the profiles the homepage links
 *   projects  [{name, description, url}], url the page's on the site
 *   pageUrl   slug -> the address of that work page
 *   email     only an address the homepage shows
 */
export function resumeJson({ name, label, url, email, profiles, timeline, school, projects, pageUrl }) {
  const page = (slug) => (slug ? { url: pageUrl(slug) } : {});
  const work = timeline
    .filter((item) => item.org !== school)
    .flatMap((item) =>
      (item.roles ?? [{ title: item.role, when: item.when }]).map((role) => ({
        name: item.org,
        position: role.title,
        ...page(role.slug ?? item.slug),
        period: role.when,
        ...((role.note ?? item.note) ? { summary: role.note ?? item.note } : {}),
      })),
    );
  const education = timeline
    .filter((item) => item.org === school)
    .map((item) => {
      // "B.S. Computer Science and Political Science": the degree, then the field.
      const [, studyType, area] = item.role.match(/^(\S+\.)\s+(.+)$/) ?? [null, undefined, item.role];
      return { institution: item.org, ...page(item.slug), area, ...(studyType ? { studyType } : {}), period: item.when };
    });
  return `${JSON.stringify(
    {
      $schema: "https://raw.githubusercontent.com/jsonresume/resume-schema/v1.0.0/schema.json",
      basics: {
        name,
        label,
        url,
        ...(email ? { email } : {}),
        profiles: profiles.map((p) => ({ network: p.network, username: p.url.replace(/\/+$/, "").split("/").pop(), url: p.url })),
      },
      work,
      education,
      projects,
    },
    null,
    2,
  )}\n`;
}
