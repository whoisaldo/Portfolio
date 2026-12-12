// Decode in cut order while the cover is up. The short cut can start
// without downloading the entire running sequence.
import { tallRush } from "./registration.js";
import lettering from "../../assets/Intro/night-title.svg";
import rails from "../../assets/Intro/rails.webp";
import cabin from "../../assets/Intro/cabin.webp";
import coach from "../../assets/Intro/coach.webp";
import ncart from "../../assets/Intro/ncart.webp";
import turn from "../../assets/Intro/turn.webp";
import windowLight from "../../assets/Intro/window.webp";
import horizon from "../../assets/Intro/horizon.webp";
import margins from "../../assets/Intro/margins.webp";
import hands from "../../assets/Intro/hands.webp";
import vertigo from "../../assets/Intro/vertigo.webp";
import dive from "../../assets/Intro/dive.webp";
import plunge from "../../assets/Intro/plunge.webp";
import promise from "../../assets/Intro/promise.webp";
import plate from "../../assets/Intro/choom.svg?inline";
import slide from "../../assets/Intro/slide.webp";
import lucy from "../../assets/Intro/lucy.webp";
import lucyFace from "../../assets/Intro/lucy-portrait.webp";
import plant from "../../assets/Intro/plant.webp";
import chrome from "../../assets/Intro/chrome.webp";
import vista from "../../assets/Intro/vista.webp";
import stride from "../../assets/Intro/stride.webp";
import leap from "../../assets/Intro/leap.webp";
import david from "../../assets/Intro/david.webp";
import davidFace from "../../assets/Intro/david-portrait.webp";
import rush from "../../assets/Intro/rush.webp";
import rushTall from "../../assets/Intro/rush-portrait.webp";

const train = {
  rails,
  ncart,
  coach,
  cabin,
  turn,
  vista,
  windowLight,
  hands,
  vertigo,
  dive,
  plunge,
  margins,
  horizon,
  promise,
};
const sprint = { lucy, lucyFace, plant, chrome, vista, stride, leap };
const finale = { david, davidFace, lettering };

export function loadCels() {
  const images = {};
  const load = (key, url, priority = "auto") => {
    if (images[key]) return;
    const image = new Image();
    image.fetchPriority = priority;
    image.src = url;
    image.decode?.().catch(() => {});
    images[key] = image;
  };
  function prepare(mode, illustrated) {
    const full = mode === "full";
    if (full) {
      for (const [key, src] of Object.entries(train)) {
        load(key, src, key === "rails" || key === "ncart" ? "high" : key === "coach" ? "auto" : "low");
      }
      if (illustrated) {
        load("slide", slide, "low");
        load("plate", plate);
      }
    }
    if (full || illustrated) {
      for (const [key, src] of Object.entries(sprint)) load(key, src, full ? "low" : "auto");
    }
    for (const [key, src] of Object.entries(finale)) load(key, src, full ? "low" : "auto");
    fit(tallRush(window.innerWidth, 0.84 * window.innerHeight), full ? "low" : "auto");
  }
  const fit = (portrait, priority) => load(portrait ? "rushTall" : "rush", portrait ? rushTall : rush, priority);
  // The full cut uses two sets of large drawings. Drop our references
  // as we finish each one. The drawn S4 reuses both street backgrounds.
  function leaveTrain(illustrated) {
    for (const key of Object.keys(train)) {
      if (key === "vista" || (illustrated && (key === "rails" || key === "vertigo"))) continue;
      delete images[key];
    }
  }
  function leaveSprint() {
    for (const key of Object.keys(sprint)) delete images[key];
  }
  return { images, prepare, fit, leaveTrain, leaveSprint };
}
