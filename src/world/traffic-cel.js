// src/world/traffic-cel.js: the street's cars drawn as cel animation, where
// the city is (shared.uCel, glsl.js): squared-up bodies, most of them near
// black, their paint in two flat tones with one hard edge between them, one
// hard highlight along the shoulder and one across the top; a thin line of
// trim round the glass and along the sill, gold or pale on a black car;
// flat glass with one hard diagonal; wheels as dark discs with a few white
// scratches that turn; lamps as flat shapes; and a ragged brushed shadow.
// Everything is drawn from the car's own metres and never from its model,
// so a car is the same drawing at ten metres and at eighty. traffic.js
// compiles it in (CEL) and has everything else.
import * as THREE from "three";
import { pot } from "./cel-paint.js";
import { NCPD_GLSL } from "./ncpd-letters.js";

// Near black in five of sixteen, dark olive, oxblood, slate and navy in
// most of the rest, and four that are loud.
const PAINTS = ["#12141f", "#d01a7c", "#2e3320", "#15121c", "#4c131d", "#10172a", "#12918c", "#3c4254", "#14161f", "#253a2c", "#6d24ae", "#1c2658", "#17141d", "#ddd6be", "#5e1a22", "#c9481a"];
export const CEL_PAINTS = PAINTS.map(pot);
export const CEL_TAXI = pot("#f4dc0c");
export const CEL_NCPD = pot("#dfeae6");

// How each kind is squared up, in metres: its nose and its boot lifted, its
// windscreen and its back glass stood more upright.
const SQUARE = {
  hatch: [0.15, 0.05, 0.2, 0.1],
  sedan: [0.16, 0.1, 0.24, 0.3],
  van: [0.04, 0, 0.12, 0],
  wedge: [0.15, 0.09, 0.16, 0.18],
  pickup: [0.05, 0, 0.16, 0.06],
  micro: [0.06, 0, 0.08, 0.06],
};
export const squareOf = (kind) => new THREE.Vector4(...(SQUARE[kind] ?? [0, 0, 0, 0]));

const smooth = (a, b, v) => {
  const u = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return u * u * (3 - 2 * u);
};
/** Where a lamp at `p` (its own frame) is once its car is squared up: as
 *  the vertex shader below has it. */
export function squaredLamp(kind, p, box, seam, wheel) {
  const s = SQUARE[kind];
  if (!s) return p;
  const [x, y, z] = p;
  const above = Math.min(1, Math.max(0, (y - seam[3]) / Math.max(box.max.y - seam[3], 0.2)));
  const up = smooth(seam[2], seam[3] * 0.8, y) * (1 - above);
  return [x, y + up * (s[0] * smooth(wheel[0] - 0.6, box.max.z, z) + s[1] * smooth(wheel[0] - 0.4, -box.min.z, -z)), z];
}

/** aRim: how far each corner of a pane is from the pane's own edges, one
 *  number an edge, so the shader can draw a line of trim round it: a
 *  triangle's edge that no other pane's triangle shares is the glass's edge.
 *  (`geometry` is not indexed.) */
export function withRim(geometry) {
  const P = geometry.attributes.position.array;
  const K = geometry.attributes.aKind.array;
  const n = K.length;
  const rim = new Float32Array(n * 3).fill(9);
  const key = (i) => `${Math.round(P[i * 3] * 400)},${Math.round(P[i * 3 + 1] * 400)},${Math.round(P[i * 3 + 2] * 400)}`;
  const count = new Map();
  const panes = [];
  for (let t = 0; t < n; t += 3) {
    if (Math.round(K[t]) !== 2) continue;
    const k = [key(t), key(t + 1), key(t + 2)];
    const edges = [0, 1, 2].map((e) => [k[(e + 1) % 3], k[(e + 2) % 3]].sort().join("|"));
    panes.push([t, edges]);
    for (const e of edges) count.set(e, (count.get(e) ?? 0) + 1);
  }
  const v = (i) => new THREE.Vector3(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
  for (const [t, edges] of panes) {
    const c = [v(t), v(t + 1), v(t + 2)];
    const twice = c[1].clone().sub(c[0]).cross(c[2].clone().sub(c[0])).length();
    edges.forEach((e, i) => {
      if (count.get(e) > 1) return;
      const long = c[(i + 1) % 3].distanceTo(c[(i + 2) % 3]) || 1;
      for (let k = 0; k < 3; k++) rim[(t + k) * 3 + i] = k === i ? twice / long : 0;
    });
  }
  geometry.setAttribute("aRim", new THREE.BufferAttribute(rim, 3));
  return geometry;
}

const c = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;

// The car's vertex shader: the body squared up (not its wheels).
export const CEL_CAR_VERTEX_HEAD = /* glsl */ `
      attribute vec3 aRim;
      uniform vec4 uSquare;
      uniform vec4 uSeam;
      uniform vec2 uWheel;
      varying vec3 vAt;
      varying vec3 vAcross;
      varying vec3 vAlong;
      varying vec3 vRim;
      vec3 squared(vec3 p) {
        if (aKind > 5.5 && aKind < 7.5) return p;
        float waist = uSeam.w;
        float above = clamp((p.y - waist) / max(uBoxMax.y - waist, 0.2), 0.0, 1.0);
        float up = smoothstep(uSeam.z, waist * 0.8, p.y) * (1.0 - above);
        p.y += up * (uSquare.x * smoothstep(uWheel.x - 0.6, uBoxMax.z, p.z) + uSquare.y * smoothstep(uWheel.x - 0.4, -uBoxMin.z, -p.z));
        p.z += above * mix(-uSquare.w, uSquare.z, smoothstep(-0.7, 0.3, p.z));
        return p;
      }
`;
export const CEL_CAR_FRAGMENT_HEAD = /* glsl */ `
      ${NCPD_GLSL}
      varying vec3 vAt;
      varying vec3 vAcross;
      varying vec3 vAlong;
      varying vec3 vRim;
      // One scratch on a turning wheel: from angle a round by l, thinning to
      // nothing at its end.
      float scratch(float r, float turn, float at, float a, float l, float aa) {
        float t = fract((turn - a) / 6.2832) * 6.2832 / l;
        return t > 1.0 ? 0.0 : clamp((0.026 * (1.0 - t) - abs(r - at)) / aa + 0.5, 0.0, 1.0);
      }
`;

// In the car's fragment shader in place of all its light: it leaves `col`
// and `glow`, before the air (cityFog).
export const CEL_CAR = /* glsl */ `
        int k = int(vKind + 0.5);
        float lit = vLook.a * vFade;
        vec3 col = vec3(0.0);
        float glow = 0.0;
        float flank = step(0.7, abs(nl.x));
        float front = step(0.7, abs(nl.z));
        float aaY = fwidth(vLocal.y) + 1e-4;
        float aaZ = fwidth(vLocal.z) + 1e-4;
        // How far in from the glass's edge.
        float pane = min(vRim.x, min(vRim.y, vRim.z));
        // What is drawn on the coarser model: the van's windows.
        if (uVan > 0.5 && uNear < 0.5 && k == 0) {
          vec2 bay = vec2(abs(fract((vLocal.z + 2.35) / 0.95) - 0.5) * -0.95 + 0.475, min(vLocal.y - 1.22, 1.84 - vLocal.y));
          float win = flank * step(1.22, vLocal.y) * step(vLocal.y, 1.84) * step(-2.3, vLocal.z) * step(vLocal.z, 0.5) * step(0.03, bay.x);
          if (win > 0.5) { k = 2; pane = min(bay.x - 0.03, bay.y); }
          else if (step(nl.z, -0.7) * step(1.18, vLocal.y) * step(vLocal.y, 1.9) * step(abs(vLocal.x), 0.82) * step(0.04, abs(vLocal.x)) > 0.5) k = 2;
        }
        // What its trim is: gold or pale on a dark car, hot pink on a white
        // one, and black on everything that has a colour. (The paints as
        // they are mixed, cel-paint.js: black lands at 0.04, white at 0.65.)
        float value = dot(vBody, vec3(0.2126, 0.7152, 0.0722));
        bool black = value < 0.047 && uBus < 0.5;
        bool dark = value < 0.115 && uBus < 0.5;
        vec3 trim = tag == 1 ? ${c("#1b222e")} : dark ? (tag != 1 && (value > 0.047 || vBody.b > vBody.r * 1.01) ? ${c("#b8982e")} : ${c("#8f88bd")}) : vBody.b > 0.45 ? ${c("#d8267e")} : ${c("#0b0d24")};
        // One light a car: down from over the side the street is brighter
        // on, and a little from the eye.
        vec2 across = normalize(vAcross.xz);
        float over = dot(spillAt(vAt + vAcross * 4.0) - spillAt(vAt - vAcross * 4.0), vec3(0.333)) < 0.0 ? -1.0 : 1.0;
        vec2 toEye = normalize(uCam.xz - vAt.xz + 1e-4);
        vec3 L = normalize(vec3(across.x * over * 0.62 + toEye.x * 0.4, 0.72, across.y * over * 0.62 + toEye.y * 0.4));
        float turn = dot(n, L) - 0.16;
        // Below a line along the flank, up a little toward the tail, it has
        // turned under and is in shadow whatever the light.
        float low = vLocal.y - mix(uSeam.z, uSeam.w, 0.5) + 0.035 * vLocal.z;
        float on = smoothstep(-1.0, 1.0, turn / (fwidth(turn) + 1e-4));
        on *= mix(1.0, clamp(low / aaY + 0.5, 0.0, 1.0), step(nl.y, 0.6));
        vec2 wv = vec2(vLocal.z - sign(vLocal.z) * uWheel.x, vLocal.y - uWheel.y);
        float wr = length(wv) / uWheel.y;
        float aaW = fwidth(wr) + 1e-4;
        if (k == 0) {
          vec3 body = vBody;
          if (tag == 1) {
            // The NCPD's, as the ones at its post are (ncpd.js): white over
            // black, a panel of teal on the doors, the name on that, on the
            // bonnet and on the boot.
            float side = -sign(vLocal.x);
            float panel = max(abs(vLocal.z + 0.04) + abs(vLocal.y - 0.56) * 0.55 - 0.98, abs(vLocal.y - 0.56) - 0.155);
            body = mix(body, ${c("#1b222e")}, step(vLocal.y, 0.36));
            body = mix(body, ${c("#1f7f80")}, flank * clamp(0.5 - panel / (aaY + aaZ), 0.0, 1.0));
            body = mix(body, ${c("#c4fff4")}, flank * ncpdInk(vec2((vLocal.z + 0.04) * side, vLocal.y - 0.56) / 0.22));
            float up = step(0.6, nl.y) * step(vLocal.y, uSeam.w + 0.12);
            body = mix(body, ${c("#18222e")}, up * max(ncpdInk(vec2(vLocal.x, 1.5 - vLocal.z) / 0.28), ncpdInk(vec2(-vLocal.x, vLocal.z + 1.9) / 0.24)));
          }
          if (tag == 2) {
            float check = step(abs(vLocal.y - 0.72), 0.045) * flank * step(abs(vLocal.z), 1.6);
            float sq = step(0.5, fract(vLocal.z / 0.18)) * step(vLocal.y, 0.72) + (1.0 - step(0.5, fract(vLocal.z / 0.18))) * step(0.72, vLocal.y);
            body = mix(body, ${c("#0b0d24")}, check * sq);
          }
          // (Its flat shadow, as shadowOf in cel-paint.js has it; a black
          // car's is black.)
          vec3 shade = black ? ${c("#070914")} : 0.018 + 0.172 * pow(body, vec3(0.78));
          col = mix(shade, body, on);
          if (uBus < 0.5 && uWheel.x < 90.0) {
            // Two highlights, each one hard shape: along the shoulder,
            // thinning to both ends, and leaning across the top.
            float len = uBoxMax.z - 0.35;
            float thick = 0.034 * (1.0 - pow(abs(vLocal.z + 0.12 * len) / len, 2.0));
            float at = vLocal.y - uSeam.w + 0.1 - 0.012 * vLocal.z;
            float shoulder = flank * clamp((thick - abs(at)) / aaY + 0.5, 0.0, 1.0) * step(0.004, thick);
            float slant = vLocal.x * over - 0.12 + 0.9 * (abs(vLocal.z) - 0.62 * len);
            float aaS = fwidth(slant) + 1e-4;
            float top = step(0.75, nl.y) * step(uSeam.w - 0.12, vLocal.y) * clamp((0.12 + 0.16 * vLocal.x * over - abs(slant)) / aaS + 0.5, 0.0, 1.0);
            col = mix(col, black ? ${c("#565e82")} : mix(body, ${c("#f8feef")}, dark ? 0.24 : 0.5), max(shoulder * (black ? 1.0 : on), top * on));
            // The trim along the sill, from wheel to wheel.
            float line = max(0.013, min(0.55 * aaY, 0.035));
            float sill = flank * clamp((line - abs(vLocal.y - uSeam.z - 0.075)) / aaY + 0.5, 0.0, 1.0) * step(abs(vLocal.z), uWheel.x - uWheel.y - 0.09);
            if (uSeam.w < 90.0) col = mix(col, trim, sill * (tag == 1 ? 0.0 : 1.0));
            // A slatted grille across the nose, under the lamps.
            if (uVan < 0.5 && nl.z > 0.5 && vLocal.z > uBoxMax.z - 0.5) {
              vec2 g = vec2(abs(vLocal.x) - uBoxMax.x * 0.5, abs(vLocal.y - uBars.y + 0.17) - 0.085);
              float edge = max(g.x, g.y);
              float aaG = fwidth(edge) + 1e-4;
              float slat = clamp((0.013 - abs(fract(vLocal.x / 0.07) - 0.5) * 0.07) / (fwidth(vLocal.x) + 1e-4) + 0.5, 0.0, 1.0);
              vec3 metal = dark ? trim : ${c("#a9b2c6")};
              col = mix(col, mix(${c("#070914")}, metal, max(slat * 0.75, clamp((edge + 0.018) / aaG + 0.5, 0.0, 1.0))), clamp(-edge / aaG + 0.5, 0.0, 1.0));
            }
          }
          // The doors' cuts and the handles, where they are not modelled: a
          // dark line, or a pale one on black.
          if (uNear < 0.5) {
            float zs = min(abs(vLocal.z - uSeam.x), abs(vLocal.z - uSeam.y));
            float seam = (1.0 - smoothstep(0.008, 0.008 + aaZ + aaY, zs)) * step(uSeam.z, vLocal.y) * step(vLocal.y, uSeam.w);
            vec2 hd = min(abs(vec2(vLocal.z - uDoor.x - 0.15, vLocal.y - uSeam.w + 0.17)), abs(vec2(vLocal.z - uDoor.y - 0.15, vLocal.y - uSeam.w + 0.17))) - vec2(0.085, 0.016);
            col = mix(col, black ? ${c("#3a3f5c")} : ${c("#0b0d24")}, max(seam * 0.8, step(max(hd.x, hd.y), 0.0)) * flank);
          }
        }
        else if (k == 1) col = mix(${c("#0c0e1c")}, ${c("#23263a")}, on);
        else if (k == 2) {
          // Grey-green on a black car, near black on a loud one. One pale
          // bar leans across each side's glass, and one each end's.
          float t = front > 0.5 ? vLocal.x - 0.75 * (vLocal.y - uSeam.w) : vLocal.z + 0.75 * (vLocal.y - uSeam.w);
          float bar = clamp((0.15 - abs(t - 0.12)) / (fwidth(t) + 1e-4) + 0.5, 0.0, 1.0);
          col = dark ? mix(${c("#3f534d")}, ${c("#8ba59a")}, bar) : mix(${c("#0a121c")}, ${c("#3c5058")}, bar);
          if (uBus > 0.5) {
            // A bus is a lit room: seat backs, a head over some of them.
            float u = mix(vLocal.z, vLocal.x, front) / 0.82;
            float cu = (fract(u) - 0.5) * 0.82;
            float rider = step(0.45, hash12(vec2(floor(u), 5.0 + sign(vLocal.x) + 3.0 * front))) * max(step(length(vec2(cu, (vLocal.y - 1.84) / 1.15)), 0.105), step(abs(cu), 0.2) * step(vLocal.y, 1.72));
            vec3 room = mix(${c("#ffd98a")}, ${c("#b9853f")}, step(vLocal.y, 1.6) * step(abs(cu), 0.3));
            col = mix(col, mix(room, ${c("#2a1f38")}, rider), lit);
            glow = 0.6 * lit;
          } else {
            // The trim round it, never under a pixel's width.
            float aaP = fwidth(pane) + 1e-4;
            float wide = min(max(0.026, 0.9 * length(fwidth(vLocal))), 0.055);
            col = mix(col, trim, clamp((wide - pane) / aaP + 0.5, 0.0, 1.0));
          }
        }
        // Lamps, flat; the halo round each is a sprite (lampMat).
        else if (k == 3) {
          vec3 beam = vLocal.y > uBars.y + 0.4 ? ${c("#ff9d2e")} : ${c("#fff8d8")};
          col = mix(${c("#8a93a8")}, beam, lit);
          glow = lit;
        }
        else if (k == 4) {
          col = mix(${c("#7a1430")}, ${c("#ff1f45")} * (1.0 + 0.8 * vBrake), lit);
          glow = lit;
        }
        else if (k == 5) { col = vLook.rgb * mix(0.35, 1.0, max(lit, mod(vState.w, 2.0))); glow = 1.0; }
        else if (k == 6 || k == 7) {
          // A dark disc in a black tyre, a thin ring between them, and four
          // white scratches: short on a car that stands, drawn out round
          // the wheel on one that goes, and turned by the way it has come.
          col = ${c("#0a0c18")};
          if (wr < 1.02 && (flank > 0.5 || k == 7)) {
            float disc = clamp((0.66 - wr) / aaW + 0.5, 0.0, 1.0);
            col = mix(col, ${c("#2a2f45")}, disc);
            col = mix(col, ${c("#0a0c18")}, clamp((0.05 - abs(wr - 0.4)) / aaW + 0.5, 0.0, 1.0) * 0.8);
            col = mix(col, ${c("#5d6580")}, clamp((0.15 - wr) / aaW + 0.5, 0.0, 1.0));
            col = mix(col, dark ? trim : ${c("#8c95ad")}, clamp((0.017 - abs(wr - 0.68)) / aaW + 0.5, 0.0, 1.0));
            bool going = vState.w > 1.5;
            float round_ = atan(wv.y, wv.x) + (going ? dot(vAt, normalize(vAlong)) / uWheel.y : vAt.x + vAt.z);
            float much = going ? 1.0 : 0.42;
            float s = scratch(wr, round_, 0.57, 0.3, 2.6 * much, aaW);
            s = max(s, scratch(wr, round_, 0.5, 3.5, 1.9 * much, aaW));
            s = max(s, scratch(wr, round_, 0.3, 2.0, 2.2 * much, aaW));
            s = max(s, scratch(wr, round_, 0.84, 4.6, 1.5 * much, aaW));
            col = mix(col, ${c("#dfe4f0")}, s * (1.0 - smoothstep(0.12, 0.3, aaW)));
          }
        }
        else if (k == 10) {
          float nose = step(uBoxMax.z - 0.4, vLocal.z) * step(abs(vLocal.y - uBars.y), 0.16);
          float back = step(vLocal.z, uBoxMin.z + 0.4) * step(abs(vLocal.y - uBars.w), 0.16);
          col = dark ? trim : mix(${c("#4b5268")}, ${c("#a9b2c6")}, on);
          col = mix(col, ${c("#fff8d8")}, nose * lit);
          col = mix(col, ${c("#ff1f45")} * (1.0 + 0.8 * vBrake), back * lit);
          glow = max(nose, back) * lit;
        }
        else if (k == 9) { col = ${c("#ffb52e")} * mix(0.6, 1.0, step(abs(vLocal.x), 0.24)); glow = 1.0; }
        else if (k == 8 && vLocal.y >= uBoxMax.y - 0.1) {
          // The bar: red on one side, blue on the other, trading places
          // (three times in two seconds; never, under reduced motion).
          #ifdef CALM
          float flip = 1.0;
          #else
          float flip = step(0.0, sin(uTime * 9.0 + vLocal.z * 0.1)) * 2.0 - 1.0;
          #endif
          col = mix(vec3(1.0, 0.04, 0.08), vec3(0.1, 0.25, 1.0), step(0.0, vLocal.x * flip)) * 1.6;
          glow = 1.0;
        }
        else col = ${c("#14172a")};
        // The number plate, as it was (traffic.js), in flat tones.
        if (uNear > 0.5 ? k == 11 : k < 2) {
          float nose = uNear > 0.5 ? step(0.0, vLocal.z) : step(0.9, nl.z) * step(uBoxMax.z - 0.06, vLocal.z);
          float back = uNear > 0.5 ? 1.0 - nose : step(0.9, -nl.z) * step(vLocal.z, uBoxMin.z + 0.06);
          vec2 pd = abs(vec2(vLocal.x, vLocal.y - mix(uPlate.y, uPlate.x, nose))) - vec2(uPlate.z, 0.052);
          float edge = max(pd.x, pd.y);
          if ((nose + back) * step(edge, 0.0) > 0.5) {
            float gx = vLocal.x / uPlate.z * 3.2;
            float mark = step(abs(fract(gx) - 0.5), 0.33) * step(abs(pd.y + 0.052), 0.03) * step(0.28, hash12(vec2(floor(gx) + 7.0, floor(vBody.r * 97.0 + vBody.b * 31.0))));
            col = mix(${c("#e9dfc4")}, ${c("#0b0d24")}, max(mark, step(-0.012, edge)));
          }
        }
        // A door left open, or a boot (or a van's bonnet): dark in there.
        if ((tag == 3 && vLocal.x > uBoxMax.x - 0.3 && vLocal.z < uSeam.x && vLocal.z > uDoor.x && vLocal.y > uSeam.z && vLocal.y < uBoxMax.y - 0.1) || (tag == 4 && vLocal.z < uBoxMin.z + 0.54 && vLocal.z > uBoxMin.z + 0.06 && nl.y > 0.5) || (tag == 5 && vLocal.z > uBoxMax.z - 0.36 && vLocal.z < uBoxMax.z - 0.03 && nl.y > 0.5)) {
          col = ${c("#1d1a2e")};
          glow = 0.0;
        }
`;

// What a car stands on, in place of the soft shade: one near-black shape,
// longer to one side, its edge dragged out by a dry brush along the car.
// Leaves `dark`. (vP: metres across and along; vSize: half width, half
// length, how much of the car is there.)
export const CEL_SHADE_HEAD = /* glsl */ `
      float grain(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        f = f * f * (3.0 - 2.0 * f);
        vec4 h = fract(sin(vec4(dot(i, vec2(127.1, 311.7)), dot(i + vec2(1.0, 0.0), vec2(127.1, 311.7)), dot(i + vec2(0.0, 1.0), vec2(127.1, 311.7)), dot(i + 1.0, vec2(127.1, 311.7)))) * 43758.5453);
        return mix(mix(h.x, h.y, f.x), mix(h.z, h.w, f.x), f.y);
      }
`;
export const CEL_SHADE = /* glsl */ `
        vec2 at = vec2(abs(vP.x - 0.1) - vSize.x - 0.02, abs(vP.y) - vSize.y + 0.06);
        float away = length(max(at, 0.0)) + min(max(at.x, at.y), 0.0);
        away += 0.34 * (grain(vec2(vP.x * 11.0, vP.y * 1.1) + vSize.xy * 7.0) - 0.5) + 0.16 * (grain(vec2(vP.x * 3.0, vP.y * 5.0)) - 0.5);
        float dark = 0.9 * (1.0 - smoothstep(0.0, fwidth(away) + 1e-4, away)) * vSize.z;
`;
