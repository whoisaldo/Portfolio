// src/world/heroes-car.js: David at the S4's wheel and Lucy beside him; or, once,
// Gloria.
//
// The drawn S4's glass is paint, not a pane (car.js CEL_CAR), so nothing set
// in the cabin would show. They are painted on it: for each pixel of glass
// the shader looks along the eye's own line into the cabin and asks how near
// it passes to a few round shapes: his swept-up spikes, the tall collar and
// the big shoulders of the jacket; her smooth bob, its long front locks and
// the jacket low on her arms. Each is flat paint in its own colour, as the
// drawn cars show who is in them, with a dark line where one meets another
// and a thin neon edge round the whole: green for him and magenta for her.
// From in front they have their faces. They sit at their own depth, so they slide behind the
// pillars as the camera swings, and the body is untouched. No draws.
import * as THREE from "three";
import { heatOf } from "./body-heat.js";
import { pot } from "./cel-paint.js";

const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;

const warm = (kind) => heatOf(kind).toFixed(2);

/** In the car's own metres: x to its left, z to its nose. */
export const RIDERS = /* glsl */ `
  uniform vec4 uRiders; // who is there (0 nobody, 1 the two of them, 2 he alone, 3 he and Gloria), his lean, her hair's swing, the wheel's turn
  // How warm what is painted here is, for the thermal layer, as body-heat.js
  // has it for everybody else.
  float ridersWarm = 0.0;
  float ridersBall(vec3 o, vec3 d, vec3 c, vec3 r) {
    vec3 p = (o - c) / r;
    vec3 q = d / r;
    return (length(p - q * (dot(p, q) / dot(q, q))) - 1.0) * min(r.x, min(r.y, r.z));
  }
  float ridersLimb(vec3 o, vec3 d, vec3 a, vec3 b, float r) {
    vec3 u = b - a;
    vec3 w = a - o;
    float ud = dot(u, d);
    float s = clamp((dot(w, d) * ud - dot(w, u)) / max(dot(u, u) - ud * ud, 1e-5), 0.0, 1.0);
    vec3 p = w + u * s;
    return length(p - d * dot(p, d)) - r;
  }
  // A lock of hair: as the limb, down to nothing at its far end.
  float ridersLock(vec3 o, vec3 d, vec3 a, vec3 b, float r) {
    vec3 u = b - a;
    vec3 w = a - o;
    float ud = dot(u, d);
    float s = clamp((dot(w, d) * ud - dot(w, u)) / max(dot(u, u) - ud * ud, 1e-5), 0.0, 1.0);
    vec3 p = w + u * s;
    return length(p - d * dot(p, d)) - r * (1.0 - s);
  }
  float ridersIn(float x) { return clamp(0.5 - x / max(fwidth(x), 1e-5), 0.0, 1.0); }
  // One of them over what is behind: skin, cloth, then hair (y, x and z of
  // at), a dark line round each and the neon round them all.
  vec3 ridersPaint(vec3 col, vec3 at, vec3 cloth, vec3 skin, vec3 hair, vec3 neon) {
    float all = min(at.x, min(at.y, at.z));
    float line = max(0.0032, fwidth(all) * 0.55);
    col = mix(col, neon, ridersIn(all - line * 2.2));
    col = mix(col, ${ink("#0a0814")}, ridersIn(all - line * 0.6));
    col = mix(col, skin, ridersIn(at.y + line));
    col = mix(col, ${ink("#0a0814")}, ridersIn(at.x - line * 0.5));
    col = mix(col, cloth, ridersIn(at.x + line));
    col = mix(col, ${ink("#0a0814")}, ridersIn(at.z - line * 0.5));
    ridersWarm *= 1.0 - ridersIn(all - line * 2.2);
    ridersWarm = mix(ridersWarm, ${warm("SKIN_D")}, ridersIn(at.y + line));
    ridersWarm = mix(ridersWarm * (1.0 - ridersIn(at.x - line * 0.5)), ${warm("YELLOW")}, ridersIn(at.x + line));
    ridersWarm = mix(ridersWarm * (1.0 - ridersIn(at.z - line * 0.5)), ${warm("HAIR_D")}, ridersIn(at.z + line));
    return mix(col, hair, ridersIn(at.z + line));
  }
  // Where the eye's line meets a head, from the head's middle; none: z -9.
  vec3 ridersMet(vec3 o, vec3 d, vec3 c, vec3 r) {
    vec3 p = (o - c) / r;
    vec3 q = d / r;
    float b = dot(p, q);
    float k = b * b - dot(q, q) * (dot(p, p) - 1.0);
    return k < 0.0 ? vec3(0.0, 0.0, -9.0) : (p + q * ((-b - sqrt(k)) / dot(q, q))) * r;
  }
  float ridersLine(vec2 p, vec2 a, vec2 b, float w) {
    vec2 u = b - a;
    return length(p - a - u * clamp(dot(p - a, u) / dot(u, u), 0.0, 1.0)) - w;
  }
  // A face, seen from in front: skin under the hair's edge and its shade,
  // brows, eyes and a mouth. f on the face, brow where the hair ends.
  vec3 ridersFace(vec3 col, vec3 f, float brow, vec3 skin, vec3 dark, vec3 lid, vec3 iris, float tall) {
    float in_face = min(brow - 0.012 * abs(fract(f.x * 24.0) - 0.5) * 2.0 - f.y, min(f.z - 0.03, 0.066 - abs(f.x)));
    if (in_face < -0.02) return col;
    vec2 m = vec2(abs(f.x), f.y);
    vec3 face = mix(skin, dark, ridersIn(brow - 0.02 - f.y));
    vec2 e = (m - vec2(0.032, -0.004 - 0.12 * (m.x - 0.032))) / vec2(0.0165, tall);
    float eye = (length(e) - 1.0) * tall;
    face = mix(face, lid, ridersIn(eye - 0.0035));
    face = mix(face, ${ink("#eef0f6")}, ridersIn(eye));
    face = mix(face, iris, ridersIn(abs(m.x - 0.031) - 0.006 + max(eye, 0.0) * 4.0));
    // His brows are heavy and low, hers thin and high.
    float hard = step(tall, 0.01);
    face = mix(face, mix(${ink("#7d78b4")}, ${ink("#0a0814")}, hard), ridersIn(ridersLine(m, vec2(0.015, mix(0.0175, 0.0066, hard)), vec2(0.05, mix(0.0185, 0.0108, hard)), mix(0.0014, 0.0026, hard))));
    face = mix(face, ${ink("#0a0814")}, ridersIn(ridersLine(m, vec2(0.018, 0.4 * tall), vec2(0.049, 0.55 * tall), 0.0018)));
    face = mix(face, ${ink("#0a0814")}, ridersIn(ridersLine(m, vec2(0.0, -0.0625), vec2(0.013, mix(-0.0588, -0.0622, hard)), 0.0016)));
    // (What is drawn on it cooler, or it would be a blank.)
    vec3 grey = vec3(0.3, 0.6, 0.1);
    ridersWarm = mix(ridersWarm, mix(0.42, 1.0, smoothstep(0.2, 0.6, dot(face, grey) / dot(dark, grey))), ridersIn(-in_face));
    return mix(col, face, ridersIn(-in_face));
  }
  // His collar stands open in front: the neck in the jaw's shade, the shirt.
  vec3 ridersOpen(vec3 col, vec3 eye, vec3 d, float lean) {
    if (d.z > -0.2) return col;
    vec2 o = eye.xy + d.xy * ((0.1 - eye.z) / d.z) - vec2(0.36 + lean, 1.06);
    float gap = max(abs(o.x) - 0.04 - 0.1 * max(-0.12 - o.y, 0.0), o.y + 0.07);
    col = mix(col, ${ink("#0a0814")}, ridersIn(gap - 0.004));
    col = mix(col, ${ink("#231e2e")}, ridersIn(gap));
    return mix(col, ${ink("#6b4350")}, ridersIn(max(gap, -0.158 - 0.25 * abs(o.x) - o.y)));
  }
  vec3 ridersOn(vec3 glass, vec3 eye, vec3 at) {
    vec3 d = normalize(at - eye);
    float lean = uRiders.y;
    // The lens is over the roof's line and looks down through the glass, so
    // it would see them from the neck down: they are drawn as much lower as
    // it is higher, most through the back window, which leans away.
    float low = mix(0.13, 0.27, smoothstep(0.45, 0.9, d.z)) * smoothstep(0.02, 0.12, -d.y);
    eye.y += low;
    // David: a lean head; a thick mass of hair swept up and forward off it,
    // its edge in short uneven points.
    vec3 h = vec3(0.36 + lean, 1.06, 0.0);
    vec3 a;
    a.y = ridersBall(eye, d, h, vec3(0.08, 0.112, 0.1));
    a.y = min(a.y, ridersLimb(eye, d, h - vec3(lean * 0.6, 0.1, 0.0), h - vec3(lean, 0.26, 0.02), 0.06));
    a.z = ridersBall(eye, d, h + vec3(0.0, 0.092, -0.008), vec3(0.096, 0.078, 0.114));
    a.z = min(a.z, ridersBall(eye, d, h + vec3(0.008, 0.132, 0.03), vec3(0.09, 0.062, 0.096)));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(0.0, 0.12, 0.06), h + vec3(0.012, 0.165, 0.2), 0.05));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(0.03, 0.13, 0.02), h + vec3(0.085, 0.226, 0.08), 0.05));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(-0.005, 0.14, 0.01), h + vec3(0.02, 0.25, 0.05), 0.056));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(-0.035, 0.13, 0.0), h + vec3(-0.062, 0.222, 0.03), 0.05));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(0.05, 0.1, 0.0), h + vec3(0.142, 0.15, 0.02), 0.044));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(-0.05, 0.1, 0.0), h + vec3(-0.134, 0.162, 0.02), 0.044));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(0.0, 0.11, -0.05), h + vec3(-0.012, 0.19, -0.14), 0.05));
    a.z = min(a.z, ridersLock(eye, d, h + vec3(0.0, 0.06, -0.07), h + vec3(0.01, 0.08, -0.165), 0.044));
    // The jacket, two sizes too big, its collar up to his jaw.
    float collar = ridersBall(eye, d, h - vec3(lean * 0.7, 0.135, 0.02), vec3(0.122, 0.07, 0.118));
    a.x = min(collar, ridersBall(eye, d, vec3(0.36 + lean * 0.4, 0.79, -0.04), vec3(0.265, 0.14, 0.15)));
    vec2 rim = vec2(cos(uRiders.w), sin(uRiders.w)) * 0.15;
    vec3 hub = vec3(0.36, 0.77, 0.44);
    a.x = min(a.x, ridersLimb(eye, d, vec3(0.57, 0.8, 0.04), hub + vec3(rim.x, rim.y * 0.6, 0.0), 0.046));
    a.x = min(a.x, ridersLimb(eye, d, vec3(0.15, 0.8, 0.04), hub + vec3(-rim.x, -rim.y * 0.6, 0.0), 0.046));
    // How high the eye's line passes him: the pale band across his back.
    float up = eye.y + d.y * dot(vec3(0.36, 0.8, -0.04) - eye, d);
    vec3 yellow = mix(${ink("#d9b80e")}, ${ink("#c9d3dc")}, ridersIn(abs(up - 0.785) - 0.018) * step(0.0, collar));
    yellow = mix(yellow, ${ink("#a67c10")}, ridersIn(collar));
    // Beside him, whoever it is.
    bool gloria = uRiders.x > 2.5;
    h = vec3(-0.36 + lean * 0.8, gloria ? 1.035 : 1.02, gloria ? -0.14 : -0.17);
    float swing = uRiders.z;
    vec3 b;
    vec3 worn; // the hair's colour
    vec3 cloth = ${ink("#c3c0e2")};
    if (gloria) {
      // Gloria: red hair up in a bun that is coming down, a lock at either side,
      // and the jacket he is going to have: yellow, a pale band, its collar up.
      b.y = ridersBall(eye, d, h, vec3(0.078, 0.108, 0.094));
      b.y = min(b.y, ridersLimb(eye, d, h - vec3(0.0, 0.1, 0.0), h - vec3(lean * 0.6, 0.22, 0.02), 0.045));
      b.z = ridersBall(eye, d, h + vec3(swing * 0.15, 0.045, -0.014), vec3(0.099, 0.09, 0.112));
      b.z = min(b.z, ridersBall(eye, d, h + vec3(0.012 + swing * 0.3, 0.142, -0.066), vec3(0.056, 0.046, 0.05)));
      b.z = min(b.z, ridersLock(eye, d, h + vec3(0.03, 0.15, -0.07), h + vec3(0.105 + swing, 0.17, -0.1), 0.02));
      b.z = min(b.z, ridersLock(eye, d, h + vec3(-0.02, 0.15, -0.08), h + vec3(-0.085 + swing, 0.185, -0.08), 0.018));
      b.z = min(b.z, ridersLock(eye, d, h + vec3(0.088, 0.06, 0.04), h + vec3(0.1 + swing * 1.3, -0.15, 0.05), 0.03));
      b.z = min(b.z, ridersLock(eye, d, h + vec3(-0.088, 0.06, 0.04), h + vec3(-0.1 + swing * 1.3, -0.14, 0.05), 0.03));
      float collar_ = ridersBall(eye, d, h - vec3(lean * 0.6, 0.142, 0.02), vec3(0.112, 0.06, 0.108));
      b.x = min(collar_, ridersBall(eye, d, vec3(-0.36 + lean * 0.35, 0.775, -0.18), vec3(0.232, 0.135, 0.145)));
      float up_ = eye.y + d.y * dot(vec3(-0.36, 0.78, -0.18) - eye, d);
      cloth = mix(${ink("#e0b812")}, ${ink("#d3dbe0")}, ridersIn(abs(up_ - 0.77) - 0.017) * step(0.0, collar_));
      cloth = mix(cloth, ${ink("#ab7e12")}, ridersIn(collar_));
      worn = mix(${ink("#b8402a")}, ${ink("#e2683c")}, ridersIn(abs(eye.y + d.y * dot(h - eye, d) - h.y - 0.085) - 0.012));
    } else {
      // Lucy: one smooth cap of hair to the jaw, its two front locks longer.
      b.y = ridersBall(eye, d, h, vec3(0.078, 0.108, 0.092));
      b.y = min(b.y, ridersLimb(eye, d, h - vec3(0.0, 0.1, 0.0), h - vec3(lean * 0.6, 0.2, 0.02), 0.04));
      b.y = min(b.y, ridersBall(eye, d, vec3(-0.36 + lean * 0.3, 0.79, -0.21), vec3(0.155, 0.075, 0.09)));
      b.z = ridersBall(eye, d, h + vec3(swing * 0.3, 0.035, -0.012), vec3(0.112, 0.102, 0.12));
      b.z = min(b.z, ridersBall(eye, d, h + vec3(swing * 0.8, -0.03, -0.03), vec3(0.108, 0.07, 0.104)));
      b.z = min(b.z, ridersLimb(eye, d, h + vec3(0.092, 0.0, 0.055), h + vec3(0.078 + swing * 1.6, -0.165, 0.05), 0.017));
      b.z = min(b.z, ridersLimb(eye, d, h + vec3(-0.092, 0.0, 0.055), h + vec3(-0.078 + swing * 1.6, -0.165, 0.05), 0.017));
      // The white jacket low round her arms.
      b.x = ridersBall(eye, d, vec3(-0.36 + lean * 0.3, 0.7, -0.21), vec3(0.215, 0.085, 0.14));
      // Silver to blue to teal to pink, down its length.
      float fall = eye.y + d.y * dot(h - eye, d) - h.y;
      worn = mix(${ink("#b9b6e6")}, ${ink("#7fb8ee")}, ridersIn(fall + 0.045));
      worn = mix(worn, ${ink("#45cdbf")}, ridersIn(fall + 0.095));
      worn = mix(worn, ${ink("#ff7fa6")}, ridersIn(fall + 0.13));
    }
    // The cabin behind them, a step up from black; the far one, the near one.
    vec3 col = max(glass, ${ink("#1a2440")});
    // Their faces, where the eye is before them.
    vec3 mine = ridersMet(eye, d, vec3(0.36 + lean, 1.06, 0.0), vec3(0.08, 0.112, 0.1));
    vec3 hers = ridersMet(eye, d, h, vec3(0.078, 0.108, 0.092));
    bool his = eye.x > 0.0;
    if (!his) {
      col = ridersPaint(col, a, yellow, ${ink("#8d6257")}, ${ink("#1d1420")}, ${ink("#52ff8e")});
      col = ridersOpen(col, eye, d, lean);
      col = ridersFace(col, mine, 0.05, ${ink("#c08d76")}, ${ink("#6b4350")}, ${ink("#0a0814")}, ${ink("#5a3520")}, 0.0085);
    }
    // (Over one: he is by himself.)
    if (gloria) {
      col = ridersPaint(col, b, cloth, ${ink("#b87a62")}, worn, ${ink("#ff9a3a")});
      col = ridersFace(col, hers, 0.042, ${ink("#e6b094")}, ${ink("#94584e")}, ${ink("#0a0814")}, ${ink("#5a3a24")}, 0.0105);
      // (Two red squares under her right eye.)
      if (hers.z > 0.03) for (int i = 0; i < 2; i++) { vec2 q = abs(hers.xy + vec2(0.034 + 0.011 * float(i), 0.027)); col = mix(col, ${ink("#e0303f")}, ridersIn(max(q.x, q.y) - 0.0036)); }
    } else if (uRiders.x < 1.5) {
      col = ridersPaint(col, b, cloth, ${ink("#b4a9c6")}, worn, ${ink("#ff3fd8")});
      col = ridersFace(col, hers, 0.032, ${ink("#d9d0e4")}, ${ink("#8f93cc")}, ${ink("#e0303f")}, ${ink("#6f8fb4")}, 0.0115);
    }
    if (his) {
      col = ridersPaint(col, a, yellow, ${ink("#8d6257")}, ${ink("#1d1420")}, ${ink("#52ff8e")});
      col = ridersOpen(col, eye, d, lean);
      col = ridersFace(col, mine, 0.05, ${ink("#c08d76")}, ${ink("#6b4350")}, ${ink("#0a0814")}, ${ink("#5a3520")}, 0.0085);
    }
    ridersWarm *= min(uRiders.x, 1.0);
    return mix(glass, col, min(uRiders.x, 1.0));
  }
`;

const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const clamp = (v, a) => Math.min(a, Math.max(-a, v));

/** What the shader is told of them. `frame(dt, car, alone)` with the player's
 *  car (vehicle.js) while someone drives it, or null: then the seats are empty;
 *  `alone`, and only hers is; `beside`: "gloria", and it is his mother's. */
export function createRiders() {
  const uniform = { value: new THREE.Vector4() };
  let heading = null;
  let speed = 0; // of her hair
  return {
    uniform,
    frame(dt, car, alone = false, beside = null) {
      const v = uniform.value;
      if (!car) {
        v.set(0, 0, 0, 0);
        heading = null;
        speed = 0;
        return;
      }
      const step = Math.min(dt, 0.05);
      const turned = heading === null ? 0 : Math.atan2(Math.sin(car.heading - heading), Math.cos(car.heading - heading));
      const turn = step > 0 ? clamp(turned / step, 2.5) : 0;
      heading = car.heading;
      v.x = beside === "gloria" ? 3 : alone ? 2 : 1;
      if (step === 0) return;
      // Thrown to the outside of the turn, by how hard the car is turning.
      const push = clamp(-turn * (car.v ?? 0) * 0.0035, 0.075);
      v.y += (push - v.y) * ease(step, 6);
      // Her hair on a soft spring: late, and a little past it.
      speed += ((push * 0.8 - v.z) * 90 - speed * 9) * step;
      v.z = clamp(v.z + speed * step, 0.08);
      v.w += (clamp(turn * 0.7, 1.1) - v.w) * ease(step, 9);
    },
  };
}
