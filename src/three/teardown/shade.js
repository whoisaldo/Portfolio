// src/three/teardown/shade.js: a car's shadow on the page, dark close under
// it and soft past its edge.
import * as THREE from "three";

/** `half` is half the car's width and length, in metres. `drawn` (drawn.js)
 *  is what it is instead where the city shows: `{ uniforms, declare, paint }`. */
export function createShade(half, drawn = null) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { uHalf: { value: new THREE.Vector2(...half) }, uAlpha: { value: 0 }, ...drawn?.uniforms },
    vertexShader: "varying vec2 vAt; void main() { vAt = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: `
      varying vec2 vAt; uniform vec2 uHalf; uniform float uAlpha;
      ${drawn?.declare ?? ""}
      void main() {
        ${drawn?.paint ?? ""}
        vec2 q = abs(vAt) - (uHalf - 0.35);
        float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - 0.35;
        float a = 0.62 * (1.0 - smoothstep(-0.5, 0.08, d)) + 0.26 * (1.0 - smoothstep(-0.2, 0.7, d));
        gl_FragColor = vec4(0.0, 0.0, 0.0, a * uAlpha);
      }`,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, drawn ? 9.4 : 7.4), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = 0.004;
  mesh.renderOrder = -1;
  return {
    mesh,
    /** Under `car`, `alpha` of the way there. */
    stand(car, alpha) {
      mesh.position.set(car.position.x, 0.004, car.position.z);
      mesh.rotation.set(-Math.PI / 2, 0, car.rotation.y);
      material.uniforms.uAlpha.value = alpha;
    },
    dispose() {
      mesh.geometry.dispose();
      material.dispose();
    },
  };
}
