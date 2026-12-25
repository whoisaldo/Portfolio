// src/world/inside/court.js: before Arasaka's court, when everybody is out of it
// again (season 1, episode 10): Falco and Lucy by the road, Rebecca at the foot
// of the steps; and after. They stand in the city itself, and only while the
// story looks at them (roam/rooms.js, show).
//
// `wants`: "before", with whatever is over Rebecca on its way down; "after", when
// it gets up.
import * as THREE from "three";
import { createSome, createPistol, crewAt } from "../crew.js";
import { COMMON } from "../glsl.js";
import { FALL, createSmasher } from "../smasher.js";
import { FALCO_C, LUCY_C, PISTOL_C, REBECCA_C, RED_C, SMASHER_C } from "./court-places.js";
import { falcoOf } from "./falco.js";
import { createFigure } from "./figure.js";
import { ink, roomGlow } from "./kit.js";
import { lucyOf } from "./lucy.js";

const FALLS = 3.2; // seconds a shadow takes to be all there is

export function createCourt(scene, shared, { reduced = false } = {}) {
  const rim = { at: RED_C, hex: "#ff2338" };
  const falco = createFigure(scene, shared, falcoOf(rim, { name: "court_falco", key: [0.6, 0.5, -0.62], edge: 0.34, tint: [0.74, 0.72, 1.0] }), { at: FALCO_C.at, faces: FALCO_C.faces, reduced });
  const lucy = createFigure(scene, shared, lucyOf(rim, { key: [0.7, 0.42, -0.58], lids: -0.3 }), { at: LUCY_C.at, faces: LUCY_C.faces, reduced });
  let since = 0; // seconds since something was seen, up there
  // She talks to you; and then she looks up.
  const looks = (clock) => {
    const { turns, shut } = crewAt(clock);
    const up = Math.min(1, since * 4);
    return { turns: { ...turns, rebecca_head: [-0.08 - 0.62 * up, 0.1 * (1 - up), 0], rebecca_torso: [0.02 - 0.12 * up, 0, 0] }, shut };
  };
  const light = { key: [-0.72, 0.42, 0.3], room: [0.82, 0.74, 1.04, 0.5], neon: "#ff2338", sign: RED_C };
  const rebecca = createSome(scene, shared, { name: "court_rebecca", who: ["rebecca"], spot: REBECCA_C, stands: { rebecca: [0, 0, 0] }, poseOf: looks, reduced, ...light });
  const pistol = createPistol(scene, shared, { name: "court_pistol", spot: PISTOL_C, ...light });
  const smasher = createSmasher(scene, shared, { reduced, waits: true, spot: SMASHER_C });
  for (const p of [rebecca, pistol, smasher]) p.group.visible = false;
  // What falls on the ground: a shadow, wider and wider; and then the ground,
  // broken from the middle out.
  const uWide = { value: 0 };
  const uBroken = { value: 0 };
  const mark = new THREE.Mesh(new THREE.PlaneGeometry(9, 9).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({
    name: "court_mark",
    uniforms: { ...shared, uWide, uBroken },
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3,
    vertexShader: "varying vec2 vC; void main() { vC = position.xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
    fragmentShader: /* glsl */ `
      ${COMMON}
      uniform float uWide;
      uniform float uBroken;
      varying vec2 vC;
      void main() {
        float a = atan(vC.y, vC.x) / 6.28318 + 0.5;
        float r = length(vC);
        vec4 col = vec4(${ink("#05060f")}, 0.9);
        if (uBroken < 0.5) {
          if (r > uWide * (0.93 + 0.07 * sin(a * 18.85 + 1.0))) discard;
        } else {
          float way = floor(a * 15.0);
          float id = hash12(vec2(way, 3.0));
          float off = abs(fract(a * 15.0) - 0.5 + 0.12 * sin(r * 5.0 + id * 20.0)) * r * 0.42;
          float hole = 0.95 + 0.5 * id;
          bool torn = r < hole;
          bool crack = off < 0.045 * (1.0 - r / (2.2 + 2.2 * id));
          bool ring = abs(r - 1.9 - 0.5 * id) < 0.02;
          if (!torn && !crack && !ring) discard;
          col.a = 1.0;
          if (torn && r > hole - 0.16) col.rgb = ${ink("#5a1424")};
        }
        gl_FragColor = col;
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  }));
  mark.name = "court_mark";
  mark.position.set(REBECCA_C.at[0], REBECCA_C.at[1] + 0.02, REBECCA_C.at[2]);
  // What still hangs over it, red from the sign.
  const uClock = { value: 0 };
  const [x, y, z] = REBECCA_C.at;
  const dust = roomGlow([[-0.9, 0.7, 4.4, 2.6], [0.7, -0.5, 5.4, 3.2], [1.6, 1.2, 3.6, 2.4]].map(([dx, dz, tall, wide], seed) => ({
    shape: "smoke", hex: ["#5a1c3a", "#3a1638", "#7a2438"][seed], most: 0.62, seed: seed + 2,
    pts: [[x + dx, y, z + dz - wide / 2], [x + dx, y, z + dz + wide / 2], [x + dx, y + tall, z + dz + wide / 2], [x + dx, y + tall, z + dz - wide / 2]],
  })), { ...shared, uClock }, "court_dust");
  for (const mesh of [mark, dust]) {
    mesh.frustumCulled = false;
    mesh.visible = false;
    scene.add(mesh);
  }
  let before = null;
  return {
    meshes: [rebecca.group, pistol.group, smasher.group, mark, dust, ...falco.meshes, ...lucy.meshes],
    make: () => [falco, lucy].every((p) => p.make()),
    /** One frame: as the story `wants` it, or not at all. */
    update(wants) {
      const now = shared.uTime.value;
      const dt = before === null ? 0 : Math.min(Math.max(now - before, 0), 0.1);
      before = wants ? now : null;
      const after = wants === "after";
      // (Which of the pictures it is, the camera says: from up there; and from
      // the ground, when he has just come down.)
      const { y: high, z: along } = shared.uCam.value;
      since = wants === "before" && high > y + 6 ? since + dt : 0;
      uWide.value = 0.5 + 3.4 * Math.min(1, since / FALLS) ** 2.2;
      uBroken.value = after ? 1 : 0;
      falco.update(Boolean(wants));
      lucy.update(Boolean(wants));
      rebecca.update(wants === "before");
      pistol.update(after);
      if (after && along < z + 4) smasher.arrive(-FALL - 0.25);
      if (after) smasher.update(true);
      else smasher.group.visible = false;
      mark.visible = after || since > 0;
      dust.visible = after;
      uClock.value = now % 3600;
    },
    dispose() {
      for (const p of [falco, lucy, rebecca, pistol, smasher]) p.dispose();
      for (const mesh of [mark, dust]) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
      }
    },
  };
}
