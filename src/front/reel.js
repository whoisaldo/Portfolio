// src/front/reel.js: the opening, played by the scroll until the cars can be
// drawn.
//
// The first thing most readers do is scroll, and what they scroll into is the
// S4 coming apart. That needs three.js, two cars and a graphics driver's
// say-so, which is half a second at best and several on a phone. Until the
// scene is up (useStory.js) this stands in for it, in two steps, each at the
// size and in the place the cars would be:
//
//   the still that the page opens on goes where the cars would, whole, from
//   the first pixel scrolled;
//
//   a film of the opening (scripts/film-reel.mjs), which needs only a video
//   decoder, starts over it in the same pose, and is played by the scroll.
//
// The cars take over from whichever it is, as it stands.
//
// It needs none of the page's own script. The homepage's HTML starts it, over
// the copy of the page it comes with (scripts/static-pages.mjs), and it goes
// on over the page React puts in that one's place.
import tallUrl from "../assets/front/reel-tall.bin?url";
import wideUrl from "../assets/front/reel-wide.bin?url";
import { NAMES, PLACES, SHORT, STEPS, WIDEST, frameAt } from "./reel-frames";
import { ease, follow, placeOf, stateAt, stepsOf } from "./story";

// Frames decoded ahead of the one on show: enough for a flick of the wheel,
// and for a codec that sends them out of order.
const AHEAD = 7;
// The names of the parts come up once they are this far through (useStory.js
// has the same for the cars).
const NAMED_FROM = 1.24;
const HALF = 1.6;
// The most of it a second shows. A reader's scroll is slower than this, so it
// is only for one that starts late, which then still sees it happen.
const FASTEST = 75;
// What a canvas draws first is some frames in reaching the screen, and nothing
// says when it has. So the film's first frame is drawn where the still is, too
// faintly to see, for this long, and then in full for a few frames, before the
// still makes way for it.
const COVER_MS = 150;
const FAINT = 0.02;

const VERTEX = `#version 300 es
  in vec2 at;
  void main() { gl_Position = vec4(at, 0.0, 1.0); }`;
// Each frame has a scale of its own, so where a point of the page is in it is
// worked out in metres from what the camera looks at. It is the picture, over
// how solid it is.
const FRAGMENT = `#version 300 es
  precision highp float;
  uniform sampler2D uFrame;
  uniform vec4 uPage;  // the middle of the slot, and a metre, in this canvas's pixels; its height
  uniform vec4 uFilm;  // a frame's width, height, and its middle's place in it
  uniform float uMetre;  // in the frame's own pixels
  uniform float uShow;
  out vec4 color;
  void main() {
    vec2 at = (vec2(gl_FragCoord.x, uPage.w - gl_FragCoord.y) - uPage.xy) / uPage.z * uMetre + uFilm.zw;
    vec2 inside = step(vec2(0.5), at) * step(at, uFilm.xy - 0.5);
    vec2 uv = at / uFilm.xy * vec2(1.0, 0.5);
    float solid = texture(uFrame, uv + vec2(0.0, 0.5)).r;
    // (Next to nothing is the codec's own noise.)
    solid = solid < 0.012 ? 0.0 : solid;
    color = vec4(min(texture(uFrame, uv).rgb, vec3(solid)), solid) * inside.x * inside.y * uShow;
  }`;

function program(gl) {
  const made = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]]) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(made, shader);
  }
  gl.linkProgram(made);
  return made;
}

/** Once `made` is built, without waiting on the driver for it. */
async function built(gl, made) {
  const parallel = gl.getExtension("KHR_parallel_shader_compile");
  while (parallel && !gl.isContextLost() && !gl.getProgramParameter(made, parallel.COMPLETION_STATUS_KHR)) await new Promise((go) => setTimeout(go, 8));
}

/** The film as it comes: `head`, a promise of what it says of itself, and
 *  `part(n)`, the nth thing to decode, or null while it is still on its way. */
function readFilm(response, more) {
  let bytes = new Uint8Array(0);
  let got = 0;
  let head = null;
  let starts = [];
  const opened = (async () => {
    const reply = await response;
    if (!reply.ok) throw new Error(`${reply.url}: ${reply.status}`);
    bytes = new Uint8Array(Number(reply.headers.get("Content-Length")) || 2 ** 19);
    const reader = reply.body.getReader();
    let tell;
    const known = new Promise((go) => (tell = go));
    const rest = (async () => {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        if (got + value.length > bytes.length) {
          const longer = new Uint8Array(Math.max(bytes.length * 2, got + value.length));
          longer.set(bytes);
          bytes = longer;
        }
        bytes.set(value, got);
        got += value.length;
        if (!head && got > 4) {
          const long = new DataView(bytes.buffer).getUint32(0, true);
          if (got >= 4 + long) {
            head = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + long)));
            let at = 4 + long;
            starts = head.parts.map(([, size]) => (at += size) - size);
            tell(head);
          }
        }
        more();
      }
    })();
    // A film that breaks off is played as far as it goes.
    rest.catch(() => {});
    return Promise.race([known, rest.then(() => known)]);
  })();
  return {
    head: opened,
    part: (n) => (head && starts[n] + head.parts[n][1] <= got ? bytes.subarray(starts[n], starts[n] + head.parts[n][1]) : null),
  };
}

const boxOf = (el) => el.getBoundingClientRect();

let playing = null;

/** Starts it, once, and returns it, or null in a window it is not for. `film`
 *  is a promise of the response, if the page has asked for it, or is about
 *  to. */
export function play(film = null) {
  if (!playing) {
    const started = start(film);
    playing = started?.over() ? null : started;
    // Its body is read once: the next visit to the page asks for its own.
    if (window.early) delete window.early.film;
  }
  return playing;
}

/** The one that is playing, if one is. */
export const reel = () => playing;

function start(film) {
  const tall = window.innerWidth < window.innerHeight * 0.86;
  const root = document.documentElement;
  // (Or this has come too late, and the cars are up, or the reader elsewhere.)
  if (window.innerHeight <= SHORT || document.querySelector(".td")?.dataset.stage !== "wait") {
    delete root.dataset.film;
    return null;
  }
  root.dataset.film = "";

  const canvas = document.createElement("canvas");
  canvas.className = "td-canvas td-reel";
  canvas.ariaHidden = "true";
  const gl = typeof VideoDecoder === "undefined" || window.innerWidth > window.innerHeight * WIDEST ? null : canvas.getContext("webgl2", { alpha: true, antialias: false, depth: false, premultipliedAlpha: true });
  // (Its size is the page's to measure by, film or none.)
  document.body.append(canvas);

  let over = false;
  let raf = 0;
  let decoder = null;
  let head = null;
  let fed = 0;
  // The frames decoded and not yet drawn, by which they are.
  const kept = new Map();
  // The last frame out of the decoder. They come in order.
  let out = -1;
  // How far into the film the page is shown to be.
  let shown = 0;
  let before = 0;

  const wake = () => {
    if (!raf && !over) raf = requestAnimationFrame(tick);
  };
  // The still goes on without it, from where the page is.
  const noFilm = () => {
    if (decoder && decoder.state !== "closed") decoder.close();
    decoder = null;
    head = null;
    kept.forEach((frame) => frame.close());
    kept.clear();
    onIt?.close();
    onIt = null;
    held = -1;
    shown = 0;
    if (covered && !over && page) page.board.dataset.on = "false";
    covered = false;
    canvas.style.visibility = "hidden";
    // Let go of once the cars have settled in: the browser finishes all it has
    // given the graphics card first, and waits for that.
    if (gl) setTimeout(() => gl.getExtension("WEBGL_lose_context")?.loseContext(), 6000);
    wake();
  };
  const stop = () => {
    if (over) return;
    over = true;
    playing = null;
    cancelAnimationFrame(raf);
    watch.disconnect();
    for (const [name, on] of listening) removeEventListener(name, on);
    delete root.dataset.reel;
    delete root.dataset.film;
    noFilm();
    canvas.remove();
    double?.remove();
    page = null;
  };

  // --- The film ---
  // The frame on the texture, and which that is.
  let onIt = null;
  let held = -1;
  let place = null;
  const upload = (frame) => {
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, frame);
    if (onIt !== frame) onIt?.close();
    onIt = frame;
  };
  const begin = () => {
    decoder.configure({ codec: head.codec, codedWidth: head.width, codedHeight: head.height * 2, description: Uint8Array.from(atob(head.setup), (c) => c.charCodeAt(0)), optimizeForLatency: true });
    fed = 0;
    out = -1;
  };
  // As much as is wanted soon, of what has come.
  let part = () => null;
  const feed = () => {
    if (over || !decoder || decoder.state !== "configured") return;
    const wanted = Math.min(PLACES.length - 1, Math.ceil(shown) + AHEAD);
    while (fed < head.parts.length && head.parts.slice(0, fed).filter(([frame]) => frame <= wanted).length <= wanted) {
      const data = part(fed);
      if (!data) return;
      decoder.decode(new EncodedVideoChunk({ type: fed === 0 ? "key" : "delta", timestamp: head.parts[fed][0] * 1000, data }));
      fed++;
      // The last few are held back until it is told there are no more.
      if (fed === head.parts.length) decoder.flush().catch(() => {});
    }
  };
  async function open() {
    const made = program(gl);
    const read = readFilm(film ?? fetch(tall ? tallUrl : wideUrl), feed);
    part = read.part;
    const [says] = await Promise.all([read.head, built(gl, made)]);
    const { supported } = await VideoDecoder.isConfigSupported({ codec: says.codec, codedWidth: says.width, codedHeight: says.height * 2 });
    if (over) return;
    if (!supported) throw new Error(`no decoder for ${says.codec}`);
    gl.useProgram(made);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(made, "at");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [name, value] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, name, value);
    place = Object.fromEntries(["uPage", "uFilm", "uMetre", "uShow"].map((name) => [name, gl.getUniformLocation(made, name)]));
    head = says;
    decoder = new VideoDecoder({
      output(frame) {
        const n = Math.round(frame.timestamp / 1000);
        out = n;
        // Behind the page already.
        if (over || n < Math.floor(shown)) return frame.close();
        kept.get(n)?.close();
        kept.set(n, frame);
        wake();
      },
      error: noFilm,
    });
    begin();
    feed();
    wake();
  }
  if (gl) open().catch(noFilm);

  // --- The page ---
  // React puts its own in the place of the one that came with the HTML.
  let page = null;
  const find = () => {
    if (page?.el.isConnected) return page;
    const el = document.querySelector(".td");
    const sections = el ? [...el.querySelectorAll("[data-chapter]")].slice(0, 3) : [];
    if (sections.length < 3) return null;
    page = {
      el,
      sections,
      slots: sections.slice(0, 2).map((section) => section.querySelector("[data-slot]")),
      still: el.querySelector(".td-hero .td-poster"),
      words: el.querySelector(".td-hero-words"),
      board: el.querySelector('[data-labels="parts"]'),
      labels: [...el.querySelectorAll('[data-labels="parts"] [data-piece]')],
    };
    return page;
  };

  // Where the cars are on the page, `to` of the way from the one chapter to the
  // next, as scene.js frames them: the middle of the slot, and how many of its
  // pixels a metre is when `w` by `h` metres of them fill it.
  const stand = (slots, to, state) => {
    const [a, b] = slots;
    const t = ease(Math.min(1, to));
    const mix = (key) => a[key] + (b[key] - a[key]) * t;
    return { x: mix("left") + mix("width") / 2, y: mix("top") + mix("height") / 2, metre: Math.min(mix("width") / state.w, mix("height") / state.h) };
  };
  const whole = stateAt(NAMES, STEPS, 0, tall);

  // The still, off the page and over the window as the cars' canvas is. On the
  // page the browser would have scrolled it already whenever this put it back.
  let double = null;
  const stay = (still, x, y, size) => {
    if (!double) {
      if (!still.complete || !still.naturalWidth) return;
      double = new Image();
      double.className = "td-still";
      double.alt = "";
      double.decoding = "sync";
      double.src = still.currentSrc;
      canvas.before(double);
    }
    const { offsetWidth: w, offsetHeight: h } = still;
    Object.assign(double.style, { width: `${w}px`, height: `${h}px`, transform: `translate(${(x - (w * size) / 2).toFixed(1)}px, ${(y - (h * size) / 2).toFixed(1)}px) scale(${size.toFixed(4)})` });
    root.dataset.reel = "still";
  };

  // Since when the film has been there, how many frames since then it has been
  // drawn to be seen, and whether the still has made way.
  let since = 0;
  let strong = 0;
  let covered = false;

  function tick(now) {
    raf = 0;
    const at = !over && find();
    if (!at) return;
    const width = window.innerWidth;
    // (A phone's, with its browser's bars away: the cars' own canvas is that.)
    const view = canvas.clientHeight;
    const boxes = at.sections.map((section) => {
      const { top, height } = boxOf(section);
      return { top, height };
    });
    const steps = stepsOf(boxes, view);
    // Turned on its side, or laid out as a short window is.
    if (width < view * 0.86 !== tall || steps[1]?.kind !== "hold") return stop();
    const to = placeOf(boxes, view);
    const slots = at.slots.map(boxOf);
    const dt = Math.min(50, before ? now - before : 16);
    before = now;

    const target = frameAt(Math.min(to, PLACES.at(-1)));
    // (Once it is seen to be there, and as it comes.)
    if (covered) shown = Math.min(follow(shown, target, dt), shown + (FASTEST * dt) / 1000, Math.max(out, Math.floor(shown)));
    const n = Math.floor(shown + 0.001);
    if (place && head) {
      // Gone back to one that was let go: from the start again, which is soon
      // decoded.
      if (n < held && n <= out && !kept.has(n)) {
        decoder.reset();
        begin();
      }
      feed();
      // The one wanted, or on the way back to it the latest before it.
      const latest = Math.max(-1, ...[...kept.keys()].filter((k) => k <= n));
      if (latest >= 0 && latest !== held && (latest > held || latest === n)) {
        upload(kept.get(latest));
        kept.delete(latest);
        held = latest;
      }
      for (const [k, frame] of kept) {
        if (k > n) continue;
        frame.close();
        kept.delete(k);
      }
    }

    // At rest at the top the still is the sharper of the two.
    const away = to > 0.0005 || n > 0;
    if (held >= 0) {
      const state = stateAt(NAMES, STEPS, PLACES[held], tall);
      if ((away || !covered) && to < 3) draw(at, stand(slots, to, state), state, width, slots[1], to);
      else gl.clear(gl.COLOR_BUFFER_BIT);
      if (there) since ||= now;
      if (!covered && since && now - since > COVER_MS) covered = strong++ >= 3;
    }
    if (!away) delete root.dataset.reel;
    else if (covered) root.dataset.reel = "film";
    if (away && !covered) {
      const { x, y, metre } = stand(slots, to, whole);
      stay(at.still, x, y, metre / stand([slots[0], slots[0]], 0, whole).metre);
    }
    if (to < 1) at.words.style.setProperty("--gone", to.toFixed(3));
    if ((head && covered && (Math.abs(target - shown) > 0.001 || held !== n)) || (held >= 0 && !covered)) wake();
    else before = 0;
  }

  // Whether the car is on the canvas. The first few frames a browser is given
  // of a film can come out empty, while it sets up how it reads them, and
  // nothing says so. So a point of the car is read back, a frame or two later
  // and without waiting for it, until there is something there.
  let there = false;
  let asked = null;
  const pixel = gl?.createBuffer();
  function look(x, y) {
    if (there) return;
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, pixel);
    if (!asked) {
      gl.bufferData(gl.PIXEL_PACK_BUFFER, 4, gl.STREAM_READ);
      gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, 0);
      asked = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
    } else if (gl.getSyncParameter(asked, gl.SYNC_STATUS) === gl.SIGNALED) {
      const color = new Uint8Array(4);
      gl.getBufferSubData(gl.PIXEL_PACK_BUFFER, 0, color);
      gl.deleteSync(asked);
      asked = null;
      there = color[3] >= 255 * FAINT * 0.75;
      if (!there) upload(onIt);
    }
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null);
  }

  // As sharp as the film is worth. Returns how many pixels there are to one of
  // the page's.
  function fit() {
    const ratio = Math.min(devicePixelRatio || 1, 1.5);
    const [w, h] = [canvas.clientWidth, canvas.clientHeight].map((n) => Math.round(n * ratio));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      gl.viewport(0, 0, w, h);
    }
    return ratio;
  }
  function draw(at, { x, y, metre }, state, width, slot, to) {
    const ratio = fit();
    gl.uniform4f(place.uPage, x * ratio, y * ratio, metre * ratio, canvas.height);
    gl.uniform4f(place.uFilm, head.width, head.height, head.width / 2, head.middle);
    gl.uniform1f(place.uMetre, head.scales[held]);
    gl.uniform1f(place.uShow, covered || strong ? 1 : FAINT);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    // The S4's side.
    look(Math.round((x + (state.x4 - state.tx) * metre) * ratio), Math.round(canvas.height - y * ratio));

    // The names of the parts, where the parts are.
    const named = covered && to > NAMED_FROM && to <= 2 && held > frameAt(NAMED_FROM);
    if (at.board.dataset.on !== String(named)) at.board.dataset.on = named;
    if (!named) return;
    at.board.dataset.half = to < HALF ? "1" : "2";
    for (const label of at.labels) {
      const [across, down] = head.labels[label.dataset.piece][held];
      const edge = Math.min(width - 16, slot.left + slot.width);
      const left = Math.min(Math.max(x + across * metre, 16), Math.max(16, edge - label.offsetWidth));
      label.style.translate = `${left.toFixed(1)}px ${(y + down * metre).toFixed(1)}px`;
    }
  }

  const listening = [["scroll", wake], ["resize", wake]];
  for (const [name, on] of listening) addEventListener(name, on, { passive: true });
  // React's page takes the place of the one that came with the HTML between two
  // frames, and has to be as that was by the second.
  const watch = new MutationObserver(() => {
    if (!page || page.el.isConnected) return;
    tick(performance.now());
    // And once more when it has settled: nothing else would, if that was too
    // soon to say where it is scrolled to.
    wake();
  });
  watch.observe(document.body, { childList: true });
  tick(performance.now());

  return {
    stop,
    over: () => over,
    /** The place of what is on the page now. */
    at: () => (covered && root.dataset.reel ? PLACES[held] : 0),
  };
}
