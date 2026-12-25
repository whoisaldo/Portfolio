// src/three/teardown/prepare.js: everything a reader will meet, ready before
// they meet it.
//
// A program is compiled, and a texture and a mesh are sent to the graphics
// card, the first time they are drawn, which is in the middle of the scroll
// that brought them up. So once the cars are on the page the rest is gone
// through while the browser is idle: made, compiled and drawn once, under the
// real frame, where nobody sees it.
import { idle } from "./slices.js";

// One that fails is made when it is met, as it would have been.
async function inTurn(steps, alive) {
  for (const step of steps) {
    await idle();
    if (!alive()) return;
    await Promise.resolve(step()).catch(() => {});
  }
}

/**
 * What is here already: every part of the cars, and the panels' films.
 * `rehearse(what, lens)` draws a scene unseen and resolves once it has;
 * `compile(node)` resolves when the programs of a node of the main scene are
 * ready; `alive()` says whether to go on.
 */
export const warm = ({ alive, scene, camera, panels, compile, rehearse }) =>
  inTurn([() => rehearse(scene, camera), ...panels.map((panel) => () => panel.rehearse(compile))], alive);

/**
 * What has to be fetched: `things`, made by `make`, and `films`, the page's
 * posters, a panel's each. The first thing down the page, then the posters,
 * then the rest of them.
 */
export const gather = ({ alive, scene, camera, panels, films, things, rehearse, make }) =>
  inTurn(
    [
      ...things.slice(0, 1).map((thing) => () => make(thing)),
      ...panels.map((panel, i) => () => films[i] && arrived(films[i]).then((img) => panel.film(img))),
      () => rehearse(scene, camera),
      ...things.slice(1).map((thing) => () => make(thing)),
    ],
    alive,
  );

/** An <img> once it is in, asked for now if it was waiting to be near. */
async function arrived(img) {
  img.loading = "eager";
  if (!img.complete) {
    await new Promise((done) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }
  return img;
}
