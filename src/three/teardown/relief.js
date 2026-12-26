// src/three/teardown/relief.js: a photograph with depth.
//
// A picture lifted off its background, die-cut, and its depth map
// (scripts/cutouts/), drawn as one sheet pushed out by the depth. Each point
// is moved along the line to the lens, so straight on the sheet is the
// photograph exactly, and turned, it is the thing in it. The light is the
// photograph's own, with a little more or less of it as a surface comes round.
import * as THREE from "three";
import { loadPicture } from "./picture.js";

// How far the lens is from the picture, whose height is 1.
export const LENS = 3;

const vertexShader = `
  uniform sampler2D uDepth;
  uniform float uDeep;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    float z = (texture2D(uDepth, uv).r - 0.5) * uDeep;
    vec3 p = vec3(position.xy * (1.0 - z / ${LENS.toFixed(1)}), z);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }`;

const fragmentShader = `
  uniform sampler2D uMap;
  uniform sampler2D uDepth;
  uniform vec2 uTexel;
  uniform vec2 uTurn;
  uniform float uDeep;
  varying vec2 vUv;
  void main() {
    vec4 c = texture2D(uMap, vUv);
    if (c.a < 0.02) discard;
    float dx = texture2D(uDepth, vUv + vec2(uTexel.x, 0.0)).r - texture2D(uDepth, vUv - vec2(uTexel.x, 0.0)).r;
    float dy = texture2D(uDepth, vUv + vec2(0.0, uTexel.y)).r - texture2D(uDepth, vUv - vec2(0.0, uTexel.y)).r;
    // The border is paper: it keeps its white.
    float paper = smoothstep(0.9, 0.98, min(c.r, min(c.g, c.b)));
    float lit = clamp(dot(vec2(dx, dy) * 9.0, uTurn), -0.22, 0.22) * (1.0 - paper);
    gl_FragColor = vec4(c.rgb * (1.0 + lit), c.a);
    #include <colorspace_fragment>
  }`;

// The same picture as its own shadow, a long way out of focus.
const shadowShader = `
  uniform sampler2D uMap;
  uniform float uAlpha;
  varying vec2 vUv;
  void main() {
    float a = 0.0;
    for (int i = -2; i <= 2; i++) for (int j = -2; j <= 2; j++)
      a += textureLod(uMap, vUv + vec2(float(i), float(j)) * 0.018, 5.0).a;
    gl_FragColor = vec4(0.0, 0.0, 0.0, a / 25.0 * uAlpha);
  }`;

/** The two pictures one is made of, by their addresses, once both are in. */
export const loadRelief = ({ src, depth }) => Promise.all([loadPicture(src), loadPicture(depth)]);

/** Made of those two. `deep` is how far the nearest is from the furthest, as a
 *  share of the height. */
export function createRelief({ deep = 0.3, shadow = 0.3 }, [map, far]) {
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  const { width, height } = map.image;
  const aspect = width / height;
  const geometry = new THREE.PlaneGeometry(aspect, 1, 240, Math.round(240 / aspect));
  const material = new THREE.ShaderMaterial({
    vertexShader,
    fragmentShader,
    transparent: true,
    side: THREE.DoubleSide,
    toneMapped: false,
    uniforms: {
      uMap: { value: map },
      uDepth: { value: far },
      uDeep: { value: deep },
      uTexel: { value: new THREE.Vector2(1.5 / far.image.width, 1.5 / far.image.height) },
      uTurn: { value: new THREE.Vector2() },
    },
  });
  const sheet = new THREE.Mesh(geometry, material);
  const scene = new THREE.Scene();
  const flat = new THREE.PlaneGeometry(aspect, 1);
  const dark = new THREE.ShaderMaterial({
    vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: shadowShader,
    transparent: true,
    depthWrite: false,
    uniforms: { uMap: { value: map }, uAlpha: { value: shadow } },
  });
  const under = new THREE.Mesh(flat, dark);
  under.renderOrder = -1;
  under.visible = shadow > 0;
  scene.add(under, sheet);
  return {
    scene,
    textures: [map, far],
    w: aspect,
    h: 1,
    d: LENS,
    /** Turned by so many radians either way. */
    pose({ yaw, pitch }) {
      sheet.rotation.set(pitch, yaw, 0);
      material.uniforms.uTurn.value.set(-yaw, pitch).multiplyScalar(3);
      // The shadow stays on the page and slides out from under.
      under.position.set(-yaw * 0.22, -0.05 - pitch * 0.12, -deep * 0.6);
    },
    dispose() {
      for (const x of [geometry, flat, material, dark, map, far]) x.dispose();
    },
  };
}
