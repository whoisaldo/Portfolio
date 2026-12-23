// src/world/inside/figure.js: somebody in a room: the paint, the line and the
// bearing of the crew (crew.js), for one who is made on their own.
//
// `who` says all there is of them:
//   name, kinds, paint { KIND: [in the light, out of it] }
//   limbs     the parts that move, the first of them all that stands still
//   from      what each hangs from (torso: "still", head: "torso", ...)
//   joints    where each turns
//   chin      where the chin is: a face is drawn from there (vHead)
//   model*(m, K, P)   what they are made of (heroes-model.js), a yield a part
//   helpers, glsl     GLSL: functions, and what is drawn on each kind, given k,
//             lit (0 or 1), shade, n, vHead, vBody, vPart, uShut and uNear, and
//             free to change col and glow
//   key       which way the light comes from; `edge` 0 to 1, how much is dark
//   rim       { at, hex }: the neon that catches their edge, where it hangs
//   uniforms  its own, to be declared in helpers
//   mouth     [across, up from the chin, how far to a side], or null for none
//   hand      how far an arm goes with what they say (0.1; 0 not at all)
//   pose(clock, { look, near })   an angle [x, y, z] for each limb, and `shut`;
//             `away`: limbs that are not to be seen now (a close picture's)
// They look round at whoever comes within `sees` metres; `near` goes to 1 while
// somebody is within `close`.
import * as THREE from "three";
import { COMMON } from "../glsl.js";
import { HEATED, heatTable } from "../body-heat.js";
import { STROKES } from "../heroes.js";
import { pot } from "../cel-paint.js";
import { createTalk, hears } from "../speech.js";
import { sheet } from "../heroes-model.js";
import { BODIES, arrived, standIn } from "../stand-in.js";
import { ink } from "./kit.js";

const INK = ink("#0a0a18");
/** Goes before whatever a room's own light does to all of somebody: their
 *  mouth is drawn under it. */
export const TINTED = "// (all of them)\n";
// (Whose name it is, whatever else it is called there: "truck_falco".)
const idOf = (name) => ({ skeleton: "david" })[name.split("_").pop()] ?? name.split("_").pop();
const f3 = (v) => `vec3(${v.map((q) => q.toFixed(4)).join(", ")})`;

export function createFigure(scene, shared, who, { at, faces = 0, roll = 0, reduced = false }) {
  const { kinds, limbs, paint } = who;
  const K = Object.fromEntries(kinds.map((k, i) => [k, i]));
  const P = Object.fromEntries(limbs.map((l, i) => [l, i]));
  const parts = limbs.map(() => new THREE.Matrix4());
  const id = who.id ?? idOf(who.name);
  const face_ = kinds.filter((k) => k.startsWith("FACE")).map((k) => `k == ${K[k]}`).join(" || ") || "false";
  const [painted, ...tints] = who.glsl(K, P).split(TINTED);
  const mouth = who.mouth === undefined ? [0, 0.041, 0.0145] : who.mouth;
  const uniforms = { ...shared, ...who.uniforms, uKeyTo: { value: new THREE.Vector3(...who.key) }, uRimAt: { value: new THREE.Vector3(...who.rim.at) }, uRimInk: { value: new THREE.Vector3(...pot(who.rim.hex)) }, uParts: { value: parts }, uShut: { value: 0 }, uSays: { value: 0 }, uNear: { value: 0 }, uScreen: { value: new THREE.Vector2(1440, 900) } };
  const drawn = new THREE.Mesh(standIn(BODIES), new THREE.ShaderMaterial({
    name: who.name,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aKind;
      attribute float aPart;
      attribute vec2 aFold;
      uniform mat4 uParts[${limbs.length}];
      uniform vec3 uKeyTo;
      varying float vKind;
      varying vec3 vHead;
      varying vec3 vBody;
      varying vec3 vWorld;
      varying vec3 vN;
      varying vec2 vFold;
      flat varying int vPart;
      flat varying vec3 vFrom;
      void main() {
        vPart = int(aPart + 0.5);
        vKind = aKind;
        vFold = aFold;
        vBody = position;
        vHead = position - ${f3(who.chin)};
        vec4 w = uParts[vPart] * vec4(position, 1.0);
        vWorld = w.xyz;
        vN = mat3(uParts[vPart]) * normal;
        vFrom = transpose(mat3(uParts[vPart])) * uKeyTo;
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uShut;
      uniform float uNear;
      uniform float uSays;
      uniform vec3 uKeyTo;
      uniform vec3 uRimAt;
      uniform vec3 uRimInk;
      flat varying vec3 vFrom;
      varying float vKind;
      varying vec3 vHead;
      varying vec3 vBody;
      varying vec3 vWorld;
      varying vec3 vN;
      varying vec2 vFold;
      flat varying int vPart;
      ${heatTable(kinds)}
      const vec3 LIT[${kinds.length}] = vec3[](${kinds.map((k) => ink(paint[k][0])).join(", ")});
      const vec3 SHADE[${kinds.length}] = vec3[](${kinds.map((k) => ink(paint[k][1])).join(", ")});
      ${STROKES}
      vec3 line_(vec3 col, float d) { return mix(col, ${INK}, in_(d)); }
      ${who.helpers?.(K) ?? ""}
      void main() {
        int k = int(floor(vKind + 0.5));
        vec3 n = normalize(vN);
        float lit = in_(${(who.edge ?? 0.25).toFixed(3)} - dot(n, normalize(uKeyTo)));
        bool face_ = (${face_}) && vHead.z > 0.0;
        if (face_ && abs(vHead.x) < 0.06) lit = facelit(vHead.xy, vFrom);
        float off = abs(fract(vFold.y) - 0.5);
        lit *= 1.0 - in_(off - vFold.x + 0.012) * smoothstep(0.015, 0.03, vFold.x);
        vec3 shade = SHADE[k];
        vec3 col = mix(shade, LIT[k], lit);
        float px = max(fwidth(vFold.y), 1e-5);
        if (px < 0.3 && vFold.x > 0.05) col = mix(col, mix(shade * 0.55, ${INK}, 0.35), clamp(0.5 - (off - 0.03) / px, 0.0, 1.0));
        float glow = 0.3;
        vec3 bare = col;
        ${painted}
        ${mouth ? `if (face_) col = mouth(col, vHead.xy - vec2(${mouth[0].toFixed(4)}, ${mouth[1].toFixed(4)}), uSays, ${mouth[2].toFixed(4)}, bare);` : ""}
        ${tints.join("")}
        if (glow < 0.65) {
          vec3 v = normalize(uCam - vWorld);
          float d = 0.54 + dot(n, v) - max(dot(n, normalize(uRimAt - vWorld)), 0.0) * 1.05;
          col = mix(col, uRimInk, in_(d) * (1.0 - smoothstep(0.16, 0.3, fwidth(d))));
        }
        col = cityFog(col, vWorld, glow);
        gl_FragColor = vec4(col, ${HEATED});
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  const line = new THREE.Mesh(drawn.geometry, new THREE.ShaderMaterial({
    name: `${who.name}_line`,
    uniforms,
    side: THREE.BackSide,
    polygonOffset: true,
    polygonOffsetFactor: 1.5,
    polygonOffsetUnits: 4,
    vertexShader: /* glsl */ `
      attribute float aPart;
      uniform mat4 uParts[${limbs.length}];
      uniform vec2 uScreen;
      void main() {
        mat4 m = uParts[int(aPart + 0.5)];
        gl_Position = projectionMatrix * viewMatrix * m * vec4(position, 1.0);
        vec3 n = mat3(projectionMatrix) * mat3(viewMatrix) * mat3(m) * normal;
        float px = uScreen.y / 900.0 * mix(1.6, 0.5, smoothstep(10.0, 50.0, gl_Position.w));
        vec2 way = n.xy * uScreen;
        gl_Position.xy += way / max(length(way), 1e-5) * px * 2.0 / uScreen * gl_Position.w;
      }`,
    fragmentShader: `void main() {
      gl_FragColor = vec4(${INK}, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`,
  }));
  line.onBeforeRender = (renderer) => renderer.getDrawingBufferSize(uniforms.uScreen.value);
  for (const mesh of [drawn, line]) {
    mesh.name = mesh.material.name;
    mesh.frustumCulled = false;
    mesh.matrixAutoUpdate = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  // (`roll`: laid over on their left side, so far.)
  const spot = new THREE.Matrix4();
  const stand = (where, way, over = roll) => {
    [at, faces, roll] = [where, way, over];
    spot.makeRotationY(faces).multiply(new THREE.Matrix4().makeRotationZ(roll)).setPosition(...at);
  };
  stand(at, faces);
  const turn = new THREE.Matrix4();
  const euler = new THREE.Euler(0, 0, 0, "YXZ");
  let before = null;
  let look = 0;
  let near = 0;
  let told = {}; // what the room says of them (update)
  const talk = createTalk(id);
  const face = new THREE.Vector3();
  const pose = (clock) => {
    const dt = before === null ? 1 : Math.min(Math.max(clock - before, 0), 0.1);
    before = clock;
    const { x, z } = shared.uCam.value;
    const [dx, dz] = [x - at[0], z - at[2]];
    const far = Math.hypot(dx, dz);
    const way = ((((Math.atan2(dx, dz) - faces) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    look += ((far < (who.sees ?? 9) && Math.abs(way) < 1.7 ? Math.max(-0.9, Math.min(0.9, way)) : 0) - look) * (1 - Math.exp(-dt * 3.2));
    const is = far < (who.close ?? 3.4) ? 1 : 0;
    near += Math.sign(is - near) * Math.min(Math.abs(is - near), dt * 2.4);
    const turns = who.pose(clock, { look, near, ...told });
    uniforms.uShut.value = turns.shut ?? 0;
    uniforms.uNear.value = near;
    // What they say, and who they hear it from. (Laid out, they do neither.)
    if (turns.head && !turns.away?.includes("head")) {
      const [cx, cy, cz] = who.chin;
      face.set(cx, cy + 0.1, cz).applyMatrix4(spot);
      hears(id, face.x, face.y, face.z, clock);
      talk.step(clock, face.x, face.z, faces);
      uniforms.uSays.value = talk.mouth;
      if (!roll) {
        turns.head = talk.head(turns.head, clock);
        if (turns.torso) turns.torso = talk.torso(turns.torso, clock);
        if (turns.right) turns.right = talk.arm(turns.right, clock, who.hand ?? 0.1);
      }
    }
    parts[0].copy(spot);
    if (turns.away?.includes(limbs[0])) parts[0].makeScale(0, 0, 0);
    for (const l of limbs.slice(1)) {
      const [a, b, c] = who.joints[l];
      const m = parts[P[l]].makeTranslation(a, b, c);
      m.multiply(turn.makeRotationFromEuler(euler.set(...(turns[l] ?? [0, 0, 0]))));
      m.multiply(turn.makeTranslation(-a, -b, -c)).premultiply(parts[P[who.from[l]]]);
      if (turns.away?.includes(l)) m.makeScale(0, 0, 0);
    }
  };
  pose(0);
  const making = (function* () {
    const m = sheet();
    yield* who.model(m, K, P);
    yield;
    return m.done();
  })();
  let made = false;
  return {
    meshes: [drawn, line],
    make() {
      if (made) return true;
      const step = making.next();
      if (step.done) arrived(step.value, drawn, line);
      made = Boolean(step.done);
      return made;
    },
    /** Somewhere else in the room; or laid over (`roll`) there. */
    stand,
    /** By another light: which way it comes from, and the neon on their edge. */
    light({ key, rim }) {
      uniforms.uKeyTo.value.set(...key);
      uniforms.uRimAt.value.set(...rim.at);
      uniforms.uRimInk.value.set(...pot(rim.hex));
    },
    update(seen = true, say = null) {
      if (say) told = say;
      drawn.visible = line.visible = made && seen;
      if (made && seen && !reduced) pose(shared.uTime.value);
    },
    dispose() {
      for (const mesh of [drawn, line]) {
        scene.remove(mesh);
        mesh.material.dispose();
      }
      drawn.geometry.dispose();
    },
  };
}
/** Eyes shut for an instant at each of `at`, out of a round of `t`. */
export const blinks = (t, at) => at.reduce((s, b) => Math.max(s, Math.min(1, Math.max(0, (t - b) / 0.08)) * (1 - Math.min(1, Math.max(0, (t - b - 0.14) / 0.08)))), 0);
