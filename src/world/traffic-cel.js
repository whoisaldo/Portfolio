// src/world/traffic-cel.js: the street's cars drawn as cel animation, where
// the city is (shared.uCel, glsl.js): their paint in two flat tones with one
// hard edge between them, a highlight along the shoulder and one on the
// bonnet, glass near black with one hard diagonal, wheels as rings, lamps as
// flat shapes. traffic.js compiles it in (CEL) and has everything else.
import { pot } from "./cel-paint.js";

/** The cars' paint: nine of the people's colours (crowd-cel.js) and three
 *  darker ones. */
const PAINTS = ["#e9dfc4", "#a8483c", "#9fbf8f", "#d9a521", "#4b5a78", "#2f8f8a", "#ef6a5a", "#e8ecf4", "#6fb2e0", "#1c2550", "#5a1f2e", "#1f4a3c"];
export const CEL_PAINTS = PAINTS.map(pot);
export const CEL_TAXI = pot("#f2b705");

const c = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(4)).join(", ")})`;

// In the car's fragment shader in place of all its light: it leaves `col`
// and `glow`, before the air (cityFog).
export const CEL_CAR = /* glsl */ `
        int k = int(vKind + 0.5);
        float lit = vLook.a * vFade;
        vec3 col = vec3(0.0);
        float glow = 0.0;
        float flank = step(0.7, abs(nl.x));
        float front = step(0.7, abs(nl.z));
        // What is drawn on the coarser model: the van's windows and the rims.
        if (uVan > 0.5 && uNear < 0.5 && k == 0) {
          float win = flank * step(1.22, vLocal.y) * step(vLocal.y, 1.84) * step(-2.3, vLocal.z) * step(vLocal.z, 0.5) * step(0.05, abs(fract((vLocal.z + 2.35) / 0.95) - 0.5) * 0.95);
          win = max(win, step(nl.z, -0.7) * step(1.18, vLocal.y) * step(vLocal.y, 1.9) * step(abs(vLocal.x), 0.82) * step(0.04, abs(vLocal.x)));
          if (win > 0.5) k = 2;
          else if (flank * step(abs(vLocal.y - 0.55), 0.045) > 0.5) k = 1;
        }
        // One light a car: down from over the side the street is brighter
        // on, and a little from the eye.
        vec2 across = normalize(vAcross.xz);
        float over = dot(spillAt(vAt + vAcross * 4.0) - spillAt(vAt - vAcross * 4.0), vec3(0.333)) < 0.0 ? -1.0 : 1.0;
        vec2 toEye = normalize(uCam.xz - vAt.xz + 1e-4);
        vec3 L = normalize(vec3(across.x * over * 0.62 + toEye.x * 0.4, 0.72, across.y * over * 0.62 + toEye.y * 0.4));
        float turn = dot(n, L) - 0.16;
        // Below a line along the flank, up a little toward the tail, it has
        // turned under and is in shadow whatever the light.
        float low = vLocal.y - mix(uSeam.z, uSeam.w, 0.44) + 0.035 * vLocal.z;
        float aaY = fwidth(vLocal.y) + 1e-4;
        float on = smoothstep(-1.0, 1.0, turn / (fwidth(turn) + 1e-4));
        on *= mix(1.0, clamp(low / aaY + 0.5, 0.0, 1.0), step(nl.y, 0.6));
        vec2 wv = vec2(abs(vLocal.z) - uWheel.x, vLocal.y - uWheel.y);
        float wr = length(wv) / uWheel.y;
        float aaW = fwidth(wr) + 1e-4;
        if (k == 0) {
          vec3 body = vBody;
          if (tag == 1) {
            float door = step(0.3, vLocal.y) * step(vLocal.y, 0.68) * step(abs(vLocal.z), 1.25);
            body = mix(${c("#1a1d2c")}, ${c("#e8ecf4")}, door);
            body = mix(body, ${c("#2458c8")}, door * flank * step(abs(vLocal.y - 0.5), 0.05));
          }
          if (tag == 2) {
            float check = step(abs(vLocal.y - 0.72), 0.045) * flank * step(abs(vLocal.z), 1.6);
            float sq = step(0.5, fract(vLocal.z / 0.18)) * step(vLocal.y, 0.72) + (1.0 - step(0.5, fract(vLocal.z / 0.18))) * step(0.72, vLocal.y);
            body = mix(body, ${c("#0b0d24")}, check * sq);
          }
          // (Its flat shadow, as shadowOf in cel-paint.js has it.)
          vec3 shade = 0.018 + 0.172 * pow(body, vec3(0.78));
          col = mix(shade, body, on);
          // Two highlights: one along the shoulder on the lit side, one
          // across the bonnet and the boot.
          float shoulder = flank * step(abs(vLocal.y - uSeam.w + 0.085), 0.02) * step(uBoxMin.z + 0.5, vLocal.z) * step(vLocal.z, uBoxMax.z - 0.55);
          float slant = vLocal.x * over - 0.3 - 0.22 * (abs(vLocal.z) - uWheel.x);
          float lid = step(0.75, nl.y) * step(vLocal.y, uSeam.w + 0.2) * step(uWheel.x - 0.7, abs(vLocal.z)) * step(abs(slant), 0.075);
          col = mix(col, ${c("#f8feef")}, 0.35 * on * max(shoulder, lid) * step(uBus, 0.5));
          // The doors' cuts and the handles, where they are not modelled.
          if (uNear < 0.5) {
            float aa = fwidth(vLocal.z) + aaY;
            float zs = min(abs(vLocal.z - uSeam.x), abs(vLocal.z - uSeam.y));
            float seam = (1.0 - smoothstep(0.008, 0.008 + aa, zs)) * step(uSeam.z, vLocal.y) * step(vLocal.y, uSeam.w);
            vec2 hd = min(abs(vec2(vLocal.z - uDoor.x - 0.15, vLocal.y - uSeam.w + 0.17)), abs(vec2(vLocal.z - uDoor.y - 0.15, vLocal.y - uSeam.w + 0.17))) - vec2(0.085, 0.016);
            col = mix(col, ${c("#0b0d24")}, max(seam * 0.8, step(max(hd.x, hd.y), 0.0)) * flank);
          }
        }
        else if (k == 1) col = mix(${c("#14172a")}, ${c("#2a2d3a")}, on);
        else if (k == 2) {
          // One pale bar leans across each side's glass, and one each end's.
          float t = front > 0.5 ? vLocal.x - 0.75 * (vLocal.y - uSeam.w) : vLocal.z + 0.75 * (vLocal.y - uSeam.w);
          float bar = clamp((0.17 - abs(t - 0.12)) / (fwidth(t) + 1e-4) + 0.5, 0.0, 1.0);
          col = mix(${c("#060b14")}, ${c("#2b3a5c")}, bar);
          if (uBus > 0.5) {
            // A bus is a lit room: seat backs, a head over some of them.
            float u = mix(vLocal.z, vLocal.x, front) / 0.82;
            float cu = (fract(u) - 0.5) * 0.82;
            float rider = step(0.45, hash12(vec2(floor(u), 5.0 + sign(vLocal.x) + 3.0 * front))) * max(step(length(vec2(cu, (vLocal.y - 1.84) / 1.15)), 0.105), step(abs(cu), 0.2) * step(vLocal.y, 1.72));
            vec3 room = mix(${c("#ffd98a")}, ${c("#b9853f")}, step(vLocal.y, 1.6) * step(abs(cu), 0.3));
            col = mix(col, mix(room, ${c("#2a1f38")}, rider), lit);
            glow = 0.6 * lit;
          }
        }
        // Lamps, flat; the halo round each is a sprite (lampMat).
        else if (k == 3) {
          vec3 beam = vLocal.y > uBars.y + 0.4 ? ${c("#ff9d2e")} : ${c("#f4f7ff")};
          col = mix(${c("#8a93a8")}, beam, lit);
          glow = lit;
        }
        else if (k == 4) {
          col = mix(${c("#8a1a35")}, ${c("#ff1f45")} * (1.0 + 0.8 * vBrake), lit);
          glow = lit;
        }
        else if (k == 5) { col = vLook.rgb * mix(0.35, 1.0, max(lit, mod(vState.w, 2.0))); glow = 1.0; }
        else if (k == 6 || k == 7) {
          // A flat ring on a near-black wheel, and a hub.
          float ring = clamp((0.085 - abs(wr - 0.58)) / aaW + 0.5, 0.0, 1.0);
          ring = max(ring, clamp((0.13 - wr) / aaW + 0.5, 0.0, 1.0));
          col = mix(k == 7 ? ${c("#343b52")} : ${c("#0d1020")}, ${c("#a9b2c6")}, ring * flank);
          if (k == 6 && uNear < 0.5 && flank > 0.5 && wr < 0.5) col = mix(${c("#343b52")}, col, ring);
        }
        else if (k == 10) {
          float nose = step(uBoxMax.z - 0.4, vLocal.z) * step(abs(vLocal.y - uBars.y), 0.16);
          float back = step(vLocal.z, uBoxMin.z + 0.4) * step(abs(vLocal.y - uBars.w), 0.16);
          col = mix(${c("#4b5268")}, ${c("#a9b2c6")}, on);
          col = mix(col, ${c("#f4f7ff")}, nose * lit);
          col = mix(col, ${c("#ff1f45")} * (1.0 + 0.8 * vBrake), back * lit);
          glow = max(nose, back) * lit;
        }
        else if (k == 9) { col = ${c("#ffb52e")} * mix(0.6, 1.0, step(abs(vLocal.x), 0.24)); glow = 1.0; }
        else if (k == 8 && vLocal.y >= uBoxMax.y - 0.1) {
          // The bar: red on one side, blue on the other, trading places.
          float flip = step(0.0, sin(uTime * 9.0 + vLocal.z * 0.1)) * 2.0 - 1.0;
          col = mix(vec3(1.0, 0.04, 0.08), vec3(0.1, 0.25, 1.0), step(0.0, vLocal.x * flip)) * (1.2 + 0.8 * step(0.5, fract(uTime * 4.0)));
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
