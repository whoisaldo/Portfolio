// src/braindance/roam/warm.js: what free roam will want to draw, made ready.
import { whenMade } from "../../world/programs.js";

const ready = async ({ renderer, camera, scene, post, drawAlone }, object) => {
  const into = post.composer.inputBuffer;
  const before = renderer.getRenderTarget();
  renderer.setRenderTarget(into);
  const materials = [...renderer.compile(object, camera, scene)];
  renderer.setRenderTarget(before);
  await whenMade(renderer, materials.map((m) => renderer.properties.get(m).currentProgram), () => false);
  object.traverse((o) => { if (o.isMesh) drawAlone(o, into); });
};

/** A card's program made, and drawn with once where nobody sees it, before it
 *  is first wanted: left to the frame that shows it, that frame is a tenth of
 *  a second. (One that fails is made by that frame after all.) */
export const warm = (parts, object) => ready(parts, object).catch(() => {});
