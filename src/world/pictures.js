// src/world/pictures.js: a picture for a texture, decoded off the main thread.
//
// Fetches directly with an inactivity deadline and automatic retry instead of
// THREE.ImageBitmapLoader / FileLoader, so a stalled socket never traps future
// retries inside Three's global pending map. Decodes with createImageBitmap
// off the main thread before upload.
import * as THREE from "three";
import { withLoadDeadline } from "./load-deadline.js";

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function fallbackTexture(rgba = [0, 0, 0, 0]) {
  const texture = new THREE.DataTexture(new Uint8Array(rgba), 1, 1);
  texture.needsUpdate = true;
  return texture;
}

async function decodeBitmap(blob, flip) {
  if (typeof createImageBitmap !== "function") {
    throw new Error("createImageBitmap unavailable");
  }
  try {
    return await createImageBitmap(blob, {
      imageOrientation: flip ? "flipY" : "from-image",
      premultiplyAlpha: "none",
    });
  } catch {
    // Older WebKit can reject options dictionaries; fall back to plain decode.
    return await createImageBitmap(blob);
  }
}

export async function bitmapTexture(url, flip, { priority = "auto", timeoutMs = 15000, retries = 2 } = {}) {
  const attempt = () =>
    withLoadDeadline(async (signal, touch) => {
      const res = await fetch(url, { signal, priority });
      if (!res.ok) throw Object.assign(new Error(`${url}: ${res.status}`), { status: res.status });
      const blob = await res.blob();
      touch();
      const image = await decodeBitmap(blob, flip);
      const texture = new THREE.Texture(image);
      texture.flipY = false;
      texture.needsUpdate = true;
      return texture;
    }, timeoutMs);

  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await attempt();
    } catch (err) {
      lastError = err;
      if (err?.status >= 400 && err.status < 500) throw err;
      if (i < retries) await wait(250 * (i + 1));
    }
  }
  throw lastError;
}
