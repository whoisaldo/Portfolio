// src/world/sources.js: what a program's source goes through on its way to
// the driver.
//
// A first visit waits for every program in the city to be built, and on
// Windows the longest took half a minute each. Two things in the text cost
// that for nothing:
//
// - a value that is a uniform in the source and never changes while the city
//   stands (whether it is drawn as cel animation): both of its branches are
//   built, and one is never drawn. Written in as a constant, one is.
// - what three.js writes at the head of a source that nothing in it reads (the
//   material's name, whether it has two sides, whether its mesh is one of many
//   where the source asks that itself, glsl.js STANDS): two programs that are
//   the same but for that are the same to the driver's own cache without it,
//   and the second costs nothing.

/** `known`: the uniforms that are constants here, by name, as GLSL. */
export function writeSources(gl, known = {}) {
  const give = gl.shaderSource.bind(gl);
  gl.shaderSource = (shader, source) => give(shader, spare(source, known));
}

/** Whether programs go to Windows' own compiler (ANGLE over Direct3D), whose
 *  time for one goes up with the square of its length and more: there a long
 *  program that does for many things is many times quicker made as several,
 *  one a thing. (Nowhere else: ANGLE's Metal backend keeps 96 render pipelines
 *  a frame, props.js, and the city is near them.) */
export function onDirect3D(gl) {
  const info = gl.getExtension("WEBGL_debug_renderer_info");
  return /direct3d/i.test(String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER)));
}

/** A source with those of its uniforms written in as constants. */
export function written(source, known) {
  for (const [name, value] of Object.entries(known)) source = source.replace(new RegExp(`\\buniform (\\w+) ${name};`), (_, type) => `const ${type} ${name} = ${type === "float" && Number.isInteger(value) ? value.toFixed(1) : value};`);
  return source;
}

/** A source without them. */
export function spare(source, known = {}) {
  source = written(source, known);
  if (source.includes("bool isOne()")) source = source.replace(/#define USE_(INSTANCING|BATCHING)\n/g, "").replace(/#extension GL_ANGLE_multi_draw : require\n/, "\n");
  for (const name of ["SHADER_NAME", "DOUBLE_SIDED"]) if (source.split(name).length === 2) source = source.replace(new RegExp(`#define ${name}\\b.*\\n`), "");
  return source;
}
