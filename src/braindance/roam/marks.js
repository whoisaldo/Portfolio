// src/braindance/roam/marks.js: the rubber the S4 leaves on the road.
//
// Two flat ribbons, one from each rear wheel, laid down while the car
// slides and drawn as a dry brush would draw them: hard-edged, ragged down
// both sides, and going to streaks before they are gone. They are quads in
// one buffer, so both are one draw; the oldest are written over, and a
// quad's length goes with the car's speed so that the oldest has always
// faded by then.
//
// They lie on the ground under the wheel that laid them, lifted a hair and
// pulled toward the eye in the depth buffer, so the road never shows
// through.
import * as THREE from "three";

const MOST = 256; // quads in a ribbon
export const LASTS = 12; // seconds
const HALF = 0.14; // metres, half a ribbon's width
const LIFT = 0.018;
export const INK = "#0b0d24";

export function createMarks(scene) {
  const verts = MOST * 2 * 4;
  // Where a corner is; and which side of the ribbon it is on (-1, 1), how
  // far along it (metres), and when it was laid.
  const position = new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const stroke = new THREE.BufferAttribute(new Float32Array(verts * 3), 3).setUsage(THREE.DynamicDrawUsage);
  const index = new Uint16Array(MOST * 2 * 6);
  for (let q = 0; q < MOST * 2; q++) index.set([0, 1, 2, 2, 1, 3].map((n) => q * 4 + n), q * 6);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", position);
  geometry.setAttribute("stroke", stroke);
  geometry.setIndex(new THREE.BufferAttribute(index, 1));
  const now = { value: 0 };
  const material = new THREE.ShaderMaterial({
    name: "skid_marks",
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -8,
    uniforms: { uNow: now, uInk: { value: new THREE.Color(INK) } },
    vertexShader: /* glsl */ `
      uniform float uNow;
      attribute vec3 stroke;
      varying vec2 vAt;
      varying float vAge;
      void main() {
        vAt = stroke.xy;
        vAge = (uNow - stroke.z) / ${LASTS.toFixed(1)};
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uInk;
      varying vec2 vAt;
      varying float vAge;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = p - i;
        f *= f * (3.0 - 2.0 * f);
        return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
      }
      void main() {
        if (vAge >= 1.0) discard;
        // The bristles run along the stroke: its edge wanders slowly and
        // is nicked quickly, and as it dries the gaps between them open.
        float edge = 0.94 - 0.3 * noise(vec2(vAt.y * 2.1, sign(vAt.x) * 7.0)) - 0.22 * noise(vec2(vAt.y * 13.0, sign(vAt.x) * 3.0));
        float bristle = noise(vec2(vAt.y * 1.4, vAt.x * 6.0 + 20.0));
        float ink = min(edge - abs(vAt.x), bristle - 1.05 * smoothstep(0.35, 1.0, vAge) + 0.06);
        float a = smoothstep(0.0, 1.0, ink / max(fwidth(ink), 1e-4) + 0.5);
        a *= 0.92 * (1.0 - smoothstep(0.55, 1.0, vAge));
        if (a < 0.01) discard;
        gl_FragColor = vec4(uInk, a);
      }`,
  });
  const mesh = new THREE.Mesh(geometry, material);
  mesh.name = "skid_marks";
  mesh.frustumCulled = false;
  mesh.renderOrder = -0.6; // over the headlamps' pool on the road (-1)
  mesh.visible = false;
  scene.add(mesh);

  // A ribbon: the quad being drawn, where it began (its two corners), and
  // how far along the stroke that is.
  const ribbons = [0, 1].map((n) => ({ first: n * MOST, quad: 0, on: false, x: 0, y: 0, z: 0, ax: 0, az: 0, bx: 0, bz: 0, along: 0, born: 0 }));

  const corner = (v, x, y, z, side, along, born) => {
    position.setXYZ(v, x, y + LIFT, z);
    stroke.setXYZ(v, side, along, born);
  };
  const changed = (quad) => {
    position.addUpdateRange(quad * 12, 12);
    stroke.addUpdateRange(quad * 12, 12);
    position.needsUpdate = stroke.needsUpdate = true;
  };
  /** The ribbon's wheel at (x, y, z), `cut` metres a quad. */
  const lay = (r, x, y, z, cut) => {
    if (!r.on) {
      Object.assign(r, { on: true, x, y, z, ax: NaN, born: now.value, along: r.along + 3.7 });
      return;
    }
    const dx = x - r.x;
    const dz = z - r.z;
    const far = Math.hypot(dx, dz);
    if (far < 0.05) return;
    const sx = (-dz / far) * HALF;
    const sz = (dx / far) * HALF;
    if (r.ax !== r.ax) {
      r.ax = r.x - sx;
      r.az = r.z - sz;
      r.bx = r.x + sx;
      r.bz = r.z + sz;
    }
    const quad = r.first + r.quad;
    corner(quad * 4, r.ax, r.y, r.az, -1, r.along, r.born);
    corner(quad * 4 + 1, r.bx, r.y, r.bz, 1, r.along, r.born);
    corner(quad * 4 + 2, x - sx, y, z - sz, -1, r.along + far, now.value);
    corner(quad * 4 + 3, x + sx, y, z + sz, 1, r.along + far, now.value);
    changed(quad);
    if (far < cut) return;
    // This quad is done: the next begins where it ends.
    r.quad = (r.quad + 1) % MOST;
    Object.assign(r, { x, y, z, ax: x - sx, az: z - sz, bx: x + sx, bz: z + sz, along: r.along + far, born: now.value });
  };

  return {
    mesh,
    frame(dt, car) {
      now.value += dt;
      const cut = Math.max(0.35, (Math.hypot(car.v, car.slide) * LASTS) / (MOST - 6));
      ribbons.forEach((r, n) => {
        if (car.sliding) lay(r, car.rear[n].x, car.rear[n].y, car.rear[n].z, cut);
        else if (r.on) {
          r.on = false;
          r.quad = (r.quad + 1) % MOST;
        }
      });
    },
    /** The car has been picked up and put down: lift the brush. */
    lift() {
      for (const r of ribbons) {
        if (r.on) r.quad = (r.quad + 1) % MOST;
        r.on = false;
      }
    },
    /** A clean road. */
    clear() {
      for (const r of ribbons) Object.assign(r, { on: false, quad: 0 });
      position.array.fill(0);
      position.addUpdateRange(0, position.array.length);
      position.needsUpdate = true;
    },
    dispose() {
      mesh.removeFromParent();
      geometry.dispose();
      material.dispose();
    },
  };
}
