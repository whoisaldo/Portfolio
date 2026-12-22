// src/braindance/roam/shade.js: the S4's shadow on the road, brushed in.
//
// One flat near-black shape about the size of the car, with a hard edge
// that runs a little way out toward the camera and ends there in short
// slanting bristles, as the show draws the shadow under a car seen from
// behind. The soft contact shadow the car has everywhere (street-contact.js)
// stays under it.
import * as THREE from "three";

const WIDE = 5;
const LONG = 7.4;
const SHADE = "#05070f";

export function createShade(scene) {
  const toCamera = { value: new THREE.Vector2(0, -1) };
  const geometry = new THREE.PlaneGeometry(WIDE, LONG).rotateX(-Math.PI / 2);
  const material = new THREE.ShaderMaterial({
    name: "car_shade",
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -10,
    uniforms: { uTo: toCamera, uShade: { value: new THREE.Color(SHADE) } },
    vertexShader: /* glsl */ `
      varying vec2 vAt;
      void main() {
        vAt = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec2 uTo;
      uniform vec3 uShade;
      varying vec2 vAt;
      float hash(float n) { return fract(sin(n * 127.1) * 43758.5453); }
      // A row of bristles of different lengths, leaning one way.
      float teeth(float t) {
        float i = floor(t);
        float f = t - i;
        return hash(i) * (f < 0.75 ? f / 0.75 : (1.0 - f) * 4.0);
      }
      float box(vec2 p, vec2 half_, float r) {
        vec2 q = abs(p) - half_ + r;
        return length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
      }
      void main() {
        vec2 half_ = vec2(0.93, 2.3);
        // The footprint, and the same again a step toward the camera.
        float along = clamp(dot(vAt, uTo), 0.0, 0.34);
        float d = box(vAt - uTo * along, half_, 0.18);
        float across = dot(vAt, vec2(-uTo.y, uTo.x));
        float reach = smoothstep(0.55, 0.95, dot(normalize(vAt / half_), uTo));
        d -= reach * (0.2 * teeth(across * 9.0) + 0.1 * teeth(across * 21.0 + 5.0) - 0.06);
        float a = 0.9 * clamp(0.5 - d / max(fwidth(d), 1e-4), 0.0, 1.0);
        if (a < 0.01) discard;
        gl_FragColor = vec4(uShade, a);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "car_shade";
  mesh.renderOrder = -0.5; // over the marks, and the car's own glow (-1)
  mesh.visible = false;
  scene.add(mesh);

  return {
    mesh,
    /** Under the car, its brushed side toward `eye`. */
    frame(car, eye) {
      mesh.position.set(car.x, car.y + 0.022, car.z);
      mesh.rotation.set(car.slope, car.heading, car.camber, "YXZ");
      const dx = eye.x - car.x;
      const dz = eye.z - car.z;
      const far = Math.hypot(dx, dz) || 1;
      const sin = Math.sin(car.heading);
      const cos = Math.cos(car.heading);
      toCamera.value.set((dx * cos - dz * sin) / far, (dx * sin + dz * cos) / far);
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
