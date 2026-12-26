// scripts/reel/stage.js: the homepage's own scene (src/three/teardown/), with
// nothing of the page round it, posed wherever scripts/film-reel.mjs asks.
import carsUrl from "../../src/assets/front/cars.bin.gz?url";
import { NAMES, STEPS } from "../../src/front/reel-frames.js";
import { stateAt } from "../../src/front/story.js";
import { mountTeardown } from "../../src/three/teardown/scene.js";

const canvas = document.getElementById("stage");
// The next frame, with the cars drawn in it: asked for a frame at a time, the
// scene takes none of them for how fast this machine is (governor.js), and does
// not draw any less sharply for the time a picture takes to be read.
const frame = () => {
  scene.wake();
  return new Promise((go) => requestAnimationFrame(go));
};
let posed = null;

/** The cars at `place`, `scale` pixels to the metre, on a canvas of that size
 *  with what the camera looks at `middle` down it: a PNG, as base64, and where
 *  each of `labels`, `[piece, nudge]`, is on it. */
window.pose = async ({ width, height, middle, place, tall, scale, labels }) => {
  if (canvas.style.width !== `${width}px` || canvas.style.height !== `${height}px`) {
    Object.assign(canvas.style, { width: `${width}px`, height: `${height}px` });
    // For the scene to hear of it.
    await frame();
    await frame();
  }
  const state = stateAt(NAMES, STEPS, place, tall);
  const [w, h] = [state.w * scale, state.h * scale];
  // What the scene would move, the parts' names in the page (scene.js).
  const named = labels.map(([piece, nudge]) => ({ piece, nudge, el: { offsetWidth: 0, style: {} } }));
  posed = { state: { ...state, lower: 0 }, slot: { x: (width - w) / 2, y: middle - h / 2, w, h }, labels: named };
  await frame();
  await frame();
  // Read in the turn it was drawn in, before the browser takes it.
  const picture = await new Promise((done) => canvas.toBlob(done, "image/png"));
  const url = await new Promise((done) => {
    const reader = new FileReader();
    reader.onload = () => done(reader.result);
    reader.readAsDataURL(picture);
  });
  return { png: url.slice(url.indexOf(",") + 1), labels: named.map(({ el }) => el.style.translate.split(" ").map(parseFloat)) };
};

const scene = mountTeardown(canvas, {
  mostRatio: 2,
  cars: (signal) => fetch(carsUrl, { signal }),
  at: () => ({ ground: "volt", six: true, early: true, past: () => false }),
  read: (now) => ({ now, state: null, screens: [], things: [], labels: [], px: 0, py: 0, float: 0, ...posed, moving: false }),
  onReady: () => (document.title = "ready"),
  onFail: () => (document.title = "failed"),
});
