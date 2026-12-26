// src/world/programs.js: having programs made without holding the page up.
//
// Asking for a program costs nothing; asking it anything before it is made
// (its uniforms, a draw) holds the page until it is. So everything here asks,
// looks now and then whether the answer is in, and only then goes on.
import { gpuIdle } from "./gpu-idle.js";

const LOOK = 8; // ms between looks

/** What `run` would draw, only asked for: every program it needs, compiled for
 *  the target it would have been drawn into. */
export function askedFor(renderer, run) {
  const before = renderer.info.programs.length;
  const { render } = renderer;
  renderer.render = (scene, camera) => renderer.compile(scene, camera);
  try {
    run();
  } finally {
    renderer.render = render;
  }
  return renderer.info.programs.slice(before);
}

const later = (ms) => new Promise((resolve) => { setTimeout(resolve, ms); });
const isMade = (p) => p.program === undefined || p.isReady();

/** What a first draw asks of its program (where its uniforms are), asked of all
 *  of `programs` before any is drawn with: the answer waits for whatever the
 *  graphics card was given before it, and that would be the first draw of the
 *  one before, up to half a second of it. */
const introduce = (programs) => {
  for (const p of programs) {
    if (p.program === undefined) continue;
    p.getUniforms();
    p.getAttributes();
  }
};

/** The graphics card is through with all it was given. */
export const drawn = (renderer, stop) => gpuIdle(renderer.getContext(), { stop, every: 4, most: 3000 });

/** Resolves once every one of `programs` is made and can be drawn with, or
 *  `stop()` is true. */
export async function whenMade(renderer, programs, stop) {
  if (!programs.length) return;
  for (const p of programs) while (!stop() && !isMade(p)) await later(LOOK);
  await drawn(renderer, stop);
  if (!stop()) introduce(programs);
}

/** `draw` done once, ahead of when it is wanted, and not before what it draws
 *  with is made. */
export async function drawnAhead(renderer, draw, stop = () => false) {
  await whenMade(renderer, askedFor(renderer, draw), stop);
  if (!stop()) draw();
}

/**
 * Has `list` made and drawn, a few at a time and in its order: `ask(o)` asks
 * for what o draws with and gives back its programs, new or not; once they
 * are made `draw([o])` sets the graphics card up to draw it, and resolves when
 * the card has. That goes on while others are being made.
 *
 * No more than `room` are ever waiting: a hundred asked for at once take every
 * core there is, and the picture on the page stands still. (Whoever has been
 * here before has them made: one that comes back at once makes room for
 * another, and they are drawn more at a time.)
 *
 * Two of a `kin` are the same program to the driver, which has the second at
 * once if the first has been drawn with by the time it is asked for.
 */
export async function makeInTurn(list, { room, ask, draw, kin = () => null, stop, wait = later, now = () => performance.now() }) {
  let waiting = [];
  let space = room;
  let asking = true;
  const made = [];
  const busy = new Set(); // asked for and not drawn yet
  const unmade = () => new Set(waiting.flatMap((w) => w.programs.filter((p) => !isMade(p)))).size;
  const look = () => {
    const t = now();
    waiting = waiting.filter((w) => {
      if (!w.programs.every(isMade)) return true;
      space = t - w.at < 4 * LOOK ? space + 1 : room;
      made.push(w);
      return false;
    });
  };
  const drawing = (async () => {
    let few = 1;
    while (!stop() && (asking || waiting.length || made.length)) {
      const from = now();
      const some = made.splice(0, few);
      introduce(some.flatMap((m) => m.programs));
      if (some.length) await draw(some.map((m) => m.o));
      else await wait(LOOK);
      for (const { o } of some) busy.delete(o);
      few = now() - from < 14 ? Math.min(few * 2, 6) : 1;
    }
  })();
  let since = now();
  const left = [...list];
  while (left.length && !stop()) {
    const family = new Set([...busy].map(kin).filter(Boolean));
    const next = left.findIndex((o) => !family.has(kin(o)));
    if (next < 0) {
      await wait(LOOK);
      look();
      continue;
    }
    const [o] = left.splice(next, 1);
    const programs = ask(o);
    if (programs.every(isMade)) made.push({ o, programs });
    else {
      waiting.push({ o, programs, at: now() });
      busy.add(o);
    }
    while (!stop() && unmade() >= space) {
      await wait(LOOK);
      look();
      since = now();
    }
    if (now() - since > LOOK) {
      await wait(0);
      since = now();
    }
  }
  while (!stop() && waiting.length) {
    await wait(LOOK);
    look();
  }
  asking = false;
  await drawing;
}
