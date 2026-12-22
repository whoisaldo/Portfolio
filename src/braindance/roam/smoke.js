// src/braindance/roam/smoke.js: the S4's tyre smoke, drawn and not
// simulated.
//
// Flat lilac-white puffs with a hard-edged violet shadow along their feet and
// a navy line round them, as a cel would have them. Each is a handful of round lobes that swell, come
// apart into smaller blobs and shrink away. It moves on twos: the puffs
// change twelve times a second and hold between, while the car they come
// off stays at the frame rate.
//
// It also shows what a slide has wound up (vehicle.js, `charge`): the cloud
// goes from lilac to butter to orange, a hard step each, and what comes off
// the tyres as it is let go is the colour it had got to.
//
// Every puff is drawn twice in one instanced draw, all the lines first and
// all the fills over them, so where puffs overlap they are one cloud with
// one outline, whatever order they are in.
import * as THREE from "three";
import { INK } from "./marks.js";

const MOST = 24;
const TWOS = 1 / 12; // seconds a drawing holds
const LIFE = 8; // drawings
const FILL = "#e8e4ff";
const SHADE = "#8d84c4";
const LINE = 0.028; // metres
// What the cloud is painted, from each charge on: its fill and its shadow.
export const TONES = [[0, FILL, SHADE], [0.35, "#ffe08a", "#c98a4a"], [0.8, "#ff8a3c", "#a8324a"]];
/** Which of them a charge has got to. */
export const toneAt = (charge) => TONES.reduce((n, [from], i) => (charge >= from ? i : n), 0);

const fract = (v) => v - Math.floor(v);

export function createSmoke(scene) {
  // Where a puff is and how big; its age 0..1 and its own number.
  const place = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2 * 4), 4).setUsage(THREE.DynamicDrawUsage);
  const life = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 2 * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const geometry = new THREE.InstancedBufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, -1, 1, 0, 1, 1, 0]), 3));
  geometry.setIndex([0, 1, 2, 2, 1, 3]);
  geometry.setAttribute("place", place);
  geometry.setAttribute("life", life);
  geometry.instanceCount = MOST * 2;
  const material = new THREE.ShaderMaterial({
    name: "tyre_smoke",
    transparent: true,
    depthWrite: false,
    uniforms: { uFill: { value: new THREE.Color(FILL) }, uShade: { value: new THREE.Color(SHADE) }, uInk: { value: new THREE.Color(INK) } },
    vertexShader: /* glsl */ `
      attribute vec4 place;
      attribute vec3 life;
      varying vec2 vAt;
      varying vec3 vLife;
      varying float vSize;
      void main() {
        vLife = life;
        vSize = place.w;
        vAt = position.xy * 1.75;
        vec4 mv = viewMatrix * vec4(place.xyz, 1.0);
        // (One the camera is about to pass through is shrunk out of its way.)
        vSize *= smoothstep(1.2, 4.0, -mv.z);
        mv.xy += vAt * vSize;
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uFill;
      uniform vec3 uShade;
      uniform vec3 uInk;
      varying vec2 vAt;
      varying vec3 vLife;
      varying float vSize;
      float hash(float n) { return fract(sin(n * 91.345) * 47453.5453); }
      void main() {
        float age = vLife.x;
        // Whole at first; from half its life the lobes draw apart and shrink.
        float apart = smoothstep(0.4, 1.0, age);
        float d = 9.0;
        float lit = 9.0;
        for (int i = 0; i < 6; i++) {
          float n = vLife.y * 17.0 + float(i);
          float turn = (float(i) + hash(n)) * 1.0472 + vLife.y;
          float out_ = i == 0 ? 0.12 : 0.42 + 0.22 * hash(n + 0.3) + 0.55 * apart * (0.5 + hash(n + 0.7));
          float r = (i == 0 ? 0.62 : 0.3 + 0.2 * hash(n + 0.5)) * (1.0 - apart * (0.75 + 0.35 * hash(n + 0.9)));
          if (r <= 0.02) continue;
          vec2 at = vAt - out_ * vec2(cos(turn), sin(turn) * 0.8);
          d = min(d, length(at) - r);
          // The light is from over its left shoulder: what of each lobe it
          // does not reach is the shadow.
          lit = min(lit, length(at - r * vec2(-0.22, 0.38)) - r * 0.82);
        }
        float px = length(vec2(dFdx(vAt.x), dFdy(vAt.x)));
        if (vLife.z > 0.5) d -= max(${LINE.toFixed(3)} / vSize, 1.5 * px);
        float a = clamp(0.5 - d / px, 0.0, 1.0);
        if (a < 0.01) discard;
        gl_FragColor = vec4(vLife.z > 0.5 ? uInk : mix(uFill, uShade, clamp(0.5 + lit / px, 0.0, 1.0)), a);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "tyre_smoke";
  mesh.frustumCulled = false;
  mesh.renderOrder = 5;
  mesh.visible = false;
  scene.add(mesh);

  const puffs = Array.from({ length: MOST }, () => ({ age: LIFE, x: 0, y: 0, z: 0, vx: 0, vz: 0, size: 0, seed: 0 }));
  let next = 0;
  let count = 0;
  let clock = 0;
  let tone = 0;
  let kick = 0; // drawings the tyres still smoke for, as it is let go
  let lasting = 0; // drawings the colour stays, once it is let go
  const paint = (n) => {
    if (n === tone) return;
    tone = n;
    material.uniforms.uFill.value.set(TONES[n][1]);
    material.uniforms.uShade.value.set(TONES[n][2]);
  };

  const draw = () => {
    puffs.forEach((p, n) => {
      const t = p.age / LIFE;
      // Quick to swell, then slowly on.
      const size = p.age >= LIFE ? 0 : p.size * (0.5 + 0.5 * (1 - (1 - t) * (1 - t)));
      for (let k = 0; k < 2; k++) {
        place.setXYZW(n + k * MOST, p.x, p.y + size * 0.75, p.z, size);
        life.setXYZ(n + k * MOST, t, p.seed, 1 - k);
      }
    });
    place.needsUpdate = life.needsUpdate = true;
  };

  return {
    mesh,
    frame(dt, car) {
      if (car.fired > 0.18) {
        // Let go: the tyres give it off for a few drawings more, dragged along
        // with the car (puffs left where they were are behind it at once).
        paint(toneAt(car.fired));
        lasting = LIFE;
        kick = 2 + Math.round(3 * car.fired);
      }
      clock += dt;
      if (clock < TWOS) return;
      // (After a long frame, one drawing and not several at once.)
      clock %= TWOS;
      if (lasting > 0) lasting--;
      else paint(toneAt(car.charge ?? 0));
      for (const p of puffs) {
        if (p.age >= LIFE) continue;
        p.age++;
        p.x += p.vx * TWOS;
        p.y += 0.35 * TWOS;
        p.z += p.vz * TWOS;
        p.vx *= 0.86;
        p.vz *= 0.86;
      }
      if (car.sliding || kick > 0) {
        kick = Math.max(0, kick - 1);
        const pace = Math.hypot(car.v, car.slide);
        for (const w of car.rear) {
          const p = puffs[next];
          next = (next + 1) % MOST;
          const seed = fract(++count * 0.618);
          // Off the tyre and dragged along after it, so the cloud hangs
          // about the wheels before the car leaves it.
          const share = 0.45 + 0.3 * seed;
          const travel = car.heading - Math.atan2(car.slide, car.v);
          Object.assign(p, {
            age: 0,
            x: w.x + (seed - 0.5) * 0.4,
            y: w.y,
            z: w.z + (fract(seed * 7) - 0.5) * 0.4,
            vx: Math.sin(travel) * pace * share,
            vz: Math.cos(travel) * pace * share,
            size: 0.24 + 0.2 * fract(seed * 13) + 0.12 * Math.min(1, pace / 25),
            seed,
          });
        }
      }
      draw();
    },
    /** `n` puffs of dust off (x, y, z) at once, thrown out along (dx, dz)
     *  and to both sides of it: two wheels coming down, a hard hit. */
    puff(x, y, z, dx, dz, n, big = 1) {
      for (let k = 0; k < n; k++) {
        const p = puffs[next];
        next = (next + 1) % MOST;
        const seed = fract(++count * 0.618);
        const side = n > 1 ? (k / (n - 1)) * 2 - 1 : 0;
        const pace = 2.2 + 2 * seed;
        Object.assign(p, {
          age: 0,
          x: x - dz * side * 0.3,
          y,
          z: z + dx * side * 0.3,
          vx: (dx * 0.8 - dz * side) * pace,
          vz: (dz * 0.8 + dx * side) * pace,
          size: (0.26 + 0.2 * fract(seed * 13)) * big,
          seed,
        });
      }
      draw();
    },
    clear() {
      lasting = kick = 0;
      paint(0);
      for (const p of puffs) p.age = LIFE;
      draw();
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
