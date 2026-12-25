// test/site-data.test.mjs: the files scripts/static-pages.mjs writes for AI
// assistants and the question box (scripts/site-data.mjs): a page's text,
// /site.json, /llms.txt, /llms-full.txt and /resume.json, from made-up pages,
// and the homepage's and a work page's text as the build draws them.
// test/static-pages.test.mjs runs the four through the build, unlisted
// posts and all. Nothing leaves the process.
import { test } from "node:test";
import assert from "node:assert/strict";
import { MAX_SITE_JSON, llmsFullTxt, llmsTxt, pageText, resumeJson, siteJson } from "../scripts/site-data.mjs";
import { loadPrerender } from "../scripts/site-files.mjs";
import { fileURLToPath } from "node:url";
import { runnerImport } from "vite";

const SITE = {
  name: "Ali Younes",
  role: "Software Engineer, applied AI and systems",
  url: "https://example.test",
  links: { github: "https://github.com/x", x: "https://x.com/x", linkedin: "https://www.linkedin.com/in/x/", resume: "https://example.test/resume.pdf" },
};
const PAGES = [
  { url: "/", kind: "home", title: "Ali Younes · Software Engineer", summary: "The home page.", text: "Ali Younes\nExperience" },
  { url: "/blog/", kind: "page", title: "Writing", summary: "Long write-ups.", text: "Writing" },
  { url: "/blog/tides/", kind: "post", slug: "tides", title: "Tides", date: "2026-05-09", summary: "A ledger\n of ships.", text: "Tides\nEvery ship." },
  { url: "/work/lamp/", kind: "project", slug: "lamp", title: "Lamp", summary: "A lamp.", text: "Lamp" },
  { url: "/work/keeper/", kind: "page", title: "Keeper, Lighthouse Co", summary: "Kept the lamp.", text: "Keeper" },
];

test("a page's text: headings on their own lines, items as '- ' lines, links' words, no way around the site", () => {
  const markup = `
    <header><a href="/">Ali Younes</a><nav><a href="/blog">Writing</a></nav></header>
    <main>
      <div data-nosnippet=""><a href="/">Home</a></div>
      <h1>The   Lamp</h1>
      <p>It turns <a href="https://example.test/x">once a minute</a>,<br>then rests.</p>
      <span class="sr-only" data-nosnippet="">It is 15:07.</span>
      <section><h2>What it does</h2>
        <ul><li>Lights the quay</li><li><span class="block">Counts ships</span><span class="mt-1 block">every night</span></li></ul>
      </section>
      <p>Software Engineer<span class="ml-2 text-volt">Incoming</span></p>
      <div class="flex"><a class="inline-flex" href="/a">Visit lamp.test</a><a class="inline-flex" href="/b">Source on GitHub</a></div>
      <dl><div><dt>Downloads</dt><dd>4,908</dd></div><div><dt>Forks</dt><dd>15</dd></div></dl>
      <span class="sm:hidden">5 stars</span><span class="hidden sm:inline-flex">5 stars</span>
      <button type="button">Show all 12</button>
      <div hidden>The alt text</div><span aria-hidden="true">→</span>
      <img alt="A photo"><svg><text>icon</text></svg>
      <aside><h2>Links</h2></aside>
      <figure><figcaption>The lamp at dusk</figcaption></figure>
      <pre><code>power on
  -> boot</code></pre>
      <nav aria-label="More work"><a href="/next">Next</a></nav>
    </main>
    <footer>Ali Younes · 2026</footer>`;
  assert.equal(
    pageText(markup),
    [
      "The Lamp",
      "It turns once a minute,",
      "then rests.",
      "",
      "What it does",
      "- Lights the quay",
      "- Counts ships",
      "every night",
      "Software Engineer Incoming",
      "Visit lamp.test Source on GitHub",
      "Downloads: 4,908",
      "Forks: 15",
      "5 stars",
      "The lamp at dusk",
      "power on",
      "  -> boot",
    ].join("\n"),
  );
  assert.throws(() => pageText("<div></div>"), /no main/);
  assert.equal(pageText("<article><h1>T</h1><p>x</p></article>", "article"), "T\nx");
});

test("a page's text leaves out what a visitor never sees at any width, in code too", () => {
  const markup = `
    <main>
      <p>Seen.</p>
      <p hidden>The hidden attribute.</p>
      <p style="display:none">Inline display none.</p>
      <p style="display: none ! important">Inline display none, with a spaced important.</p>
      <p style="color: red; DISPLAY : None ;">Inline display none, spaced.</p>
      <p style="visibility:hidden">Inline visibility hidden.</p>
      <p class="hidden">Tailwind hidden.</p>
      <p class="mt-2 invisible">Tailwind invisible.</p>
      <div class="hidden"><p class="block">Inside a hidden one.</p></div>
      <p class="hidden md:visible">Hidden, made visible but never displayed.</p>
      <p class="invisible md:block">Invisible, displayed but never visible.</p>
      <p class="hidden max-md:block">Shown below md.</p>
      <p class="hidden md:block">Shown from md.</p>
      <p>Then <span class="hidden sm:inline">from sm</span><span class="hidden 2xl:inline-grid"> and 2xl</span>.</p>
      <p class="invisible lg:visible">Visible from lg.</p>
      <p class="hidden-ish">A class that only starts with hidden.</p>
      <p style="display: block">Inline display block.</p>
      <pre><code>Visible code.<span hidden>Hidden attribute in code.</span><span class="hidden">Hidden class in code.</span><span style="display:none">Hidden style in code.</span>
  more code</code></pre>
    </main>`;
  assert.equal(
    pageText(markup),
    [
      "Seen.",
      "Shown below md.",
      "Shown from md.",
      "Then from sm and 2xl.",
      "Visible from lg.",
      "A class that only starts with hidden.",
      "Inline display block.",
      "Visible code.",
      "  more code",
    ].join("\n"),
  );
  const shows = ["block", "inline", "inline-block", "flex", "inline-flex", "grid", "inline-grid", "contents", "table", "table-row", "table-cell", "list-item"];
  for (const at of ["sm", "md", "lg", "xl", "2xl", "max-sm", "max-md", "max-lg", "max-xl", "max-2xl"]) {
    for (const d of shows) assert.equal(pageText(`<main><p class="hidden ${at}:${d}">x</p></main>`), "x", `hidden ${at}:${d}`);
    assert.equal(pageText(`<main><p class="invisible ${at}:visible">x</p></main>`), "x", `invisible ${at}:visible`);
  }
});

test("a page's text keeps a work page's rail, and no other aside", () => {
  const markup = `
    <main>
      <p>The page.</p>
      <aside aria-label="Details">
        <div><h2>Links</h2><ul><li><a href="https://lamp.test">lamp.test <svg></svg></a></li><li><a href="https://github.com/x/lamp"><svg></svg> x/lamp</a></li></ul></div>
        <div><h2>Stack</h2><div><ul><li>Rust</li><li>tokio</li></ul></div></div>
      </aside>
      <aside><p>Thanks for reading.</p></aside>
      <aside aria-labelledby="more"><h2 id="more">More from Ali</h2></aside>
    </main>`;
  assert.equal(pageText(markup), ["The page.", "", "Links", "- lamp.test", "- x/lamp", "", "Stack", "- Rust", "- tokio"].join("\n"));
});

test("site.json: the contract's shape, the pages in the order given, and a size it stops at", () => {
  const json = siteJson({ built: "2026-12-05T12:00:00.000Z", site: SITE, pages: PAGES });
  const data = JSON.parse(json);
  assert.deepEqual(Object.keys(data), ["version", "built", "site", "pages"]);
  assert.equal(data.version, 1);
  assert.deepEqual(data.site, SITE);
  assert.deepEqual(data.pages.map((p) => p.url), PAGES.map((p) => p.url));
  assert.deepEqual(Object.keys(data.pages[2]), ["url", "kind", "slug", "title", "date", "summary", "text"]);
  // A field a page does not have is not written at all.
  assert.deepEqual(Object.keys(data.pages[0]), ["url", "kind", "title", "summary", "text"]);
  assert.deepEqual(Object.keys(data.pages[4]), ["url", "kind", "title", "summary", "text"]);

  const big = [{ ...PAGES[0], text: "x".repeat(MAX_SITE_JSON) }];
  assert.throws(() => siteJson({ built: "", site: SITE, pages: big }), /site\.json is \d+ KB, over the 600 KB/);
  const fits = [{ ...PAGES[0], text: "" }];
  const room = MAX_SITE_JSON - Buffer.byteLength(siteJson({ built: "", site: SITE, pages: fits }));
  assert.equal(Buffer.byteLength(siteJson({ built: "", site: SITE, pages: [{ ...PAGES[0], text: "x".repeat(room) }] })), MAX_SITE_JSON, "600 KB exactly is fine");
  assert.throws(() => siteJson({ built: "", site: SITE, pages: [{ ...PAGES[0], text: "x".repeat(room + 1) }] }));
});

test("llms.txt: the name, the blockquote, then Projects, Writing and More, one link a page", () => {
  const txt = llmsTxt({ site: { ...SITE, about: "His own site." }, pages: PAGES });
  assert.equal(
    txt,
    `# Ali Younes

> Software Engineer, applied AI and systems. His own site.

## Projects

- [Lamp](https://example.test/work/lamp/): A lamp.

## Writing

- [Writing](https://example.test/blog/): Long write-ups.
- [Tides](https://example.test/blog/tides/): A ledger of ships.

## More

- [Ali Younes · Software Engineer](https://example.test/): The home page.
- [Keeper, Lighthouse Co](https://example.test/work/keeper/): Kept the lamp.
- [Every page in full](https://example.test/llms-full.txt): The title, address and text of each page above, in one file.
- [site.json](https://example.test/site.json): The same pages as JSON, with each one's kind, summary and text.
- [Résumé](https://example.test/resume.json): Work, education and projects in the JSON Resume schema.
`,
  );
});

test("llms-full.txt: every page's title, address and text, in order", () => {
  const txt = llmsFullTxt({ site: { ...SITE, about: "His own site." }, pages: PAGES });
  assert.ok(txt.startsWith("# Ali Younes\n\n> Software Engineer, applied AI and systems. His own site.\n\n---\n\n# Ali Younes · Software Engineer\n\nURL: https://example.test/\n\nAli Younes\nExperience\n"));
  let at = 0;
  for (const p of PAGES) {
    const block = `# ${p.title}\n\nURL: https://example.test${p.url}\n\n${p.text}\n`;
    const i = txt.indexOf(block);
    assert.ok(i >= at, `${p.url} in order`);
    at = i;
  }
});

const TIMELINE = [
  { org: "Amazon", when: "Summer 2026, and from Jul 2027", roles: [{ title: "SDE, ADC", when: "Starts Jul 2027", incoming: true }, { title: "SDE Intern", slug: "aws", when: "Jun to Sep 2026", note: "Registry sharing." }] },
  { org: "Lighthouse Co", slug: "keeper", when: "Sep 2026 to now", role: "Keeper", note: "Kept the lamp." },
  { org: "Philips", slug: "philips", when: "Jan 2026 to now", note: "Zero-touch imaging.", roles: [{ title: "Co-op, part-time", when: "Aug 2026 to now" }] },
  { org: "Northeastern University", slug: "neu", when: "2023 to May 2027", role: "B.S. Computer Science and Political Science" },
];
const resume = (extra = {}) =>
  JSON.parse(
    resumeJson({
      name: "Ali Younes",
      label: SITE.role,
      url: SITE.url,
      profiles: [{ network: "GitHub", url: "https://github.com/whoisaldo" }, { network: "LinkedIn", url: "https://www.linkedin.com/in/alialdoyounes/" }],
      timeline: TIMELINE,
      school: "Northeastern University",
      projects: [{ name: "Lamp", description: "A lamp.", url: "https://example.test/work/lamp/" }],
      pageUrl: (slug) => `https://example.test/work/${slug}/`,
      ...extra,
    }),
  );

test("resume.json: the JSON Resume schema's parts, from the timeline as it is written", () => {
  const r = resume({ email: "hello@sideband.studio" });
  assert.deepEqual(Object.keys(r), ["$schema", "basics", "work", "education", "projects"]);
  assert.deepEqual(r.basics, {
    name: "Ali Younes",
    label: "Software Engineer, applied AI and systems",
    url: "https://example.test",
    email: "hello@sideband.studio",
    profiles: [
      { network: "GitHub", username: "whoisaldo", url: "https://github.com/whoisaldo" },
      { network: "LinkedIn", username: "alialdoyounes", url: "https://www.linkedin.com/in/alialdoyounes/" },
    ],
  });
  assert.deepEqual(r.work, [
    { name: "Amazon", position: "SDE, ADC", period: "Starts Jul 2027" },
    { name: "Amazon", position: "SDE Intern", url: "https://example.test/work/aws/", period: "Jun to Sep 2026", summary: "Registry sharing." },
    { name: "Lighthouse Co", position: "Keeper", url: "https://example.test/work/keeper/", period: "Sep 2026 to now", summary: "Kept the lamp." },
    { name: "Philips", position: "Co-op, part-time", url: "https://example.test/work/philips/", period: "Aug 2026 to now", summary: "Zero-touch imaging." },
  ]);
  assert.deepEqual(r.education, [
    { institution: "Northeastern University", url: "https://example.test/work/neu/", area: "Computer Science and Political Science", studyType: "B.S.", period: "2023 to May 2027" },
  ]);
  assert.deepEqual(r.projects, [{ name: "Lamp", description: "A lamp.", url: "https://example.test/work/lamp/" }]);
});

test("resume.json invents no date: none of the schema's date fields, the site's words in `period`", () => {
  const r = resume();
  const keys = (v) => (Array.isArray(v) ? v.flatMap(keys) : v && typeof v === "object" ? Object.entries(v).flatMap(([k, x]) => [k, ...keys(x)]) : []);
  for (const k of ["startDate", "endDate", "date", "releaseDate"]) assert.ok(!keys(r).includes(k), `no ${k}`);
  // Every period is a `when` from the timeline, word for word.
  const whens = TIMELINE.flatMap((t) => [t.when, ...(t.roles ?? []).map((x) => x.when)]);
  for (const e of [...r.work, ...r.education]) assert.ok(whens.includes(e.period), e.period);
  // And no ISO date anywhere in it.
  assert.doesNotMatch(JSON.stringify(r), /\d{4}-\d{2}/);
  assert.equal(r.basics.email, undefined, "no address the homepage does not show");
});

// The homepage and a project page, drawn as the build draws them, say what
// the pages say.
test("the homepage's text: the intro, its experience under 'Experience', its projects and open source", async () => {
  const prerender = await loadPrerender();
  const text = pageText(prerender.renderHome());
  const lines = text.split("\n");
  assert.equal(lines[0], "Ali Younes");
  assert.ok(lines.includes("Software Engineer, applied AI and systems"));
  assert.ok(text.includes("I’m a fourth year studying computer science and political science at Northeastern University in Boston."));
  const experience = lines.indexOf("Experience");
  assert.ok(experience > 0 && lines[experience - 1] === "", "Experience is a heading");
  for (const org of ["Amazon Web Services", "Pinnatec Auto", "Philips", "Top Choice Realty", "Northeastern University"]) {
    assert.ok(lines.indexOf(`- ${org}`) > experience, `${org} under Experience`);
  }
  for (const org of ["Amazon Web Services", "Philips"]) assert.equal(lines.filter((l) => l === `- ${org}`).length, 2, `${org} twice`);
  assert.doesNotMatch(text, /DeFalco/);
  assert.ok(lines.includes("SDE Intern, AWS CloudFormation"));
  assert.ok(lines.includes("Jun to Sep 2026"));
  const built = lines.indexOf("Things I’ve built");
  assert.ok(built > experience, "the work history, then what he built");
  assert.ok(lines.includes("- Eternal Monitor"));
  assert.ok(lines.includes("Makes an iPad or iPhone a second screen for Windows or Mac."));
  const openSource = lines.indexOf("Open source");
  assert.ok(openSource > built);
  // His own two first, each its count and then its name; then the projects he
  // contributes to, the one he worked on before the rest.
  const contribution = lines.indexOf("- pawtograder/platform");
  assert.ok(contribution > openSource && contribution < lines.indexOf("- pingdotgg/t3code"), "Pawtograder comes first");
  assert.match(lines[contribution + 1], /backend engineer on its grading server from August to December 2026, and I still contribute/);
  for (const title of ["Eternal Monitor", "Clawtrate"]) {
    const project = lines.findIndex((l, i) => i > openSource && new RegExp(`^- \\d[\\d,]* GitHub stars?, ${title}$`).test(l));
    assert.ok(project > openSource && project < contribution, `${title} before outside contributions`);
  }
  // No clock, no controls, no pictures' words, and the list of a
  // repository's pull requests stays closed, as on the page.
  assert.doesNotMatch(text, /When this page loaded|\b\d{1,2}:\d{2}\b/);
  assert.doesNotMatch(text, /Show all|Put them back|Open full image|Hide merged/);
  assert.doesNotMatch(text, /in sunglasses|\n#\d+/);
  assert.ok(!lines.includes("Read"), "no Read on the posts' cards");
  assert.ok(!lines.some((l) => /^(Links|Stack|Skills|Details)$/.test(l)), "no work page's rail");
});

test("a project page's text: its pitch, facts, every titled section and its screens' captions", async () => {
  const prerender = await loadPrerender();
  const { module: work } = await runnerImport(fileURLToPath(new URL("../src/data/work.js", import.meta.url)), { configFile: false, logLevel: "silent" });
  const { entry } = work.findWork("eternal-monitor");
  const text = pageText(prerender.renderWork("eternal-monitor"));
  const lines = text.split("\n");
  assert.ok(lines.includes(entry.title));
  assert.ok(lines.includes(entry.pitch ?? entry.description));
  // Spaces collapsed, the no-break ones in a date too.
  const plain = (s) => String(s).replace(/\s+/g, " ");
  for (const m of entry.metrics) assert.ok(lines.includes(plain(`${m.label}: ${m.value}`)), `the fact ${m.label}`);
  for (const s of entry.sections) {
    const at = lines.indexOf(s.title);
    assert.ok(at > 0 && lines[at - 1] === "", `the section ${s.title}, as a heading`);
  }
  for (const shot of entry.shots.filter((s) => s.title)) {
    assert.ok(lines.includes(`- ${shot.title}`) || lines.includes(shot.title), `the screen ${shot.title}`);
    if (shot.caption) assert.ok(lines.includes(shot.caption), `its caption`);
  }
  assert.doesNotMatch(text, /^Home$|Previous|Next|Open full image/m);
  assert.doesNotMatch(text, /^Website$|^Source$/m, "the phone's short labels are not doubled");
  // The rail: the links by name, then the stack, an item a line.
  const links = lines.indexOf("Links");
  assert.ok(links > 0 && lines[links - 1] === "", "Links is a heading");
  assert.deepEqual(lines.slice(links + 1, links + 3), ["- eternalmonitor.dev", `- ${entry.github.replace("https://github.com/", "")}`]);
  const stack = lines.indexOf("Stack");
  assert.ok(stack > links && lines[stack - 1] === "", "Stack is a heading after Links");
  assert.deepEqual(lines.slice(stack + 1, stack + 1 + entry.tech.length), entry.tech.map((t) => `- ${t}`));
  assert.ok(lines.includes("- tokio"));
});

test("a role's page has its Skills, and the way around the site stays out", async () => {
  const prerender = await loadPrerender();
  const { module: work } = await runnerImport(fileURLToPath(new URL("../src/data/work.js", import.meta.url)), { configFile: false, logLevel: "silent" });
  const slug = work.workSlugs.find((s) => work.findWork(s).kind !== "project" && work.findWork(s).entry.skills?.length);
  const { entry } = work.findWork(slug);
  const lines = pageText(prerender.renderWork(slug)).split("\n");
  const skills = lines.indexOf("Skills");
  assert.ok(skills > 0 && lines[skills - 1] === "", `Skills is a heading on ${slug}`);
  assert.deepEqual(lines.slice(skills + 1, skills + 1 + entry.skills.length), entry.skills.map((t) => `- ${t}`));
  assert.ok(!lines.includes("Links"), "a role's page has no Links");
  assert.ok(!lines.some((l) => /^(Home|Back|Writing|Playground|More work)$/.test(l)), "no header, footer or back links");
});
