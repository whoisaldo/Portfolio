// src/three/teardown/picture.js: a picture as a texture, decoded off the
// main thread.
//
// Given an <img>, the browser decodes it where the texture is uploaded, in
// the middle of a frame. As an ImageBitmap it comes decoded and only has to
// be copied.
import * as THREE from "three";

const AS_IS = { imageOrientation: "flipY", premultiplyAlpha: "none", colorSpaceConversion: "none" };

// Some browsers take the options and do nothing with them, so one is turned
// over to see.
let turns = null;
async function canTurn() {
  if (typeof createImageBitmap !== "function") return false;
  try {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 2;
    const g = canvas.getContext("2d", { willReadFrequently: true });
    g.fillRect(0, 0, 1, 1);
    const bitmap = await createImageBitmap(canvas, AS_IS);
    g.clearRect(0, 0, 1, 2);
    g.drawImage(bitmap, 0, 0);
    bitmap.close();
    return g.getImageData(0, 0, 1, 2).data[3] === 0;
  } catch {
    return false;
  }
}

/** The picture at `src`. `texture.dispose()` lets the bitmap go as well. */
export async function loadPicture(src) {
  turns ??= canTurn();
  if (!(await turns)) return new THREE.TextureLoader().loadAsync(src);
  const response = await fetch(src, { priority: "low" });
  if (!response.ok) throw new Error(`${src}: ${response.status}`);
  const bitmap = await createImageBitmap(await response.blob(), AS_IS);
  const texture = new THREE.Texture(bitmap);
  texture.flipY = false;
  texture.needsUpdate = true;
  texture.addEventListener("dispose", () => bitmap.close());
  return texture;
}
