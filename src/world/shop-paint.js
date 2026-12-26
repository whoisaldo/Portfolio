// src/world/shop-paint.js: the workshop's own paint, where the city is drawn
// as cel animation (uCel). In the show a building is a few flat paints with
// light as a shape on them: slate below, rusted orange above, a near-black
// foot, and one lamp's colour only where that lamp is. The light map washed
// the whole front, and both of the room's long walls, in one bright neon.
import { pot } from "./cel-paint.js";

const DOOR = { z: -215, half: 3, top: 4.6 };
export const FRONT = { x0: 450.9, x1: 452.45, z0: -229.95, z1: -199.6, top: 9.6 };

const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;
const n = (v) => v.toFixed(3);

const EDGE = /* glsl */ `
  // A brush's edge: how far a painted shape's outline wanders, -1 to 1.
  float brushAt(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
    return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y) * 2.0 - 1.0;
  }
  float brushed(vec2 p) { return brushAt(p) * 0.65 + brushAt(p * 3.7) * 0.35; }`;

/** The street front, in celBands (glsl.js): every surface of it at once. */
export const SHOP_FRONT = /* glsl */ `
  ${EDGE}
  bool shopSill(vec3 p) {
    return p.y < 0.12 && p.x > ${n(FRONT.x0)} && p.x < 454.8 && abs(p.z - (${n(DOOR.z)})) < 3.9;
  }
  bool shopFront(vec3 p) {
    return shopSill(p) || p.x > ${n(FRONT.x0)} && p.x < ${n(FRONT.x1 + 0.95)} && p.z > ${n(FRONT.z0)} && p.z < ${n(FRONT.z1)} && p.y < ${n(FRONT.top)};
  }
  vec3 shopFrontPaint(float v, vec3 p) {
    bool sill = shopSill(p);
    float rag = brushed(sill ? p.zx * 1.1 : p.zy * vec2(0.5, 0.7));
    // The doorsill: dark concrete, and the tubes' green along each jamb.
    if (sill) return mix(${ink("#1d2a38")}, ${ink("#1a7a56")}, step(${n(DOOR.half)} - abs(p.z - (${n(DOOR.z)})), 0.75 + 0.2 * rag));
    // The back of it, the shutters and the door's gear seen from the room.
    if (p.x > ${n(FRONT.x1)}) return mix(${ink("#223241")}, ${ink("#35505c")}, step(2.6, p.y)) * mix(1.0, 0.62, step(fract(p.y / 0.36), 0.12)) * clamp(pow(v * 4.0, 0.3), 0.6, 1.1);
    float run = brushed(vec2(p.z * 2.1, p.y * 0.22));
    // Out from the door's edge, and down from the tube under the eave.
    float out_ = length(max(vec2(abs(p.z - (${n(DOOR.z)})) - ${n(DOOR.half)}, p.y - ${n(DOOR.top)}), 0.0));
    vec3 wall = mix(${ink("#39435a")}, ${ink("#626c7c")}, step(0.0, p.y - 2.5 + rag * 0.7));
    wall = mix(wall, ${ink("#2b3448")}, step(0.52, run) * step(2.0, p.y));
    vec3 rust = mix(${ink("#7a2f17")}, ${ink("#b5481f")}, step(0.0, p.y - 6.5 + rag * 0.5));
    rust = mix(rust, ${ink("#4c2018")}, step(0.55, run));
    vec3 c = mix(wall, rust, step(5.2, p.y));
    c = mix(c, ${ink("#0c1330")}, step(p.y, 1.05 + 0.05 * rag));
    c = mix(c, ${ink("#167a50")}, step(out_, 1.05 + 0.3 * rag) * step(1.05, p.y));
    c = mix(c, ${ink("#2fd68a")}, step(out_, 0.34 + 0.05 * rag));
    // (What the surface is made of still says a little: a vent, a frame.)
    return c * clamp(pow(v * 4.0, 0.3), 0.55, 1.15);
  }`;

/** The office over the parts room and its stair, in celBands (glsl.js): the
 *  room's own steel, with the walls' orange along the deck's edge. The light
 *  map gave it the street's lilac and the door's green, in shards. */
export const SHOP_LOFT = /* glsl */ `
  bool shopLoft(vec3 p) {
    return p.x > ${n(FRONT.x1 + 0.95)} && p.x < 463.0 && p.z > -207.75 && p.z < -200.4 && p.y > 0.05 && p.y < 6.3;
  }
  // The bays' lines on the floor: road yellow, brighter under each bay's long
  // lamp. (By the light map they were brown, and green once the last street's
  // signs were in it.)
  bool shopLine(vec3 albedo, vec3 p) {
    return p.y < 0.05 && p.x > ${n(FRONT.x1 + 0.05)} && p.x < 475.5 && p.z > -229.5 && p.z < -200.5 && albedo.r > albedo.b * 3.0 && albedo.g > albedo.b * 2.0;
  }
  vec3 shopLinePaint(vec3 p) {
    vec2 bay = abs(p.xz - vec2(463.0, p.z > -218.5 ? -215.0 : -222.0)) - vec2(3.1, 1.5);
    return mix(${ink("#8a6015")}, ${ink("#e0a01e")}, step(length(max(bay, 0.0)), 1.6));
  }
  // l: how much light, as celBands has it.
  vec3 shopLoftPaint(float v, float l, vec3 p) {
    vec3 c = mix(${ink("#13263a")}, ${ink("#294a58")}, step(CEL_BASE, l));
    c = mix(c, ${ink("#4b8c8f")}, step(CEL_LIT, l));
    c *= clamp(pow(v * 10.0, 0.25), 0.62, 1.12);
    float edge = step(abs(p.y - 2.98), 0.235) * max(step(abs(p.x - 458.2), 0.03), step(abs(p.z + 207.5), 0.03));
    return mix(c, mix(${ink("#7a2f17")}, ${ink("#b5431a")}, step(CEL_BASE, l)), edge);
  }`;

/** The room's walls and its floor (garage-materials.js). */
export const SHOP_ROOM = /* glsl */ `
  // The room coming up as its tubes strike: once, never in the tubes' own
  // flicker, which on whole walls would be a flash twenty times a second.
  float roomLit() { return mix(0.35, 1.0, smoothstep(0.0, 0.6, uTubeClock)); }
  vec3 roomWall(vec3 p, vec3 nrm, float grain) {
    float a = abs(nrm.x) > abs(nrm.z) ? p.z + 215.0 : p.x - 463.0;
    float rag = brushed(vec2(a * 0.35, p.y * 0.3));
    float reach = fract(floor(a / 5.8 + 0.5) * 0.618);
    // A lamp each 5.8 m under the trusses, its light a shape on the wall.
    float off = abs(fract(a / 5.8 + 0.5) - 0.5) * 5.8;
    float fall = 5.5 - p.y;
    float cone = step(off, 0.4 + fall * 0.44 + rag * 0.12) * step(0.0, fall);
    float core = step(off, 0.16 + fall * 0.26) * step(0.0, fall) * step(fall + (a - floor(a / 5.8 + 0.5) * 5.8) * 0.3, 1.2 + 1.5 * reach);
    vec3 c = mix(${ink("#1b3342")}, ${ink("#0e1b2a")}, step(5.5 + rag * 0.2, p.y));
    c = mix(c, ${ink("#2c6470")}, cone);
    c = mix(c, ${ink("#63b3ad")}, core);
    c *= mix(1.0, grain, 0.35);
    c = mix(c, ${ink("#eafff4")}, step(off, 0.34) * step(abs(p.y - 5.46), 0.055));
    c = mix(c, ${ink("#b5431a")}, step(p.y, 1.52));
    return mix(c, ${ink("#0b1230")}, step(p.y, 1.24 + 0.03 * rag));
  }
  vec3 roomFloor(vec3 p) {
    vec2 q = p.xz;
    float px = max(fwidth(q.x) + fwidth(q.y), 1e-4);
    float rag = brushed(q * 0.45);
    vec3 c = mix(${ink("#1d2838")}, ${ink("#151e2c")}, step(0.3, brushed(q * vec2(0.35, 0.5) + 7.0)));
    // Under each bay's long lamp, and in from the street through the door.
    vec2 bay = abs(q - vec2(463.0, q.y > -218.5 ? -215.0 : -222.0)) - vec2(3.1, 1.5);
    float pool = length(max(bay, 0.0)) + min(max(bay.x, bay.y), 0.0);
    c = mix(c, ${ink("#33465a")}, step(pool, 1.3 + rag * 0.28));
    c = mix(c, ${ink("#5b7388")}, step(pool, 0.5 + rag * 0.16));
    float in_ = q.x - 452.4;
    c = mix(c, ${ink("#1f6a52")}, step(abs(q.y + 215.0), 3.0 + in_ * 0.22 + rag * 0.35) * step(in_, 3.0 + rag * 0.7));
    // The slab's joints, a finger wide.
    vec2 g = abs(fract((q - vec2(452.4, -215.0)) / vec2(4.6, 3.5)) - 0.5) * vec2(4.6, 3.5);
    float joint = 1.0 - smoothstep(0.02, 0.02 + px, min(2.3 - g.x, 1.75 - g.y));
    c = mix(c, ${ink("#0a101c")}, joint * (1.0 - smoothstep(0.03, 0.09, px)));
    float wall = min(min(475.5 - q.x, q.y + 229.5), -200.5 - q.y);
    return mix(c, ${ink("#0b111e")}, step(wall, 1.0 + rag * 0.3));
  }`;
