// test/product-media.test.mjs: Clawtrate's and Eternal Monitor's media in
// src/data/projects.js, and Sideband's loop and stars, loaded through Vite as the page loads it. Each page
// leads with its loop, its screens are the manifests' in their order, the
// files are where the page asks for them, and the playground never gets a
// video.
import "./dom.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { loadModule, unload } from "./page.mjs";

after(unload);

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");

const MONITOR = [
  "The iPad as a second screen",
  "Resolution of the second screen",
  "Encode time and encoder",
  "Pairing with a QR code",
  "Connecting from the iPad",
  "Fit or fill the picture",
  "Drawing mode for Apple Pencil",
];

// Clawtrate's words are its set's manifest's, written in by the set script,
// so nothing here names them: a later set with other wording goes in as is.
// Its order is the manifest's too, and is pinned by each screen's picture.
const CLAW = ["Computer", "Fix", "Handoff", "Messaged", "Chart", "Routines", "Budget"];
test("each page leads with its loop and shows the new screens in the manifest's order, each titled and captioned", async () => {
  const { featuredProjects, frontProjects } = await loadModule("/src/data/projects.js");
  const claw = frontProjects.find((p) => p.slug === "clawtrate");
  const monitor = featuredProjects.find((p) => p.slug === "eternal-monitor");
  // Seven screens in the manifest's order: each entry's whole picture and
  // its crop for the page, so two entries swapped, or one entry's picture
  // under another's words, is caught.
  assert.deepEqual(claw.shots.map((s) => s.full.image.lqipKey), CLAW.map((name) => `Clawtrate/${name}`));
  assert.deepEqual(claw.shots.map((s) => s.image.lqipKey), CLAW.map((name) => `Clawtrate/${name}Inline`));
  assert.equal(new Set(claw.shots.map((s) => s.title)).size, 7, "each screen has its own title");
  assert.deepEqual(monitor.shots.map((s) => s.title), MONITOR);
  for (const p of [claw, monitor]) {
    assert.equal(p.film.crop, "4/3");
    for (const s of p.shots.filter((s) => s.video)) assert.equal(s.video.crop, "4/3", `${p.slug}: ${s.title} is cropped on a phone`);
    assert.deepEqual([p.film.width, p.film.height], [1920, 1200]);
    // The poster is at the video's own width.
    assert.equal(p.film.poster.width, 1920);
    for (const item of [p.film, ...p.shots]) {
      assert.ok(item.title && item.caption && item.alt, `${p.slug}: ${item.title}`);
      // The site's writing rules.
      for (const words of [item.title, item.caption]) assert.doesNotMatch(words, /[—()!]/, words);
    }
    for (const video of [p.film, ...p.shots.filter((s) => s.video).map((s) => s.video)]) {
      // Imported through Vite, so the build names each file by its contents.
      // A missing file fails the import above, and this says which.
      for (const key of ["webm", "mp4"]) {
        assert.match(video[key], new RegExp(`^/src/assets/.+\\.${key}$`));
        assert.ok(existsSync(ROOT + video[key]), `${video[key]} is in the repository`);
      }
      assert.ok(video.poster.src, "the poster went through the image pipeline");
    }
  }
  // Both pages' screens are crops for the page, each naming the whole
  // picture the viewer opens: for Eternal Monitor the Windows master or the
  // iPad screen framed, for Clawtrate the whole window. A crop is cut with no
  // scaling, so it is never larger than its picture.
  for (const s of [...monitor.shots, ...claw.shots]) {
    assert.ok(s.image?.src && s.full?.image?.src && s.full.alt, s.title);
    assert.notEqual(s.full.image.src, s.image.src, s.title);
    assert.notEqual(s.full.alt, s.alt, `${s.title}: the page's alt text describes the crop`);
    assert.ok(s.image.width <= s.full.image.width && s.image.height <= s.full.image.height, s.title);
  }
  // Clawtrate's crop and its window are the same capture: NameInline and Name.
  // The window is a 1440 by 900 window at 2x, kept at its own pixels. The
  // usage screen alone was taken in a shorter one, 817, whose bottom edge
  // falls just under the Usage card.
  for (const s of claw.shots) {
    assert.equal(s.image.lqipKey, `${s.full.image.lqipKey}Inline`, s.title);
    assert.match(s.full.image.lqipKey, /^Clawtrate\//, s.title);
    const usage = s.full.image.lqipKey === "Clawtrate/Budget";
    assert.deepEqual([s.full.image.width, s.full.image.height], [2880, usage ? 1634 : 1800], s.title);
  }
  assert.deepEqual(monitor.shots.map((s) => /Framed/.test(s.full.image.lqipKey)), [false, false, false, false, true, true, true]);
  // The numbers and addresses on the Windows screens and the loop are demo
  // data, and their words say so; so does the iPad's list of found PCs.
  for (const item of [monitor.film, ...monitor.shots.slice(0, 5)]) {
    assert.match(item.caption, /demo/i, item.title);
    assert.match(item.alt, /demo/i, item.title);
  }
  // Nothing about the loop's length: a later cut of the same size and format
  // replaces the files at the same paths.
  for (const words of [monitor.film.title, monitor.film.caption]) assert.doesNotMatch(words, /\d+(\.\d+)?\s*(s|sec|seconds)\b/, words);
  for (const words of [claw.film.title, claw.film.caption]) assert.doesNotMatch(words, /\d+(\.\d+)?\s*(s|sec|seconds)\b/, words);
  // Clawtrate's set has no loop among its screens.
  assert.equal(claw.shots.some((s) => s.video), false);
});

test("Sideband leads with its loop, and its stars are the snapshot's sum, shown added up", async () => {
  const { featuredProjects } = await loadModule("/src/data/projects.js");
  const { studioStars } = JSON.parse(readFileSync(`${ROOT}/src/data/github.json`, "utf8"));
  const { film, studio, github } = featuredProjects.find((p) => p.slug === "sideband");
  assert.deepEqual([film.width, film.height, film.poster.width, film.poster.height], [1920, 1200, 1920, 1200]);
  for (const key of ["webm", "mp4"]) assert.ok(existsSync(ROOT + film[key]), `${film[key]} is in the repository`);
  for (const words of [film.title, film.caption]) assert.doesNotMatch(words, /[—()!]/, words);
  assert.equal(github, "https://github.com/sidebandstudio");
  assert.deepEqual([studio.total, studio.repositories], [studioStars.total, studioStars.repositories]);
  assert.equal(studio.repos.reduce((sum, r) => sum + r.stars, 0), studio.total);
  studio.repos.forEach((r, i) => {
    assert.ok(r.stars > 0 && (i === 0 || r.stars <= studio.repos[i - 1].stars), `${r.name} in its place`);
    assert.match(r.url, /^https:\/\/github\.com\/sidebandstudio\/[\w.-]+$/);
    assert.doesNotMatch(r.name, /[-/]/, "named as a product, not a repository");
  });
});

test("Clawtrate's asset folder holds only what the page uses", () => {
  // Every file there is imported by the image map or the project data, so a
  // replaced set leaves nothing of the old one behind.
  const used = readFileSync(`${ROOT}/src/data/images.js`, "utf8") + readFileSync(`${ROOT}/src/data/projects.js`, "utf8");
  const files = readdirSync(`${ROOT}/src/assets/Clawtrate`);
  assert.ok(files.length > 0);
  for (const f of files) assert.ok(used.includes(`/assets/Clawtrate/${f}"`), `${f} is not used`);
});

test("the playground reads the new stills and never a video, and Eternal Rich Presence previews 2.0", async () => {
  const { featuredProjects } = await loadModule("/src/data/projects.js");
  const monitor = featuredProjects.find((p) => p.slug === "eternal-monitor");
  assert.equal(monitor.images.length, 8);
  // The Work deck shows each screen's whole picture, not the page's crop.
  assert.deepEqual(monitor.images.slice(1), monitor.shots.map((s) => s.full.image));
  // Each label starts from its screen's title and says what its picture
  // shows; every picture with numbers or addresses says they are demo data.
  // The Performance capture says "Live measurements" itself.
  assert.equal(monitor.imageLabels.length, 8);
  assert.equal(monitor.imageLabels[0], "Frame Transport");
  monitor.imageLabels.slice(1).forEach((label, i) => assert.ok(label.startsWith(MONITOR[i]), label));
  for (const label of monitor.imageLabels.slice(1, 6)) assert.match(label, /demo/i, label);
  assert.match(monitor.imageLabels[3], /demo data, not a live measurement/);
  for (const p of featuredProjects) {
    for (const image of p.images ?? []) assert.doesNotMatch(String(image.src ?? image), /\.(webm|mp4)$/, p.slug);
  }
  const erp = featuredProjects.find((p) => p.slug === "eternal-rich-presence");
  assert.match(erp.film.title, /2\.0 preview/);
  assert.equal(erp.film.poster.width, erp.film.width);
  for (const asset of [erp.film.mp4, erp.film.webm, erp.film.poster.src, erp.logo.src]) {
    assert.ok(existsSync(ROOT + asset), asset);
  }
  assert.deepEqual(erp.shots.map((s) => s.label), [
    "The new website · 2.0 preview",
    "Setting up the 2.0 build",
    "What the original beta showed on Discord",
    "The tray app connecting to Discord",
  ]);
});
