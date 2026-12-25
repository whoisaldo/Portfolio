// scripts/optimize-images.mjs: the portfolio's image pipeline.
//
//   npm run images
//
// Encodes every referenced asset in src/assets into AVIF/WebP (plus a JPEG
// fallback for key art), emits a 320px modal thumbnail and a 20px LQIP for
// each, then regenerates two data modules:
//
//   src/data/lqip.js    key -> base64 WebP data URI
//   src/data/images.js  key -> { src, width, height, lqip, avif, webp, thumb }
//
// sharp is a devDependency and is imported by this script ONLY. Nothing under
// src/ imports it, so `vite build` on CI never needs it: the encoded files and
// the two generated modules are committed to the repo.
//
// Idempotent: an output is rewritten only when it is older than its source, so
// re-running is close to free. Sources are deleted once converted, so most of
// the set is usually there only as its encoded files. Such an entry is read
// back from those files (its sizes from the files themselves, its LQIP from
// the current lqip.js), which lets a new image be added without restoring
// every old source. An entry with neither a source nor its files fails the
// run.
//
// Before either module is written, every entry's files are decoded and
// checked against each other: the AVIF and WebP of each width the same size
// and in the format their names say, each width what its bucket and the
// largest one allow, the fallback and the thumbnail the same shape, and an
// entry read back from its files the size the current images.js records for
// it. A file swapped for another (a thumbnail saved over the full-size
// WebP, say) stops the run with a message, and nothing is written.
import fs from "node:fs/promises";
import { existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

// ---------------------------------------------------------------------------
// What we encode.
//
// Derived from the `../assets/...` imports in src/data/projects.js. Only files
// that something actually renders are listed; the unreferenced originals were
// deleted, not left to rot. `assertNoStrayImports()` below re-checks the data
// modules on every run so a newly added raw import can't silently skip the
// pipeline.
//
// Two filenames here are load-bearing and deliberately not "fixed": the folder
// `MoopsBookStore 2` carries a space and a 2, and FacialRegocnition is
// misspelled. Both are referenced by string; renaming either breaks the build.
//
//   keyart: 1536x1024 (3:2) generated device-mockup plates, ~90% near-black.
//            Photographic, so AVIF is very happy with them. Gets a JPEG
//            fallback because these are the hero images.
//   ui     : product screenshots, text-heavy, up to 3200x2000. Capped at 1600.
//   poster : the first frame of a hero loop, at the video's 1920 and 1280.
//   upright: the same for a loop filmed upright, at its 1080 and 720.
//   full   : a screenshot the viewer opens whole while the page shows a crop
//            of it: at its own pixels, up to 2560, and at 1280.
//   fullwide: the same for a window captured at 1440 CSS px and 2x: at its own
//            pixels, up to 2880, and at 1280.
// ---------------------------------------------------------------------------
export const SOURCES = [
  ["keyart", "KeyArt/KeyArt_Sideband.png"],
  ["keyart", "KeyArt/KeyArt_Exerly.png"],
  ["keyart", "KeyArt/KeyArt_EternalExchange.png"],
  ["keyart", "KeyArt/KeyArt_Moops.png"],
  ["keyart", "KeyArt/KeyArt_EternalMonitor.png"],
  ["keyart", "KeyArt/KeyArt_EternalRichPresence.png"],
  ["keyart", "KeyArt/KeyArt_FaceAnalytics.png"],
  ["keyart", "KeyArt/KeyArt_SignatureCuts.png"],

  // sideband.studio, live, on 2026-12-25. The poster is the first frame of
  // the page's loop (src/assets/SidebandStudio/HeroLoop.*).
  ["poster", "SidebandStudio/HeroPoster.png"],
  ["ui", "SidebandStudio/SidebandLanding2026.png"],
  ["ui", "SidebandStudio/SidebandProducts2026.png"],
  ["ui", "SidebandStudio/SidebandPeople2026.png"],
  ["ui", "SidebandStudio/SidebandProductExerly2026.png"],
  ["ui", "SidebandStudio/SidebandAbout2026.png"],

  ["ui", "ExerlyFitness/ExerlyWebLanding2026.png"],
  ["ui", "ExerlyFitness/ExerlyWebDayLogged2026.png"],
  ["ui", "ExerlyFitness/ExerlyWebFeatures2026.png"],
  ["ui", "ExerlyFitness/ExerlyWebIOS2026.png"],
  ["ui", "ExerlyFitness/ExerlyFitnessPhoneView1.png"],
  ["ui", "ExerlyFitness/ExerlyFitnessPhoneView2.png"],
  ["ui", "ExerlyFitness/ExerlyFitnessPhoneView3.png"],

  ["ui", "EternalExchange/EternalExchangeLanding.png"],
  ["ui", "EternalExchange/EternalExchangeEMCValues.png"],
  ["ui", "EternalExchange/EternalExchangeHowItWorks.png"],
  ["ui", "EternalExchange/EternalExchangeFeatures.png"],
  ["ui", "EternalExchange/EternalExchangeInstall.png"],

  ["ui", "MoopsBookStore 2/moopsbooks_Landing2026.png"],
  ["ui", "MoopsBookStore 2/moopsbooks_Browse2026.png"],

  ["ui", "SignatureCuts/SignatureCutsWebView.png"],
  ["ui", "SignatureCuts/SignatureCutsPhoneView.png"],

  // Eternal Rich Presence: its Discord profile and console (the repository's
  // own captures), and eternalrichpresence.dev as sideband.studio published
  // it on 2026-10-27.
  ["ui", "EternalRichPresence/EternalRichPresenceDiscordProfileView.png"],
  // The activity card alone, cut from that same capture at its own pixels:
  // the project page leads with it.
  ["ui", "EternalRichPresence/EternalRichPresenceDiscordCard.png"],
  ["ui", "EternalRichPresence/EternalRichPresenceTerminal.png"],
  ["ui", "EternalRichPresence/EternalRichPresenceSite2026.webp"],
  ["ui", "EternalRichPresence/EternalRichPresenceSetup2026.webp"],

  // Eternal Monitor v0.4.0 beta (410f68c), made on 2026-12-25: the Windows and
  // Mac app through its own GUI test harness, the iPad and iPhone app in the
  // iOS Simulator. The poster is the first frame of the page's hero loop
  // (src/assets/EternalMonitor/HeroLoop.*). Each screen is a crop for the page
  // (*Inline, cut from the capture with no scaling) and the whole picture the
  // viewer opens.
  ["poster", "EternalMonitor/HeroPoster.png"],
  ["ui", "EternalMonitor/ArrangeIpadInline.png"],
  ["ui", "EternalMonitor/IpadControlsInline.png"],
  ["ui", "EternalMonitor/MacAndIphoneInline.png"],
  ["ui", "EternalMonitor/IpadButtonsInline.png"],
  ["ui", "EternalMonitor/IphoneButtonsInline.png"],
  ["ui", "EternalMonitor/ButtonEditorInline.png"],
  ["ui", "EternalMonitor/IpadConnectInline.png"],
  ["full", "EternalMonitor/ArrangeIpad.png"],
  ["full", "EternalMonitor/IpadControls.png"],
  ["full", "EternalMonitor/MacAndIphone.png"],
  ["full", "EternalMonitor/IpadButtons.png"],
  ["full", "EternalMonitor/IphoneButtons.png"],
  ["full", "EternalMonitor/ButtonEditor.png"],
  ["full", "EternalMonitor/IpadConnect.png"],

  // Clawtrate v0.2.239, made on 2026-12-25 with its own engine and web host
  // and scripted agents. The poster is the first frame of the page's hero loop
  // (src/assets/Clawtrate/HeroLoop.*). Each screen is a crop for the page
  // (*Inline, cut from the 2x capture with no scaling) and the whole window
  // the viewer opens, 2880 wide (fullwide).
  ["poster", "Clawtrate/HeroPoster.png"],
  ["ui", "Clawtrate/HandoffInline.png"],
  ["ui", "Clawtrate/TeamInline.png"],
  ["ui", "Clawtrate/ApprovalInline.png"],
  ["ui", "Clawtrate/ChartInline.png"],
  ["ui", "Clawtrate/RoutinesInline.png"],
  ["ui", "Clawtrate/ProvidersInline.png"],
  ["fullwide", "Clawtrate/Handoff.png"],
  ["fullwide", "Clawtrate/Team.png"],
  ["fullwide", "Clawtrate/Approval.png"],
  ["fullwide", "Clawtrate/Chart.png"],
  ["fullwide", "Clawtrate/Routines.png"],
  ["fullwide", "Clawtrate/Providers.png"],

  // The drive down Night City's main street (src/data/city-film.js), filmed in
  // the playground on 2026-12-25: the first frame of each loop
  // (src/assets/NightCity/Drive*.webm), wide, and tall for a phone.
  ["poster", "NightCity/DriveWidePoster.png"],
  ["upright", "NightCity/DriveTallPoster.png"],

  // The products' own logos, from their repositories.
  ["logo", "Products/ClawtrateLogo.png"],
  ["logo", "Products/EternalMonitorIcon.png"],

  ["ui", "Facial/FacialRecognitionFrontPage.png"],
  ["ui", "Facial/FacialRecognitionHappy.png"],
  ["ui", "Facial/FacialRegocnitionAngryFace.png"],

  // The hero backdrop and the car. Generated plates, see
  // docs/PROJECT_CONTEXT.md ("Intro art"). The car is a transparent cutout
  // and keeps its alpha through both encoders; it never gets a JPEG.
  ["plate", "Intro/Skyline.png"],
  ["sprite", "Intro/Car.png"],
];

// ---------------------------------------------------------------------------
// Encoder settings.
//
// Key art is photographic and mostly black: AVIF q52 measures 42.9 dB PSNR at
// ~26 KB, comfortably better than WebP q78 at ~39 KB, so the AVIF is both the
// smaller and the higher-fidelity candidate.
//
// UI screenshots are the opposite problem: small anti-aliased text is exactly
// what AVIF's aggressive settings smear. WebP q82 with smart subsampling is
// the dependable candidate here and is what lands in <img src>; AVIF is held
// at a deliberately generous q65 so it stays an enhancement rather than a
// downgrade. Do not push these two numbers down to chase bytes.
//
// (sharp/libvips ignores `chromaSubsampling` on AVIF output: verified, the
// bytes are identical either way, so it is not passed.)
// ---------------------------------------------------------------------------
export const PROFILES = {
  keyart: {
    widths: [1600, 1024],
    avif: { quality: 52, effort: 6 },
    webp: { quality: 78, effort: 6 },
    jpegWidth: 1600,
    jpeg: { quality: 82, mozjpeg: true },
  },
  ui: {
    widths: [1600],
    avif: { quality: 65, effort: 6 },
    webp: { quality: 82, effort: 6, smartSubsample: true },
    jpegWidth: null,
    jpeg: null,
  },
  // Full-bleed painted backdrops. Near-black with points of light, which is
  // the case AVIF is best at, so it can go a little lower than key art. Two
  // widths: one for phones, one for everything else.
  plate: {
    widths: [2048, 1280],
    avif: { quality: 50, effort: 6 },
    webp: { quality: 76, effort: 6 },
    jpegWidth: null,
    jpeg: null,
  },
  // Transparent cutouts. Quality is held higher because the alpha edge is
  // the first thing to fall apart, and the car crosses the screen at full
  // size for two seconds where every artefact shows.
  sprite: {
    widths: [1536, 1024],
    avif: { quality: 62, effort: 6 },
    webp: { quality: 86, effort: 6, alphaQuality: 90 },
    jpegWidth: null,
    jpeg: null,
  },
};

// The products' logos, shown in a tile of 40 to 64 CSS pixels. One width,
// enough for twice that, and quality held high because a logo is flat colour
// and hard edges, where a smeared pixel shows. Alpha is kept.
PROFILES.logo = {
  widths: [256],
  avif: { quality: 80, effort: 6 },
  webp: { quality: 90, effort: 6, alphaQuality: 100 },
  jpegWidth: null,
  jpeg: null,
};

// A hero loop's poster: its first frame, shown until the video plays and in
// its place for a reader who asks for less motion. At the video's own 1920
// so the switch to the video does not sharpen the picture, and at 1280 for
// a laptop at 1x and for phones. The ui encoder, since it is a screenshot.
PROFILES.poster = {
  widths: [1920, 1280],
  avif: PROFILES.ui.avif,
  webp: PROFILES.ui.webp,
  jpegWidth: null,
  jpeg: null,
};

// The same for a loop filmed upright, for phones: at the video's own 1080,
// and at 720.
PROFILES.upright = {
  widths: [1080, 720],
  avif: PROFILES.ui.avif,
  webp: PROFILES.ui.webp,
  jpegWidth: null,
  jpeg: null,
};

// A screen's whole picture when the page shows only a crop of it
// (`full` on a shot in src/data/projects.js). The viewer opens the first
// width, which keeps the picture at its own pixels, so real size is the
// capture's real size; 1280 is for the playground's Work deck and its
// thumbnails. The ui encoder, since it is a screenshot.
PROFILES.full = {
  widths: [2560, 1280],
  avif: PROFILES.ui.avif,
  webp: PROFILES.ui.webp,
  jpegWidth: null,
  jpeg: null,
};

// The same for a whole window captured at 1440 CSS px and 2x, 2880 wide,
// which the 2560 bucket would scale down: here real size is still the
// capture's own pixels.
PROFILES.fullwide = {
  widths: [2880, 1280],
  avif: PROFILES.ui.avif,
  webp: PROFILES.ui.webp,
  jpegWidth: null,
  jpeg: null,
};

export const THUMB_WIDTH = 320;
const THUMB = { quality: 75, effort: 6, smartSubsample: true };

// 20px wide. These are not only placeholders: the redesign blurs them up as an
// ambient backplate behind each plate, so quality is set high enough that the
// gradient reads correctly. At this size q90 still costs ~300 bytes.
const LQIP_WIDTH = 20;
const LQIP = { quality: 90, effort: 6, smartSubsample: true };

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** "KeyArt/KeyArt_Exerly.png" -> "KeyArt/KeyArt_Exerly", the stable key. */
const keyOf = (rel) => rel.replace(/\.[^.]+$/, "");

const kb = (n) => `${(n / 1024).toFixed(1)} KB`;
const mb = (n) => `${(n / 1024 / 1024).toFixed(2)} MB`;

async function sizeOf(file) {
  try {
    return (await fs.stat(file)).size;
  } catch {
    return 0;
  }
}

/** True when `out` exists and is at least as new as `src`. */
async function isFresh(out, src) {
  try {
    const [o, s] = await Promise.all([fs.stat(out), fs.stat(src)]);
    return o.mtimeMs >= s.mtimeMs;
  } catch {
    return false;
  }
}

/**
 * Encode one variant, skipping the work when the output is already current.
 * Returns { bytes, width, height, skipped }.
 */
async function encode(src, out, width, format, options) {
  if (await isFresh(out, src)) {
    const meta = await sharp(out).metadata();
    return { bytes: await sizeOf(out), width: meta.width, height: meta.height, skipped: true };
  }
  const info = await sharp(src)
    // withoutEnlargement keeps a 1536px-wide plate at 1536 rather than
    // upscaling it to the 1600 bucket. The filename records the bucket; the
    // srcset descriptor written into images.js records the real width.
    .resize({ width, withoutEnlargement: true })
    [format](options)
    .toFile(out);
  return { bytes: info.size, width: info.width, height: info.height, skipped: false };
}

/**
 * Guard against an image being added to the data layer without going through
 * this pipeline: any surviving raw raster import in the data modules should
 * either be in SOURCES or be one of the logos we deliberately leave alone.
 */
async function assertNoStrayImports(DATA, SOURCES) {
  const known = new Set(SOURCES.map(([, rel]) => rel));
  const stray = [];
  for (const file of ["projects.js", "experience.js", "profile.js"]) {
    const full = path.join(DATA, file);
    if (!existsSync(full)) continue;
    const text = await fs.readFile(full, "utf8");
    for (const m of text.matchAll(/["']\.\.\/assets\/([^"']+\.(?:png|jpe?g))["']/gi)) {
      const rel = m[1];
      if (known.has(rel) || rel.startsWith("PreviousExperience/")) continue;
      stray.push(`${file} -> ${rel}`);
    }
  }
  if (stray.length) {
    console.warn("\n  ! raw image imports not handled by this pipeline:");
    for (const s of stray) console.warn(`      ${s}`);
    console.warn("    Add them to SOURCES, or leave them if that is intentional.\n");
  }
}

/**
 * An entry for an image whose source was pruned, read back from the files the
 * profile writes: every width in each format (its real width from the file,
 * so a 1536px plate stays 1536w), the fallback, the thumbnail and the LQIP.
 * Null when any of them is missing.
 */
export async function entryFromFiles(cls, key, lqipUri, ASSETS) {
  const profile = PROFILES[cls];
  const out = { avif: {}, webp: {} };
  let width = 0;
  let height = 0;
  for (const w of profile.widths) {
    for (const format of ["avif", "webp"]) {
      const file = `${key}-${w}.${format}`;
      if (!existsSync(path.join(ASSETS, file))) return null;
      const meta = await sharp(path.join(ASSETS, file)).metadata();
      out[format][meta.width] = file;
      if (meta.width > width) {
        width = meta.width;
        height = meta.height;
      }
    }
  }
  const fallbackFile = profile.jpeg ? `${key}-${profile.jpegWidth}.jpg` : `${key}-${profile.widths[0]}.webp`;
  const thumbFile = `${key}-${THUMB_WIDTH}.webp`;
  if (!existsSync(path.join(ASSETS, fallbackFile)) || !existsSync(path.join(ASSETS, thumbFile))) return null;
  let lqip = lqipUri;
  if (!lqip) {
    const largest = path.join(ASSETS, out.webp[width]);
    const buf = await sharp(largest).resize({ width: LQIP_WIDTH }).webp(LQIP).toBuffer();
    lqip = `data:image/webp;base64,${buf.toString("base64")}`;
  }
  return {
    key,
    cls,
    width,
    height,
    avif: out.avif,
    webp: out.webp,
    fallbackFile,
    fallbackSuffix: profile.jpeg ? "jpg" : `${profile.widths[0]}webpSrc`,
    thumbFile,
    lqip,
    fromFiles: true,
  };
}

/** Each entry's width and height as images.js records them now, read from
 *  its text: the module imports the encoded files, so Node cannot load it. */
export function recordedSizes(text) {
  const sizes = {};
  for (const m of String(text).matchAll(/^ {2}("(?:[^"\\]|\\.)*"): \{\n {4}src: \w+,\n {4}width: (\d+),\n {4}height: (\d+),/gm)) {
    sizes[JSON.parse(m[1])] = { width: Number(m[2]), height: Number(m[3]) };
  }
  return sizes;
}

const FORMAT_OF = { avif: "avif", webp: "webp", jpg: "jpeg" };

/** The size of a file decoded to its last pixel, and the format it really
 *  is, or the reason it is not usable. */
async function decoded(file) {
  try {
    // Read from the bytes, not the path: libvips caches what it opened by
    // path, and a file replaced since would answer as the old one.
    const bytes = await fs.readFile(file);
    const meta = await sharp(bytes).metadata();
    const { info } = await sharp(bytes, { failOn: "warning", limitInputPixels: false }).raw().toBuffer({ resolveWithObject: true });
    const format = meta.format === "heif" ? (meta.compression === "av1" ? "avif" : "heif") : meta.format;
    return { format, width: info.width, height: info.height };
  } catch {
    return { error: "does not decode" };
  }
}

/** True when w x h has the shape of W x H, to the pixel a resize rounds to. */
const sameShape = (w, h, W, H) => Math.abs(h - (H * w) / W) <= 1;

/**
 * Every reason one entry's files do not belong together, or an empty list.
 * `recorded` is its size in the current images.js, checked only for an entry
 * read back from its files, whose files should not have changed.
 */
export async function checkEntry(entry, ASSETS, recorded) {
  const problems = [];
  const profile = PROFILES[entry.cls];
  const at = async (file, ext) => {
    const d = await decoded(path.join(ASSETS, file));
    if (d.error) problems.push(`${file} ${d.error}`);
    else if (d.format !== FORMAT_OF[ext]) problems.push(`${file} is ${d.format}, not ${FORMAT_OF[ext]}`);
    else return d;
    return null;
  };

  const buckets = [];
  for (const w of profile.widths) {
    const avif = await at(`${entry.key}-${w}.avif`, "avif");
    const webp = await at(`${entry.key}-${w}.webp`, "webp");
    if (avif && webp && (avif.width !== webp.width || avif.height !== webp.height)) {
      problems.push(`${entry.key}-${w}: AVIF is ${avif.width}x${avif.height} but WebP is ${webp.width}x${webp.height}`);
    }
    buckets.push({ w, size: avif ?? webp });
  }
  if (problems.length) return problems;

  // The largest width there is, and what each bucket must then be: its own
  // width, or the largest when the source was narrower than the bucket.
  const W = Math.max(...buckets.map((b) => b.size.width));
  const H = buckets.find((b) => b.size.width === W).size.height;
  for (const { w, size } of buckets) {
    if (size.width !== Math.min(w, W) || !sameShape(size.width, size.height, W, H)) {
      problems.push(`${entry.key}-${w}: ${size.width}x${size.height} does not fit the ${w} bucket of a ${W}x${H} image`);
    }
  }
  // A resize to another width (the fallback, the thumbnail) is made from
  // the source, which is W wide unless it was wider than the largest bucket.
  // So it is exactly min(target, W) when W is under that bucket, and
  // otherwise anything from there up to the target.
  const top = Math.max(...profile.widths);
  const fits = (width, target) =>
    W < top ? width === Math.min(target, W) : width >= Math.min(target, W) && width <= target;
  if (entry.width !== W || entry.height !== H) {
    problems.push(`${entry.key}: entry says ${entry.width}x${entry.height}, its files are ${W}x${H}`);
  }

  if (profile.jpeg) {
    const jpg = await at(entry.fallbackFile, "jpg");
    if (jpg && (!fits(jpg.width, profile.jpegWidth) || !sameShape(jpg.width, jpg.height, W, H))) {
      problems.push(`${entry.fallbackFile}: ${jpg.width}x${jpg.height} is not the fallback of a ${W}x${H} image`);
    }
  } else if (entry.fallbackFile !== `${entry.key}-${profile.widths[0]}.webp`) {
    problems.push(`${entry.key}: fallback ${entry.fallbackFile} is not its ${profile.widths[0]} WebP`);
  }

  const thumb = await at(entry.thumbFile, "webp");
  if (thumb && (!fits(thumb.width, THUMB_WIDTH) || !sameShape(thumb.width, thumb.height, W, H))) {
    problems.push(`${entry.thumbFile}: ${thumb.width}x${thumb.height} is not the thumbnail of a ${W}x${H} image`);
  }

  if (entry.fromFiles && recorded && (recorded.width !== W || recorded.height !== H)) {
    problems.push(`${entry.key}: its files are ${W}x${H} but images.js records ${recorded.width}x${recorded.height}, and there is no source to say which is right`);
  }
  return problems;
}

// ---------------------------------------------------------------------------
// Generated modules
// ---------------------------------------------------------------------------

/** A unique, readable JS identifier for a generated import. */
function identFor(key, suffix, taken) {
  const base = `${key.replace(/[^a-zA-Z0-9]+/g, "_")}_${suffix}`;
  let ident = base.replace(/^(\d)/, "_$1");
  let n = 2;
  while (taken.has(ident)) ident = `${base}_${n++}`;
  taken.add(ident);
  return ident;
}

function writeLqipModule(entries) {
  const body = entries
    .map((e) => `  ${JSON.stringify(e.key)}: "${e.lqip}",`)
    .join("\n");
  return `// GENERATED by scripts/optimize-images.mjs. Do not edit by hand.
//
// A 20px-wide WebP for every encoded image, inlined as a base64 data URI and
// keyed by its path under src/assets without the extension. Roughly 300 bytes
// each, so the whole map is a rounding error in the bundle.
//
// These are more than placeholders: the redesign scales them up behind each
// key-art plate as an ambient backplate, which is why they are encoded at a
// quality that keeps the gradient honest.
export const lqip = {
${body}
};

export default lqip;
`;
}

function writeImagesModule(entries) {
  const taken = new Set();
  const byFile = new Map(); // asset path -> identifier, so a file is imported once
  const imports = [];
  const bodies = [];

  // A screenshot's <img> fallback is the same file as its 1600w WebP candidate;
  // importing it twice would just be noise.
  const importOnce = (file, key, suffix) => {
    const existing = byFile.get(file);
    if (existing) return existing;
    const ident = identFor(key, suffix, taken);
    byFile.set(file, ident);
    imports.push(`import ${ident} from "../assets/${file}";`);
    return ident;
  };

  for (const e of entries) {
    const fields = [`    width: ${e.width},`, `    height: ${e.height},`];

    for (const format of ["avif", "webp"]) {
      const widths = Object.keys(e[format]).map(Number).sort((a, b) => a - b);
      if (!widths.length) continue;
      const pairs = widths.map(
        (w) => `${w}: ${importOnce(e[format][w], e.key, `${w}${format}`)}`,
      );
      fields.push(`    ${format}: { ${pairs.join(", ")} },`);
    }

    fields.unshift(`    src: ${importOnce(e.fallbackFile, e.key, e.fallbackSuffix)},`);
    fields.push(`    thumb: ${importOnce(e.thumbFile, e.key, "thumb")},`);
    fields.push(`    lqip: lqip[${JSON.stringify(e.key)}],`);
    fields.push(`    lqipKey: ${JSON.stringify(e.key)},`);

    bodies.push([`  ${JSON.stringify(e.key)}: {`, ...fields, `  },`].join("\n"));
  }

  return `// GENERATED by scripts/optimize-images.mjs. Do not edit by hand.
//
// Every encoded variant, keyed by the source path under src/assets without its
// extension. Vite fingerprints and emits each import, so nothing here needs
// sharp at build time.
//
// Entry shape, matching what src/components/projects/ProjectImage.jsx consumes:
//
//   {
//     src,      // URL for <img src>: mozjpeg for key art, WebP for screenshots
//     width,    // intrinsic size of the largest variant, for CLS
//     height,
//     avif,     // { <width>: url } -> srcset candidates
//     webp,     // { <width>: url }
//     thumb,    // 320px WebP, for the modal thumbnail rail
//     lqip,     // 20px base64 data URI, usable straight in url("...")
//     lqipKey,  // key into src/data/lqip.js
//   }
import { lqip } from "./lqip";

${imports.join("\n")}

export const images = {
${bodies.join("\n")}
};

/** Look up one image entry. Throws loudly rather than rendering a blank box. */
export function img(key) {
  const entry = images[key];
  if (!entry) throw new Error(\`img(): unknown image key "\${key}"\`);
  return entry;
}

export { lqip };
export default images;
`;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

/**
 * The whole run. Answers { ok, problems }; writes the two modules only when
 * every entry is there and every entry's files check out.
 */
export async function main({ root = ROOT, sources = SOURCES } = {}) {
  const ASSETS = path.join(root, "src/assets");
  const DATA = path.join(root, "src/data");
  await assertNoStrayImports(DATA, sources);

  const entries = [];
  const lost = [];
  const rows = [];
  let reused = 0;
  const { lqip: currentLqip } = await import(pathToFileURL(path.join(DATA, "lqip.js")).href).catch(() => ({ lqip: {} }));
  const recorded = recordedSizes(await fs.readFile(path.join(DATA, "images.js"), "utf8").catch(() => ""));
  let beforeTotal = 0;
  let afterTotal = 0;
  let encoded = 0;
  let skipped = 0;

  for (const [cls, rel] of sources) {
    const src = path.join(ASSETS, rel);
    const key = keyOf(rel);

    if (!existsSync(src)) {
      // Already converted and pruned: read the entry back from its files.
      const entry = await entryFromFiles(cls, key, currentLqip[key], ASSETS);
      if (entry) {
        entries.push(entry);
        reused++;
      } else lost.push(key);
      continue;
    }

    const profile = PROFILES[cls];
    const before = await sizeOf(src);
    beforeTotal += before;

    const out = { avif: {}, webp: {} };
    let width = 0;
    let height = 0;
    let after = 0;

    for (const w of profile.widths) {
      for (const format of ["avif", "webp"]) {
        const file = `${key}-${w}.${format}`;
        const r = await encode(src, path.join(ASSETS, file), w, format, profile[format]);
        out[format][r.width] = file;
        after += r.bytes;
        r.skipped ? skipped++ : encoded++;
        if (r.width > width) {
          width = r.width;
          height = r.height;
        }
      }
    }

    let fallbackFile = `${key}-${profile.widths[0]}.webp`;
    let fallbackSuffix = `${profile.widths[0]}webpSrc`;
    if (profile.jpeg) {
      fallbackFile = `${key}-${profile.jpegWidth}.jpg`;
      fallbackSuffix = "jpg";
      const r = await encode(src, path.join(ASSETS, fallbackFile), profile.jpegWidth, "jpeg", profile.jpeg);
      after += r.bytes;
      r.skipped ? skipped++ : encoded++;
    }

    const thumbFile = `${key}-${THUMB_WIDTH}.webp`;
    const t = await encode(src, path.join(ASSETS, thumbFile), THUMB_WIDTH, "webp", THUMB);
    after += t.bytes;
    t.skipped ? skipped++ : encoded++;

    const lqipBuf = await sharp(src).resize({ width: LQIP_WIDTH }).webp(LQIP).toBuffer();
    const lqipUri = `data:image/webp;base64,${lqipBuf.toString("base64")}`;

    afterTotal += after;
    rows.push({ cls, key, before, after, width, height, lqip: lqipBuf.length });
    entries.push({
      key,
      cls,
      width,
      height,
      avif: out.avif,
      webp: out.webp,
      fallbackFile,
      fallbackSuffix,
      thumbFile,
      lqip: lqipUri,
    });
  }

  // The generated modules describe the whole set, so a lost entry stops the
  // run before they are written: writing without it would drop the image.
  if (lost.length) {
    console.error(`\n  ! neither a source nor its encoded files for: ${lost.join(", ")}`);
    console.error("    src/data/{lqip,images}.js left as they were.\n");
    return { ok: false, problems: lost.map((key) => `${key}: missing`) };
  }

  // The same for an entry whose files do not belong together: the modules
  // would point the page at the wrong picture.
  const problems = [];
  for (const e of entries) problems.push(...(await checkEntry(e, ASSETS, recorded[e.key])));
  if (problems.length) {
    console.error("\n  ! encoded files that do not match:");
    for (const p of problems) console.error(`      ${p}`);
    console.error("    Re-encode them from their sources. src/data/{lqip,images}.js left as they were.\n");
    return { ok: false, problems };
  }

  await fs.mkdir(DATA, { recursive: true });
  await fs.writeFile(path.join(DATA, "lqip.js"), writeLqipModule(entries));
  await fs.writeFile(path.join(DATA, "images.js"), writeImagesModule(entries));

  // ---- summary --------------------------------------------------------
  console.log("");
  console.log(`  ${reused} already encoded and read back from their files.`);
  if (!rows.length) {
    console.log("  wrote src/data/lqip.js and src/data/images.js\n");
    return { ok: true, problems: [] };
  }
  rows.sort((a, b) => b.before - a.before);
  const w = Math.max(...rows.map((r) => r.key.length));
  console.log("");
  console.log(`  ${"class".padEnd(9)}${"image".padEnd(w + 2)}${"before".padStart(10)}${"after".padStart(10)}${"saved".padStart(8)}`);
  console.log(`  ${"-".repeat(9 + w + 2 + 28)}`);
  for (const r of rows) {
    const pct = `${(100 - (100 * r.after) / r.before).toFixed(0)}%`;
    console.log(`  ${r.cls.padEnd(9)}${r.key.padEnd(w + 2)}${kb(r.before).padStart(10)}${kb(r.after).padStart(10)}${pct.padStart(8)}`);
  }
  const lqipTotal = rows.reduce((n, r) => n + r.lqip, 0);
  console.log(`  ${"-".repeat(9 + w + 2 + 28)}`);
  console.log(`  ${"TOTAL".padEnd(9 + w + 2)}${mb(beforeTotal).padStart(10)}${mb(afterTotal).padStart(10)}${`${(100 - (100 * afterTotal) / beforeTotal).toFixed(1)}%`.padStart(8)}`);
  console.log("");
  console.log(`  ${rows.length} images · ${encoded} encoded · ${skipped} already current`);
  console.log(`  LQIP: ${rows.length} inline previews, ${kb(lqipTotal)} raw / ~${kb((lqipTotal * 4) / 3)} base64`);
  console.log(`  wrote src/data/lqip.js and src/data/images.js`);
  console.log("");
  return { ok: true, problems: [] };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main()
    .then((r) => {
      if (!r.ok) process.exitCode = 1;
    })
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}
