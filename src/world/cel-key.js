// src/world/cel-key.js: one colour key a district, for the city drawn as cel
// animation (uCel, glsl.js).
//
// In the show a place is lit in one or two hues and everything in it bends to
// them. Here a sign, a tube, a window or a wall's light has its hue turned
// most of the way to the nearest of its district's, and keeps its brightness
// and its whites. The districts are the builder's
// (public/scenes/world/districts.json), in its order: where two overlap the
// first has the ground. test/cel-key.test.mjs fails if they drift.

const MAGENTA = "#ff2e88";
const VIOLET = "#8a4dff";
const AMBER = "#ffb000";
const CYAN = "#19e6ff";

/** [name, [x0, z0, x1, z1], main, accent, a third used sparingly]. */
export const DISTRICT_KEYS = [
  ["afterlife", [380, -330, 520, -176], "#1fe0a0", VIOLET],
  ["corpo", [108, -420, 470, -186], CYAN, "#a9d8ff"],
  ["deck", [-94, -95, 132, -65], VIOLET, "#1fe0a0"],
  ["plaza", [52, -456, 170, -10], CYAN, "#a9d8ff"],
  ["avenue", [-66, -186, 52, 120], MAGENTA, VIOLET, "#fcee0a"],
  ["avenue", [52, 12, 108, 120], MAGENTA, VIOLET, "#fcee0a"],
  ["canyon", [-66, -560, 132, -186], "#1fe0a0", VIOLET],
  ["mega", [-94, -900, 132, -560], AMBER, CYAN],
  ["japantown", [-170, -740, -66, 12], "#ff3a5e", AMBER],
  ["santo", [108, -186, 580, 120], "#ff9a1e", "#2ee6c8"],
];

/** Two places in them that the show has in colours of their own: Arasaka's court,
 *  black and red with white in it, and the plaza's edge where Faraday waits. They
 *  have the ground before any district. */
export const PLACE_KEYS = [
  ["court", [13, -536, 74, -448], "#ff2a3c", "#a9d8ff"],
  ["faraday", [78, -216, 112, -184], "#ff3fae", VIOLET],
];

/** A district's main colour, as it is on screen. */
export const mainOf = (district) => DISTRICT_KEYS.find(([name]) => name === district)?.[2] ?? MAGENTA;

// Japantown's street runs just inside its east edge, and the frontage across
// it stands on the avenue's ground: Japantown's key reaches over it, before
// the avenue has its turn.
const EAST = 9;
const PLACES = DISTRICT_KEYS.filter(([name]) => name !== "japantown");
PLACES.unshift(...PLACE_KEYS);
PLACES.splice(4 + PLACE_KEYS.length, 0, ...DISTRICT_KEYS.filter(([name]) => name === "japantown").map(([name, [x0, z0, x1, z1], ...hues]) => [name, [x0, z0, x1 + EAST, z1], ...hues]));

const SANTO = DISTRICT_KEYS.find(([name]) => name === "santo")[1];

/** How many metres the keys of two districts blend over where they meet. */
const BLEND = 12;
/** How far a hue goes to its district's. */
const PULL = 0.85;

// A hue as the shader has it: of linear light, in turns.
const linear = (hex) => [1, 3, 5].map((i) => {
  const v = parseInt(hex.slice(i, i + 2), 16) / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
});
export function hueOf(hex) {
  const [r, g, b] = linear(hex);
  const most = Math.max(r, g, b);
  const span = most - Math.min(r, g, b);
  const h = most === r ? (g - b) / span : most === g ? 2 + (b - r) / span : 4 + (r - g) / span;
  return (h / 6 + 1) % 1;
}

// A third of each main colour (35 % on the screen), as the road's rarest
// stroke has it: what the tone map and the grade bring out as that.
const STROKE = {
  "#1fe0a0": [0.0419, 0.1119, 0.0783],
  [CYAN]: [0.0408, 0.1174, 0.1266],
  [VIOLET]: [0.073, 0.0503, 0.1202],
  [MAGENTA]: [0.1251, 0.0364, 0.0584],
  [AMBER]: [0.1135, 0.0701, 0.0126],
  "#ff3a5e": [0.1279, 0.0417, 0.0481],
  "#ff9a1e": [0.1277, 0.0741, 0.0342],
  "#ff2a3c": [0.1284, 0.0358, 0.0432],
  "#ff3fae": [0.1247, 0.0452, 0.0773],
};

const f = (v) => v.toFixed(4);
const full = (hex) => { const c = linear(hex); return c.map((v) => v / Math.max(...c)); };

// The places four at a time, one to a lane, and worked out side by side with
// no branch: written out one after another they were a tenth of what every
// shader in the city took to build. `of` is what a lane holds.
const FOURS = [0, 4, 8].map((i) => PLACES.slice(i, i + 4));
const four = (places, of) => `vec4(${[0, 1, 2, 3].map((i) => f(places[i] ? of(places[i]) : 0)).join(", ")})`;
// The share of each place, first come first served, and what is left over.
const shares = (inside) => FOURS.map((p, k) => `
    vec4 w${k} = celShare(${inside(p)}, left);`).join("");
const RECT = [([, r]) => r[0], ([, r]) => r[2], ([, r]) => r[1], ([, r]) => r[3]];
const rectIn = (fn) => (p) => `${fn}(p, ${RECT.map((of) => four(p, of)).join(", ")})`;
// A number each place has, and a colour, by those shares.
const sum = (of) => FOURS.map((p, k) => `dot(w${k}, ${four(p, of)})`).join(" + ");
const own3 = (places, of) => `vec3(${[0, 1, 2].map((i) => `dot(w, ${four(places, (p) => of(p)[i])})`).join(", ")})`;
const sum3 = (of) => `vec3(${[0, 1, 2].map((i) => sum((p) => of(p)[i])).join(", ")})`;

export const CEL_KEY = /* glsl */ `
  // Whether a light of hue h is a district's main colour's (a) or its
  // accent's (b): the main one's, unless it is plainly the other's.
  bool celNearer(float h, float a, float b) {
    vec2 d = abs(fract(vec2(a, b) - h + 0.5) - 0.5);
    return d.x * 0.45 <= d.y;
  }
  // Each of four places' share of what the ones before it left.
  vec4 celShare(vec4 k, inout float left) {
    vec4 o = 1.0 - k;
    vec4 w = left * k * vec4(1.0, o.x, o.x * o.y, o.x * o.y * o.z);
    left *= o.x * o.y * o.z * o.w;
    return w;
  }
  // Whether p is in each of four, and how far in, blending where they meet.
  vec4 celWithin(vec2 p, vec4 x0, vec4 x1, vec4 z0, vec4 z1) {
    return vec4(greaterThan(p.xxxx, x0)) * vec4(lessThan(p.xxxx, x1)) * vec4(greaterThan(p.yyyy, z0)) * vec4(lessThan(p.yyyy, z1));
  }
  vec4 celBlend(vec2 p, vec4 x0, vec4 x1, vec4 z0, vec4 z1) {
    return clamp(min(min(p.xxxx - x0, x1 - p.xxxx), min(p.yyyy - z0, z1 - p.yyyy)) / ${f(BLEND)} + 0.5, 0.0, 1.0);
  }
  // The one ink a light is painted in at a point of the plan: two to a
  // district and nothing between them, so a wall changes colour at an edge.
  vec3 celInk(vec3 light, vec2 p) {
    float most = max(light.r, max(light.g, light.b));
    float span = max(most - min(light.r, min(light.g, light.b)), 1e-5);
    float h = (most == light.r ? (light.g - light.b) / span : (most == light.g ? 2.0 + (light.b - light.r) / span : 4.0 + (light.r - light.g) / span)) / 6.0;
    float left = 1.0;${shares(rectIn("celWithin"))}
    if (left > 0.0) return light / max(most, 1e-4);
    return celNearer(h, ${sum(([, , main]) => hueOf(main))}, ${sum(([, , , accent]) => hueOf(accent))})
      ? ${sum3(([, , main]) => full(main))}
      : ${sum3(([, , , accent]) => full(accent))};
  }
  // The planted strip down Corpo Row's boulevard, whose lamps are small.
  float celMedian(vec3 p) {
    return step(abs(p.z + 330.0), 1.0) * step(140.0, p.x) * step(p.x, 424.0) * step(p.y, 9.0);
  }
  // From hue h to the nearest of a district's, in turns: its main hue a
  // little nearer than it is, its third counted only from close by.
  vec4 celTurn(float h, vec4 a, vec4 b, vec4 c) {
    vec4 da = fract(a - h + 0.5) - 0.5, db = fract(b - h + 0.5) - 0.5, dc = fract(c - h + 0.5) - 0.5;
    vec4 fa = abs(da) * 0.8, fb = abs(db);
    return mix(mix(db, da, step(fa, fb)), dc, step(0.0, c) * (1.0 - step(min(fa, fb), abs(dc) * 2.0)));
  }
  // The turn a hue takes at a point of the plan, and that place's one flat
  // colour (black past the districts, where nothing is turned).
  // (stroke is that colour at 35 %, as the road is painted with it.)
  float celPlace(vec2 p, float h, out vec3 flat_, out vec3 stroke) {
    float left = 1.0, turn = 0.0;
    flat_ = vec3(0.0);
    stroke = vec3(0.0);
    ${FOURS.map((places) => `if (left > 0.0) {
      vec4 w = celShare(${rectIn("celBlend")(places)}, left);
      if (w != vec4(0.0)) {
        flat_ += ${own3(places, ([, , main]) => linear(main))};
        stroke += ${own3(places, ([, , main]) => STROKE[main])};
        turn += dot(w, celTurn(h, ${four(places, ([, , main]) => hueOf(main))}, ${four(places, ([, , , accent]) => hueOf(accent))}, ${four(places, ([, , , , third]) => (third ? hueOf(third) : -1))}));
      }
    }`).join("\n    ")}
    stroke += left * vec3(0.0744, 0.0814, 0.1012);
    return turn;
  }
  // How far into Santo Domingo, whose dark is deep brown and not slate.
  float celSodium(vec2 p) {
    return clamp(min(min(p.x - (${f(SANTO[0])}), ${f(SANTO[2])} - p.x), min(p.y - (${f(SANTO[1])}), ${f(SANTO[3])} - p.y)) / ${f(BLEND)} + 0.5, 0.0, 1.0);
  }
  vec3 celKeyed(vec3 colour, vec3 world, out vec3 flat_) {
    float most = max(colour.r, max(colour.g, colour.b));
    float least = min(colour.r, min(colour.g, colour.b));
    float span = max(most - least, 1e-5);
    vec3 stroke;
    float h = most == colour.r ? (colour.g - colour.b) / span : (most == colour.g ? 2.0 + (colour.b - colour.r) / span : 4.0 + (colour.r - colour.g) / span);
    h /= 6.0;
    float turn = ${f(PULL)} * smoothstep(0.15, 0.4, span / max(most, 1e-4)) * celPlace(world.xz, h, flat_, stroke);
    // (By day the whole city is one place and the key is a quarter of itself,
    // at dusk half; and there no hue goes part of a long way, which would
    // leave an amber window in a cyan street green.)
    if (uSun.x + uSun.y > 0.0) turn *= (1.0 - 0.75 * uSun.x - 0.5 * uSun.y) * mix(1.0, step(abs(turn), 0.12), min(uSun.x + uSun.y, 1.0));
    // (And by night one that goes a long way goes all of it: amber stopped
    // short of cyan at mint.)
    else turn *= mix(1.0, ${f(1 / PULL)}, smoothstep(0.15, 0.3, abs(turn)));
    h += turn;
    vec3 c = least + span * clamp(abs(fract(h + vec3(0.0, 2.0 / 3.0, 1.0 / 3.0)) * 6.0 - 3.0) - 1.0, 0.0, 1.0);
    // (A red turned green is three times as bright to the eye: held to near
    // what it was.)
    const vec3 seen = vec3(0.2126, 0.7152, 0.0722);
    return c * pow(clamp(dot(colour, seen) / max(dot(c, seen), 1e-5), 0.2, 1.0), 0.7);
  }
  // A colour bent to its district's key.
  vec3 celKey(vec3 colour, vec3 world) {
    if (uCel <= 0.0) return colour;
    vec3 flat_;
    return mix(colour, celKeyed(colour, world, flat_), uCel);
  }
  // The same for what glows, which far off is no field of dots: from 120 m
  // it runs together into its place's one flat colour, six tenths of it by
  // 200, but for what stays lit (keep 1), the few signs a far street has.
  vec3 celGlow(vec3 colour, vec3 world, float keep) {
    if (uCel <= 0.0) return colour;
    vec3 flat_;
    vec3 c = celKeyed(colour, world, flat_) * mix(1.0, 0.35, celMedian(world) * step(world.y, 1.4) * (1.0 - min(uSun.x + uSun.y, 1.0)));
    c = mix(c, flat_ * 0.2, 0.6 * (1.0 - keep) * smoothstep(120.0, 200.0, length(world - uCam)) * step(1e-3, dot(flat_, vec3(1.0))));
    return mix(colour, c, uCel);
  }
`;

/** The ground's own light, for the shaders that have ground.js as well: what
 *  is laid flat is lit in the same bands, but never past seven tenths of
 *  white, and what stands over it throws a hard diagonal of shade across. */
export const CEL_GROUND = /* glsl */ `
  // 1 where the light gets between the buildings to p, 0 in their shade:
  // slanting bars, one to a lot, each its own width.
  float celGap(vec2 p) {
    vec4 e;
    vec4 s = streetAt(p, e);
    bool alongZ = s.x >= s.y;
    float off = max(s.x, s.y) < -50.0 ? p.y * 0.6 : (alongZ ? abs(e.x) : abs(e.z));
    float t = ((alongZ && s.x > -50.0 ? p.y : p.x) + off * 0.9) / 19.0;
    float d = abs(fract(t) - 0.5) - 0.17 - 0.15 * hash12(vec2(floor(t), 3.0));
    return clamp(0.5 - d / max(fwidth(t), 1e-4), 0.0, 1.0);
  }
  // (Between the buildings it is a dark tone of its colour, and the colour
  // itself only at the foot of what throws it, a door or a window, in the
  // shape its light has there.)
  const float CEL_DOOR = 1.32;
  // (In two halves, round the one celLit a shader has: every call of it is
  // all of it written out again, a tenth of a second and more of what the
  // graphics card needs before it can draw the first of them.)
  vec3 celFloorLight(vec3 light, vec3 world) {
    if (uSun.x + uSun.y >= 1.0) return light;
    float l = dot(light, vec3(0.2126, 0.7152, 0.0722));
    return light * mix(min(1.0, 0.7 / max(l, 1e-4)), 1.0, max(celGap(world.xz), step(CEL_DOOR, l)));
  }
  float celFloorHold(vec3 col, vec3 light) {
    float l = dot(light, vec3(0.2126, 0.7152, 0.0722));
    float hold = min(1.0, 0.3 / max(dot(col, vec3(0.2126, 0.7152, 0.0722)), 1e-4)) * mix(1.0, l > CEL_DOOR ? 0.5 : 0.2, step(CEL_LIT, l));
    return mix(hold, 1.0, min(uSun.x + uSun.y, 1.0));
  }
  vec3 celFloor(vec3 albedo, vec3 light, vec3 world) {
    light = celFloorLight(light, world);
    vec3 col = celLit(albedo, light, world);
    return col * celFloorHold(col, light);
  }
`;
