// src/world/car-lines.js: the S4's drawn lines, for the braindance.
//
// Drawn as cel animation the S4 is a black shape (car.js celCar), and what
// says it is a car is a few pale lines: along the roof's edge, down the
// pillars, along the shoulder, across the boot lid (KvMY1uzSC1E@83). Found in
// the depth buffer (post.js) they broke wherever the body turns gently, so
// here they are strokes of their own, laid along the body's edges in the
// car's own metres (read off the model, public/models/ali-s4.glb) and as
// wide on the screen from any distance. The body hides the ones behind it.
import * as THREE from "three";

// One side's; the other is its mirror. Each is one stroke.
export const LINES = [
  // The roof's back edge, down the rear pillar and along the boot to the
  // lip's corner, and across the lip.
  [[0, 1.294, -1.312], [-0.16, 1.292, -1.308], [-0.32, 1.281, -1.3], [-0.46, 1.267, -1.284], [-0.52, 1.252, -1.274], [-0.548, 1.214, -1.36], [-0.568, 1.16, -1.48], [-0.588, 1.097, -1.612], [-0.604, 1.044, -1.72], [-0.616, 1.004, -1.804], [-0.617, 0.988, -1.93], [-0.624, 0.975, -2.06], [-0.634, 0.984, -2.19], [-0.504, 1.023, -2.272], [-0.36, 1.042, -2.316], [-0.216, 1.053, -2.348], [0, 1.062, -2.364]],
  // The roof's side, over the glass and down the front pillar.
  [[-0.733, 0.956, -1.548], [-0.704, 1.02, -1.452], [-0.676, 1.092, -1.34], [-0.654, 1.158, -1.22], [-0.635, 1.224, -1.06], [-0.618, 1.268, -0.9], [-0.604, 1.302, -0.7], [-0.594, 1.32, -0.42], [-0.597, 1.316, -0.18], [-0.61, 1.29, 0.06], [-0.642, 1.232, 0.26], [-0.688, 1.14, 0.42], [-0.737, 1.016, 0.6], [-0.788, 0.892, 0.78]],
  // The shoulder, from the tail lamp to the headlamp.
  [[-0.776, 0.816, -2.03], [-0.793, 0.825, -1.9], [-0.811, 0.828, -1.7], [-0.839, 0.828, -1.3], [-0.851, 0.824, -0.9], [-0.862, 0.82, -0.5], [-0.866, 0.816, -0.1], [-0.863, 0.809, 0.3], [-0.856, 0.803, 0.7], [-0.843, 0.794, 1.1], [-0.834, 0.776, 1.34], [-0.824, 0.738, 1.58], [-0.807, 0.68, 1.82]],
  // The windscreen's top edge and side, and on down the bonnet.
  [[0, 1.296, 0.248], [-0.24, 1.288, 0.244], [-0.44, 1.278, 0.228], [-0.57, 1.268, 0.208], [-0.592, 1.25, 0.25], [-0.632, 1.187, 0.4], [-0.672, 1.085, 0.58], [-0.704, 0.989, 0.732], [-0.72, 0.912, 0.862], [-0.65, 0.885, 1.12], [-0.612, 0.86, 1.34], [-0.57, 0.828, 1.58], [-0.518, 0.777, 1.84], [-0.456, 0.688, 2.1]],
  // The front arch's lip, the sill, and the rear arch's lip.
  [[-0.822, 0.45, 1.735], [-0.856, 0.507, 1.715], [-0.892, 0.579, 1.664], [-0.896, 0.625, 1.609], [-0.9, 0.657, 1.55], [-0.901, 0.677, 1.481], [-0.9, 0.686, 1.402], [-0.9, 0.68, 1.326], [-0.9, 0.662, 1.253], [-0.902, 0.63, 1.187], [-0.902, 0.584, 1.131], [-0.9, 0.522, 1.079], [-0.892, 0.419, 1.032], [-0.89, 0.334, 0.9]],
  [[-0.89, 0.334, 0.9], [-0.896, 0.342, 0.6], [-0.902, 0.357, 0.2], [-0.906, 0.372, -0.2], [-0.904, 0.386, -0.5], [-0.891, 0.392, -0.9]],
  [[-0.891, 0.392, -0.9], [-0.889, 0.4, -0.97], [-0.893, 0.453, -1.045], [-0.897, 0.504, -1.078], [-0.898, 0.56, -1.12], [-0.898, 0.63, -1.205], [-0.9, 0.665, -1.268], [-0.899, 0.684, -1.334], [-0.898, 0.692, -1.403], [-0.896, 0.688, -1.471], [-0.895, 0.672, -1.54], [-0.891, 0.622, -1.647], [-0.889, 0.589, -1.688], [-0.883, 0.515, -1.738], [-0.873, 0.438, -1.779]],
];

// (#8f88bd on screen, after the tone map and the grade.)
const PALE = [0.3063, 0.2861, 0.4534];

/** The lines, to hang from the car; `inside`: how far into the garage it is
 *  ({ value }), where it is lit by the room and has none. */
export function createCarLines(inside) {
  const at = [];
  const before = [];
  const after = [];
  const side = [];
  const index = [];
  const stroke = (points) => {
    points.forEach((p, i) => {
      for (const s of [-1, 1]) {
        at.push(...p);
        before.push(...points[Math.max(0, i - 1)]);
        after.push(...points[Math.min(points.length - 1, i + 1)]);
        side.push(s);
      }
      const n = at.length / 3;
      if (i) index.push(n - 4, n - 3, n - 2, n - 2, n - 3, n - 1);
    });
  };
  for (const line of LINES) {
    const other = line.map(([x, y, z]) => [-x, y, z]);
    // (What starts on the middle of the car runs on across it.)
    if (line[0][0] === 0 && line.at(-1)[0] === 0) stroke([...line, ...other.reverse().slice(1)]);
    else if (line[0][0] === 0) stroke([...line.toReversed(), ...other.slice(1)]);
    else { stroke(line); stroke(other); }
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.Float32BufferAttribute(at, 3));
  geometry.setAttribute("aBefore", new THREE.Float32BufferAttribute(before, 3));
  geometry.setAttribute("aAfter", new THREE.Float32BufferAttribute(after, 3));
  geometry.setAttribute("aSide", new THREE.Float32BufferAttribute(side, 1));
  geometry.setIndex(index);
  const size = new THREE.Vector2();
  const material = new THREE.ShaderMaterial({
    uniforms: { uScreen: { value: size }, uInside: inside, uPaint: { value: new THREE.Vector3(...PALE) } },
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      uniform vec2 uScreen;
      attribute vec3 aBefore;
      attribute vec3 aAfter;
      attribute float aSide;
      varying float vAcross;
      varying float vHalf;
      varying float vFar;
      // Five centimetres nearer the eye, on the same pixel: off the body.
      vec4 clip(vec3 p, out float dist) {
        vec3 v = (modelViewMatrix * vec4(p, 1.0)).xyz;
        dist = length(v);
        return projectionMatrix * vec4(v * (1.0 - 0.05 / max(dist, 0.5)), 1.0);
      }
      void main() {
        float d0;
        float d;
        vec4 a = clip(aBefore, d0);
        vec4 c = clip(aAfter, d0);
        vec4 b = clip(position, d);
        // Two pixels at 900 tall, and half of one either side to fade in.
        vHalf = uScreen.y / 900.0;
        vec2 pb = b.xy / b.w * uScreen;
        vec2 u = pb - a.xy / a.w * uScreen;
        vec2 v = c.xy / c.w * uScreen - pb;
        u = length(u) > 1e-3 ? normalize(u) : normalize(v + 1e-5);
        v = length(v) > 1e-3 ? normalize(v) : u;
        vec2 t = normalize(u + v + 1e-5);
        vec2 n = vec2(-t.y, t.x);
        float wide = vHalf + 1.0;
        vec2 off = n * aSide * wide / max(dot(n, vec2(-u.y, u.x)), 0.5);
        vAcross = aSide * wide;
        vFar = 1.0 - 0.7 * smoothstep(30.0, 80.0, d);
        // (The half-frame is uScreen / 2 of a clip unit.)
        b.xy += off * 2.0 / uScreen * b.w;
        gl_Position = b;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uInside;
      uniform vec3 uPaint;
      varying float vAcross;
      varying float vHalf;
      varying float vFar;
      void main() {
        gl_FragColor = vec4(uPaint, clamp(vHalf + 0.5 - abs(vAcross), 0.0, 1.0) * vFar * (1.0 - uInside));
      }
    `,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "car_lines";
  mesh.frustumCulled = false;
  mesh.renderOrder = 1;
  mesh.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(size);
  return {
    mesh,
    /** Another colour for them (linear), or their own. */
    paint(rgb = null) {
      material.uniforms.uPaint.value.set(...(rgb ?? PALE));
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
