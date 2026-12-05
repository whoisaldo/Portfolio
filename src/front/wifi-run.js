// src/front/wifi-run.js: runs "Break the Wi-Fi" (src/front/WifiFigure.jsx)
// once its section comes near: loads the two engines, the app's frame
// reassembly from 0.3.4 and from 0.3.6 (scripts/wifi-sim), starts them on the
// same seed and network, and moves both iPads on together in simulated time
// while the figure asks it to run. Each draw moves the screens' desktops to
// the moment of the last frame each side could show, draws each side's trace
// and reports its numbers when their text changes. Its own chunk, with the
// engines' files, so a page that never scrolls near it fetches none of it.
import beforeUrl from "../assets/wifi-sim/before.wasm?url";
import afterUrl from "../assets/wifi-sim/after.wasm?url";
import { loadEngine } from "./wifi-engine";
import { advanceSide, clockText, glideAt, isRestoring, newSide, newTally, numbersOf } from "./wifi-model";

// Both iPads draw their random choices from this seed.
const SEED = 1;
// The most simulated time one drawn frame moves on, in us.
const MOST_STEP = 100_000;
// What a reader who asks for less motion is shown, still, before Play.
const STILL_RUN = 20_000_000;
// How much of the past each trace shows, and below 640px wide.
const TRACE = 5_000_000;
const TRACE_NARROW = 2_500_000;
const FRAME = 1_000_000 / 60;

const COLORS = { shown: "rgb(236 234 228 / 0.55)", keyframe: "#fcee0a", lost: "rgb(255 93 93 / 0.7)" };

/**
 * Starts both engines. `sides` are the two iPads' elements ({ window, clock,
 * pill, trace }), left first; `still` runs the first 20 s at once. Resolves
 * to the controls, or rejects if an engine cannot load.
 */
export async function startRun({ sides, loss, held, still, onNumbers }) {
  const engines = await Promise.all([loadEngine(beforeUrl), loadEngine(afterUrl)]);
  for (const engine of engines) engine.start(SEED, loss, held);
  const state = engines.map(() => newSide());
  const narrow = window.matchMedia("(max-width: 639.98px)");
  let now = 0;
  let raf = 0;
  let last = 0;
  const drawn = sides.map(() => ({ glide: "", clock: "", restoring: null, numbers: "" }));

  const step = (to) => {
    now = to;
    engines.forEach((engine, i) => advanceSide(state[i], engine.advance(now), now));
  };

  const draw = () => {
    sides.forEach((el, i) => {
      const side = state[i];
      const seen = drawn[i];
      // The desktop as it was when the newest frame shown was captured.
      const glide = `${(glideAt(side.captured) * (42 / 46) * 100).toFixed(2)}% 0`;
      if (glide !== seen.glide) el.window.style.translate = seen.glide = glide;
      const clock = clockText(side.captured);
      if (clock !== seen.clock) el.clock.textContent = seen.clock = clock;
      const restoring = isRestoring(side);
      if (restoring !== seen.restoring) el.pill.hidden = !(seen.restoring = restoring);
      drawTrace(el.trace, side, narrow.matches ? TRACE_NARROW : TRACE);
    });
    const numbers = state.map(numbersOf);
    const text = JSON.stringify(numbers);
    if (text !== drawn.numbers) {
      drawn.numbers = text;
      onNumbers(numbers);
    }
  };

  const frame = (t) => {
    raf = requestAnimationFrame(frame);
    const dt = Math.min((t - last) * 1000, MOST_STEP);
    last = t;
    if (dt > 0) step(now + Math.round(dt));
    draw();
  };

  if (still) step(STILL_RUN);
  draw();
  const resize = new ResizeObserver(() => draw());
  sides.forEach((el) => resize.observe(el.trace));

  return {
    setRunning(on) {
      if (on && !raf) {
        last = performance.now();
        raf = requestAnimationFrame(frame);
      } else if (!on && raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    },
    /** New network settings, at once; the numbers start again from now. */
    setNetwork(nextLoss, nextHeld) {
      for (const engine of engines) engine.setNetwork(nextLoss, nextHeld);
      for (const side of state) side.tally = newTally(now);
      draw();
    },
    stop() {
      cancelAnimationFrame(raf);
      raf = 0;
      resize.disconnect();
    },
  };
}

/** The last `span` of frames, newest at the right, one thin bar each. */
function drawTrace(canvas, side, span) {
  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  const w = Math.round(canvas.clientWidth * ratio);
  const h = Math.round(canvas.clientHeight * ratio);
  if (!w || !h) return;
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  const ctx = canvas.getContext("2d");
  ctx.clearRect(0, 0, w, h);
  const bar = Math.max(1, Math.floor(((w * FRAME) / span) * 0.6));
  const short = Math.round(10 * ratio);
  for (const f of side.frames) {
    const x = Math.round(w - ((side.now - f.captured) / span) * w);
    if (x <= 0) continue;
    const kind = !f.shown ? "lost" : f.keyframe ? "keyframe" : "shown";
    const tall = kind === "keyframe" ? h : short;
    ctx.fillStyle = COLORS[kind];
    ctx.fillRect(x - bar, h - tall, bar, tall);
  }
}
