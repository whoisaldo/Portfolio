// Staged cel loader: prefers AVIF (30-56% smaller, identical pixel dimensions)
// with automatic WebP fallback, and fetches in timeline waves so the opening
// train starts immediately without choking audio or the 3D world.
import { tallRush } from "./registration.js";
import { createRelief, unpacked } from "./relief.js";
import crewAvif from "../../assets/Intro/crew.avif";
import crewWebp from "../../assets/Intro/crew.webp";
import crewTwoAvif from "../../assets/Intro/crew-two.avif";
import crewTwoWebp from "../../assets/Intro/crew-two.webp";
import dAvif from "../../assets/Intro/d.avif";
import dWebp from "../../assets/Intro/d.webp";
import lettering from "../../assets/Intro/night-title.svg";
import railsWebp from "../../assets/Intro/rails.webp";
import railsAvif from "../../assets/Intro/rails.avif";
import cabinWebp from "../../assets/Intro/cabin.webp";
import cabinAvif from "../../assets/Intro/cabin.avif";
import coachWebp from "../../assets/Intro/coach.webp";
import coachAvif from "../../assets/Intro/coach.avif";
import ncartWebp from "../../assets/Intro/ncart.webp";
import ncartAvif from "../../assets/Intro/ncart.avif";
import turnWebp from "../../assets/Intro/turn.webp";
import turnAvif from "../../assets/Intro/turn.avif";
import windowWebp from "../../assets/Intro/window.webp";
import windowAvif from "../../assets/Intro/window.avif";
import horizon from "../../assets/Intro/horizon.webp";
import marginsWebp from "../../assets/Intro/margins.webp";
import marginsAvif from "../../assets/Intro/margins.avif";
import handsWebp from "../../assets/Intro/hands.webp";
import handsAvif from "../../assets/Intro/hands.avif";
import vertigoWebp from "../../assets/Intro/vertigo.webp";
import vertigoAvif from "../../assets/Intro/vertigo.avif";
import diveWebp from "../../assets/Intro/dive.webp";
import diveAvif from "../../assets/Intro/dive.avif";
import plungeWebp from "../../assets/Intro/plunge.webp";
import plungeAvif from "../../assets/Intro/plunge.avif";
import promiseWebp from "../../assets/Intro/promise.webp";
import promiseAvif from "../../assets/Intro/promise.avif";
import plate from "../../assets/Intro/choom.svg?inline";
import slideWebp from "../../assets/Intro/slide.webp";
import slideAvif from "../../assets/Intro/slide.avif";
import lucyWebp from "../../assets/Intro/lucy.webp";
import lucyAvif from "../../assets/Intro/lucy.avif";
import lucyFaceWebp from "../../assets/Intro/lucy-portrait.webp";
import lucyFaceAvif from "../../assets/Intro/lucy-portrait.avif";
import plantWebp from "../../assets/Intro/plant.webp";
import plantAvif from "../../assets/Intro/plant.avif";
import chromeWebp from "../../assets/Intro/chrome.webp";
import chromeAvif from "../../assets/Intro/chrome.avif";
import vista from "../../assets/Intro/vista.webp";
import strideWebp from "../../assets/Intro/stride.webp";
import strideAvif from "../../assets/Intro/stride.avif";
import leapWebp from "../../assets/Intro/leap.webp";
import leapAvif from "../../assets/Intro/leap.avif";
import davidWebp from "../../assets/Intro/david.webp";
import davidAvif from "../../assets/Intro/david.avif";
import davidFaceWebp from "../../assets/Intro/david-portrait.webp";
import davidFaceAvif from "../../assets/Intro/david-portrait.avif";
import rushWebp from "../../assets/Intro/rush.webp";
import rushAvif from "../../assets/Intro/rush.avif";
import rushTallWebp from "../../assets/Intro/rush-portrait.webp";
import rushTallAvif from "../../assets/Intro/rush-portrait.avif";
import chromeNear from "../../assets/Intro/depth/chrome.webp";
import plantNear from "../../assets/Intro/depth/plant.webp";
import lucyNear from "../../assets/Intro/depth/lucy.webp";
import lucyFaceNear from "../../assets/Intro/depth/lucy-portrait.webp";
import davidNear from "../../assets/Intro/depth/david.webp";
import davidFaceNear from "../../assets/Intro/depth/david-portrait.webp";
import promiseNear from "../../assets/Intro/depth/promise.webp";
import leapNear from "../../assets/Intro/depth/leap.webp";
import turnNear from "../../assets/Intro/depth/turn.webp";
import windowLightNear from "../../assets/Intro/depth/window.webp";
import crewNear from "../../assets/Intro/depth/crew.webp";
import crewTwoNear from "../../assets/Intro/depth/crew-two.webp";
import crewDNear from "../../assets/Intro/depth/d.webp";
import diveNear from "../../assets/Intro/depth/dive.webp";
import plungeNear from "../../assets/Intro/depth/plunge.webp";
import strideNear from "../../assets/Intro/depth/stride.webp";
import marginsNear from "../../assets/Intro/depth/margins.webp";
import handsNear from "../../assets/Intro/depth/hands.webp";

// 1x1 AVIF feature probe (~279 bytes, settles in <1ms).
const AVIF_PROBE =
  "data:image/avif;base64,AAAAHGZ0eXBhdmlmAAAAAG1pZjFhdmlmbWlhZgAAANZtZXRhAAAAAAAAACFoZGxyAAAAAAAAAABwaWN0AAAAAAAAAAAAAAAAAAAAACJpbG9jAAAAAERAAAEAAQAAAAAA+gABAAAAAAAAAB0AAAAjaWluZgAAAAAAAQAAABVpbmZlAgAAAAABAABhdjAxAAAAAA5waXRtAAAAAAABAAAAVmlwcnAAAAA4aXBjbwAAAAxhdjFDgSACAAAAABRpc3BlAAAAAAAAAAEAAAABAAAAEHBpeGkAAAAAAwgICAAAABZpcG1hAAAAAAAAAAEAAQOBAgMAAAAlbWRhdBIACgc4AAaQENBpMhAZQmMEwAA0AACQQM6Xt10S";

let avifSupport = null;
let avifPromise = null;
function detectAvif() {
  if (avifSupport !== null) return Promise.resolve(avifSupport);
  if (typeof Image === "undefined") return Promise.resolve(false);
  avifPromise ??= new Promise((resolve) => {
    const img = new Image();
    img.onload = () => { avifSupport = img.naturalWidth > 0; resolve(avifSupport); };
    img.onerror = () => { avifSupport = false; resolve(false); };
    img.src = AVIF_PROBE;
  });
  return avifPromise;
}
if (typeof window !== "undefined") void detectAvif();

// Each entry is either [avif, webp] or a plain URL string.
const opening = {
  rails: [railsAvif, railsWebp],
  ncart: [ncartAvif, ncartWebp],
};
const train = {
  coach: [coachAvif, coachWebp],
  cabin: [cabinAvif, cabinWebp],
  turn: [turnAvif, turnWebp],
  windowLight: [windowAvif, windowWebp],
};
const act1 = { ...opening, ...train };
const act2 = {
  hands: [handsAvif, handsWebp],
  vertigo: [vertigoAvif, vertigoWebp],
  dive: [diveAvif, diveWebp],
  plunge: [plungeAvif, plungeWebp],
  margins: [marginsAvif, marginsWebp],
  horizon,
  promise: [promiseAvif, promiseWebp],
  vista,
};
const sprint = {
  lucy: [lucyAvif, lucyWebp],
  lucyFace: [lucyFaceAvif, lucyFaceWebp],
  plant: [plantAvif, plantWebp],
  chrome: [chromeAvif, chromeWebp],
  vista,
  stride: [strideAvif, strideWebp],
  leap: [leapAvif, leapWebp],
};
// Everybody but the two of them (crew.js).
const crew = {
  crew: [crewAvif, crewWebp],
  crewTwo: [crewTwoAvif, crewTwoWebp],
  crewD: [dAvif, dWebp],
};
const finale = {
  david: [davidAvif, davidWebp],
  davidFace: [davidFaceAvif, davidFaceWebp],
  lettering,
};
// How near every part of those is (relief.js).
const nears = {
  vertigo: null, // (a shaft: it is gone down, not looked round)
  chrome: chromeNear,
  plant: plantNear,
  lucy: lucyNear,
  lucyFace: lucyFaceNear,
  david: davidNear,
  davidFace: davidFaceNear,
  promise: promiseNear,
  leap: leapNear,
  turn: turnNear,
  windowLight: windowLightNear,
  hands: handsNear,
  crew: crewNear,
  crewTwo: crewTwoNear,
  crewD: crewDNear,
  dive: diveNear,
  plunge: plungeNear,
  stride: strideNear,
  margins: marginsNear,
};
/** A picture already drawn, and on the graphics card: the film's canvas has
 *  nothing left to unpack when it puts it down. As an <img> is, to whoever
 *  asks. (Out of `bitmap`, unpacked elsewhere: drawn from the <img> it is
 *  unpacked again, on the page's own thread, a tenth of a second each.) */
function drawnOnce(image, bitmap) {
  const canvas = document.createElement("canvas");
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  canvas.getContext("2d").drawImage(bitmap, 0, 0);
  bitmap.close();
  return Object.assign(canvas, { complete: true, naturalWidth: image.naturalWidth, naturalHeight: image.naturalHeight, decode: () => Promise.resolve() });
}
/** Those of the first two seconds. */
const FIRST = ["rails", "ncart", "coach"];

const trainKeys = [...Object.keys(act1), ...Object.keys(act2)];

export function loadCels() {
  const images = {};
  const promises = {};
  const loadedActs = new Set();
  let cancelled = false;
  let trainTimer = null;
  let relief = null;

  const load = (key, entry, priority = "auto", decodeNow = true) => {
    if (cancelled) return Promise.resolve(null);
    if (images[key]) return promises[key];
    const image = new Image();
    image.decoding = "async";
    image.fetchPriority = priority;
    images[key] = image;

    const startWith = (useAvif) =>
      new Promise((resolve) => {
        const primary = Array.isArray(entry) ? (useAvif ? entry[0] : entry[1]) : entry;
        const fallback = Array.isArray(entry) && useAvif ? entry[1] : null;
        let attempt = 0;
        const done = () => {
          if (decodeNow && image.decode) {
            image.decode().catch(() => {}).finally(() => resolve(image));
          } else {
            resolve(image);
          }
        };
        image.addEventListener("load", done, { once: true });
        image.addEventListener("error", () => {
          attempt++;
          if (attempt === 1 && fallback) {
            image.src = fallback;
            return;
          }
          if (attempt <= 2) {
            setTimeout(() => {
              const target = fallback || primary;
              const sep = target.includes("?") ? "&" : "?";
              image.src = `${target}${sep}r=${attempt}`;
            }, 250);
            return;
          }
          resolve(image);
        });
        image.src = primary;
      });

    const settled = avifSupport !== null ? startWith(avifSupport) : detectAvif().then(startWith);
    promises[key] = settled;
    if (FIRST.includes(key)) {
      // (While the title is up; not in the film's own frames.)
      const wanted = () => images[key] === image && image.naturalWidth && !document.documentElement.dataset.intro;
      settled.then(() => wanted() && unpacked(image)).then((bitmap) => {
        if (!bitmap) return;
        if (wanted()) images[key] = drawnOnce(image, bitmap);
        else bitmap.close();
      }, () => {});
    }
    if (relief && key in nears) {
      const depth = nears[key] && new Image();
      if (depth) depth.src = nears[key];
      Promise.all([settled, depth?.decode()]).then(() => { if (images[key] === image) relief?.take(key, image, depth); }, () => {});
    }
    return settled;
  };

  const fit = (portrait, priority = "auto") =>
    load(
      portrait ? "rushTall" : "rush",
      portrait ? [rushTallAvif, rushTallWebp] : [rushAvif, rushWebp],
      priority,
    );

  const startTrain = () => {
    if (cancelled || loadedActs.has("train")) return;
    loadedActs.add("train");
    for (const [key, src] of Object.entries(train)) load(key, src, "auto", true);
  };

  function prepareAct(act) {
    if (cancelled || loadedActs.has(act)) return;
    loadedActs.add(act);
    if (act === 1) {
      const first = Object.entries(opening).map(([key, src]) => load(key, src, "high", true));
      // Hold the remaining Act 1 train cels until rails + ncart land (or 1.2s
      // max) so opening frames and intro audio get exclusive pipe on Slow 4G.
      trainTimer = setTimeout(() => {
        trainTimer = null;
        startTrain();
      }, 1200);
      Promise.allSettled(first).then(() => {
        if (trainTimer !== null) {
          clearTimeout(trainTimer);
          trainTimer = null;
        }
        startTrain();
      });
    } else if (act === 2) {
      startTrain();
      for (const [key, src] of Object.entries(act2)) {
        load(key, src, key === "hands" || key === "dive" ? "auto" : "low", true);
      }
    } else if (act === 3) {
      startTrain();
      for (const [key, src] of Object.entries(sprint)) load(key, src, "low", true);
      for (const [key, src] of Object.entries(crew)) load(key, src, "low", true);
      for (const [key, src] of Object.entries(finale)) load(key, src, "low", true);
      fit(tallRush(window.innerWidth, 0.84 * window.innerHeight), "low");
    }
  }

  function prepareFallback() {
    if (loadedActs.has("fallback")) return;
    loadedActs.add("fallback");
    load("slide", [slideAvif, slideWebp], "auto", true);
    load("plate", plate, "auto", true);
  }

  function prepare(mode, illustrated) {
    const full = mode === "full";
    if (full) {
      if (!illustrated && !relief && !loadedActs.size) relief = createRelief();
      prepareAct(1);
      if (illustrated) prepareFallback();
      return;
    }
    if (illustrated) {
      for (const [key, src] of Object.entries(sprint)) load(key, src, "auto", true);
    }
    for (const [key, src] of Object.entries(finale)) load(key, src, "high", true);
    fit(tallRush(window.innerWidth, 0.84 * window.innerHeight), "high");
  }

  function prepareAll(illustrated = false) {
    prepareAct(1);
    prepareAct(2);
    prepareAct(3);
    if (illustrated) prepareFallback();
  }

  const hasOpening = () =>
    Boolean(images.rails?.complete && images.rails.naturalWidth > 0 && images.ncart?.complete && images.ncart.naturalWidth > 0);

  function waitOpening(timeoutMs = 1500) {
    prepareAct(1);
    if (hasOpening()) return Promise.resolve(true);
    let timer;
    return Promise.race([
      Promise.all([promises.rails, promises.ncart]).then(() => true),
      new Promise((resolve) => { timer = setTimeout(() => resolve(false), timeoutMs); }),
    ]).finally(() => clearTimeout(timer));
  }

  function leaveTrain(keepFallback) {
    for (const key of trainKeys) {
      if (key === "vista" || (keepFallback && (key === "rails" || key === "vertigo"))) continue;
      relief?.drop(key);
      delete images[key];
      delete promises[key];
    }
  }
  function leaveSprint() {
    for (const key of [...Object.keys(sprint), ...Object.keys(crew)]) {
      relief?.drop(key);
      delete images[key];
      delete promises[key];
    }
  }

  /** The film is over: its canvas and all that is on the graphics card. */
  function leaveRelief() {
    relief?.dispose();
    relief = null;
  }

  function cancel() {
    cancelled = true;
    leaveRelief();
    if (trainTimer !== null) {
      clearTimeout(trainTimer);
      trainTimer = null;
    }
  }

  return {
    images,
    get relief() { return relief; },
    leaveRelief,
    prepare,
    prepareAct,
    prepareFallback,
    prepareAll,
    hasOpening,
    waitOpening,
    fit,
    leaveTrain,
    leaveSprint,
    cancel,
  };
}
