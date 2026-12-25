// src/lib/intro-sfx.js: the intro's sound, played: what is written in
// intro-score.js, on the page's own clock, a few seconds ahead of the picture.
//
// It joins the ambient bus, so it follows the reader's volume and is heard by
// the analyser like anything else. Nothing here plays unless the film asks,
// and cancelIntroSfx() silences all of it on a skip.
import { audioContext } from "./audio";
import { ambientBus, dipSong, liftSong } from "./ambient";
import { CUT } from "./intro-cut";
import { RATE, createScore, noises } from "./intro-score";
import { engineTape } from "./engine-tape";

const AHEAD = 3.5; // seconds before it is wanted that a part is written
let playing = null;
let drawn = null; // what the worker has made, for as long as the page is open
let asked = false;

/** Have it all drawn, while there is time: behind the title (no context is
 *  opened for it). Once is enough. */
export function prepareIntroSfx() {
  noises();
  if (asked || typeof Worker === "undefined") return;
  asked = true;
  drawn = {};
  const into = drawn;
  const worker = new Worker(new URL("./intro-engine-worker.js", import.meta.url), { type: "module" });
  worker.onmessage = ({ data }) => { into[data.name] = data.samples; };
  worker.onerror = () => worker.terminate();
  engineTape().then((tape) => worker.postMessage({ rate: RATE, tape }));
}

/** `at(cue)` maps the song's timeline to the current Web Audio clock. */
export function scheduleIntroSfx(at, condensed = false) {
  const ac = audioContext();
  const out = ambientBus();
  if (!ac || !out || ac.state !== "running") return;
  cancelIntroSfx();
  prepareIntroSfx();
  const bus = ac.createGain();
  bus.gain.value = 0.8; // (with the song under it, short of the top)
  bus.connect(out);
  const score = createScore(ac, bus, at, { from: ac.currentTime + 0.02, drawn: drawn ?? {}, brief: condensed });
  // Everything stops for his eye, the song as well.
  dipSong(at(CUT.stop), at(CUT.drop), 0.5);
  const mine = { bus, live: score.live, timer: null };
  playing = mine;
  let next = 0;
  const pump = () => {
    if (playing !== mine) return;
    // (Two at most at a time: a part is a hundred nodes or so.)
    for (let n = 0; n < 2 && next < score.parts.length && at(score.parts[next][0]) < ac.currentTime + AHEAD; n++) score.parts[next++][1]();
    if (next < score.parts.length) mine.timer = setTimeout(pump, 120);
  };
  pump();
}

/** Silence everything scheduled, now. Used by skip. */
export function cancelIntroSfx() {
  if (!playing) return;
  const { bus, live, timer } = playing;
  playing = null;
  clearTimeout(timer);
  liftSong();
  const ac = audioContext();
  const t = ac ? ac.currentTime : 0;
  bus.gain.setTargetAtTime(0, t, 0.02);
  for (const node of live) {
    try { node.stop(t + 0.1); } catch { /* already stopped */ }
  }
  setTimeout(() => bus.disconnect(), 200);
}
