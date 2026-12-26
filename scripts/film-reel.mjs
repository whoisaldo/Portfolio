// scripts/film-reel.mjs: the homepage's opening, filmed.
//
// A reader starts to scroll before the cars can have come, however quick they
// are, so until then the page plays a film of what they would be doing, by the
// scroll (src/front/reel.js). It is taken from the page's own scene, posed at
// each of the places in src/front/reel-frames.js, so the cars take over from
// it where it stands. Twice, for a window wider than it is tall and for a
// phone's (story.js draws them apart).
//
//   npm run home:reel        writes src/assets/front/reel-{wide,tall}.bin
//
// Run it after any change to the cars, their poses in the first two chapters
// or their light, as teardown:posters is. Needs ffmpeg with libx264, and
// Chrome on this machine's GPU (CHROME names another binary than macOS's).
//
// A frame is the picture, its see-through part already taken off it, over how
// solid it is, as one film twice as tall: no codec all browsers have keeps
// the two together. The file is a length, that much JSON, and the film's
// parts in the order they are decoded.
import { spawn, spawnSync } from "node:child_process";
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";
import { createServer } from "vite";
import { NAMED } from "../src/front/named.js";
import { NAMES, PLACES, STEPS } from "../src/front/reel-frames.js";
import { ease, stateAt } from "../src/front/story.js";
import { madeFrom } from "./reel/made-from.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));
const CHROME = process.env.CHROME ?? "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";
const only = process.argv[2];

// A window of each shape: its size in pixels, how far down it the middle of
// what the camera looks at is, and the size of the first two chapters' slots
// in it (teardown.css), which say how large the cars are. There is more room
// under the middle than over it for the S6, which leaves that way, and more to
// the sides than either has, for a window as wide as WIDEST in reel-frames.js
// and for a phone whose browser's bars take its height: the cars are smaller
// there, and there is more to see round them.
const SHAPES = {
  wide: { width: 2112, height: 1008, middle: 440, slots: [[0.86 * 1760, 0.52 * 800], [0.88 * 1760, 0.71 * 800]] },
  tall: { width: 992, height: 1040, middle: 352, slots: [[638, 524], [740, 538]] },
};
// How hard it is packed: x264's, less being better.
const CRF = 29;

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function openStage() {
  const server = await createServer({ root, server: { port: 0, host: "127.0.0.1", hmr: false }, logLevel: "error" });
  await server.listen();
  const profile = mkdtempSync(join(tmpdir(), "reel-"));
  const chrome = spawn(CHROME, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run", "--hide-scrollbars", "about:blank"], { stdio: "ignore" });
  const portFile = join(profile, "DevToolsActivePort");
  while (!existsSync(portFile)) await sleep(50);
  await sleep(150);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const page = (await (await fetch(`http://127.0.0.1:${port}/json`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((go) => ws.addEventListener("open", go));
  const waiting = new Map();
  ws.addEventListener("message", ({ data }) => {
    const message = JSON.parse(data);
    waiting.get(message.id)?.(message);
    waiting.delete(message.id);
  });
  let id = 0;
  const send = (method, params = {}) => new Promise((done) => {
    waiting.set(++id, done);
    ws.send(JSON.stringify({ id, method, params }));
  });
  const evaluate = async (expression) => {
    const { result } = await send("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  };
  await send("Emulation.setDeviceMetricsOverride", { width: 1800, height: 1200, deviceScaleFactor: 2, mobile: false });
  await send("Page.navigate", { url: `http://127.0.0.1:${server.httpServer.address().port}/scripts/reel/index.html` });
  for (let i = 0; i < 600; i++) {
    const title = await evaluate("document.title").catch(() => "");
    if (title === "ready") break;
    if (title === "failed" || i === 599) throw new Error("film-reel: the scene did not come up");
    await sleep(100);
  }
  return {
    evaluate,
    async close() {
      chrome.kill();
      await server.close();
      await sleep(500);
      rmSync(profile, { recursive: true, force: true, maxRetries: 5 });
    },
  };
}

/** The moments of one shape: each `{ scale, rgb, labels }`, how many pixels a
 *  metre is in it, the two halves, one over the other, and where the named
 *  parts are, in metres from what the camera looks at. */
async function film(stage, name, { width, height, middle, slots }) {
  const tall = name === "tall";
  const frames = [];
  for (const place of PLACES) {
    const state = stateAt(NAMES, STEPS, place, tall);
    const on = ease(Math.min(1, place));
    const [w, h] = [0, 1].map((k) => slots[0][k] + (slots[1][k] - slots[0][k]) * on);
    const scale = Math.min(w / state.w, h / state.h);
    const { png, labels } = await stage.evaluate(`pose(${JSON.stringify({ width, height, middle, place, tall, scale, labels: NAMED.map(({ piece, at }) => [piece, at.split(",").map(Number)]) })})`);
    const { data } = await sharp(Buffer.from(png, "base64")).resize(width, height, { kernel: "lanczos3" }).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    const n = width * height;
    const rgb = Buffer.alloc(n * 6);
    for (let i = 0; i < n; i++) {
      const solid = data[i * 4 + 3];
      for (let k = 0; k < 3; k++) {
        rgb[i * 3 + k] = Math.round((data[i * 4 + k] * solid) / 255);
        rgb[(n + i) * 3 + k] = solid;
      }
    }
    frames.push({ scale, rgb, labels: labels.map(([x, y]) => [(x - width / 2) / scale, (y - middle) / scale].map((m) => Math.round(m * 1000) / 1000)) });
  }
  return frames;
}

function run(command, args, input) {
  const { status, stdout, stderr } = spawnSync(command, args, { input, maxBuffer: 2 ** 31 - 1 });
  if (status !== 0) throw new Error(`${command}: ${stderr}`);
  return stdout;
}

/** An mp4 box's contents, by the path of names to it. */
function box(bytes, [name, ...rest], skip = {}) {
  for (let at = 0; at + 8 <= bytes.length; ) {
    const size = bytes.readUInt32BE(at);
    if (bytes.toString("latin1", at + 4, at + 8) === name) {
      const inside = bytes.subarray(at + 8 + (skip[name] ?? 0), at + size);
      return rest.length ? box(inside, rest, skip) : inside;
    }
    at += size;
  }
  throw new Error(`film-reel: no ${name} in the film`);
}

function pack(name, { width, height, middle }, frames) {
  const dir = mkdtempSync(join(tmpdir(), "reel-film-"));
  try {
    const mp4 = join(dir, "film.mp4");
    const colors = ["-color_primaries", "bt709", "-color_trc", "bt709", "-colorspace", "bt709", "-color_range", "tv"];
    run("ffmpeg", [
      "-hide_banner", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", `${width}x${height * 2}`, "-r", "30", "-i", "-",
      "-vf", "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p", ...colors,
      // One part that stands alone, and every other from those before it.
      "-c:v", "libx264", "-preset", "veryslow", "-crf", String(CRF), "-g", "999", "-bf", "2", "-movflags", "+faststart", mp4,
    ], Buffer.concat(frames.map(({ rgb }) => rgb)));
    const bytes = readFileSync(mp4);
    const { packets } = JSON.parse(run("ffprobe", ["-v", "error", "-select_streams", "v", "-show_packets", "-show_entries", "packet=pts,pos,size", "-of", "json", mp4]));
    // (A sample entry's own fields come before the boxes in it.)
    const avcc = box(bytes, ["moov", "trak", "mdia", "minf", "stbl", "stsd", "avc1", "avcC"], { stsd: 8, avc1: 78 });
    const step = Math.min(...packets.map(({ pts }) => pts).filter((pts) => pts > 0));
    const first = Math.min(...packets.map(({ pts }) => pts));
    const head = {
      from: madeFrom(name === "tall"),
      codec: `avc1.${avcc.subarray(1, 4).toString("hex")}`,
      setup: avcc.toString("base64"),
      width,
      height,
      middle,
      scales: frames.map(({ scale }) => Math.round(scale * 1000) / 1000),
      labels: Object.fromEntries(NAMED.map(({ piece }, i) => [piece, frames.map(({ labels }) => labels[i])])),
      // Which frame each part shows, and how long it is.
      parts: packets.map(({ pts, size }) => [Math.round((pts - first) / step), Number(size)]),
    };
    const text = Buffer.from(JSON.stringify(head));
    const length = Buffer.alloc(4);
    length.writeUInt32LE(text.length);
    const file = Buffer.concat([length, text, ...packets.map(({ pos, size }) => bytes.subarray(Number(pos), Number(pos) + Number(size)))]);
    writeFileSync(join(root, `src/assets/front/reel-${name}.bin`), file);
    console.log(`reel-${name}.bin: ${frames.length} frames of ${width} by ${height}, ${Math.round(file.length / 1024)} KB`);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

const stage = await openStage();
try {
  for (const [name, shape] of Object.entries(SHAPES)) if (!only || only === name) pack(name, shape, await film(stage, name, shape));
} finally {
  await stage.close();
}
process.exit(0);
