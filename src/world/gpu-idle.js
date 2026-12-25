// src/world/gpu-idle.js: waiting for the graphics card without holding
// the page up.
//
// A program that says it is made is only compiled. The card turns it into
// something it can draw with at its first draw, and on a first visit the
// warm-up's one draw of the whole city asks that of a hundred at once: about
// eight seconds. Whatever is sent to the card meanwhile (a picture, most of
// all) waits for all of it, and the page with it, so the loading screen stood
// frozen. This leaves a mark behind what has been asked for and looks, now and
// then, whether the card has come to it. Looking costs nothing.

/** Resolves once the card has done what it was asked so far; or once `stop()`
 *  is true, the context is lost, or `most` milliseconds have gone. */
export async function gpuIdle(gl, { stop = () => false, every = 60, most = 30000, wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), now = () => performance.now() } = {}) {
  const mark = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
  if (!mark) return false;
  gl.flush();
  const from = now();
  let done = false;
  while (!stop() && !gl.isContextLost() && now() - from < most) {
    // (A mark is never seen to be reached in the task that left it.)
    await wait(every);
    done = gl.getSyncParameter(mark, gl.SYNC_STATUS) === gl.SIGNALED;
    if (done) break;
  }
  gl.deleteSync(mark);
  return done;
}
