// src/three/teardown/prepare.js: everything a reader will meet, ready before
// they meet it.
//
// A program is compiled, and a texture and a mesh are sent to the graphics
// card, the first time they are drawn, which is in the middle of the scroll
// that brought them up. So once the cars are on the page the rest is gone
// through (scene.js): made, compiled and drawn once, under the real frame,
// where nobody sees it.

// After the next frame is on the screen. A reader who is scrolling leaves the
// browser no idle time to wait for, and is the one who needs this done.
export const frame = () =>
  new Promise((go) => {
    const { port1, port2 } = new MessageChannel();
    port1.onmessage = () => {
      port1.close();
      go();
    };
    // (No frames are drawn in a tab that is not looked at.)
    if (document.hidden) port2.postMessage(0);
    else requestAnimationFrame(() => port2.postMessage(0));
  });

// How many frames the page has to stand still for to be at rest.
const AT_REST = 8;

/** Each of `steps`, `{ step, due, needs, must }`, in turn. A step can hold the
 *  page up for a few frames, the first time a machine is given a program, so it
 *  waits for the reader to stop for a moment, which they do all the time, or for
 *  `due()`: it is about to be needed. One that `needs()` something from the
 *  network is passed by those after it while that is coming, and they are asked
 *  for one at a time. The page goes on without one that fails, unless it `must`
 *  be there: then this fails too. */
export async function inTurn(steps, alive) {
  const left = steps.map(({ step, due, needs, must }) => ({ step, due, needs, must, here: !needs }));
  let coming = null;
  let at = window.scrollY;
  let still = 0;
  while (left.length) {
    if (!coming) {
      const next = left.find((it) => !it.here);
      const come = () => {
        next.here = true;
        coming = null;
      };
      if (next) coming = next.needs().then(come, come);
    }
    const next = left.find((it) => it.here);
    if (!next) await coming;
    await frame();
    if (!alive()) return;
    still = window.scrollY === at ? still + 1 : 0;
    at = window.scrollY;
    if (!next || (still < AT_REST && !next.due())) continue;
    left.splice(left.indexOf(next), 1);
    try {
      await next.step();
    } catch (error) {
      if (next.must) throw error;
      if (import.meta.env.DEV) console.warn(error);
    }
  }
}

/** An <img> once it is in, asked for now if it was waiting to be near. */
export async function arrived(img) {
  img.loading = "eager";
  if (!img.complete) {
    await new Promise((done) => {
      img.addEventListener("load", done, { once: true });
      img.addEventListener("error", done, { once: true });
    });
  }
  return img;
}
