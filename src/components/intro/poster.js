// The title's painting, alive: its depth (relief.js) followed by the pointer,
// the moon on their shoulders, rain on a road that runs, an NCART going by
// behind them; and, once the city is entered, the lens going in.
//
// The title and the film that follows it both show it, so there is one, moved
// from the one to the other between two frames with nothing to load again.
import near from "../../assets/Intro/depth/night-wide.webp";
import { CUT } from "../../lib/intro-cut.js";
import { ramp, smooth } from "./ink.js";
import { PAINTING, posterView } from "./poster-view.js";
import { createRelief } from "./relief.js";

let poster = null;

/** The one there is; null where it cannot be had. */
export function getPoster() {
  if (poster?.lost()) poster = null;
  if (poster) return poster;
  const relief = createRelief(PAINTING);
  if (!relief) return null;
  const { canvas } = relief;
  canvas.className = "night-relief";
  let taken = false;
  let since = null; // when it could first be drawn
  let time = 0;
  let last = null;
  let entered = null;
  const gaze = [0, 0];
  const aim = [0, 0];
  let view = null;
  const look = (event) => {
    if (event.pointerType === "touch") return;
    aim[0] = (event.clientX / window.innerWidth) * 2 - 1;
    aim[1] = (event.clientY / window.innerHeight) * 2 - 1;
  };
  let homes = 0;
  return (poster = {
    canvas,
    lost: () => relief.gone(),
    view: () => view,
    time: () => time,
    /** Onto the page, and what its picture is; what it gives back takes it off. */
    into(host, picture) {
      homes++;
      host.append(canvas);
      const take = () => {
        if (taken || !picture.naturalWidth || picture.naturalWidth !== PAINTING[0]) return;
        taken = true;
        const depth = new Image();
        depth.src = near;
        depth.decode().then(() => relief.take("cover", picture, depth), () => {});
      };
      take();
      picture.addEventListener("load", take);
      window.addEventListener("pointermove", look, { passive: true });
      return () => {
        picture.removeEventListener("load", take);
        window.removeEventListener("pointermove", look);
        if (canvas.parentNode === host) canvas.remove();
        // (The film takes it from the title in the same commit. If nobody has,
        // it is let go.)
        homes--;
        setTimeout(() => {
          if (homes || !poster) return;
          relief.dispose();
          poster = null;
        });
      };
    },
    enter() { entered ??= time; },
    back() { entered = null; },
    draw(stamp) {
      const dt = last === null ? 0 : Math.min(0.06, (stamp - last) / 1000);
      last = stamp;
      time += dt;
      relief.warm();
      if (!relief.has("cover")) return null;
      since ??= time;
      for (const i of [0, 1]) gaze[i] += (aim[i] - gaze[i]) * (1 - Math.exp(-dt * 3.2));
      view = posterView(time, {
        gaze,
        open: smooth(ramp(0, 1.4, time - since)),
        gone: entered === null ? 0 : ramp(0, CUT.rail - CUT.open, time - entered),
      });
      if (!relief.draw("cover", view)) return null;
      canvas.dataset.on = "";
      return view;
    },
  });
}
