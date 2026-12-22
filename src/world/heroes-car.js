// src/world/heroes-car.js: David at the S4's wheel and Lucy beside him.
//
// The drawn S4's glass is paint, not a pane (car.js CEL_CAR), so nothing set
// in the cabin would show. They are painted on it: for each pixel of glass
// the shader looks along the eye's own line into the cabin and asks how near
// it passes to a few round shapes: his swept-up spikes, the tall collar and
// the big shoulders of the jacket; her smooth bob, its long front locks and
// the jacket low on her arms. Within one, it is a flat dark shape; just
// inside its edge, a rim, yellow for him and pink for her. They sit at their own depth, so they slide behind the
// pillars as the camera swings, and the body is untouched. No draws.
import * as THREE from "three";
import { pot } from "./cel-paint.js";

const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;

/** In the car's own metres: x to its left, z to its nose. */
export const RIDERS = /* glsl */ `
  uniform vec4 uRiders; // there or not, his lean, her hair's swing, the wheel's turn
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
  vec3 ridersOn(vec3 glass, vec3 eye, vec3 at) {
    vec3 d = normalize(at - eye);
    float lean = uRiders.y;
    // The lens is over the roof's line and looks down through the glass, so
    // it would see them from the neck down: they are drawn as much lower as
    // it is higher, most through the back window, which leans away.
    float low = mix(0.13, 0.27, smoothstep(0.45, 0.9, d.z)) * smoothstep(0.02, 0.12, -d.y);
    eye.y += low;
    // David: a lean head, the hair up off it in points, forward and back.
    vec3 h = vec3(0.36 + lean, 1.075, 0.0);
    float a = ridersBall(eye, d, h, vec3(0.08, 0.118, 0.1));
    a = min(a, ridersBall(eye, d, h + vec3(0.0, 0.085, -0.005), vec3(0.074, 0.066, 0.1)));
    a = min(a, ridersLimb(eye, d, h + vec3(0.0, 0.1, 0.05), h + vec3(0.012, 0.185, 0.125), 0.019));
    a = min(a, ridersLimb(eye, d, h + vec3(0.03, 0.11, 0.02), h + vec3(0.075, 0.2, 0.05), 0.018));
    a = min(a, ridersLimb(eye, d, h + vec3(-0.03, 0.11, 0.02), h + vec3(-0.07, 0.205, 0.045), 0.018));
    a = min(a, ridersLimb(eye, d, h + vec3(0.0, 0.12, -0.01), h + vec3(0.006, 0.235, -0.005), 0.02));
    a = min(a, ridersLimb(eye, d, h + vec3(0.02, 0.1, -0.06), h + vec3(0.05, 0.18, -0.13), 0.018));
    a = min(a, ridersLimb(eye, d, h + vec3(-0.02, 0.1, -0.06), h + vec3(-0.045, 0.175, -0.135), 0.018));
    a = min(a, ridersLimb(eye, d, h - vec3(lean * 0.6, 0.12, 0.0), h - vec3(lean, 0.3, 0.02), 0.06));
    // The collar, up to his jaw, and the jacket, two sizes too big.
    a = min(a, ridersBall(eye, d, h - vec3(lean * 0.7, 0.155, 0.02), vec3(0.118, 0.06, 0.112)));
    a = min(a, ridersBall(eye, d, vec3(0.36 + lean * 0.4, 0.8, -0.04), vec3(0.262, 0.135, 0.145)));
    vec2 rim = vec2(cos(uRiders.w), sin(uRiders.w)) * 0.17;
    vec3 hub = vec3(0.36, 0.84, 0.44);
    a = min(a, ridersLimb(eye, d, vec3(0.57, 0.82, 0.04), hub + vec3(rim.x, rim.y + 0.05, 0.0), 0.042));
    a = min(a, ridersLimb(eye, d, vec3(0.15, 0.82, 0.04), hub + vec3(-rim.x, -rim.y + 0.05, 0.0), 0.042));
    // Lucy: one smooth cap of hair to the jaw, its two front locks longer.
    h = vec3(-0.36 + lean * 0.8, 1.02, -0.17);
    float swing = uRiders.z;
    float b = ridersBall(eye, d, h, vec3(0.078, 0.108, 0.092));
    b = min(b, ridersBall(eye, d, h + vec3(swing * 0.3, 0.035, -0.012), vec3(0.112, 0.102, 0.12)));
    b = min(b, ridersBall(eye, d, h + vec3(swing * 0.8, -0.03, -0.03), vec3(0.108, 0.07, 0.104)));
    b = min(b, ridersLimb(eye, d, h + vec3(0.092, 0.0, 0.055), h + vec3(0.078 + swing * 1.6, -0.165, 0.05), 0.017));
    b = min(b, ridersLimb(eye, d, h + vec3(-0.092, 0.0, 0.055), h + vec3(-0.078 + swing * 1.6, -0.165, 0.05), 0.017));
    b = min(b, ridersLimb(eye, d, h - vec3(0.0, 0.1, 0.0), h - vec3(lean * 0.6, 0.2, 0.02), 0.04));
    // Bare shoulders, the jacket's roll low round her arms.
    b = min(b, ridersBall(eye, d, vec3(-0.36 + lean * 0.3, 0.79, -0.21), vec3(0.155, 0.075, 0.09)));
    b = min(b, ridersBall(eye, d, vec3(-0.36 + lean * 0.3, 0.7, -0.21), vec3(0.215, 0.075, 0.14)));
    float near = min(a, b);
    float px = max(fwidth(near), 1e-5);
    // The cabin behind them, a step up from black; them; and their edge.
    vec3 col = max(glass, ${ink("#1a2440")});
    col = mix(col, ${ink("#070a16")}, clamp(0.5 - near / px, 0.0, 1.0));
    float edge = clamp(0.5 - (abs(near + 0.007) - max(0.0045, px * 0.6)) / px, 0.0, 1.0);
    return mix(glass, mix(col, a < b ? ${ink("#f2e20c")} : ${ink("#ff6fc4")}, edge), uRiders.x);
  }
`;

const ease = (dt, rate) => 1 - Math.exp(-dt * rate);
const clamp = (v, a) => Math.min(a, Math.max(-a, v));

/** What the shader is told of them. `frame(dt, car)` with the player's car
 *  (vehicle.js) while someone drives it, or null: then the seats are empty. */
export function createRiders() {
  const uniform = { value: new THREE.Vector4() };
  let heading = null;
  let speed = 0; // of her hair
  return {
    uniform,
    frame(dt, car) {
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
      v.x = 1;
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
