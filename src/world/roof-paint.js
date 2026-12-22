// src/world/roof-paint.js: the rooftop About and Stack look over, painted,
// where the city is drawn as cel animation (uCel). In the show's rain at
// night a roof is a dark blue shape with teal along its edges: what faces the
// sky holds the wet sky, what stands up is near-black, and a lamp's colour is
// only where that lamp is. The light map had every side of the plant the same
// black, and one door's lamp turned the whole stair hut a raw green.
import { pot } from "./cel-paint.js";

// The deck and what stands on it (scripts/blender/ncw/districts/rooftop.py),
// and where the page's two lenses are.
export const ROOF = { x0: 451.6, x1: 484.4, z0: -300.4, z1: -257.6, y0: 33.9, y1: 42.2 };
export const LENS = [476, 37.4, -266];
const DOOR = [458.3, 36.6, -290.9];

const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;
const at = (v) => `vec3(${v.map((k) => k.toFixed(2)).join(", ")})`;
const inside = (p) => `(${p}.x > ${ROOF.x0.toFixed(2)} && ${p}.x < ${ROOF.x1.toFixed(2)} && ${p}.z > ${ROOF.z0.toFixed(2)} && ${p}.z < ${ROOF.z1.toFixed(2)} && ${p}.y > ${ROOF.y0.toFixed(2)} && ${p}.y < ${ROOF.y1.toFixed(2)})`;

/** In celBands (glsl.js), after the workshop's front: brushed() is its. */
export const ROOF_PAINT = /* glsl */ `
  const vec3 ROOF_FELT = ${ink("#0f2538")};
  bool roofTop(vec3 p) { return ${inside("p")}; }
  // l: how much light, as celBands has it; the bands' edges are the same.
  vec3 roofPaint(float v, vec3 light, float l, vec3 p) {
    vec3 face = normalize(cross(dFdx(p), dFdy(p)));
    float up = step(0.8, abs(face.y));
    float rag = brushed(p.xz * 0.45);
    // Wet felt and lids hold the sky, in two tones; sides are the dark.
    vec3 flat_ = mix(${ink("#12283e")}, ${ink("#1a3c52")}, step(0.12, rag));
    vec3 side = mix(${ink("#081120")}, ${ink("#0d1c2f")}, step(0.0, face.x * sign(uCam.x - p.x) * sign(face.x)) * step(abs(face.z), 0.7));
    vec3 c = mix(side, flat_, up);
    c = mix(c, mix(${ink("#15273b")}, ${ink("#225068")}, up), step(CEL_BASE, l));
    // Whose light it is: the club's pink, the door's and the bulbs' green, or
    // the clinic's white, which on a wet roof is lavender.
    vec3 hue = light / max(max(light.r, max(light.g, light.b)), 1e-4);
    vec3 own = hue.g < 0.45 ? ${ink("#7c2a6c")} : (hue.b < 0.72 ? ${ink("#174f55")} : ${ink("#5f5f9c")});
    c = mix(c, own, step(CEL_LIT, l));
    // The lamp over the hut's door throws a cone down its wall and a pool
    // at its foot.
    vec3 lamp = p - ${at(DOOR)};
    float wall = step(lamp.x, -0.75) * step(lamp.y, 0.0) * step(abs(lamp.z) + rag * 0.05, 0.22 - lamp.y * 0.46);
    float pool = up * step(length(lamp.xz * vec2(0.8, 1.0)) + rag * 0.2, 1.7);
    c = mix(c, ${ink("#3fc48e")}, max(wall * (1.0 - up), pool));
    return c * clamp(pow(v * 10.0, 0.22), 0.7, 1.2);
  }`;

/** For the ink pass (post.js): the lines up here are light on dark. */
export const ROOF_INK = /* glsl */ `
  float roofLine(vec3 p, vec3 eye, vec3 here) {
    if (distance(eye, ${at(LENS)}) > 6.0 || !${inside("p")}) return 0.0;
    return 1.0 - smoothstep(0.10, 0.22, dot(here, vec3(0.2126, 0.7152, 0.0722)));
  }
  const vec3 ROOF_LINE = ${ink("#3a8f9c")};`;

/** Steam over a roof: a deep tone and a pale one. */
export const ROOF_STEAM = [ink("#14445c"), ink("#3b8798")];
