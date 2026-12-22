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

// Japantown's street runs just inside its east edge, and the frontage across
// it stands on the avenue's ground: Japantown's key reaches over it, before
// the avenue has its turn.
const EAST = 9;
const PLACES = DISTRICT_KEYS.filter(([name]) => name !== "japantown");
PLACES.splice(4, 0, ...DISTRICT_KEYS.filter(([name]) => name === "japantown").map(([name, [x0, z0, x1, z1], ...hues]) => [name, [x0, z0, x1 + EAST, z1], ...hues]));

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

const f = (v) => v.toFixed(4);
const rect = ([, [x0, z0, x1, z1], main, accent, third]) => `
      w = left * clamp(min(min(p.x - (${f(x0)}), ${f(x1)} - p.x), min(p.y - (${f(z0)}), ${f(z1)} - p.y)) / ${f(BLEND)} + 0.5, 0.0, 1.0);
      if (w > 0.0) {
        turn += w * celTurn(h, ${f(hueOf(main))}, ${f(hueOf(accent))}, ${third ? f(hueOf(third)) : "-1.0"});
        flat_ += w * vec3(${linear(main).map(f).join(", ")});
        left -= w;
      }`;

export const CEL_KEY = /* glsl */ `
  // From hue h to the nearest of a district's, in turns: its main hue a
  // little nearer than it is, its third counted only from close by.
  float celTurn(float h, float a, float b, float c) {
    vec3 d = fract(vec3(a, b, c) - h + 0.5) - 0.5;
    vec3 far = abs(d) * vec3(0.8, 1.0, 2.0);
    float t = far.x <= far.y ? d.x : d.y;
    return c >= 0.0 && far.z < min(far.x, far.y) ? d.z : t;
  }
  // The turn a hue takes at a point of the plan, and that place's one flat
  // colour (black past the districts, where nothing is turned).
  float celPlace(vec2 p, float h, out vec3 flat_) {
    float left = 1.0;
    float turn = 0.0;
    float w;
    flat_ = vec3(0.0);
    ${PLACES.map(rect).join("")}
    return turn;
  }
  vec3 celKeyed(vec3 colour, vec3 world, out vec3 flat_) {
    float most = max(colour.r, max(colour.g, colour.b));
    float least = min(colour.r, min(colour.g, colour.b));
    float span = max(most - least, 1e-5);
    float h = most == colour.r ? (colour.g - colour.b) / span : (most == colour.g ? 2.0 + (colour.b - colour.r) / span : 4.0 + (colour.r - colour.g) / span);
    h /= 6.0;
    h += ${f(PULL)} * smoothstep(0.15, 0.4, span / max(most, 1e-4)) * celPlace(world.xz, h, flat_);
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
    vec3 c = celKeyed(colour, world, flat_);
    c = mix(c, flat_ * 0.2, 0.6 * (1.0 - keep) * smoothstep(120.0, 200.0, length(world - uCam)) * step(1e-3, dot(flat_, vec3(1.0))));
    return mix(colour, c, uCel);
  }
`;
