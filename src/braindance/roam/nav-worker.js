// src/braindance/roam/nav-worker.js: the map's file is read off the main
// thread, so no frame of the recording is late for it.
import { unpackNav } from "./nav-pack.js";

self.onmessage = ({ data }) => {
  try {
    const nav = unpackNav(data);
    self.postMessage({ nav }, [data, nav.tiles[0].y.buffer]);
  } catch (err) {
    self.postMessage({ error: String(err?.stack ?? err) });
  }
};
