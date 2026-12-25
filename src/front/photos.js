// src/front/photos.js: the photographs that are flown through, in and
// decoded before they are.
//
// A photograph is decoded when it is first drawn, and everything on the page
// waits for that: up to a third of a second each, one after the other, as
// they come up. Asked to decode one beforehand, the browser does it to one
// side and keeps it. It does not keep it for ever, so they are fetched well
// ahead and decoded when the reader is nearly there.

const settled = (img) =>
  img.complete
    ? Promise.resolve()
    : new Promise((done) => {
        img.addEventListener("load", done, { once: true });
        img.addEventListener("error", done, { once: true });
      });

/** `images` in the order they are met. One at a time, so they never crowd out
 *  what is being looked at. */
export function createAlbum(images) {
  let stopped = false;
  let fetching = null;
  let near = false;
  const fetchAll = async () => {
    for (const img of images) {
      if (stopped) return;
      img.loading = "eager";
      await settled(img);
    }
  };
  const decodeAll = async () => {
    for (const img of images) {
      await settled(img);
      if (stopped || !near) return;
      // One that will not decode is drawn, or not, as it would have been.
      await img.decode?.().catch(() => {});
    }
  };
  return {
    fetch() {
      fetching ??= fetchAll();
    },
    /** Whether they are the next thing the reader comes to. */
    near(is) {
      if (is === near) return;
      near = is;
      if (!is) return;
      this.fetch();
      decodeAll();
    },
    stop() {
      stopped = true;
    },
  };
}
