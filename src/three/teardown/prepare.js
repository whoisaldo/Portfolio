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
const frame = () =>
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

/** Each of `steps`, a frame apart. One that fails is made when it is met, as
 *  it would have been. */
export async function inTurn(steps, alive) {
  for (const step of steps) {
    await frame();
    if (!alive()) return;
    await Promise.resolve(step()).catch((error) => import.meta.env.DEV && console.warn(error));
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
