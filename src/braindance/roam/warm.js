// src/braindance/roam/warm.js: what free roam will want to draw, made ready.
/** A card's program made before it is first wanted: left to the frame that
 *  shows it, that frame is a tenth of a second. */
export function warm(parts, object) {
  const { renderer, camera, scene, post } = parts;
  const before = renderer.getRenderTarget();
  const { visible } = object;
  object.visible = true;
  renderer.setRenderTarget(post.composer.inputBuffer);
  const made = renderer.compileAsync(object, camera, scene);
  renderer.setRenderTarget(before);
  object.visible = visible;
  return made.catch(() => {});
}
