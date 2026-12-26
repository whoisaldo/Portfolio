// src/world/glsl.js: the light model every surface in the city shares.
//
// There are no lights in this scene in the three.js sense. A night street is
// lit by its signs, its shopfronts and its windows, and there are hundreds of
// those: a forward renderer looping over hundreds of point lights per pixel
// is not a portfolio's frame budget. So the light is in the geometry itself.
// At load, every emissive triangle in the city (each sign, strip, shopfront
// and lamp) is splatted into a map over the ground plane, a soft pool of its
// own colour around its feet (src/world/spill.js). Every surface samples that
// map at its own position, brightest level with what glows and falling off
// with height, which is how the plate lights its street: pink under the pink
// signs and on the wall beside them, cyan by the cyan ones, and dark above
// the third storey.
//
// Distance does the rest: exponential fog toward a near-black navy, and a
// glow along the horizon where a lit city scatters its light into wet air.
// Emissive surfaces lose less to the fog than lit ones, because a sign 400 m
// up the street still reads as a sign.

import { SPILL_RANGE } from "./spill.js";
import { CEL_KEY } from "./cel-key.js";
import { pot } from "./cel-paint.js";
import { FRONT, SHOP_FRONT, SHOP_LOFT } from "./shop-paint.js";
import { ROOF, ROOF_PAINT } from "./roof-paint.js";

/** How many of the kit's lamps (lamp_<name>) the city lights with. */
export const LAMPS = 12;

/** Uniforms every city material shares, as one object, updated once a frame. */
export function createSharedUniforms(THREE) {
  return {
    uTime: { value: 0 },
    uBass: { value: 0 },
    uLevel: { value: 0 },
    uSpill: { value: null },
    uSpillBounds: { value: new THREE.Vector4(0, 0, 1, 1) },
    uSpillGain: { value: SPILL_RANGE },
    // Night as the show paints it: deep navy in the air, the haze and the
    // lit city's glow navy to teal. Violet and pink are downtown's alone
    // (COMMON's downtown: the air up the avenue and round the hologram),
    // where the plate's street ends.
    uFogColor: { value: new THREE.Color(0x04070e) },
    uHazeColor: { value: new THREE.Color(0x0c2743) },
    uFogDensity: { value: 0.0021 },
    uHaze: { value: 1 },
    uCam: { value: new THREE.Vector3() },
    // The lit city's glow in the wet air.
    uGlowColor: { value: new THREE.Color(0.22, 0.6, 0.9).multiplyScalar(0.27) },
    // Lightning in the cloud (src/world/world-scene.js): how bright, and
    // where over the city it is, on the cloud deck's plane.
    uFlash: { value: 0 },
    uFlashAt: { value: new THREE.Vector2(0, -1200) },
    // The garage (src/world/garage.js): seconds since its tubes struck on
    // (-1 while they are off), and its door's light on the street: the
    // opening's x, its middle's z, its half width, and how far up it is.
    uTubeClock: { value: -1 },
    uDoorLight: { value: new THREE.Vector4(0, 0, 1, 0) },
    uDoorColor: { value: new THREE.Color(1, 0.72, 0.92) },
    // Corpo row (src/world/towers.js): each tower's colour, how lit it is
    // (its card being read) and the height of its roof, west to east.
    uTowerAccent: { value: Array.from({ length: 8 }, () => new THREE.Color(0, 0, 0)) },
    uTowerLit: { value: new Float32Array(8).fill(0.18) },
    uTowerTop: { value: new Float32Array(8).fill(120) },
    uTowerCentre: { value: Array.from({ length: 8 }, () => new THREE.Vector2(1e5, 1e5)) },
    // A handful of lamps the kit places (lamp_<name>): a doorway, a string
    // of bulbs, a rooftop sign. xyz and reach, and colour times power.
    uLamps: { value: Array.from({ length: LAMPS }, () => new THREE.Vector4(0, -1e4, 0, 0)) },
    uLampColors: { value: Array.from({ length: LAMPS }, () => new THREE.Color(0, 0, 0)) },
    // The braindance's hand (celLit in COMMON): 1 where the city is drawn as
    // cel animation, 0 on the page and in the film, which are as they were.
    uCel: { value: 0 },
    // How hard it rains on it (rain.js): 0 as on any night, 1 a heavy shower.
    uRain: { value: 0 },
    // What ground D has taken (takeover.js): where, how far out, whether any
    // is; D's face; its own clock. And how amber the rain is, 0 to 1.
    uTaken: { value: Array.from({ length: 8 }, () => new THREE.Vector4(0, 0, -1, 0)) },
    uDee: { value: null },
    uTakenClock: { value: 0 },
    uAmber: { value: 0 },
    // The film's Sandevistan: from where (x, z), how far, and whether (GREEN).
    uGreen: { value: new THREE.Vector4(0, 0, 0, 0) },
    uGreens: { value: ["#010a02", "#04330f", "#0a6b32", "#1fcf6a", "#1ff3a8", "#7dffd8"].map((hex) => new THREE.Vector3(...pot(hex)).multiplyScalar(0.86)) },
    // 1 at the page's own first picture (the hero, world-scene.js), 0 away from
    // it and on any drive: its street steps back sooner (celAir).
    uHero: { value: 0 },
    // How much of it is day (x) and dusk (y), neither at night, and which way
    // the sun is; the city's depth as the sun sees it, and a point's place in
    // that (daylight.js).
    uSun: { value: new THREE.Vector2() },
    uSunTo: { value: new THREE.Vector3(0, 1, 0) },
    uShade: { value: null },
    uShadeFrom: { value: new THREE.Matrix4() },
  };
}

// The day's and the dusk's pots: what the tone map and the grade bring out as
// the colour beside each.
const pots = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;

// The city in the sun (daylight.js). By day everything is its own flat paint,
// and at dusk brown; a face toward the sun is lit, one away from it is that
// paint a step down, and where something stands in the light there is one
// flat near-black with a little of the paint in it.
export const SUNLIGHT = /* glsl */ `
  // Out of doors: the garage has its own light at any hour.
  float sunOut(vec3 p) {
    return p.x > 452.4 && p.x < 475.6 && p.z > -229.6 && p.z < -200.4 && p.y < 7.8 ? 0.0 : min(uSun.x + uSun.y, 1.0);
  }
  float duskOf() { return uSun.y / max(uSun.x + uSun.y, 1e-3); }
  // A thing's own paint by day, from what it is made of at night, where all
  // of it is within a step of black: by its hue, one of a few pots, and
  // what is darkest stays dark.
  vec3 sunPaint(vec3 albedo) {
    float v = max(albedo.r, max(albedo.g, albedo.b));
    float s = (v - min(albedo.r, min(albedo.g, albedo.b))) / max(v, 1e-4);
    vec3 plain = mix(${pots("#d3dcbd")}, ${pots("#efe6c2")}, smoothstep(0.035, 0.05, v));
    vec3 cold = mix(${pots("#8db4a7")}, ${pots("#b9d8b0")}, smoothstep(0.7, 0.8, albedo.g / max(albedo.b, 1e-4)));
    vec3 warm = mix(${pots("#dcc48c")}, ${pots("#c8705a")}, smoothstep(0.45, 0.55, s));
    vec3 hued = albedo.b > albedo.r ? cold : warm;
    if (albedo.g < min(albedo.r, albedo.b)) hued = ${pots("#c98f7c")};
    vec3 c = mix(plain, hued, smoothstep(0.26, 0.34, s));
    // What was bright paint already keeps its own colour.
    c = mix(c, albedo / max(v, 1e-4) * 0.62, smoothstep(0.12, 0.24, v) * smoothstep(0.5, 0.65, s));
    return mix(${pots("#38505a")}, c, smoothstep(0.009, 0.02, v));
  }
  // (Derivatives: only where there are pixels.)
  #ifndef attribute
  uniform sampler2D uShade;
  uniform mat4 uShadeFrom;
  uniform vec3 uSunTo;
  // 1 where the sun gets to p, 0 in a shadow, its edge as hard as a cut.
  float sunAt(vec3 p) {
    vec3 q = (uShadeFrom * vec4(p, 1.0)).xyz;
    if (q.x <= 0.0 || q.y <= 0.0 || q.x >= 1.0 || q.y >= 1.0) return 1.0;
    ivec2 most = textureSize(uShade, 0);
    vec2 t = q.xy * vec2(most) - 0.5;
    ivec2 i = ivec2(floor(t));
    vec2 f = fract(t);
    vec4 d = vec4(texelFetch(uShade, i, 0).r, texelFetch(uShade, min(i + ivec2(1, 0), most - 1), 0).r, texelFetch(uShade, min(i + ivec2(0, 1), most - 1), 0).r, texelFetch(uShade, min(i + 1, most - 1), 0).r);
    vec4 on = step(vec4(q.z), d);
    float k = mix(mix(on.x, on.y, f.x), mix(on.z, on.w, f.x), f.y);
    return smoothstep(0.35, 0.65, k);
  }
  // A flat face's own normal, toward the eye.
  vec3 sunFace(vec3 p) {
    vec3 n = normalize(cross(dFdx(p), dFdy(p)) + 1e-9);
    return n * (dot(n, uCam - p) < 0.0 ? -1.0 : 1.0);
  }
  // (The inside of a thin thing: the sun never gets there, and asked it is
  // speckled with its own outside's shadow.)
  bool sunInside = false;
  // x: lit, 1, or away from the sun, 0. y: with the sun on it, or beside
  // it, 1, or in the shade, 0.
  // (n: sunFace(p), taken where a derivative can be.)
  vec2 sunOnFace(vec3 p, vec3 n) {
    float lit = step(0.08, dot(n, uSunTo));
    // (What looks away from the sun is in its own shade: whether the ground
    // before it is in the sun says if any is thrown back on it.)
    float open = sunAt(p + n * mix(7.0, 0.3, lit) + uSunTo * 0.15);
    return vec2(lit, n.y < -0.5 || sunInside ? 0.0 : open);
  }
  vec3 sunBands(vec3 albedo, vec3 light, vec3 p, vec3 n) {
    vec3 paint = sunPaint(albedo);
    vec2 on = sunOnFace(p, n);
    float dusk = duskOf();
    vec3 day = mix(${pots("#0b2a33")} + paint * 0.045, mix(paint * vec3(0.56, 0.70, 0.74) + 0.014, paint, on.x), max(on.y, 0.0));
    if (dusk <= 0.0) return day;
    // At dusk the paint is under one brown light.
    float grey = dot(paint, vec3(0.2126, 0.7152, 0.0722));
    vec3 hue = mix(vec3(1.0), paint / max(grey, 1e-3), 0.35);
    vec3 low = ${pots("#1d1a22")} + paint * 0.02;
    vec3 body = mix(${pots("#4d352f")}, ${pots("#6e4b3e")}, smoothstep(0.35, 0.6, grey)) * hue;
    vec3 sun = ${pots("#e8a070")} * hue * mix(0.62, 1.1, smoothstep(0.1, 0.7, grey));
    vec3 eve = mix(mix(low, body, on.y), sun, on.x * on.y);
    // (And what is in the shade takes the signs' light, in one band.)
    float l = dot(light, vec3(0.2126, 0.7152, 0.0722));
    eve = mix(eve, low + celHue(light) * paint * 0.3, smoothstep(0.8, 0.83, l) * (1.0 - on.x * on.y) * 0.7);
    return mix(day, eve, dusk);
  }
  // The same on what has a colour of its own (a car, a train): that, and a
  // step under it.
  vec3 sunOwn(vec3 albedo, vec3 p, vec3 n) {
    vec2 on = sunOnFace(p, n);
    vec3 paint = albedo / max(max(albedo.r, max(albedo.g, albedo.b)), 1e-4) * clamp(pow(max(albedo.r, max(albedo.g, albedo.b)), 0.7), 0.05, 0.8);
    vec3 day = mix(${pots("#101a24")} + paint * 0.06, paint * mix(vec3(0.42, 0.5, 0.54), vec3(1.0), on.x) + 0.015, on.y);
    return mix(day, day * vec3(0.62, 0.42, 0.34) + 0.012, duskOf());
  }
  // And what must stay the colour it is known by (the train, the flyer, the
  // bar, the screens' frames): its paint in the sun, one step under it in any
  // shade, and that step never so deep that its own drawing is lost.
  vec3 sunKept(vec3 paint, vec3 p) {
    vec2 on = sunOnFace(p, sunFace(p));
    float lit = on.x * on.y;
    vec3 day = paint * mix(mix(vec3(0.36, 0.38, 0.47), vec3(0.6, 0.59, 0.68), on.y), vec3(1.0), lit);
    vec3 eve = paint * mix(mix(vec3(0.25, 0.17, 0.2), vec3(0.4, 0.27, 0.26), on.y), vec3(0.92, 0.55, 0.38), lit);
    return mix(day, eve, duskOf());
  }
  // A night pot brought up to what it is by daylight.
  vec3 sunLift(vec3 pot) {
    float most = max(pot.r, max(pot.g, pot.b));
    return pot / max(most, 1e-4) * clamp(pow(most, 0.66) * 1.04, 0.0, 0.84);
  }
  #endif
  // The air: three flat steps back into the haze, pale teal by day and the
  // sunset's own by dusk. And what glows is by day only its paint, no
  // brighter than a painted board, and at dusk eight tenths of itself.
  vec3 sunAir(vec3 night, vec3 col, vec3 p, float dist, float emissive) {
    float out_ = sunOut(p);
    if (out_ <= 0.0) return night;
    float dusk = duskOf();
    float most = max(col.r, max(col.g, col.b));
    float glows = smoothstep(0.15, 0.5, emissive);
    vec3 dull = col * min(1.0, mix(0.55, 1.5, dusk) / max(most, 1e-4)) * mix(1.0, 0.8, dusk);
    col = mix(col, dull, glows);
    vec3 step_ = smoothstep(vec3(118.0, 205.0, 345.0), vec3(122.0, 212.0, 357.0), vec3(dist));
    vec3 far = mix(mix(${pots("#8fd8d2")}, ${pots("#a9e6de")}, step_.y), ${pots("#c4f3ea")}, step_.z);
    vec3 eve = mix(mix(${pots("#7a4f49")}, ${pots("#a86d58")}, step_.y), ${pots("#cf8f6c")}, step_.z);
    float k = dot(step_, vec3(0.38, 0.24, 0.18));
    col = mix(col, mix(far, eve, dusk), k * mix(1.0, 0.85, dusk) * (1.0 - 0.25 * glows));
    return mix(night, col, out_);
  }
`;

/** The Sandevistan as the film has it: from the S4 outward, all there is goes
 *  to one green in six flat values, but for what is not painted by the city's
 *  own shaders: the car, and the cars it leaves. (At the wheel it is a pass
 *  over the whole picture, braindance/roam/sandevistan.js; this is the page,
 *  which has no such pass, and here it is no draw at all.) uGreen: where it
 *  comes from (x, z), how far it has got, and whether it is on. */
export const GREEN = /* glsl */ `
  uniform vec4 uGreen;
  uniform vec3 uGreens[6];
  // (Every surface in the city carries this, and a first visit waits for each
  // to be made: so it is a look into a table, and no more than it must be.)
  vec3 greenOf(vec3 c) {
    float l = dot(min(c, 2.0), vec3(0.2126, 0.7152, 0.0722));
    return uGreens[int(dot(step(vec4(${[0.2, 0.36, 0.52, 0.7].map((v) => (v ** 2.2).toFixed(4)).join(", ")}), vec4(l)), vec4(1.0)) + step(${(0.9 ** 2.2).toFixed(4)}, l))];
  }
  vec3 greened(vec3 c, vec3 p) { return uGreen.w > 0.0 && distance(p.xz, uGreen.xy) < uGreen.z ? greenOf(c) : c; }
  /** The sky and what hangs in it: once the front is past the last house. */
  vec3 greenedFar(vec3 c) { return uGreen.w > 0.0 && uGreen.z > 210.0 ? greenOf(c) : c; }
`;

export const COMMON = /* glsl */ `
  ${GREEN}
  uniform float uTime;
  uniform float uBass;
  uniform float uLevel;
  uniform sampler2D uSpill;
  uniform vec4 uSpillBounds;
  uniform float uSpillGain;
  uniform vec3 uFogColor;
  uniform vec3 uHazeColor;
  uniform float uFogDensity;
  uniform float uHaze;
  uniform vec3 uCam;
  uniform vec3 uGlowColor;
  // 1 on the kit's own materials (materials.js), unset (0) elsewhere: the
  // far city's materials lay farHaze over cityFog themselves.
  uniform float uFarKit;
  uniform float uFlash;
  uniform vec2 uFlashAt;
  uniform float uTubeClock;
  uniform vec4 uDoorLight;
  uniform vec3 uDoorColor;
  uniform vec4 uLamps[${LAMPS}];
  uniform vec3 uLampColors[${LAMPS}];
  uniform float uCel;
  uniform float uRain;
  uniform float uHero;
  uniform vec2 uSun;
  ${CEL_KEY}

  // How a surface takes the light that falls on it. On the page and in the
  // film, albedo times light. As cel animation (uCel 1) light comes in three
  // flat bands told apart by how much of it there is, an edge between each
  // and no gradient in any: near-black with a little blue in shadow, a dark
  // slate in the base band, and lit, the light's own hue at twice its
  // saturation, bent to its district's key, and one fixed value. What a
  // thing is made of says how light or dark its paint is in each, drawn
  // close together as a painter's pots are (this city's albedos run from a
  // hundredth to three quarters).
  // (The constants are what the tone map and the grade (post.js) bring out
  // as #0c1318 and #2c3448: the tone map takes about CEL_FLOOR off a dark
  // colour's every channel, so that much is under them all.)
  const float CEL_FLOOR = 0.02;
  const float CEL_BASE = 0.4;
  const float CEL_LIT = 0.8;
  // What stands (a wall, a post, a soffit) is lit only where a sign or a
  // lamp is on it; short of that it is dark with a little of the ink in it.
  const float CEL_WALL = 3.1;
  const float CEL_DEEP = 1.5;
  vec3 celHue(vec3 light) {
    vec3 hue = light / max(max(light.r, max(light.g, light.b)), 1e-4);
    hue = max(mix(vec3(dot(hue, vec3(0.2126, 0.7152, 0.0722))), hue, 2.0), 0.0);
    return hue / max(max(hue.r, max(hue.g, hue.b)), 1e-4);
  }
  // key: 0 its own colours in the light's (the garage), 1 its own paint in
  // its district's light (a car), 2 all of it in its district's key.
  ${SUNLIGHT}
  ${SHOP_FRONT}
  ${SHOP_LOFT}
  #ifndef attribute
  ${ROOF_PAINT}
  #endif
  // face: the way it looks, toward the eye (sunFace), handed in so that this
  // can be asked for in a loop, where no derivative can be taken.
  vec3 celBandsOn(vec3 albedo, vec3 light, vec3 world, float key, vec3 face) {
    if (uCel <= 0.0) return albedo * light;
    #ifndef attribute
    float sun = key > 0.0 && uSun.x + uSun.y > 0.0 ? sunOut(world) : 0.0;
    vec3 sunlit = vec3(0.0);
    if (sun > 0.0) sunlit = key == 1.0 ? sunOwn(albedo, world, face) : sunBands(albedo, light, world, face);
    if (sun >= 1.0) return sunlit;
    #endif
    float l = dot(light, vec3(0.2126, 0.7152, 0.0722));
    float v = max(max(albedo.r, max(albedo.g, albedo.b)), 1e-4);
    float stands = 0.0;
    #ifndef attribute
    if (key == 2.0) stands = step(face.y, 0.5);
    #endif
    // (The workshop and the rooftop over it are painted by hand; the rest of
    // the city, west of both, need not ask for each.)
    if (key == 2.0 && world.x > ${(Math.min(FRONT.x0, ROOF.x0) - 1).toFixed(1)}) {
      if (shopLine(albedo, world)) return mix(albedo * light, shopLinePaint(world), uCel);
      if (shopLoft(world)) return mix(albedo * light, shopLoftPaint(v, l, world), uCel);
      if (uSun.x + uSun.y <= 0.0 && shopFront(world)) return mix(albedo * light, shopFrontPaint(v, world), uCel);
      #ifndef attribute
      if (uSun.x + uSun.y <= 0.0 && roofTop(world)) return mix(albedo * light, roofPaint(v, light, l, world, face), uCel);
      #endif
    }
    vec3 paint = albedo / v * clamp(pow(v * 10.0, 0.35), 0.45, 2.0);
    // (Santo Domingo's dark is deep brown: #1a1009 and #3f2a18.)
    float brown = key > 0.0 ? celSodium(world.xz) : 0.0;
    vec3 shade = CEL_FLOOR + mix(vec3(0.0099, 0.0100, 0.0149), vec3(0.0110, 0.0050, 0.0010), brown) * mix(vec3(1.0), paint, 0.5);
    vec3 base = CEL_FLOOR + mix(vec3(0.0690, 0.0761, 0.1018), vec3(0.0900, 0.0520, 0.0260), brown) * paint;
    if (key == 2.0) l *= 1.0 - 0.6 * celMedian(world);
    // (Santo Domingo has its few lamps and no signs: their light is a shape
    // on a wall as it is.)
    float wall = mix(CEL_LIT, mix(CEL_WALL, 0.95, brown), stands);
    vec3 inks = mix(shade, base, smoothstep(CEL_BASE - 0.0125, CEL_BASE + 0.0125, l));
    float dim = stands * smoothstep(CEL_DEEP - 0.0125, CEL_DEEP + 0.0125, l);
    float bright = smoothstep(wall - 0.0125, wall + 0.0125, l);
    // (The ink of the light is found only where the light shows: most of the
    // city is in its dark, and every one of its points looked it up.)
    if (dim + bright > 0.0) {
      vec3 lit = celHue(light);
      if (key == 1.0) lit = celKey(lit, world);
      if (key == 2.0) {
        lit = celInk(lit, world.xz);
        paint = mix(vec3(max(paint.r, max(paint.g, paint.b))), paint, 0.4);
        // (What is right beside the eye, a rail's top with it, is dark against
        // what is not.)
        lit *= mix(1.0, 0.62, stands) * mix(1.0, mix(0.65, 1.0, smoothstep(8.0, 14.0, distance(world, uCam))), max(stands, step(uCam.y - 1.2, world.y)));
      }
      lit *= paint;
      vec3 deep = CEL_FLOOR + lit * 0.17;
      lit = CEL_FLOOR + lit * 0.9;
      inks = mix(inks, mix(base, deep, 0.75), dim);
      inks = mix(inks, lit, bright);
    }
    #ifndef attribute
    inks = mix(inks, sunlit, sun);
    #endif
    return mix(albedo * light, inks, uCel);
  }
  vec3 celBands(vec3 albedo, vec3 light, vec3 world, float key) {
    #ifndef attribute
    return celBandsOn(albedo, light, world, key, sunFace(world));
    #else
    return celBandsOn(albedo, light, world, key, vec3(0.0));
    #endif
  }
  vec3 celLit(vec3 albedo, vec3 light) { return celBandsOn(albedo, light, vec3(0.0), 0.0, vec3(0.0)); }
  vec3 celLitOwn(vec3 albedo, vec3 light, vec3 world) { return celBands(albedo, light, world, 1.0); }
  vec3 celLit(vec3 albedo, vec3 light, vec3 world) { return celBands(albedo, light, world, 2.0); }
  // A shut shop's steel is by night never lit: its graffiti is what is seen.
  vec3 celShut(vec3 light) {
    return light * mix(1.0, min(1.0, 0.7 / max(dot(light, vec3(0.2126, 0.7152, 0.0722)), 1e-4)), uCel * (1.0 - min(uSun.x + uSun.y, 1.0)));
  }
  // What is left of a surface's fine wear (dirt, grime, grain, its tone from
  // stone to stone) in that hand: a quarter, or it is not a painted shape.
  float celFine() {
    return 1.0 - 0.75 * uCel;
  }

  float hash12(vec2 p) {
    vec3 p3 = fract(vec3(p.xyx) * 0.1031);
    p3 += dot(p3, p3.yzx + 33.33);
    return fract((p3.x + p3.y) * p3.z);
  }
  float hash13(vec3 p3) {
    p3 = fract(p3 * 0.1031);
    p3 += dot(p3, p3.zyx + 31.32);
    return fract((p3.x + p3.y) * p3.z);
  }

  // The city's own light at a point: the ground map, strongest near the
  // street and gone by the fifth storey.
  // The garage's open door: its room's light thrown out across the wet
  // street, widening and fading as it goes, only as far up as the door is.
  vec3 doorPool(vec3 p) {
    if (uDoorLight.w <= 0.0) return vec3(0.0);
    float away = uDoorLight.x - p.x;
    float spread = uDoorLight.z + max(away, 0.0) * 0.4;
    float across = 1.0 - smoothstep(spread * 0.6, spread, abs(p.z - uDoorLight.y));
    float along = exp(-max(away, 0.0) * 0.14) * smoothstep(-0.6, 0.4, away);
    return uDoorColor * uDoorLight.w * across * along * exp(-max(p.y, 0.0) * 0.5) * 0.9;
  }

  // Inside the garage once its tubes have struck: its own light, pink off
  // the one wall, cyan off the other, white from overhead, flickering with
  // the tubes as they catch.
  vec3 garageRoom(vec3 p) {
    if (uTubeClock < 0.0) return vec3(0.0);
    if (p.x < 452.4 || p.x > 475.6 || p.z < -229.6 || p.z > -200.4 || p.y > 7.8) return vec3(0.0);
    float catching = step(0.5, hash12(vec2(floor(uTubeClock * 20.0), 7.0)));
    float on = uTubeClock > 0.6 ? 1.0 : catching * smoothstep(0.0, 0.6, uTubeClock);
    vec3 pink = vec3(1.0, 0.16, 0.5) * smoothstep(-224.0, -201.0, p.z);
    vec3 cyan = vec3(0.14, 0.82, 0.95) * (1.0 - smoothstep(-229.0, -206.0, p.z));
    vec3 white = vec3(0.85, 0.87, 0.92) * (0.35 + 0.25 * smoothstep(0.0, 7.0, p.y));
    return (pink * 0.32 + cyan * 0.32 + white * 0.22) * on * (1.0 + 0.15 * uBass);
  }

  vec3 spillAt(vec3 p) {
    vec2 uv = (p.xz - uSpillBounds.xy) * uSpillBounds.zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 s = textureLod(uSpill, uv, 0.0);
    float h = max(p.y, 0.0);
    // The map knows how high its light hangs (alpha, sixteenths of a
    // metre): what is level with a sign or a lamp, the wall it is fixed to
    // first, takes more of it than the ground under it or the floors over it.
    float dh = h - s.a * 15.94;
    float level = 0.7 + 1.5 * exp(-dh * dh * 0.22);
    return s.rgb * s.rgb * uSpillGain * (0.25 + 0.75 * exp(-h * 0.085)) * level + doorPool(p) + garageRoom(p);
  }

  // The same light on a wall somebody stands beside. A wall takes more of
  // it level with what throws it and less above and below than the ground
  // rule gives, and what the map holds between two pools counts for less:
  // so a tube or a caged lamp makes a pool on its own wall that falls off
  // up it, down it and along it, and the wall between two lamps is dark.
  vec3 spillWall(vec3 p) {
    vec2 uv = (p.xz - uSpillBounds.xy) * uSpillBounds.zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 s = textureLod(uSpill, uv, 0.0);
    float h = max(p.y, 0.0);
    float dh = h - s.a * 15.94;
    vec3 c = s.rgb * s.rgb;
    c *= mix(0.6, 1.25, smoothstep(0.03, 0.2, max(c.r, max(c.g, c.b))));
    // (And right at its own height, within a stride of it, the wall is
    // lit hard: a tube a hand from a wall is the brightest thing on it.)
    return c * uSpillGain * (0.25 + 0.75 * exp(-h * 0.085)) * (0.5 + 2.2 * exp(-dh * dh * 0.3) + 3.0 * exp(-dh * dh * 1.3)) + doorPool(p) + garageRoom(p);
  }

  // The kit's own lamps (lamp_<name>) on a surface facing n: a doorway's
  // light on the roof round it, bulbs over a roof, a sign's light on what
  // stands under it. Each reaches so far and no further.
  vec3 lampsAt(vec3 p, vec3 n) {
    vec3 sum = vec3(0.0);
    for (int i = 0; i < ${LAMPS}; i++) {
      vec4 L = uLamps[i];
      vec3 d = L.xyz - p;
      float d2 = dot(d, d);
      float r2 = L.w * L.w;
      if (d2 > r2) continue;
      float fall = 1.0 - d2 / r2;
      float ndl = 0.25 + 0.75 * max(dot(n, d) * inversesqrt(d2 + 1e-4), 0.0);
      sum += uLampColors[i] * fall * fall * ndl / (1.0 + d2 * 0.12);
    }
    return sum;
  }

  // Downtown is up the avenue: the megabuilding at its far end and the
  // hologram over it. Its air is violet and pink, as the plate paints it;
  // everywhere else the night is navy and teal. How much of downtown a look
  // along dir takes in from where the eye stands: the whole canyon from the
  // avenue itself, a halo round the hologram from anywhere else.
  // (The avenue is its own 12 m either side of the line, and the halo is a
  // few degrees round the hologram: counted out to 70 m and as wide as a
  // ninth power, every look north from Afterlife and down a Japantown lane
  // was a violet wash, a magenta haze over the road and lanes in purple.)
  float downtownK(float t) {
    float t3 = t * t * t;
    float t9 = t3 * t3 * t3;
    return mix(t9 * t9 * t9 * 0.45, t3, 1.0 - smoothstep(12.0, 30.0, abs(uCam.x)));
  }
  float downtown(vec3 dir) {
    vec2 to = vec2(-8.0, -640.0) - uCam.xz;
    return downtownK(max(dot(normalize(dir.xz + 1e-5), to * inversesqrt(dot(to, to) + 1.0)), 0.0));
  }
  // The haze and the glow along a look: the night's own, downtown's toward it.
  vec3 hazeAt(vec3 dir) {
    return mix(uHazeColor, vec3(0.0137, 0.0103, 0.0723), downtown(dir));
  }
  vec3 glowAt(vec3 dir) {
    return mix(uGlowColor, vec3(0.204, 0.129, 0.323), downtown(dir));
  }

  // Santo Domingo, the industrial edge: how far into it a point of the plan
  // is. Its air is sodium low over the yards, and the sky behind its stacks
  // a lighter teal.
  float santoAt(vec2 p) {
    vec2 d = min(p - vec2(170.0, -176.0), vec2(490.0, 48.0) - p);
    return smoothstep(-40.0, 30.0, min(d.x, d.y));
  }
  const vec3 SODIUM = vec3(0.105, 0.05, 0.014);

  // Where nobody is let near a wall with a can: Corpo Row (its towers, the
  // boulevard at z -330 and both its frontages, and west of the Afterlife
  // block the whole campus south of it, down to its lot line on the plaza
  // street) and Corpo Plaza. Told by the plan's bounds alone, in world
  // metres; 1 inside. A wall there takes a sticker or two and the rain's
  // dirt, and no poster, bill, piece or tag (pass wallMarks and shutterAt a
  // spray under 0).
  float tidy(vec2 p) {
    float row = step(124.0, p.x) * step(p.x, 446.0) * step(-420.0, p.y) * step(p.y, p.x < 384.0 ? -184.0 : -315.5);
    float plaza = step(44.0, p.x) * step(p.x, 134.0) * step(-330.0, p.y) * step(p.y, -180.0);
    return max(row, plaza);
  }

  // The city's glow in the air along a direction, at a height: low over
  // the roofs, and strongest toward downtown.
  vec3 cityGlow(vec3 dir, float y) {
    vec2 to = vec2(-8.0, -640.0) - uCam.xz;
    float t1 = max(dot(normalize(dir.xz + 1e-5), to * inversesqrt(dot(to, to) + 1.0)), 0.0);
    float street = 1.0 - smoothstep(12.0, 30.0, abs(uCam.x));
    float toward = downtownK(t1);
    // Right up the avenue, low on the horizon, downtown burns: a hot core,
    // warmer and whiter, that pulls the eye to the vanishing point.
    float hot = pow(t1, 90.0) * exp(-max(y, 0.0) * 0.1) * (0.3 + 0.7 * street);
    vec3 glow = mix(uGlowColor * 0.3, vec3(0.204, 0.129, 0.323), toward) + vec3(1.0, 0.62, 0.86) * hot * 0.45;
    // Over Santo Domingo, a pale teal band low behind the stacks.
    glow += vec3(0.02, 0.1, 0.115) * santoAt(uCam.xz) * exp(-max(y, 0.0) * 0.02);
    // A flash in the cloud lifts the whole wet air with it, cold.
    glow += vec3(0.5, 0.52, 0.75) * uFlash * 0.12;
    return glow * uHaze * exp(-max(y, 0.0) * 0.0045);
  }

  // Which eyes the round's ground, air and colour are for: every eye but
  // the two page shots whose frames are held as they were, the hero's lens
  // (the only eye under a metre: it fades in from a painted plate) and the
  // Garage section's backdrop while the garage's door stands open (the
  // page's own words are over it). 1 for every other eye.
  float freeEye() {
    return smoothstep(0.7, 1.3, uCam.y) * (1.0 - smoothstep(0.0, 0.2, uDoorLight.w));
  }
  // 1 at the page's rooftop lens (its rooftop and stack-pan shots) and its
  // contact lens, and gone a few metres off: their frames are the towers
  // round Afterlife as they are lit there, held as they were.
  float pageLens() {
    vec3 a = uCam - vec3(476.0, 37.4, -266.0);
    vec3 b = uCam - vec3(456.0, 10.4, -203.0);
    return 1.0 - smoothstep(2.0, 6.0, sqrt(min(dot(a, a), dot(b, b))));
  }
  // 0 at any of the page's six shots' eyes and 1 a few metres off (the far
  // city's uFarFree, skyline.js PAGE_EYES, in the shader).
  float pageFree() {
    vec3 a = uCam - vec3(0.6, 0.6, 10.0);
    vec3 b = uCam - vec3(73.0, 13.0, -204.0);
    vec3 c = uCam - vec3(120.0, 30.0, -230.0);
    vec3 d = uCam - vec3(476.0, 37.4, -266.0);
    vec3 e = uCam - vec3(437.0, 2.2, -292.0);
    vec3 g = uCam - vec3(456.0, 10.4, -203.0);
    return smoothstep(2.0, 6.0, sqrt(min(min(min(dot(a, a), dot(b, b)), min(dot(c, c), dot(d, d))), min(dot(e, e), dot(g, g)))));
  }

  // Distance: fog into near-black navy close to, and further off into the
  // glow of the lit city hanging in the wet air, so the end of a street is
  // brighter than its middle, as the plate has it. Santo Domingo's own air
  // is thicker and sodium, low over its yards.
  // As cel animation the air is not a gradient: what is near is clear of it,
  // and past that the city steps back in three flat layers, each further
  // toward the night's blue (#08294f on screen). What glows keeps more.
  // (Over Santo Domingo it is the sodium's, a brown dusk: #34200f.)
  vec3 celAir(vec3 col, vec3 p, float dist, float emissive) {
    // (In a heavy shower what is past sixty metres is two steps darker.)
    col *= 1.0 - 0.3 * uRain * smoothstep(58.0, 62.0, dist);
    float k = dot(smoothstep(vec3(118.0, 205.0, 345.0), vec3(122.0, 212.0, 357.0), vec3(dist)), vec3(0.42, 0.30, 0.16));
    // (The page's first picture is one place in one key: from the far side of
    // the crossing the street goes back in two more steps, its small signs
    // with it, so the moon, the figure and the near screens are what is read.)
    if (uHero > 0.0) {
      float back = uHero * dot(smoothstep(vec2(56.0, 88.0), vec2(59.0, 92.0), vec2(dist)), vec2(0.42, 0.28));
      float grey = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(col, mix(vec3(grey), col, 0.45) * vec3(0.5, 0.72, 0.95), back * emissive * 1.3);
      k = max(k, back * (1.0 + 0.25 * emissive));
    }
    return mix(col, mix(vec3(0.0315, 0.0532, 0.0954), vec3(0.0900, 0.0520, 0.0308), celSodium(p.xz)), k * (1.0 - 0.35 * emissive));
  }
  vec3 cityAir(vec3 col, vec3 p, float emissive) {
    vec3 d = p - uCam;
    float dist = length(d);
    if (uCel > 0.0) {
      vec3 night = celAir(col, p, dist, emissive);
      return uSun.x + uSun.y > 0.0 ? sunAir(night, col, p, dist, emissive) : night;
    }
    // Santo Domingo's sodium air, as much of it as the look passes
    // through (three points along it, each by how low it is): read at the
    // far end alone, everything standing in the district was one orange
    // sheet from the air, with the district's straight edge for its own.
    vec3 m1 = mix(uCam, p, 0.33);
    vec3 m2 = mix(uCam, p, 0.66);
    float santo = (santoAt(p.xz) * exp(-max(p.y, 0.0) * 0.035) + santoAt(m2.xz) * exp(-max(m2.y, 0.0) * 0.035) + santoAt(m1.xz) * exp(-max(m1.y, 0.0) * 0.035)) * 0.3333 * uHaze;
    float f = 1.0 - exp(-dist * uFogDensity * mix(1.0, 0.45, emissive) * (1.0 + 0.8 * santo));
    float low = exp(-max(p.y, 0.0) * 0.01);
    vec3 fogCol = mix(uFogColor, hazeAt(d), uHaze * low * smoothstep(40.0, 360.0, dist));
    fogCol = mix(fogCol, SODIUM, santo * 0.75 * smoothstep(20.0, 200.0, dist));
    if (dist > 120.0) fogCol += cityGlow(d, p.y) * smoothstep(120.0, 900.0, dist);
    // Depth, for every eye but the held ones (freeEye: the hero's air is the
    // page's grade, as it was). The wet air between the towers and down a
    // long street is a veil of a greyed blue over what the fog has left:
    // next to none of it on what stands near, more and more past a block
    // or two, so one layer of the city stands off the next and a far
    // block is paler and less coloured than a near one; what glows keeps
    // more of itself. Not in Santo Domingo's sodium.
    // (Laid on before the fog and in the haze's own bright blue it lit the
    // nearer walls teal and left the far ones as dark and as coloured.)
    float dd = dist * (1.0 / 360.0);
    float deep = (1.0 - exp(-dd * dd)) * exp(-max(p.y, 0.0) * 0.003) * freeEye() * uHaze * mix(1.0, 0.75, emissive) * (1.0 - santo);
    vec3 hz = hazeAt(d);
    vec3 veil = mix(vec3(0.022, 0.045, 0.09), hz * 1.6, downtown(d)) + uGlowColor * 0.08;
    vec3 c = mix(mix(col, fogCol, f), veil, deep * 0.62);
    // And past the districts the far city's own thickening air (skyline.js
    // farHaze, in step with it) on the kit's own things past 700 m, the
    // landmark megatowers: by two kilometres a tower is mostly the veil's
    // blue with its lights in it, greyed toward its cold. They stood as
    // dark and as coloured as a block across the street.
    // (Only past 600 m and on the kit's own: every other material in the
    // city runs this function too.)
    if (uFarKit > 0.5 && dist > 600.0) {
      float kf = smoothstep(220.0, 1700.0, dist) * smoothstep(600.0, 800.0, dist) * exp(-max(p.y, 0.0) * 0.001) * freeEye() * pageFree() * uHaze * (1.0 - santoAt(p.xz));
      c = mix(c, dot(c, vec3(0.2126, 0.7152, 0.0722)) * vec3(0.7, 0.95, 1.25), kf * emissive * 0.6);
      c = mix(c, veil, kf * mix(0.85, 0.5, emissive));
    }
    return c;
  }
  // What every surface in the city ends in: the air before it, and, in the
  // film's Sandevistan, the one green (GREEN, below).
  vec3 cityFog(vec3 col, vec3 p, float emissive) { return greened(cityAir(col, p, emissive), p); }
`;

// The city's props (src/world/props.js) draw the same materials instanced. One
// text does for both, and so one program (sources.js): a mesh that is not
// instanced has no instanceMatrix, and reads an attribute's resting value,
// (0, 0, 0, 1), in each of its columns.
export const STANDS = /* glsl */ `
  #ifndef USE_INSTANCING
  attribute mat4 instanceMatrix;
  #endif
  bool isOne() { return instanceMatrix[0].w > 0.5; }
  mat4 standing() { return isOne() ? modelMatrix : modelMatrix * instanceMatrix; }
`;
export const VERT_WORLD = /* glsl */ `
  ${STANDS}
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec2 vUv;
  void main() {
    mat4 m = standing();
    vec4 w = m * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(m) * normal);
    vUv = uv;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

export const VERT_WORLD_COLOR = /* glsl */ `
  ${STANDS}
  attribute vec4 color;
  varying vec3 vWorld;
  varying vec3 vNormalW;
  varying vec2 vUv;
  varying vec4 vColor;
  void main() {
    mat4 m = standing();
    vec4 w = m * vec4(position, 1.0);
    vWorld = w.xyz;
    vNormalW = normalize(mat3(m) * normal);
    vUv = uv;
    vColor = color;
    gl_Position = projectionMatrix * viewMatrix * w;
  }
`;

/**
 * The window shader both the kit's facades and the far city use. `uv` is in
 * window cells (one u per bay, one v per storey); `params` is the building's
 * lit fraction, window style (0..1, five styles) and warmth. Returns the
 * colour in rgb and how much of it is lit glass in a (for the fog).
 * Needs COMMON above it.
 *
 * A lit window at night is a room: a run of one to three bays on a floor
 * shares its light, and floors differ (an office leaves whole floors on).
 * The light is mostly white, warm in homes and cool in offices by the
 * building's warmth, with a few rooms lit by a television and a few by the
 * city's own pink and teal. Each pane has its frame, its mullions and, in
 * homes, a transom; some rooms have blinds, some curtains, and some a dark
 * shape standing against the glass. Unlit glass holds the street's light
 * and the sky's haze.
 */
export const WINDOWS = /* glsl */ `
  // A building's wall colour (its index in the colour's alpha, see the
  // builder's buildings.TINTS): charcoal, navy, teal-black, plum, brown,
  // concrete, rust, pale. A negative tint is the far city's old charcoal.
  vec3 wallTint(float t) {
    if (t < 0.0) return vec3(0.022, 0.023, 0.028);
    float i = floor(t * 8.0);
    if (i < 0.5) return vec3(0.024, 0.025, 0.03);
    if (i < 1.5) return vec3(0.017, 0.024, 0.05);
    if (i < 2.5) return vec3(0.013, 0.032, 0.036);
    if (i < 3.5) return vec3(0.032, 0.019, 0.036);
    if (i < 4.5) return vec3(0.036, 0.029, 0.023);
    if (i < 5.5) return vec3(0.052, 0.053, 0.058);
    if (i < 6.5) return vec3(0.058, 0.03, 0.017);
    return vec3(0.085, 0.085, 0.09);
  }

  // The signs' light on a tower's face, away from the held lenses: each
  // sign's colour washes the wall at its own height and the storeys under
  // it down to the street, and is gone a few storeys over it. (spillAt keeps
  // a quarter of the street's light all the way up a face, an even fill:
  // every wall was a lit blue or teal plane from its foot to its roof.)
  vec3 facadeWash(vec3 p) {
    vec2 uv = (p.xz - uSpillBounds.xy) * uSpillBounds.zw;
    if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) return vec3(0.0);
    vec4 s = textureLod(uSpill, uv, 0.0);
    float dh = max(p.y, 0.0) - s.a * 15.94;
    float k = 0.06 + 1.5 * exp(-max(dh, 0.0) * 0.24) * exp(min(dh, 0.0) * 0.06);
    return s.rgb * s.rgb * uSpillGain * k;
  }

  // sys 1 is a districts' or a megablock's own tower (the kit's facade
  // material); the far city calls windowsT, which is sys 0 and as it was.
  // strips 1 (the kit's facades only, windowsK) lights a free eye's tower
  // in strips: see below. The far city's windowsS calls keep strips 0.
  // Whether the window of a cell is lit, as windowsK has it for a tower of
  // the far city (sys 0): its room's own draw, by the run of its floor.
  float roomLit(vec2 cell, vec3 params, float tint) {
    vec2 seed = params.yz * 17.0;
    float style = floor(params.y * 8.0 + 0.5);
    bool band = style > 4.5 && style < 5.5;
    bool office = band || (style > 1.5 && style < 2.5) || (style > 3.5 && style < 4.5);
    float busy = hash12(vec2(cell.y * 1.37, 2.1) + seed);
    float own = hash12(vec2(floor(cell.x / (1.0 + floor(hash12(vec2(cell.y, 5.3) + seed) * 3.0))), cell.y) + seed + 0.5);
    if (band) return step(0.5 - params.x * 0.35, busy) * step(own, 0.92);
    float share = params.x * 0.8 * (office ? mix(0.25, 1.6, step(0.55, busy)) : 0.45 + 1.1 * busy);
    if (tint >= 0.0) {
      float zoneW = 4.0 + floor(hash12(vec2(cell.y, 6.1) + seed) * 5.0);
      float zone = floor((cell.x + hash12(vec2(cell.y, 7.3) + seed) * zoneW) / zoneW);
      float hold = busy < 0.14 ? 0.06 : (hash12(vec2(zone, cell.y * 1.7) + seed + 3.3) > 0.5 ? 1.75 : 0.25);
      if (hash12(vec2(floor(cell.x / 12.0), floor(cell.y / 3.0)) + seed + 8.8) > 0.9) hold = 3.0;
      share *= hold * 1.5;
      float coreEvery = 6.0 + floor(hash12(seed + 3.3) * 4.0);
      float plantEvery = 5.0 + floor(hash12(seed + 1.1) * 3.0);
      if (min(mod(cell.x + floor(hash12(seed + 4.4) * coreEvery), coreEvery), mod(cell.y + floor(hash12(seed + 2.2) * plantEvery), plantEvery)) < 0.5) return 0.0;
    }
    return step(own, share);
  }

  // (dpx to duvy: world's and uv's derivatives, handed in so that a cell
  // can be another's than its neighbour's on the screen. dealt: how many
  // cells along the one it is given is from its own, whose wall and dark
  // glass it keeps, and how far up its room's light is.)
  vec4 windowsAt(vec2 uv, vec3 params, vec3 world, float enabled, float tint, float sys, float strips, vec3 dpx, vec3 dpy, vec2 duvx, vec2 duvy, vec2 dealt) {
    // A tower has one window scale: its builder's cells run from 0.7 to
    // 4 m wide and 1.7 or 3.4 m tall, so a block of half cells stood on one
    // of whole ones, two buildings glued together. Cells are taken in whole
    // numbers to the nearest 3.2 by 3.4 m.
    // And its own pattern: dealt by its style and warmth alone, every tower
    // that shared them was lit window for window the same. The face's plane
    // and the way it looks are in its seed.
    vec2 bid = vec2(0.0);
    if (sys > 0.5) {
      float dt = duvx.x * duvy.y - duvx.y * duvy.x;
      if (abs(dt) > 1e-10) {
        float mu = length(dpx * duvy.y - dpy * duvx.y) / abs(dt);
        float mv = length(dpy * duvx.x - dpx * duvy.x) / abs(dt);
        float ku = mu < 2.4 ? 1.0 / max(1.0, floor(3.2 / mu + 0.5)) : (mu > 4.8 ? floor(mu / 3.2 + 0.5) : 1.0);
        float kv = mv < 2.6 ? 1.0 / max(1.0, floor(3.4 / mv + 0.5)) : (mv > 5.1 ? floor(mv / 3.4 + 0.5) : 1.0);
        uv *= vec2(ku, kv);
        duvx *= vec2(ku, kv);
        duvy *= vec2(ku, kv);
      }
      // (The way the face looks, snapped to a few steps: from the screen's
      // derivatives alone it shook pixel to pixel on a face far off, its
      // plane fell either side of a 5 m step, and a lit run of one
      // pattern and a dark run of the other made a band of white glitter.)
      vec3 fq = normalize(floor(normalize(cross(dpx, dpy) + 1e-7) * 4.0 + 0.5) + 1e-6);
      bid =vec2(hash12(vec2(floor(dot(world, fq) * 0.2 + 0.5), floor(fq.x * 1.5 + 1.5) + floor(fq.z * 1.5 + 1.5) * 3.0)), hash12(vec2(params.x * 41.0, 2.7))) * 53.0;
    }
    vec2 cell = floor(uv);
    vec2 f = fract(uv);
    // (By day no room is lit; at dusk one run in four or so.)
    float sun = uSun.x + uSun.y > 0.0 ? sunOut(world) : 0.0;
    if (sun > 0.0) enabled *= mix(1.0, duskOf() * step(hash12(vec2(floor(cell.x / 4.0), cell.y) + bid + 2.9), 0.42), sun);
    float style = floor(params.y * 8.0 + 0.5);
    // The glass in its cell, and how many lights its mullions make: a pair,
    // a tall single, an office's ribbon, a small old one, a curtain wall, a
    // ribbon band lit a whole floor at a time, a small home's window.
    vec2 m0 = vec2(0.16, 0.22);
    vec2 m1 = vec2(0.84, 0.86);
    float lights = 2.0;
    float office = 0.0;
    float band = 0.0;
    if (style > 0.5 && style < 1.5) { m0 = vec2(0.32, 0.14); m1 = vec2(0.68, 0.9); lights = 1.0; }
    else if (style > 1.5 && style < 2.5) { m0 = vec2(0.0, 0.32); m1 = vec2(1.0, 0.78); lights = 3.0; office = 1.0; }
    else if (style > 2.5 && style < 3.5) { m0 = vec2(0.24, 0.3); m1 = vec2(0.6, 0.7); lights = 1.0; }
    else if (style > 3.5 && style < 4.5) { m0 = vec2(0.04, 0.06); m1 = vec2(0.96, 0.97); lights = 2.0 + sys; office = 1.0; }
    else if (style > 4.5 && style < 5.5) { m0 = vec2(0.0, 0.3); m1 = vec2(1.0, 0.74); lights = 4.0; office = 1.0; band = 1.0; }
    else if (style > 5.5) { m0 = vec2(0.3, 0.34); m1 = vec2(0.7, 0.8); lights = 1.0; }
    // A districts' building is not one module from its foot to its roof:
    // it is stacked in zones of four to seven floors, each with its own
    // cut of the same window (its sill lower or its head higher, wider or
    // narrower in its bay, a light more or fewer), and the floor a zone
    // starts on is a ledge.
    float ledge = 0.0;
    // (A districts' or a megablock's tower seen from anywhere but the held
    // page lenses: freeEye, COMMON, and the rooftop's and the contact
    // section's lenses, whose frames are those towers' lit windows.)
    float fe = sys * freeEye() * (1.0 - pageLens());
    // (Strips: the kit's own towers, for the same eyes.)
    float sk = step(0.5, fe * strips);
    float zIdx = 0.0;
    // (The Megabuilding's blocks are flats, not offices: a dwelling face
    // where the plan's district is the Megabuilding, not a blue curtain
    // wall of office ribbon or glass.)
    bool flats = fe > 0.5 && tint >= 0.0 && office > 0.5 && band < 0.5 && world.x > -94.0 && world.x < 132.0 && world.z > -900.0 && world.z < -560.0;
    if (flats) { m0 = vec2(0.16, 0.22); m1 = vec2(0.84, 0.86); lights = 2.0; office = 0.0; }
    if (tint >= 0.0) {
      vec2 zs = params.yz * 17.0 + bid;
      float zoneH = 4.0 + floor(hash12(zs + 9.1) * 4.0);
      float zf = (cell.y + floor(hash12(zs + 5.5) * zoneH)) / zoneH;
      float zone = hash12(vec2(floor(zf), 12.7) + zs);
      float cut = fract(zone * 7.0);
      zIdx = floor(zf);
      ledge = step(fract(zf) * zoneH, 0.5);
      // (And a zone is not always its tower's own window: one in four is
      // small single windows, one in seven a pair, so no one module runs a
      // tower from its foot to its roof.)
      if (fe > 0.5 && band < 0.5) {
        float alt = fract(zone * 13.7);
        if (alt < 0.26) { m0 = vec2(0.3, 0.34); m1 = vec2(0.7, 0.8); lights = 1.0; }
        else if (alt < 0.4) { m0 = vec2(0.16, 0.22); m1 = vec2(0.84, 0.86); lights = 2.0; }
      }
      if (band < 0.5) {
        m0.y = max(m0.y - 0.1 * step(0.5, zone), 0.08);
        m1.y = min(m1.y + 0.08 * step(0.6, cut), 0.95);
        float grow = (cut - 0.5) * 0.16 * step(0.01, m0.x);
        m0.x = max(m0.x - grow, 0.03);
        m1.x = min(m1.x + grow, 0.97);
        lights = max(1.0, lights + floor(zone * 3.0) - 1.0);
      }
    }
    // (Strips, away from the held lenses: as the show paints the canyon's
    // towers, rows of lit window strips all the way up, a run of five to
    // fourteen bays lit nearly through in one long band of glass and the
    // wall dark between strips. How many of a tower's runs are strips is
    // its own (two in five to three in four, more on a busier tower), a
    // floor is dark right across (one in seven), sparse, or lit from end
    // to end by how busy it is, and a dark run keeps one room in
    // twenty-five. Lit room by room
    // at one in five, a tower was a dark face with a window here and
    // there.)
    float stripOn = 0.0;
    if (sk > 0.5 && tint >= 0.0) {
      vec2 sd = params.yz * 17.0 + bid;
      float sb = hash12(vec2(cell.y * 1.37, 2.1) + sd);
      float zw = 5.0 + floor(hash12(vec2(cell.y, 6.1) + sd) * 10.0);
      float zn = floor((cell.x + hash12(vec2(cell.y, 7.3) + sd) * zw) / zw);
      float stripK = mix(0.42, 0.72, hash12(sd + 7.7)) * (0.75 + 0.5 * clamp(params.x, 0.0, 1.0));
      float floorK = smoothstep(0.12, 0.16, sb) * (0.45 + 1.1 * sb);
      float sx = cell.x + floor(hash12(vec2(cell.y, 2.3) + sd) * 5.0);
      float sblock = step(0.9, hash12(vec2(floor(sx / 12.0), floor(cell.y / 3.0)) + sd + 8.8));
      stripOn = max(step(hash12(vec2(zn, cell.y * 1.7) + sd + 3.3), stripK * floorK), sblock);
      if (stripOn > 0.5 && band < 0.5) {
        m0.x = 0.05;
        m1.x = 0.95;
        lights = max(lights, 3.0);
        m0.y = min(m0.y, 0.3);
        m1.y = max(m1.y, 0.76);
      }
    }
    vec2 size = (m1 - m0) * vec2(3.2, 3.4);
    vec2 q = (f - m0) / (m1 - m0);
    float opening = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
    float paneArea = (m1.x - m0.x) * (m1.y - m0.y);

    // Rooms, and floors that differ in how many of theirs are lit.
    vec2 seed = params.yz * 17.0 + bid;
    float span = 1.0 + floor(hash12(vec2(cell.y, 5.3) + seed) * 3.0);
    // (An office floor of a districts' tower is open plan: a lit unit is
    // three to six bays, not a pane, or a curtain wall is a mosaic.)
    if (sys > 0.5 && office > 0.5) span = 3.0 + floor(hash12(vec2(cell.y, 5.9) + seed) * 4.0);
    vec2 room = vec2(floor(cell.x / span), cell.y);
    float busy = hash12(vec2(cell.y * 1.37, 2.1) + seed);
    float share = office > 0.5 ? mix(0.25, mix(1.6, 1.0, fe), step(0.55, busy)) : 0.45 + 1.1 * busy;
    float lit = step(hash12(room + seed + 0.5), params.x * 0.8 * share) * enabled;
    // A building of the districts (it carries its wall's tint) is not lit
    // room by room at one rate, which is an even speckle on a face seen
    // whole: a floor is lit in runs of four to eight bays and dark between
    // them, one floor in seven is dark right across, and here and there an
    // office has a dozen bays of three floors lit through. On the same
    // floors a bay in every six to nine is the stair's or the riser's and
    // has no window, and one floor in five to seven is plant behind
    // louvres: the grid is broken both ways without a period.
    bool kit = tint >= 0.0;
    float hold = 1.0;
    float block = 0.0;
    float blank = 0.0;
    float plant = 0.0;
    float runId = 0.0;
    float fill = 0.0;
    vec3 runCol = vec3(0.0);
    if (kit) {
      float zoneW = 4.0 + floor(hash12(vec2(cell.y, 6.1) + seed) * 5.0);
      // (A strip is a run of five to fourteen bays: see stripOn.)
      if (sk > 0.5) zoneW = 5.0 + floor(hash12(vec2(cell.y, 6.1) + seed) * 10.0);
      float zone = floor((cell.x + hash12(vec2(cell.y, 7.3) + seed) * zoneW) / zoneW);
      runId = zone;
      hold = hash12(vec2(zone, cell.y * 1.7) + seed + 3.3) > 0.5 ? 1.75 : 0.25;
      if (busy < 0.14) hold = 0.06;
      // (Its edges stepped floor by floor on a districts' tower: square,
      // a dozen bays by three floors lit through was a glyph on the face.)
      float bx = cell.x + sys * floor(hash12(vec2(cell.y, 2.3) + seed) * 5.0);
      block = step(0.9, hash12(vec2(floor(bx / 12.0), floor(cell.y / 3.0)) + seed + 8.8));
      if (block > 0.5) hold = 3.0;
      // (Away from the held lenses a tower is a dark mass with its rooms lit
      // here and there: a third of its zones' runs are dark, and of the
      // rest about one window in five is lit. Lit at the old rate, three in
      // five, a face was a grid of light from foot to roof.)
      if (fe > 0.5 && block < 0.5 && hash12(vec2(zone, zIdx) + seed + 6.1) < 0.34) hold *= 0.1;
      // (Times 1.5, and its rooms a tenth brighter: the stair bays, the plant floors and the dark floors
      // take a quarter of the windows, and the face is to give the street
      // as much light as it did.)
      lit = step(hash12(room + seed + 0.5), params.x * 0.8 * share * min(hold, mix(3.0, 1.4, fe)) * mix(1.5, 0.45, fe)) * enabled;
      // (Bay by bay along a strip, not room by room: a dark room of three
      // bays broke a strip in two.)
      if (sk > 0.5) {
        fill = mix(0.04, 0.9, stripOn);
        lit = step(hash12(cell * 1.13 + seed + 0.5), fill) * enabled;
      }
      if (band < 0.5) {
        float coreEvery = 6.0 + floor(hash12(seed + 3.3) * 4.0);
        float plantEvery = 5.0 + floor(hash12(seed + 1.1) * 3.0);
        blank = step(mod(cell.x + floor(hash12(seed + 4.4) * coreEvery), coreEvery), 0.5);
        plant = step(mod(cell.y + floor(hash12(seed + 2.2) * plantEvery), plantEvery), 0.5);
        opening *= (1.0 - blank) * (1.0 - plant);
      }
    }
    // A band building's floors are lit right across or not at all.
    // (A districts' tower's band floors are lit in its runs as its other
    // floors are: floor after floor lit right across in two colours was a
    // barcode from across the city.)
    if (band > 0.5 && sys < 0.5) lit = step(0.5 - params.x * 0.35, busy) * step(hash12(room + seed + 0.5), 0.92) * enabled;
    // One room in a hundred and fifty changes its mind now and then.
    float blink = hash12(room * 1.73 + 3.1);
    if (blink > 0.993) lit *= step(0.42, fract(uTime * 0.045 + blink * 17.0));
    lit *= dealt.y;
    vec2 own = cell - vec2(dealt.x, 0.0);

    float kind = hash12(room + seed + 11.3);
    float hv = hash12(cell + 7.7);
    vec3 warm = vec3(1.0, 0.6, 0.28);
    vec3 cool = vec3(0.66, 0.8, 1.0);
    vec3 wc = mix(cool, warm, smoothstep(0.25, 0.75, params.z + (kind - 0.5) * 0.6));
    if (kind > 0.975) wc = vec3(1.0, 0.22, 0.6);
    else if (kind > 0.955) wc = vec3(0.16, 0.95, 0.85);
    else if (kind > 0.915) wc = vec3(0.32, 0.46, 1.0) * (0.65 + 0.35 * sin(uTime * (4.0 + 7.0 * hv) + hv * 40.0));
    // A districts' building has one light, yellow or cyan by its warmth,
    // and the other on a pair of floors in five and in an office's block:
    // ordered bands, as the show paints a tower, where each room mixing its
    // own white, tan, pink or teal was confetti. Rooms differ in level, not
    // hue; one in a hundred is pink and one in fifty a television.
    vec3 house = mix(cool, warm, params.z);
    if (kit) {
      vec3 yellow = vec3(1.0, 0.72, 0.36);
      vec3 cyan = vec3(0.5, 0.88, 1.0);
      bool warmHouse = params.z > 0.5;
      // (On a districts' tower the other light is a tenant's run here and
      // there, not a pair of floors in five: those were the same yellow
      // and cyan bands on every tower.)
      // (A tower lit in strips mixes its two lights by its own share, a
      // strip in seven to a strip in two the other colour.)
      bool other = (sys > 0.5 ? hash12(vec2(runId, cell.y) + seed + 4.2) > mix(0.86, mix(0.86, 0.5, hash12(seed + 9.9)), sk) : hash12(vec2(floor(cell.y / 2.0), 4.2) + seed) > 0.8) || block > 0.5;
      house = warmHouse ? yellow : cyan;
      runCol = warmHouse != other ? yellow : cyan;
      wc = runCol * (0.85 + 0.3 * hash12(room + 1.9));
      // (A pink room or a television is a home's, not an office floor's.)
      float homes = 1.0 - sys * office;
      if (kind > 1.0 - 0.01 * homes) wc = vec3(1.0, 0.22, 0.6);
      else if (kind > 1.0 - 0.03 * homes) wc = vec3(0.32, 0.46, 1.0) * (0.65 + 0.35 * sin(uTime * (4.0 + 7.0 * hv) + hv * 40.0));
    } else if (sys < 0.5 && freeEye() * (1.0 - pageLens()) > 0.5) {
      // (The far city's old path, for a free eye: the house's light and
      // the other on a pair of floors in five, not each room its own
      // white, pink, teal or flicker, which from the air was confetti
      // over a landmark's face. The page's lenses keep theirs.)
      bool other = hash12(vec2(floor(cell.y / 2.0), 4.2) + seed) > 0.8;
      wc = ((params.z > 0.5) != other ? vec3(1.0, 0.72, 0.36) : vec3(0.5, 0.88, 1.0)) * (0.85 + 0.3 * hash12(room + 1.9));
    }
    // Band floors in the city's two colours, amber and cyan, floor by floor.
    vec3 bandCol = mix(vec3(1.0, 0.66, 0.3), vec3(0.3, 0.86, 1.0), step(0.5, hash12(vec2(cell.y, 3.7) + seed)));
    if (band > 0.5 && sys < 0.5) wc = bandCol;
    if (band > 0.5 && sys > 0.5) bandCol = house;
    // The eye's ray in the pane's own frame: x along the wall, y up, z in.
    vec3 fn = normalize(cross(dpx, dpy));
    float det = duvx.x * duvy.y - duvx.y * duvy.x;
    vec3 ft = (dpx * duvy.y - dpy * duvx.y) * sign(det);
    ft = normalize(vec3(ft.x, 0.0, ft.z) + 1e-5);
    float upSign = dot(vec2(dpx.y, dpy.y), vec2(duvx.y, duvy.y)) >= 0.0 ? 1.0 : -1.0;
    vec3 V = normalize(world - uCam);
    vec3 rd = vec3(dot(V, ft), V.y, max(-dot(V, fn), 1e-3));
    float qy0 = upSign > 0.0 ? q.y : 1.0 - q.y;
    // The glass is set back in the wall, REVEAL deep: where the eye meets
    // the glass plane is further along its ray, and between the wall's
    // opening and the glass it sees the reveal (the jambs, the head, the
    // sill), shaded as wall turned away from the street.
    const float REVEAL = 0.18;
    vec2 sh = rd.xy / rd.z * REVEAL / size;
    float gx = q.x + sh.x;
    float gy = qy0 + sh.y;
    float pane = opening * step(0.0, gx) * step(gx, 1.0) * step(0.0, gy) * step(gy, 1.0);
    float reveal = opening * (1.0 - pane);
    float revealShade = gy < 0.0 ? 1.25 : (gy > 1.0 ? 0.35 : 0.6);
    // Behind the glass, a room: the ray runs on into a box as wide as the
    // pane, as tall as it and three metres deep, and what it meets (the
    // ceiling with its lamp, the floor, the side walls, the back wall with
    // something against it) is lit as a room is.
    vec3 rp = vec3(clamp(gx, 0.0, 1.0) * size.x, clamp(gy, 0.0, 1.0) * size.y, 0.0);
    float qy = clamp(gy, 0.0, 1.0);
    const float ROOM_D = 3.0;
    float rtx = rd.x > 0.0 ? (size.x - rp.x) / rd.x : -rp.x / min(rd.x, -1e-4);
    float rty = rd.y > 0.0 ? (size.y - rp.y) / rd.y : -rp.y / min(rd.y, -1e-4);
    float rtz = ROOM_D / rd.z;
    float rtm = min(min(rtx, rty), rtz);
    vec3 rh = rp + rd * rtm;
    float shade;
    if (rtm == rtz) {
      // The back wall: a shadow where it meets the ceiling, a skirting at
      // its foot, and in it a door in its frame, or against it shelves
      // with what is kept on them; a lamp.
      shade = 0.55 + 0.25 * rh.y / size.y;
      float thing = hash12(room + 2.9);
      vec2 b = rh.xy / size;
      shade *= 1.0 - 0.3 * step(0.93, b.y) - 0.25 * step(b.y, 0.05);
      if (thing < 0.4) {
        float dx = abs(b.x - 0.25 - 0.5 * fract(thing * 9.0)) * size.x;
        shade *= 1.0 - 0.45 * step(dx, 0.42) * step(b.y, 0.8);
        shade *= 1.0 + 0.5 * step(abs(dx - 0.46), 0.04) * step(b.y, 0.83) + 0.5 * step(abs(b.y - 0.815), 0.015) * step(dx, 0.5);
      } else if (thing < 0.78) {
        vec2 sx = vec2(b.x - fract(thing * 5.0) * 0.5 - 0.05, b.y - 0.08) * size;
        if (sx.x > 0.0 && sx.x < 0.45 * size.x && sx.y > 0.0 && sx.y < 0.7 * size.y) {
          float item = step(0.35, hash12(floor(sx / vec2(0.14, 0.38)) + room));
          shade *= mix(0.5 + 0.45 * item, 0.3, step(fract(sx.y / 0.38), 0.12));
        }
      }
      float lampSpot = exp(-dot(rh.xy - vec2(size.x * fract(thing * 3.0), size.y * 0.45), rh.xy - vec2(size.x * fract(thing * 3.0), size.y * 0.45)) * 3.0);
      shade += lampSpot * step(0.7, thing) * 1.4;
    } else if (rtm == rty) {
      // The ceiling round its lamp, or the floor.
      if (rd.y > 0.0) {
        // (An office's is rows of panels, a home's one lamp.)
        vec2 c = vec2(rh.x - size.x * 0.5, rh.z - ROOM_D * 0.5);
        shade = office > 0.5 ? 0.6 + 1.1 * step(abs(fract(rh.z / 1.5) - 0.5), 0.22) : 0.7 + 1.6 * exp(-dot(c, c) * 1.2);
      } else {
        shade = 0.22;
      }
    } else {
      shade = 0.42 + 0.2 * rh.y / size.y;
    }
    if (band > 0.5) shade = mix(0.85 + 0.3 * qy, shade, 0.4);
    // Blinds and curtains hang at the glass and hide the room: a blind as
    // far down as it was left, a curtain drawn right across or back to the
    // sides; a curtain glows with the light behind it.
    // (Nothing hangs in a window too far off to see into: its slats were
    // a moire and its lit cloth a pale grey tile, daylit blinds on a night
    // tower. From there a lit window is flat glass in the house's light.)
    // (Away from the held lenses, by the cell's height on the screen:
    // seen along the street a cell is crushed across but not up, and by
    // its width every near window there was flat pale glass, a picture
    // stretched over the wall.)
    float pxU = abs(duvx.x) + abs(duvy.x);
    float pxV = abs(duvx.y) + abs(duvy.y);
    float flatK = smoothstep(0.03, 0.09, mix(max(pxU, pxV), max(pxV, pxU * 0.25), fe));
    wc = mix(wc, (params.z > 0.5 ? vec3(1.0, 0.72, 0.36) : vec3(0.5, 0.88, 1.0)) * (0.85 + 0.3 * hash12(room + 1.9)), flatK * (1.0 - band));
    float hb = hash12(room + 5.1);
    float blind = step(0.64, hb) * (1.0 - band) * step(0.9 - fract(hb * 37.0), qy) * (1.0 - flatK);
    float hc = hash12(room + 8.9);
    float curtain = (1.0 - office) * step(0.7, hc) * step(0.3 * step(0.5, fract(hc * 23.0)), abs(gx - 0.5)) * (1.0 - flatK);
    float interior = mix(mix(shade, 0.4 + 0.6 * smoothstep(0.0, 1.0, qy), max(blind, curtain)), 0.7, flatK);
    float blinds = mix(1.0, 0.55 + 0.45 * step(0.5, fract(qy * size.y * 6.0)), blind);
    vec3 lightCol = mix(wc, wc * vec3(1.0, 0.55, 0.4), curtain * 0.6) * mix(1.0, 0.75 + 0.25 * sin(gx * size.x * 11.0) * mix(1.0, 1.0 - smoothstep(0.04, 0.1, pxU), fe), curtain);
    // Somebody at the window now and then, against the light.
    float stuff = step(qy, 0.62) * step(abs(gx - 0.25 - 0.5 * hash12(cell + 9.1)), 0.12) * step(0.86, hash12(cell + 4.4)) * (1.0 - curtain) * (1.0 - blind);
    float bright = (0.22 + 0.45 * hv * hv) * interior * blinds * (1.0 - 0.85 * stuff) * (1.0 + 0.2 * uLevel);
    if (band > 0.5) bright = 0.5 * interior;
    if (kit) bright *= 1.1;

    vec3 spill = spillAt(world);
    // (Away from the held lenses: the wall's fill under half and the signs'
    // light where they hang, so what no sign reaches is near-black navy,
    // and its dark glass as dark: the grid of unlit windows held the haze
    // and drew the module over the whole face.)
    // (And the wash is pools: a dim one is cut more than a bright one, so
    // the wall between two signs is dark and not an even fill of all the
    // street's light.)
    vec3 fw = facadeWash(world);
    fw *= smoothstep(0.04, 0.5, max(fw.r, max(fw.g, fw.b))) * 0.75;
    if (fe > 0.0) spill = mix(spill, fw, fe);
    // (Unlit glass of a districts' tower varies by its run, not pane by
    // pane: a curtain wall's dark cells each their own tone were tiles.)
    // (Away from the held lenses glass does not scatter a sign's light as
    // a wall does: it takes less of it, and seen along the street more of
    // the night's haze, as glass does at a glancing look. A pane by a sign
    // took a quarter of its wash and was a pale card from the street.)
    float graze = pow(1.0 - min(rd.z, 1.0), 4.0) * fe;
    vec3 glass = vec3(0.01, 0.013, 0.02) * (1.0 - 0.35 * fe) + spill * mix(0.25, 0.1, fe) + uHazeColor * 0.05 * (1.0 - 0.6 * fe) * (0.4 + qy) * (0.5 + hash12(mix(own, vec2(runId, cell.y), sys) + 1.9)) + uHazeColor * 0.16 * graze;
    if (sun > 0.0) {
      // Glass in the sun: one dark flat, and across the whole face one pale
      // diagonal of sky.
      vec2 at = uv * vec2(3.2, 3.4);
      float slant = fract((at.x + at.y * 0.62) / 47.0 + hash12(params.yz * 9.0 + bid));
      float sky = step(slant, 0.19) + step(abs(slant - 0.25), 0.018);
      vec3 noon = mix(${pots("#1d4a52")}, ${pots("#8ccfc9")}, sky);
      glass = mix(glass, mix(noon, mix(${pots("#1b2330")}, ${pots("#b97c5e")}, sky * 0.8), duskOf()), sun);
      wc = mix(wc, vec3(1.0, 0.52, 0.12), sun);
      house = mix(house, vec3(1.0, 0.52, 0.12), sun);
      runCol = mix(runCol, vec3(1.0, 0.52, 0.12), sun);
      lightCol = mix(lightCol, vec3(1.0, 0.52, 0.12) * 1.3, sun);
    }
    vec3 wall = wallTint(tint) * (1.0 + (0.5 * hash12(own * 0.31 + 0.7) - 0.25) * celFine());
    vec3 celWall = celBandsOn(wall, vec3(0.03) + spill * 3.2, world, 2.0, fn * (dot(fn, uCam - world) < 0.0 ? -1.0 : 1.0));
    // (A sign's light on the wall is the sign's colour: the wall's tint is
    // for what the night lights, greyed under the signs, or a teal wall
    // under the street's white was a teal plane.)
    wall = wall * vec3(0.6 - 0.36 * fe) + mix(wall, vec3(dot(wall, vec3(0.2126, 0.7152, 0.0722)) * 1.1), 0.6 * fe) * spill * 3.2;
    wall = mix(wall, celWall, uCel);

    // The frame and its bars, 9 cm, only while they are wider than about a
    // pixel.
    float px = max(pxU, pxV);
    float mx = fract(gx * lights);
    float barX = min(mx, 1.0 - mx) * size.x / lights;
    float barY = min(gy, 1.0 - gy) * size.y;
    float transom = office > 0.5 ? 1.0 : abs(gy - 0.78) * size.y;
    // (Away from the held lenses the upright bars go by the cell's width on
    // the screen and the sill, head and transom by its height: along the
    // street the sills and heads are still there to see.)
    float bar = max((1.0 - step(0.045, barX)) * (1.0 - smoothstep(0.02, 0.05, mix(px, pxU, fe))), (1.0 - step(0.045, min(barY, transom))) * (1.0 - smoothstep(0.02, 0.05, mix(px, pxV, fe))));

    vec3 win = mix(glass, lightCol * bright, lit);
    win = mix(win, wall * 1.4, bar);
    vec3 detail = mix(wall, win, pane);
    detail = mix(detail, wall * revealShade, reveal * (1.0 - smoothstep(0.02, 0.06, mix(px, pxV, fe))));
    if (kit) {
      // The plant floor: a run of louvres between the bays' posts, a pipe
      // along its foot. The stair's bay: a recess the height of the floor
      // with a slot of wired glass, lit on one floor in three, and a
      // downpipe beside it with its shadow.
      float near = 1.0 - smoothstep(0.02, 0.07, px);
      float slat = step(0.24, f.y) * step(f.y, 0.8) * step(0.06, f.x) * step(f.x, 0.94);
      vec3 louvre = wall * mix(0.6, 0.25 + 0.9 * step(0.55, fract(f.y * 12.0)), near);
      louvre = mix(louvre, wall * 1.5, step(abs(f.y - 0.14), 0.03) * near);
      detail = mix(detail, mix(wall, louvre, slat), plant);
      float recess = step(0.3, f.x) * step(f.x, 0.7);
      float slot = step(abs(f.x - 0.5), 0.07) * step(0.2, f.y) * step(f.y, 0.85);
      float stairLit = step(0.66, hash12(cell + seed + 6.6)) * enabled;
      vec3 core = mix(wall, wall * 0.55, recess);
      core = mix(core, mix(glass, house * 0.22, stairLit), slot * near);
      core *= 1.0 - 0.5 * step(abs(f.x - 0.86), 0.025) * near;
      core = mix(core, wall * 1.5, step(abs(f.x - 0.9), 0.012) * near);
      detail = mix(detail, core, blank * (1.0 - plant));
      // A home's face away from the held lenses shows who lives there: an
      // air conditioner hung under one window in four, its grille and its
      // fan; a zone in three of balconies, a rail across each bay's foot and
      // the slab's lit lip; and on one balcony in five the washing out.
      if (fe > 0.5 && office < 0.5 && band < 0.5 && near > 0.0 && plant < 0.5 && blank < 0.5) {
        vec3 lightW = vec3(0.22 + 2.6 * uSun.x + 0.5 * uSun.y) + spill * 2.6;
        float hA = hash12(cell * 1.31 + seed + 2.7);
        vec2 ac = vec2((f.x - (hA < 0.13 ? 0.6 : 0.1)) * 3.2, (f.y - 0.015) * 3.4);
        if (hA < 0.26 && ac.x > 0.0 && ac.x < 0.84 && ac.y > 0.0 && ac.y < 0.58) {
          vec3 unit = vec3(0.13, 0.135, 0.14) * lightW;
          unit *= 1.0 - 0.45 * step(fract(ac.y / 0.06), 0.3) * step(ac.x, 0.42);
          float fan = length(ac - vec2(0.62, 0.29));
          unit *= 1.0 - 0.7 * step(fan, 0.17) + 0.4 * step(fan, 0.04);
          unit *= 1.0 - 0.4 * (step(ac.x, 0.025) + step(0.815, ac.x) + step(ac.y, 0.025));
          detail = mix(detail, unit, near);
        }
        float balc = step(hash12(vec2(zIdx, 4.4) + seed), 0.33);
        if (balc > 0.5 && f.y < 0.33) {
          float rail = step(abs(f.y - 0.3), 0.012) + step(fract(f.x * 3.2 / 0.13), 0.22) * step(0.035, f.y) * step(f.y, 0.3);
          float lip = step(f.y, 0.035);
          vec3 metal = vec3(0.04, 0.042, 0.048) * lightW * 1.6;
          detail = mix(detail, metal, clamp(rail, 0.0, 1.0) * near);
          detail = mix(detail, wall * 1.9, lip * near);
        }
        float hL = hash12(cell * 0.77 + seed + 8.3);
        if (balc > 0.5 && hL < 0.2 && f.y > 0.36 && f.y < 0.63 && f.x > 0.12 && f.x < 0.88) {
          float pk = floor((f.x - 0.12) / 0.152);
          float hp = hash12(vec2(pk, hL * 91.0));
          float drop = 0.63 - (0.1 + 0.14 * hp);
          float cloth = step(drop, f.y) * step(0.12, fract((f.x - 0.12) / 0.152)) * step(0.3, hp);
          vec3 dye = hp < 0.5 ? vec3(0.5, 0.12, 0.1) : (hp < 0.65 ? vec3(0.55, 0.5, 0.42) : (hp < 0.8 ? vec3(0.1, 0.22, 0.45) : vec3(0.42, 0.36, 0.08)));
          vec3 behind = lit * lightCol * bright * 0.5;
          detail = mix(detail, dye * (lightW * 0.35 + behind), cloth * near);
          detail = mix(detail, vec3(0.05, 0.052, 0.058) * lightW, step(abs(f.y - 0.63), 0.006) * near);
        }
      }
    }
    // (Away from the held lenses, the rain has run down from each sill: a
    // few dark streaks under every window, each its own length.)
    if (kit && fe > 0.5 && px < 0.06 && f.y < m0.y && f.x > m0.x && f.x < m1.x && blank < 0.5 && plant < 0.5) {
      float sx = floor(f.x * 3.2 / 0.11);
      float hs = hash12(vec2(sx, cell.x * 3.1 + cell.y * 7.7) + seed);
      float len = (0.15 + 0.55 * fract(hs * 13.0)) / 3.4;
      float run = step(0.55, hs) * smoothstep(m0.y - len, m0.y, f.y) * (1.0 - smoothstep(0.02, 0.06, px));
      detail *= 1.0 - 0.45 * run * celFine();
    }
    // A line of shadow under each floor's edge, and a zone's first floor
    // stands on a ledge: its lit top edge and the shadow it throws down.
    detail *= mix(1.0, 0.55, step(f.y, 0.045));
    detail = mix(detail, wall * 2.2, ledge * step(abs(f.y - 0.09), 0.035) * (1.0 - smoothstep(0.02, 0.08, px)));
    detail *= 1.0 - 0.45 * ledge * step(f.y, 0.055);

    // Far off, a cell is too small to draw: seen square on, its average; seen
    // along the street (the cells crushed across, not up), each floor's
    // average instead, a band of the floor's light between the wall's, which
    // is how a street of windows reads at a glance.
    float floorLit = clamp(band > 0.5 && sys < 0.5 ? step(0.5 - params.x * 0.35, busy) * 0.92 : params.x * 0.8 * share * (kit ? (busy < 0.14 ? 0.08 : 1.25) : 1.0) * (1.0 - plant), 0.0, 1.0) * enabled * (1.0 - 0.55 * fe);
    // (Away from the held lenses a floor seen along the street keeps its
    // runs, lit and dark, four to eight bays each: one even band of the
    // floor's average light, floor over floor, was a smeared picture of a
    // tower's face from a car on the avenue.)
    if (kit && fe > 0.5) floorLit *= min(hold, 1.6) * (0.75 + 0.5 * hash12(vec2(runId, cell.y) + seed + 5.7));
    // (A strip seen along the street is its run's light, in its colour.)
    if (sk > 0.5) floorLit = fill * (1.0 - plant) * enabled * (0.85 + 0.3 * hash12(vec2(runId, cell.y) + seed + 5.7));
    vec3 floorLight = (band > 0.5 && sk < 0.5 ? bandCol * 0.5 : mix(house, runCol, sk) * 0.36) * floorLit;
    float row = smoothstep(m0.y - pxV, m0.y + pxV, f.y) * (1.0 - smoothstep(m1.y - pxV, m1.y + pxV, f.y));
    vec3 rowCol = mix(wall, mix(glass, floorLight, min(1.0, floorLit * 1.2)), row * (m1.x - m0.x));
    vec3 avg = mix(wall, mix(glass, house * 0.33, params.x * 0.8 * enabled * (1.0 - 0.55 * fe)), paneArea);
    // (And from far off a strip is still its run's light: the strips read
    // as strips from across the city, not as an even grey.)
    if (sk > 0.5) avg = mix(wall, mix(glass, runCol * 0.33, fill * (1.0 - plant) * enabled), paneArea * (1.0 - blank));
    float farX = smoothstep(0.35, 0.9, pxU);
    float farY = smoothstep(0.35, 0.9, pxV);
    vec3 col = mix(mix(detail, rowCol, farX), avg, farY);
    float glow = mix(mix(pane * lit * (1.0 - bar), row * (m1.x - m0.x) * floorLit, farX), mix(params.x * 0.8, fill * (1.0 - plant), sk) * paneArea * (sun > 0.0 ? enabled : 1.0), farY);
    return vec4(col, glow);
  }

  vec4 windowsK(vec2 uv, vec3 params, vec3 world, float enabled, float tint, float sys, float strips) {
    return windowsAt(uv, params, world, enabled, tint, sys, strips, dFdx(world), dFdy(world), dFdx(uv), dFdy(uv), vec2(0.0, 1.0));
  }

  vec4 windowsS(vec2 uv, vec3 params, vec3 world, float enabled, float tint, float sys) {
    return windowsK(uv, params, world, enabled, tint, sys, 0.0);
  }

  vec4 windowsT(vec2 uv, vec3 params, vec3 world, float enabled, float tint) {
    return windowsS(uv, params, world, enabled, tint, 0.0);
  }

  vec4 windows(vec2 uv, vec3 params, vec3 world, float enabled) {
    return windowsT(uv, params, world, enabled, -1.0);
  }
`;
