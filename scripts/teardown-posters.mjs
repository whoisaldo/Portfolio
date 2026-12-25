// scripts/teardown-posters.mjs: the homepage's chapters as pictures.
//
// Without the car (no WebGL, or a reader who asks for less motion) each
// chapter shows a still of what the car would be doing, and the first one
// stands in while the model loads. They are taken from the page itself: this
// opens the built site in Chrome on the machine's GPU, scrolls to each
// chapter, hides all but the canvas and keeps what is in the chapter's slot,
// at a laptop's size and a phone's: src/assets/front/teardown/*.webp.
//
//   npm run build && npx vite preview --port 4173 &
//   npm run teardown:posters -- http://127.0.0.1:4173
//
// Names after the address take only those chapters again: `... 4173 work`.
// Chrome is driven over its DevTools protocol directly; CHROME names another
// binary than the usual macOS one.
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const base = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const only = process.argv.slice(3);
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const out = new URL("../src/assets/front/teardown/", import.meta.url);
const LIMIT = 110000;

// Each chapter, and how far through it is held.
const CHAPTERS = { hero: 0, parts: 0.4, work: 0.02, more: 0, link: 0.9, city: 0.05, end: 1 };
// Taken whole, the window's own size: the night is over all of it.
const WHOLE = ["work"];
const SIZES = [
  { name: "wide", width: 1440, height: 900, scale: 1.5 },
  { name: "tall", width: 390, height: 844, scale: 2.5 },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function open(port) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => Object.assign(ws, { onopen: resolve, onerror: reject }));
  let id = 0;
  const waiting = new Map();
  ws.onmessage = ({ data }) => {
    const { id: which, error, result } = JSON.parse(data);
    const wait = waiting.get(which);
    waiting.delete(which);
    if (error) wait?.reject(new Error(error.message));
    else wait?.resolve(result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => {
    const late = setTimeout(() => reject(new Error(`${method} did not answer in 20 s.`)), 20000);
    const once = (settle) => (value) => {
      clearTimeout(late);
      settle(value);
    };
    waiting.set(++id, { resolve: once(resolve), reject: once(reject) });
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, evaluate, close: () => ws.close() };
}

async function take(port, { name: size, width, height, scale }) {
  const { send, evaluate, close } = await open(port);
  await send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile: false });
  await send("Page.navigate", { url: base });
  let stage;
  for (let i = 0; i < 200 && stage !== "live"; i++) {
    await sleep(200);
    stage = await evaluate(`document.querySelector(".td")?.dataset.stage`).catch(() => null);
  }
  if (stage !== "live") throw new Error(`${size}: the car never came up (${stage}).`);
  await sleep(3000); // The second car.
  await evaluate(`(() => {
    const s = document.createElement("style");
    s.textContent = "html, body, #root > *, .td, .td * { background: none !important; } .td :not(canvas) { visibility: hidden !important; } .td canvas { visibility: visible !important; }";
    document.head.append(s);
  })()`);
  await send("Emulation.setDefaultBackgroundColorOverride", { color: { r: 0, g: 0, b: 0, a: 0 } });
  for (const [chapter, held] of Object.entries(CHAPTERS)) {
    if (only.length && !only.includes(chapter)) continue;
    const clip = await evaluate(`(async () => {
      const c = document.querySelector('[data-chapter="${chapter}"]');
      const r = c.getBoundingClientRect();
      scrollTo(0, r.top + scrollY + ${held[size] ?? held} * Math.max(0, r.height - innerHeight));
      await new Promise((done) => setTimeout(done, 2200));
      if (${WHOLE.includes(chapter)}) return { x: 0, y: 0, width: innerWidth, height: innerHeight };
      const { x, y, width, height } = c.querySelector("[data-slot]").getBoundingClientRect();
      // A tenth more all round, for what reaches past the slot: a shadow, a
      // splitter. teardown.css lays it out by the same tenth.
      return { x: x - width / 10, y: y - height / 10, width: width * 1.2, height: height * 1.2 };
    })()`);
    // The whole window, cut to the clip here: asked for a clip that reaches
    // past the window, Chrome shrinks the picture to fit it in.
    const { data } = await send("Page.captureScreenshot", { format: "png" });
    const px = (n) => Math.round(n * scale);
    const box = { left: px(clip.x), top: px(clip.y), right: px(clip.x + clip.width), bottom: px(clip.y + clip.height) };
    const seen = { left: Math.max(0, box.left), top: Math.max(0, box.top), right: Math.min(px(width), box.right), bottom: Math.min(px(height), box.bottom) };
    const whole = WHOLE.includes(chapter);
    const cut = await sharp(Buffer.from(data, "base64"))
      .extract({ left: seen.left, top: seen.top, width: seen.right - seen.left, height: seen.bottom - seen.top })
      .extend({ left: seen.left - box.left, top: seen.top - box.top, right: box.right - seen.right, bottom: box.bottom - seen.bottom, background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .png()
      .toBuffer();
    // The road's grain is all in how much of the page shows through it, which
    // is what a webp keeps worst: smaller, it goes, and the light stays.
    const png = whole ? await sharp(cut).resize({ width: Math.min(960, Math.round(width * scale * 0.6)) }).blur(2).png().toBuffer() : cut;
    let webp;
    for (const quality of [80, 70, 60, 50, 40]) {
      webp = await sharp(png).webp({ quality, alphaQuality: whole ? 95 : 80, effort: 6 }).toBuffer();
      if (webp.length <= LIMIT) break;
    }
    if (webp.length > LIMIT) throw new Error(`${chapter}-${size}: ${webp.length} bytes even at the lowest quality.`);
    await writeFile(new URL(`${chapter}-${size}.webp`, out), webp);
    console.log(`${chapter}-${size}: ${Math.round(clip.width)} x ${Math.round(clip.height)}, ${webp.length} bytes`);
  }
  close();
}

// A Chrome each: a tab behind another one is hidden, and draws nothing.
async function inChrome(size) {
  const profile = await mkdtemp(join(tmpdir(), "teardown-posters-"));
  const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars"], { stdio: "ignore" });
  try {
    let port;
    for (let i = 0; i < 150 && !port; i++) {
      await sleep(200);
      port = await readFile(join(profile, "DevToolsActivePort"), "utf8").then((text) => text.split("\n")[0], () => null);
    }
    if (!port) throw new Error("Chrome did not open its DevTools port.");
    await take(port, size);
  } finally {
    proc.kill();
    await sleep(500);
    await rm(profile, { recursive: true, force: true });
  }
}

await mkdir(out, { recursive: true });
await Promise.all(SIZES.map(inChrome));
