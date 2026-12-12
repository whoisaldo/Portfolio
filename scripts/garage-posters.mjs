// scripts/garage-posters.mjs: the homepage Garage's pictures, from its canvas.
//
// The stage (src/front/Garage.jsx) shows a picture of the scene at rest
// until the canvas has drawn it, so the picture has to be that frame. This
// opens the built page in Chrome, on the machine's GPU (it stops if Chrome
// falls back to software), once for each of the stage's three layouts at
// twice its largest size, waits for the cars at rest (reduced motion: no
// drift), and keeps what the canvas holds: src/assets/front/garage/*.webp,
// each under 90 KB, and their sizes in src/data/garage-posters.js. The
// phone's is drawn as a phone draws it, without the reflection
// (touch, and ?garage-poster to keep it at twice the size).
//
//   npm run build && npx vite preview --port 4173 &
//   npm run garage:posters -- http://127.0.0.1:4173
//
// Chrome is driven over its DevTools protocol directly, with nothing to
// install; CHROME names another binary than the usual macOS one.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import sharp from "sharp";

const base = (process.argv[2] ?? "http://127.0.0.1:4173").replace(/\/$/, "");
const chrome = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const root = new URL("..", import.meta.url);
const LIMIT = 90000;

// Each layout at the widest window that has it, at twice the pixels.
const LAYOUTS = [
  { name: "wide", width: 1440, touch: false },
  { name: "column", width: 1279, touch: false },
  { name: "phone", width: 639, touch: true },
];

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function launch() {
  const profile = await mkdtemp(join(tmpdir(), "garage-posters-"));
  const proc = spawn(chrome, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--no-default-browser-check", "--hide-scrollbars", "--window-size=1440,900"], { stdio: "ignore" });
  let port;
  for (let i = 0; i < 300 && !port; i++) {
    await sleep(200);
    port = await readFile(join(profile, "DevToolsActivePort"), "utf8").then((s) => s.split("\n")[0], () => null);
  }
  if (!port) throw new Error("Chrome did not open its DevTools port.");
  return {
    port,
    async close() {
      proc.kill();
      await sleep(500);
      await rm(profile, { recursive: true, force: true });
    },
  };
}

/** A page's DevTools session: send(method, params) and its result. */
async function open(port) {
  const target = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: "PUT" })).json();
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => {
    ws.onopen = resolve;
    ws.onerror = reject;
  });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (e) => {
    const msg = JSON.parse(e.data);
    if (!msg.id || !waiting.has(msg.id)) return;
    const { resolve, reject } = waiting.get(msg.id);
    waiting.delete(msg.id);
    if (msg.error) reject(new Error(msg.error.message));
    else resolve(msg.result);
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      waiting.set(++id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text);
    return r.result.value;
  };
  return { send, evaluate, close: () => ws.close() };
}

async function poster(port, { name, width, touch }) {
  const page = await open(port);
  try {
    await page.send("Emulation.setDeviceMetricsOverride", { width, height: 900, deviceScaleFactor: 2, mobile: false });
    await page.send("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }] });
    if (touch) await page.send("Emulation.setTouchEmulationEnabled", { enabled: true, maxTouchPoints: 5 });
    await page.send("Page.navigate", { url: `${base}/?garage-poster#bay` });
    let gpu = null;
    for (let i = 0; i < 300 && !gpu; i++) {
      await sleep(200);
      gpu = await page.evaluate(`document.querySelector('[aria-label="Turn the cars"]') && (() => { const g = document.createElement("canvas").getContext("webgl2"); const e = g && g.getExtension("WEBGL_debug_renderer_info"); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : "none"; })()`).catch(() => null);
    }
    if (!gpu || /swiftshader|llvmpipe|software|none/i.test(gpu)) throw new Error(`No GPU for the posters: ${gpu}`);
    const coarse = await page.evaluate(`matchMedia("(pointer: coarse)").matches`);
    if (coarse !== touch) throw new Error(`${name}: the pointer is not what the layout wants.`);
    await page.evaluate(`document.querySelector('[aria-label="Turn the cars"]').scrollIntoView({ block: "center" })`);
    // Live once the picture has gone and the canvas has faded in.
    let live = false;
    for (let i = 0; i < 900 && !live; i++) {
      await sleep(200);
      live = await page.evaluate(`(() => { const s = document.querySelector('section[aria-labelledby="garage"]'); const c = s.querySelector("canvas"); return !s.querySelector("picture") && c && !c.classList.contains("opacity-0"); })()`);
    }
    if (!live) throw new Error(`${name}: the canvas never took over.`);
    await sleep(1000);
    // A canvas gives back nothing once its frame is on screen, so the frame
    // is drawn again (a key's turn and back, at once under reduced motion)
    // and read in the same animation frame, after the scene has drawn it.
    const shot = await page.evaluate(`new Promise((resolve) => {
      const el = document.querySelector('[aria-label="Turn the cars"]');
      const c = el.querySelector("canvas");
      const key = (k) => el.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
      key("ArrowRight");
      setTimeout(() => {
        key("ArrowLeft");
        requestAnimationFrame(() => resolve({ url: c.toDataURL("image/png"), width: c.width, height: c.height, angle: el.getAttribute("aria-valuenow") }));
      }, 300);
    })`);
    if (shot.angle !== "28") throw new Error(`${name}: not at rest (${shot.angle}).`);
    const png = Buffer.from(shot.url.split(",")[1], "base64");
    const { info } = await sharp(png).raw().toBuffer({ resolveWithObject: true });
    if (info.width !== shot.width) throw new Error(`${name}: the canvas came back ${info.width} wide, not ${shot.width}.`);
    let webp;
    // The best colour that fits, then the edges' alpha a little coarser.
    search: for (const alphaQuality of [90, 70, 50])
      for (const quality of [82, 76, 70, 64, 58, 52, 46, 40, 34]) {
        webp = await sharp(png).webp({ quality, alphaQuality, effort: 6, smartSubsample: true }).toBuffer();
        if (webp.length <= LIMIT) {
          console.log(`${name}: quality ${quality}, alpha ${alphaQuality}`);
          break search;
        }
      }
    if (webp.length > LIMIT) throw new Error(`${name}: ${webp.length} bytes even at the lowest quality.`);
    await writeFile(new URL(`src/assets/front/garage/${name}.webp`, root), webp);
    console.log(`${name}: ${shot.width} x ${shot.height}, ${webp.length} bytes, on ${gpu}`);
    return { name, width: shot.width, height: shot.height };
  } finally {
    page.close();
  }
}

const chromeProc = await launch();
try {
  const made = [];
  for (const layout of LAYOUTS) made.push(await poster(chromeProc.port, layout));
  const lines = made.map(({ name, width, height }) => `  ${name}: { src: ${name}, width: ${width}, height: ${height} },`);
  await writeFile(
    new URL("src/data/garage-posters.js", root),
    `// Generated by npm run garage:posters (scripts/garage-posters.mjs): the
// homepage's two cars at rest, one picture a layout, from the live canvas.
${made.map(({ name }) => `import ${name} from "../assets/front/garage/${name}.webp";`).join("\n")}

export const posters = {
${lines.join("\n")}
};
`,
  );
} finally {
  await chromeProc.close();
}
