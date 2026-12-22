// src/braindance/roam/underglow.js: light under the S4, from the workshop
// (wares.js): a flat pool on the road the shape of the car, torn at its edge,
// in two steps, that goes with it. Under the car's own shadow, over the road.
import * as THREE from "three";
import { COMMON } from "../../world/glsl.js";
import { pot } from "../../world/cel-paint.js";

export function createUnderglow(scene, shared) {
  const paint = { value: new THREE.Vector3() };
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 7.4).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    uniforms: { ...shared, uPaint: paint },
    transparent: true,
    depthWrite: false,
    blending: THREE.CustomBlending,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -4,
    vertexShader: `varying vec2 vC; varying vec3 vWorld;
      void main() { vC = uv * 2.0 - 1.0; vec4 w = modelMatrix * vec4(position, 1.0); vWorld = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec3 uPaint;
      varying vec2 vC;
      varying vec3 vWorld;
      float grit(vec2 p) { vec2 i = floor(p); vec2 f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash12(i), hash12(i + vec2(1.0, 0.0)), f.x), mix(hash12(i + vec2(0.0, 1.0)), hash12(i + 1.0), f.x), f.y); }
      void main() {
        vec2 p = vC * vec2(2.3, 3.7);
        vec2 q = abs(p) - vec2(0.72, 1.95);
        float d = length(max(q, 0.0)) + (grit(p * 2.1 + 7.0) - 0.5) * 0.5 + (grit(p * 7.0) - 0.5) * 0.14;
        float e = fwidth(d) + 0.004;
        float a = (1.0 - smoothstep(1.02 - e, 1.02 + e, d)) * 0.2 + (1.0 - smoothstep(0.5 - e, 0.5 + e, d)) * 0.34;
        a *= 1.0 - 0.75 * sunOut(vWorld);
        if (a < 0.004) discard;
        gl_FragColor = vec4(uPaint * a, 0.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mesh.name = mesh.material.name = "underglow";
  mesh.visible = false;
  mesh.renderOrder = -0.5;
  scene.add(mesh);
  let on = false;
  return {
    mesh,
    /** A colour (hex), or null for none. */
    set(hex) {
      on = hex !== null;
      if (on) paint.value.set(...pot(hex));
    },
    frame(car, shown) {
      mesh.visible = on && shown;
      if (!mesh.visible) return;
      mesh.position.set(car.x, car.y + 0.03, car.z);
      mesh.rotation.y = car.heading;
    },
    dispose() {
      scene.remove(mesh);
      mesh.geometry.dispose();
      mesh.material.dispose();
    },
  };
}
