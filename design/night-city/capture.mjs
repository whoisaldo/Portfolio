// Local Vite review helper. Nothing here is imported by the application.
// Call render("desktop") or render("portrait") in a clean, muted dev tab.
import { CITY_IN, EYE_SLASH, REVEAL, SONG_START } from "../../src/lib/cues.js";
import { stage } from "../../src/world/stage.js";

export const sizes = {
  desktop: { width: 1920, height: 1080, bitrate: 23600000, viewport: [1536, 1028] },
  portrait: { width: 1080, height: 1920, bitrate: 19600000, viewport: [810, 1725] },
};
const fps = 48;
const total = Math.round((REVEAL - SONG_START) * fps);
const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function layers() {
  const root = document.querySelector(".night-film");
  const src = root?.querySelector(".film-art > canvas");
  const world = document.querySelector(".world-canvas");
  const roof = root?.querySelector(".night-poster picture img");
  const registration = root?.querySelector(".s4-registration");
  if (!src || !world || !roof || !registration || window.__intro?.path() !== "world") {
    throw Error("The full live film must be running in development");
  }
  return { root, src, world, roof, registration };
}

export function preflight(profile) {
  const { width, height } = sizes[profile];
  const { src, world } = layers();
  const activeH = world.height * Math.min(1, src.clientHeight / world.clientHeight);
  const native = Math.min(world.width / width, activeH / height, src.width / width, src.height / height) >= 1;
  return {
    viewport: [innerWidth, innerHeight],
    srcCss: [src.clientWidth, src.clientHeight],
    src: [src.width, src.height],
    worldCss: [world.clientWidth, world.clientHeight],
    world: [world.width, world.height],
    active: [world.width, activeH],
    native,
    aspect: Math.abs(src.clientHeight - (src.clientWidth * height) / width) < 1,
  };
}

// Keep the WebGL draw and the composite in one task. The browser is free
// to discard its drawing buffer once the page has presented the frame.
function composite(profile, info) {
  const { width, height } = sizes[profile];
  const { root, src, world, roof, registration } = layers();
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const g = canvas.getContext("2d", { alpha: false });
  g.imageSmoothingQuality = "high";
  const rect = roof.getBoundingClientRect();
  const [fx, fy] = getComputedStyle(roof)
    .objectPosition.split(" ")
    .map((v) => parseFloat(v) / 100);
  const zoom = Math.max(rect.width / roof.naturalWidth, rect.height / roof.naturalHeight);
  const dw = roof.naturalWidth * zoom,
    dh = roof.naturalHeight * zoom;
  const x = rect.left + (rect.width - dw) * fx;
  const y = rect.top + (rect.height - dh) * fy;
  const scale = width / src.clientWidth;
  const reg = new DOMMatrix(getComputedStyle(registration).transform);
  const activeH = info.sizes.active[1];
  return (song, index) => {
    const ui = stage.ui;
    stage.ui = 0;
    try {
      window.__intro.seek(song, true);
    } finally {
      stage.ui = ui;
    }
    const shot = root.dataset.cut;
    if (shot !== info.shots.at(-1)?.[0]) info.shots.push([shot, index]);
    g.fillStyle = "#030712";
    g.fillRect(0, 0, width, height);
    if (shot === "roof") {
      g.save();
      g.scale(scale, scale);
      g.translate(0, -src.offsetTop);
      g.drawImage(roof, x, y, dw, dh);
      g.transform(reg.a, reg.b, reg.c, reg.d, reg.e, reg.f);
      g.drawImage(registration, 0, 0);
      g.restore();
    }
    if (shot === "world" || (shot === "lunge" && song > EYE_SLASH && song < CITY_IN)) {
      g.drawImage(world, 0, (world.height - activeH) / 2, world.width, activeH, 0, 0, width, height);
    }
    g.drawImage(src, 0, 0, width, height);
    // The local review reel ends on black. The website hands the camera
    // straight to the portfolio and keeps the soundtrack playing.
    if (song > REVEAL - 0.63) {
      const p = Math.min(1, (song - REVEAL + 0.63) / 0.59);
      g.globalAlpha = p * p * (3 - 2 * p);
      g.fillStyle = "black";
      g.fillRect(0, 0, width, height);
      g.globalAlpha = 1;
    }
    return canvas;
  };
}

export async function render(profile, opts = {}) {
  if (!sizes[profile]) throw Error("Choose desktop or portrait");
  if (!window.VideoEncoder) throw Error("WebCodecs needs a supported secure context");
  const { width, height, bitrate } = sizes[profile];
  const { name = "night-city-" + profile + ".264", first = 0, count = total - first } = opts;
  if (!Number.isInteger(first) || !Number.isInteger(count) || first < 0 || count < 1 || first + count > total) {
    throw Error("Invalid frame range");
  }
  if (window.__clean && !window.__clean.done && !window.__clean.error) throw Error("Capture already in progress");
  const info = (window.__clean = {
    name,
    first,
    count,
    rate: fps,
    n: 0,
    frames: 0,
    bytes: 0,
    keys: 0,
    disorder: 0,
    shots: [],
    done: false,
  });
  let enc;
  try {
    const gate = document.querySelector(".entrance-start");
    if (gate && document.querySelector(".entrance-sound")?.ariaPressed !== "false")
      throw Error("Mute the review tab before rendering");
    gate?.click();
    for (let i = 0; i < 240 && !window.__intro; i++) await delay(50);
    if (!window.__intro) throw Error("Full cut unavailable");
    window.__intro.seek(SONG_START, true);
    const { roof, registration } = layers();
    await Promise.all([document.fonts.ready, roof.decode(), registration.decode(), window.__intro.ready()]);
    info.sizes = preflight(profile);
    if (!info.sizes.native || !info.sizes.aspect)
      throw Error("Insufficient native pixels or wrong aspect. " + JSON.stringify(info.sizes));
    const config = {
      codec: "avc1.640033",
      width,
      height,
      bitrate,
      framerate: fps,
      avc: { format: "annexb" },
      latencyMode: "quality",
      hardwareAcceleration: "prefer-hardware",
    };
    if (!(await VideoEncoder.isConfigSupported(config)).supported) throw Error("H.264 High 5.1 unavailable");
    info.config = config;
    const frame = composite(profile, info);
    const chunks = [];
    let last = -1;
    enc = new VideoEncoder({
      output(chunk) {
        if (chunk.timestamp <= last) info.disorder++;
        last = chunk.timestamp;
        info.bytes += chunk.byteLength;
        info.frames++;
        if (chunk.type === "key") info.keys++;
        const bytes = new Uint8Array(chunk.byteLength);
        chunk.copyTo(bytes);
        chunks.push(bytes);
      },
      error(err) {
        info.error = err.message;
      },
    });
    enc.configure(config);
    const started = performance.now();
    const micros = (n) => Math.round((n * 1e6) / fps);
    for (let n = 0; n < count; n++) {
      if (info.error || info.abort) throw Error(info.error || "Aborted");
      if (n % fps === 0) {
        const check = preflight(profile);
        if (JSON.stringify(check) !== JSON.stringify(info.sizes)) {
          throw Error("Viewport changed during capture");
        }
      }
      // Sample inside the shutter interval, just after its leading edge.
      const canvas = frame(SONG_START + (first + n + 0.05) / fps, n);
      const packet = new VideoFrame(canvas, { timestamp: micros(n), duration: micros(n + 1) - micros(n) });
      try {
        enc.encode(packet, { keyFrame: n % (fps * 2) === 0 });
      } finally {
        packet.close();
      }
      info.n++;
      if (enc.encodeQueueSize > 8) await new Promise((resolve) => enc.addEventListener("dequeue", resolve, { once: true }));
      else if (n % 5 === 0) await delay(0);
    }
    await enc.flush();
    if (info.frames !== count || info.disorder) throw Error("Missing or reordered output frames");
    const link = document.createElement("a");
    link.download = name;
    const url = URL.createObjectURL(new Blob(chunks, { type: "video/h264" }));
    link.href = url;
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    info.done = true;
    info.secs = (performance.now() - started) / 1000;
    return info;
  } catch (e) {
    info.error = e.message;
    throw e;
  } finally {
    if (enc && enc.state !== "closed") enc.close();
  }
}
