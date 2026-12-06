// test/optimize-images.test.mjs: scripts/optimize-images.mjs writes its two
// modules only from encoded files that belong together. Runs the pipeline on
// a made-up folder of pictures, never on src/.
import { test } from "node:test";
import assert from "node:assert/strict";
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";
import { checkEntry, entryFromFiles, main, recordedSizes } from "../scripts/optimize-images.mjs";

// A picture with detail in it, at any size.
const picture = (width, height) => {
  const px = new Uint8Array(width * height * 3);
  for (let i = 0; i < px.length; i++) px[i] = (i * 31 + (i >> 7)) & 255;
  return sharp(px, { raw: { width, height, channels: 3 } });
};

const SOURCES = [
  ["ui", "Shots/Wide"],
  ["keyart", "Art/Plate"],
];

async function makeRoot() {
  const root = mkdtempSync(join(tmpdir(), "optimize-images-"));
  const assets = join(root, "src/assets");
  mkdirSync(join(assets, "Shots"), { recursive: true });
  mkdirSync(join(assets, "Art"), { recursive: true });
  mkdirSync(join(root, "src/data"), { recursive: true });
  // A screenshot: one 1600 bucket and its thumbnail.
  await picture(1600, 1000).avif({ effort: 0 }).toFile(join(assets, "Shots/Wide-1600.avif"));
  await picture(1600, 1000).webp().toFile(join(assets, "Shots/Wide-1600.webp"));
  await picture(320, 200).webp().toFile(join(assets, "Shots/Wide-320.webp"));
  // Key art from a 1536-wide plate: its 1600 bucket is 1536 wide.
  for (const [w, h] of [[1536, 1024], [1024, 683]]) {
    const bucket = w === 1536 ? 1600 : 1024;
    await picture(w, h).avif({ effort: 0 }).toFile(join(assets, `Art/Plate-${bucket}.avif`));
    await picture(w, h).webp().toFile(join(assets, `Art/Plate-${bucket}.webp`));
  }
  await picture(1536, 1024).jpeg().toFile(join(assets, "Art/Plate-1600.jpg"));
  await picture(320, 213).webp().toFile(join(assets, "Art/Plate-320.webp"));
  return root;
}

async function quietly(fn) {
  const { log, error, warn } = console;
  console.log = console.error = console.warn = () => {};
  try {
    return await fn();
  } finally {
    Object.assign(console, { log, error, warn });
  }
}

const modules = (root) => ({
  images: readFileSync(join(root, "src/data/images.js"), "utf8"),
  lqip: readFileSync(join(root, "src/data/lqip.js"), "utf8"),
});

// Each entry names a source PNG that is not there, as in src/assets once a
// picture is encoded, so it is read back from its encoded files: the path
// under test.
const sources = SOURCES.map(([cls, rel]) => [cls, `${rel}.png`]);

test("files that belong together write both modules, and a second run writes the same bytes", async () => {
  const root = await makeRoot();
  try {
    assert.deepEqual(await quietly(() => main({ root, sources })), { ok: true, problems: [] });
    const first = modules(root);
    assert.match(first.images, /"Art\/Plate": \{\n {4}src: \w+,\n {4}width: 1536,\n {4}height: 1024,/);
    assert.deepEqual(recordedSizes(first.images), { "Shots/Wide": { width: 1600, height: 1000 }, "Art/Plate": { width: 1536, height: 1024 } });
    assert.deepEqual(await quietly(() => main({ root, sources })), { ok: true, problems: [] });
    assert.deepEqual(modules(root), first);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("a thumbnail saved over the full-size WebP stops the run and writes nothing", async () => {
  const root = await makeRoot();
  try {
    await quietly(() => main({ root, sources }));
    const before = modules(root);
    const assets = join(root, "src/assets");
    copyFileSync(join(assets, "Shots/Wide-320.webp"), join(assets, "Shots/Wide-1600.webp"));
    const r = await quietly(() => main({ root, sources }));
    assert.equal(r.ok, false);
    assert.deepEqual(r.problems, ["Shots/Wide-1600: AVIF is 1600x1000 but WebP is 320x200"]);
    assert.deepEqual(modules(root), before);

    // Both formats swapped for the small one: the pair agrees, but not with
    // the size images.js records, and there is no source to settle it.
    await picture(320, 200).avif({ effort: 0 }).toFile(join(assets, "Shots/Wide-1600.avif"));
    const both = await quietly(() => main({ root, sources }));
    assert.equal(both.ok, false);
    assert.match(both.problems.join("\n"), /Shots\/Wide: its files are 320x200 but images\.js records 1600x1000/);
    assert.deepEqual(modules(root), before);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the fallback, the thumbnail and each format are checked too", async () => {
  const root = await makeRoot();
  const assets = join(root, "src/assets");
  try {
    const plate = await entryFromFiles("keyart", "Art/Plate", "data:,", assets);
    const wide = await entryFromFiles("ui", "Shots/Wide", "data:,", assets);
    assert.deepEqual(await checkEntry(plate, assets), []);
    assert.deepEqual(await checkEntry(wide, assets), []);

    // A thumbnail of another shape.
    await picture(320, 320).webp().toFile(join(assets, "Shots/Wide-320.webp"));
    assert.match((await checkEntry(wide, assets)).join("\n"), /Wide-320\.webp: 320x320 is not the thumbnail of a 1600x1000 image/);

    // The JPEG fallback at the 1024 size.
    await picture(1024, 683).jpeg().toFile(join(assets, "Art/Plate-1600.jpg"));
    assert.match((await checkEntry(plate, assets)).join("\n"), /Plate-1600\.jpg: 1024x683 is not the fallback/);

    // A PNG under a WebP's name, and a file cut short.
    await picture(1536, 1024).png().toFile(join(assets, "Art/Plate-1600.webp"));
    const full = readFileSync(join(assets, "Art/Plate-1024.avif"));
    writeFileSync(join(assets, "Art/Plate-1024.avif"), full.subarray(0, full.length >> 1));
    const problems = (await checkEntry(plate, assets)).join("\n");
    assert.match(problems, /Plate-1600\.webp is png, not webp/);
    assert.match(problems, /Plate-1024\.avif does not decode/);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});

test("the sizes it compares against are the ones images.js records", () => {
  const text = readFileSync(new URL("../src/data/images.js", import.meta.url), "utf8");
  const sizes = recordedSizes(text);
  assert.deepEqual(sizes["KeyArt/KeyArt_Exerly"], { width: 1536, height: 1024 });
  assert.equal(Object.keys(sizes).length, (text.match(/^ {2}"[^"]+": \{$/gm) ?? []).length);
});
