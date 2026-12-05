// test/product-media.test.mjs: Clawtrate's and Eternal Monitor's media in
// src/data/projects.js, loaded through Vite as the page loads it. Each page
// leads with its loop, its screens are the manifests' in their order, the
// files are where the page asks for them, and the playground never gets a
// video.
import "./dom.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { loadModule, unload } from "./page.mjs";

after(unload);

const ROOT = new URL("..", import.meta.url).pathname.replace(/\/$/, "");

const CLAWTRATE = [
  "Approve a command first",
  "Watch a bot's browser",
  "Bots message each other",
  "Chart a table a bot sent",
  "Switch a table to a chart",
  "Routines on a week calendar",
  "Token use and budget",
  "Search every task and message",
];
const MONITOR = [
  "The iPad as a second screen",
  "Display settings for the iPad",
  "Encoder and session details",
  "Pair with a QR code",
  "Connecting from the iPad",
  "Fit or fill the picture",
  "Drawing mode for Apple Pencil",
];

test("each page leads with its loop and shows the new screens in the manifest's order, each titled and captioned", async () => {
  const { featuredProjects, frontProjects } = await loadModule("/src/data/projects.js");
  const claw = frontProjects.find((p) => p.slug === "clawtrate");
  const monitor = featuredProjects.find((p) => p.slug === "eternal-monitor");
  assert.deepEqual(claw.shots.map((s) => s.title), CLAWTRATE);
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
  // The one loop among Clawtrate's screens follows the chart still, its pair.
  assert.deepEqual(claw.shots.map((s) => Boolean(s.video)), [false, false, false, false, true, false, false, false]);
});

test("the playground reads the new stills and never a video, and Eternal Rich Presence is as it was", async () => {
  const { featuredProjects } = await loadModule("/src/data/projects.js");
  const monitor = featuredProjects.find((p) => p.slug === "eternal-monitor");
  assert.equal(monitor.images.length, 8);
  assert.deepEqual(monitor.images.slice(1), monitor.shots.map((s) => s.image));
  assert.deepEqual(monitor.imageLabels, ["Frame Transport", ...MONITOR]);
  for (const p of featuredProjects) {
    for (const image of p.images ?? []) assert.doesNotMatch(String(image.src ?? image), /\.(webm|mp4)$/, p.slug);
  }
  const erp = featuredProjects.find((p) => p.slug === "eternal-rich-presence");
  assert.equal(erp.film, undefined);
  assert.deepEqual(erp.shots.map((s) => s.label), [
    "What a friend sees on Discord",
    "eternalrichpresence.dev",
    "Started from source: tray up, connected to Discord, songs as they change",
    "The setup guide on eternalrichpresence.dev",
  ]);
});
