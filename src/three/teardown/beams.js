// src/three/teardown/beams.js: the S6's headlights on the road.
//
// The page's own ground is the road, and the names on it are the page's own
// letters, under the canvas. So the night is drawn over them: a sheet on the
// ground as dark as the page, with less of it where the two lamps reach, a
// little of their light on the surface, and the lane's marks between one stop
// and the next. All of it is in the car's own metres, so it steers with it.
import * as THREE from "three";

const vertexShader = `
  varying vec2 vAt;
  void main() {
    vAt = vec2(position.x, -position.y);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

const fragmentShader = `
  varying vec2 vAt;
  uniform float uOn, uRoad, uSpan, uFirst;
  uniform vec2 uClip;
  const vec3 INK = vec3(10.0, 10.0, 12.0) / 255.0;

  // Wrapped, so the far end of the road is as fine as the start.
  float hash(vec2 p) {
    p = mod(p, 211.0);
    p = fract(p * vec2(123.34, 456.21));
    p += dot(p, p + 45.32);
    return fract(p.x * p.y);
  }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y);
  }
  // One lamp: a wide low spread and a longer, narrower throw.
  float lamp(vec2 v) {
    float r = length(v) + 0.001;
    float c = v.y / r;
    return smoothstep(0.0, 0.62, c) * exp(-r * 0.27) * 0.95 + smoothstep(0.7, 0.99, c) * exp(-r * 0.13) * 0.7;
  }
  void main() {
    // Only on this chapter's own ground.
    if (gl_FragCoord.y < uClip.x || gl_FragCoord.y > uClip.y) discard;
    vec2 one = vAt - vec2(0.76, 2.2), two = vAt - vec2(-0.76, 2.2);
    float lit = lamp(one) + lamp(two);
    float hot = (exp(-length(one) * 2.6) + exp(-length(two) * 2.6)) * smoothstep(0.05, 0.4, one.y);
    float ahead = smoothstep(1.9, 2.6, vAt.y);
    float seen = clamp(max(lit * 0.92, 0.12 * ahead), 0.0, 1.0);

    vec2 road = vec2(vAt.x, vAt.y + uRoad);
    float grit = lit > 0.02 ? noise(road * 74.0) * 0.62 + noise(road * 23.0) * 0.38 : 0.0;
    float dust = (hash(gl_FragCoord.xy) - 0.5) / 255.0;
    float light = clamp(lit * (0.055 + 0.13 * grit * grit) + hot * 0.75 + dust, 0.0, 1.0);

    // The lane either side of the car, in the stretch that has no words.
    float along = mod(road.y - uFirst, uSpan);
    float gap = step(uSpan * 0.56, along) * step(along, uSpan * 0.94);
    float dash = smoothstep(0.075, 0.06, abs(abs(vAt.x) - 1.72)) * step(fract(along / 1.05), 0.6) * gap * ahead;

    // Laid over the page as paint is, not added to it, so a still of it
    // (scripts/teardown-posters.mjs) keeps the light.
    float dark = 1.0 - seen;
    vec3 rgb = INK * dark + vec3(1.0, 0.975, 0.92) * light;
    rgb = mix(rgb, vec3(0.925, 0.917, 0.894) * seen, dash * 0.9);
    float a = mix(min(1.0, dark + light), 1.0, dash * 0.9);
    gl_FragColor = vec4(rgb, a) * uOn;
  }`;

export function createBeams() {
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    premultipliedAlpha: true,
    depthWrite: false,
    uniforms: { uOn: { value: 0 }, uRoad: { value: 0 }, uSpan: { value: 7 }, uFirst: { value: 2.5 }, uClip: { value: new THREE.Vector2() } },
  });
  const geometry = new THREE.PlaneGeometry(90, 90);
  const node = new THREE.Mesh(geometry, material);
  node.rotation.x = -Math.PI / 2;
  node.renderOrder = -3;
  node.visible = false;
  const holder = new THREE.Group();
  holder.add(node);
  return {
    node: holder,
    /** Under `car`, `on` of the way lit, on the part of the canvas between
     *  `top` and `bottom` (device pixels, from its foot). `road` is how far
     *  it has driven and `span` how far apart two stops are, in metres. */
    set({ on, car, road = 0, span = 7, bottom = 0, top = 0 }) {
      node.visible = on > 0.002 && top > bottom;
      if (!node.visible) return;
      holder.position.set(car.position.x, 0.002, car.position.z);
      holder.rotation.y = car.rotation.y;
      const u = material.uniforms;
      u.uOn.value = on;
      u.uRoad.value = road;
      u.uSpan.value = span;
      u.uClip.value.set(bottom, top);
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
