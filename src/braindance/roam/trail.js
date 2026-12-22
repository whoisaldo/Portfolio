// src/braindance/roam/trail.js: the way, standing in the road.
//
// Chevrons over the tarmac, tipped up toward whoever is driving at them (flat
// on it they are a hair of yellow from behind a car), one every nine metres of
// the way (guide.js), that stay where they are put while a bright one runs on ahead through them;
// and where the way ends a tall thin mark of light, for the last block. In
// the page's yellow with a line of ink round it, so it is read on a wet
// road at night and on a pale one at noon. Two draws, none with no way to go.
import * as THREE from "three";
import { COMMON } from "../../world/glsl.js";
import { pot } from "../../world/cel-paint.js";

const EVERY = 9;
const COUNT = 14;
const TIP = 0.4; // radians the far end of each is lifted
const FIRST = 9; // metres ahead of the player before the first
const ink = (hex) => `vec3(${pot(hex).map((v) => v.toFixed(5)).join(", ")})`;

export function createTrail(scene, shared, { reduced = false } = {}) {
  const flat = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
  flat.setAttribute("aStep", new THREE.InstancedBufferAttribute(new Float32Array(COUNT * 2), 2));
  const uniforms = { ...shared, uRun: { value: 0 }, uMark: { value: new THREE.Vector4(0, 0, 0, 0) } };
  const arrows = new THREE.InstancedMesh(flat, new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    vertexShader: /* glsl */ `
      attribute vec2 aStep;
      varying vec2 vC;
      varying vec2 vStep;
      varying vec3 vWorld;
      void main() {
        vC = uv * 2.0 - 1.0;
        vStep = aStep;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vWorld = w.xyz;
        gl_Position = projectionMatrix * viewMatrix * w;
      }
    `,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uRun;
      varying vec2 vC;
      varying vec2 vStep; // which along the way, and how much of it is here
      varying vec3 vWorld;
      float in_(float d) { return clamp(0.5 - d / max(fwidth(d), 1e-5), 0.0, 1.0); }
      void main() {
        // A chevron, its point ahead.
        float arm = abs(vC.y - 0.4 + abs(vC.x) * 0.95) - 0.33;
        float d = max(arm, abs(vC.x) - 0.82);
        float body = in_(d);
        float edge = in_(d - 0.09);
        if (edge * vStep.y < 0.01) discard;
        float lit = step(0.72, 1.0 - fract((vStep.x - uRun) / 7.0));
        vec3 col = mix(${ink("#fcee0a")}, ${ink("#fffbd6")} * 1.3, lit);
        col = mix(${ink("#0a0c1c")}, col, body);
        gl_FragColor = vec4(cityFog(col, vWorld, 0.8 * body), edge * vStep.y * mix(0.82, 1.0, body));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }), COUNT);
  arrows.name = arrows.material.name = "guide_trail";
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      ${COMMON}
      uniform vec4 uMark; // where it stands, and how much of it is here
      varying vec2 vC;
      varying vec3 vWorld;
      void main() {
        vC = uv;
        vec3 to = uCam - uMark.xyz;
        vec3 side = normalize(vec3(to.z, 0.0, -to.x));
        // Never thinner than can be seen.
        float wide = max(0.42, length(to.xz) * 0.006);
        vWorld = uMark.xyz + side * (position.x * wide * 2.0) + vec3(0.0, uv.y * 42.0, 0.0);
        gl_Position = projectionMatrix * viewMatrix * vec4(vWorld, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform vec4 uMark;
      uniform float uRun;
      varying vec2 vC;
      varying vec3 vWorld;
      void main() {
        float x = abs(vC.x - 0.5) * 2.0;
        float core = 1.0 - smoothstep(0.3, 0.38, x);
        float dash = step(0.18, fract(vWorld.y * 0.22 - uRun * 0.35));
        float a = max(core * dash, 0.22 * (1.0 - step(0.98, x))) * pow(1.0 - vC.y, 0.7) * uMark.w;
        if (a < 0.01) discard;
        gl_FragColor = vec4(mix(${ink("#ffdf1a")}, ${ink("#fffbd0")}, core), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  }));
  mark.name = mark.material.name = "guide_mark";
  const group = new THREE.Group();
  group.name = "guide";
  group.visible = false;
  group.add(arrows, mark);
  group.traverse((o) => { o.frustumCulled = false; });
  scene.add(group);

  const at = new THREE.Matrix4();
  const turn = new THREE.Matrix4();
  const tip = new THREE.Matrix4().makeRotationX(TIP);
  const steps = flat.attributes.aStep;
  let strong = 0;
  return {
    group,
    /**
     * One frame: the `way` (guide.js), how far along it the player is, the
     * `end` it leads to ([x, y, z], or null), and whether any of it is to
     * be seen. `floor(x, z)` is the road's height there.
     */
    frame(dt, way, i, end, seen, floor) {
      strong += ((seen && way ? 1 : 0) - strong) * (1 - Math.exp(-dt * 7));
      group.visible = strong > 0.02;
      if (!group.visible) return;
      uniforms.uRun.value = reduced ? 0 : uniforms.uRun.value + dt * 9;
      if (way) {
        let n = Math.ceil((i + FIRST) / EVERY);
        for (let k = 0; k < COUNT; k++, n++) {
          const p = way.pts[n * EVERY];
          const near = p ? n * EVERY - i : 0;
          const here = p ? Math.min(1, (near - FIRST + 3) / 6) * Math.min(1, (EVERY * COUNT + FIRST - near) / 40) : 0;
          steps.setXY(k, n, Math.max(0, here) * strong);
          if (!p) continue;
          const y = floor(p.x, p.z);
          at.makeTranslation(p.x, (Number.isFinite(y) ? y : 0) + 0.95, p.z).multiply(turn.makeRotationY(p.turn + Math.PI)).multiply(tip).multiply(turn.makeScale(2.9, 1, 3.9));
          arrows.setMatrixAt(k, at);
        }
        arrows.instanceMatrix.needsUpdate = true;
        steps.needsUpdate = true;
      }
      if (end) {
        const d = Math.hypot(shared.uCam.value.x - end[0], shared.uCam.value.z - end[2]);
        uniforms.uMark.value.set(end[0], end[1], end[2], strong * Math.min(1, Math.max(0, (d - 9) / 14)));
      } else uniforms.uMark.value.w = 0;
    },
    dispose() {
      scene.remove(group);
      flat.dispose();
      mark.geometry.dispose();
      arrows.material.dispose();
      mark.material.dispose();
      arrows.dispose();
    },
  };
}
