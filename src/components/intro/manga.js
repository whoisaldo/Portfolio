import {
  ALIGN,
  CHROME,
  CITY_IN,
  DROP,
  EYE_SLASH,
  EXTEND,
  HANDOFF,
  IGNITION,
  KICK,
  LUCY,
  LUNGE,
  PURSUIT,
  RAIL,
  REACH,
  SPRINT,
  TOSS,
  TRAIL,
} from "../../lib/cues.js";
import { exposures, ready } from "./ink.js";
import { tallRush } from "./registration.js";
import { loadCels } from "./cels.js";
import { activation, footfall } from "./activation.js";
import { flatOut, leap, overStreet, rush } from "./chase.js";
import { avenue, drift } from "./drive.js";
import { portraits } from "./portraits.js";
import { liveInk } from "./reflections.js";
import { name } from "./title.js";
import { cardAt, company, crew } from "./crew.js";
import { freefall } from "./fall.js";
import { orbit, promise } from "./rendezvous.js";
import { spread } from "./spread.js";
import { passengers } from "./passengers.js";
import { shatter, toss } from "./shard.js";
import { rail, roof } from "./rail.js";
import { runCycle } from "./runner.js";
import { extension, sprint } from "./sprint.js";

function loaded(images, shot) {
  switch (shot) {
    case "rail":
      return ready(images.rails) && ready(images.ncart);
    case "reach":
      return ready(images.hands) && ready(images.margins);
    case "link":
      return ready(images.dive) && ready(images.plunge);
    case "align":
      return ready(images.promise);
    case "dive":
      return ready(images.dive);
    case "pursuit":
      return ready(images.plunge);
    case "toss":
      return ready(images.hands);
    case "glance":
      return ready(images.turn);
    case "smile":
      return ready(images.windowLight);
    case "lucy":
      return ready(images.lucy) || ready(images.lucyFace);
    case "david":
      return ready(images.david) || ready(images.davidFace);
    case "crew":
      return ready(images.crew) && ready(images.crewTwo) && ready(images.crewD);
    case "title":
      return ready(images.lettering);
    case "rush":
      return ready(images.rush) || ready(images.rushTall);
    case "plant":
      return ready(images.plant);
    case "chrome":
      return ready(images.chrome);
    case "extend":
      return ready(images.stride);
    case "lunge":
      return ready(images.leap);
    default:
      return true;
  }
}

// Stop compositing entirely on clean stretches of the drive.
function clean(shot, s) {
  return (shot === "roof" && s >= RAIL) || (shot === "world" && s >= HANDOFF + 0.06);
}

const panels = {
  roof,
  rail,
  glance: (film, s) => passengers(film, s, true),
  smile: (film, s) => passengers(film, s, false),
  toss,
  shard: shatter,
  dive: (film, s) => freefall(film, s, false),
  pursuit: (film, s) => freefall(film, s, true),
  reach: spread,
  link: orbit,
  align: promise,
  lucy: (film, s) => portraits(film, s, false),
  plant: footfall,
  chrome: activation,
  sprint,
  extend: extension,
  lunge: leap,
  crew,
  david: (film, s) => portraits(film, s, true),
  rush,
  avenue,
  drift,
  title: name,
  world: (film, s) => {
    liveInk(film, s);
    if (s < DROP) flatOut(film, s);
    else overStreet(film, s);
  },
};

export function createManga(canvas, { mode, illustrated, cels, mark }) {
  const g = canvas.getContext("2d");
  if (!g) return null;
  const preload = cels ?? loadCels();
  preload.prepare(mode, illustrated);
  const film = { g, mark, images: preload.images, illustrated, condensed: illustrated && mode === "short" };
  let full = mode === "full" || illustrated;
  const pixels = illustrated ? 960000 : 2100000;
  let visible = full ? "roof" : "world";
  let last;
  let lastAccent;
  let leftTrain = false;
  let leftSprint = false;
  const resize = () => {
    const width = Math.max(canvas.clientWidth, 1);
    const height = Math.max(canvas.clientHeight, 1);
    const scale = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(pixels / (width * height)));
    film.w = canvas.width = Math.round(width * scale);
    film.h = canvas.height = Math.round(height * scale);
    film.portrait = width < height * 0.88;
    film.bleed = canvas.offsetTop * scale;
    film.scale = scale;
    if (mode === "short") preload.fit(tallRush(width, height));
    last = null;
  };
  resize();
  return {
    resize,
    setIllustrated(next) {
      film.illustrated = next;
      film.condensed = next && mode === "short";
      full = mode === "full" || next;
      if (next) preload.prepareFallback();
    },
    preload,
    ready: import.meta.env.DEV
      ? () => {
          if (mode === "full") preload.prepareAll(film.illustrated);
          return Promise.all(Object.values(preload.images).map((img) => img.decode().catch(() => {})));
        }
      : undefined,
    dispose: () => preload.leaveRelief(),
    draw(shot, s, marks, keepFallback = film.illustrated) {
      film.marks = marks;
      preload.relief?.warm();
      // `key`'s painting as it is seen from there (relief.js), or flat.
      film.relief = () => Boolean(preload.relief?.has("chrome"));
      film.cel = (key, view) => preload.relief?.draw(key, view) ?? preload.images[key];
      // The development player allows scrubbing back to any drawing.
      if (import.meta.env.PROD && full) {
        if (!leftTrain && s >= LUCY) {
          preload.leaveTrain(keepFallback);
          leftTrain = true;
        }
        if (!leftSprint && s >= CITY_IN) {
          preload.leaveSprint();
          leftSprint = true;
        }
      }
      // Spread twelve cel rasterisations over the earlier shots. The
      // manual seek path can also build any missing pose on first use.
      if (full && (mode === "short" || s >= SPRINT - 3.5) && s < EXTEND) {
        film.cycle ??= runCycle(illustrated ? 720 : film.w);
        if (s < SPRINT) film.cycle.warm();
      } else film.cycle = null;
      // The crew are cut out over the spine and the run, one to a frame.
      if (mode === "full" && s >= CHROME && s < CITY_IN && loaded(film.images, "crew")) {
        film.company ??= company(film);
        if (s < LUNGE) film.company.warm();
      } else film.company = null;
      if (s >= ALIGN) film.poses = null;
      if (shot !== "title") film.torn = null;
      if (s >= TOSS) film.cast = null;
      if ((s >= PURSUIT && s < REACH) || (s >= SPRINT && s < CITY_IN) || shot === "drift") film.expose ??= exposures(TRAIL);
      else film.expose = null;

      // Hold the previous panel if a picture is late. No network wait
      // can change the song clock or postpone the handoff.
      if (!loaded(film.images, shot)) return visible;
      const frame = clean(shot, s) ? -1 : Math.floor(s * (illustrated ? 30 : 48));
      // An accent can fall between two drawing ticks. Let the first
      // glint, ignition and impact respond on the next display refresh.
      const accent = shot === "crew" ? cardAt(s) + (s > EYE_SLASH ? 1 : 0) : shot === "world" && s >= IGNITION ? (s >= KICK ? 2 : 1) : 0;
      if (visible === shot && last === frame && lastAccent === accent) return visible;
      lastAccent = accent;
      visible = shot;
      last = frame;
      g.clearRect(0, 0, film.w, film.h);
      if (frame >= 0) panels[shot](film, s);
      return visible;
    },
  };
}
