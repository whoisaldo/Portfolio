// src/three/car/slim.js: the S4 in few draws.
//
// Shared by the city's car (src/world/car.js), the garage's viewer
// (src/lib/garage-scene.js) and the two cars parked in the city's garage
// (src/three/car/inspect.js), the S6 as well as the S4. The model is some
// 150 parts, each its own material, because it is a model of a car and not
// a game asset; drawn as they come that is 150 draws a pass, and the viewer
// draws three passes (its key light's shadow, the ambient occlusion's depth,
// the picture).
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { attributeKey, mergeMeshes } from "../../world/merge.js";

// The nodes the rig moves. Everything else on the car is rigid.
export const RIG = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr", "steer_fl", "steer_fr"];
// And the hood's, which the viewer opens: the hinge carries the panels, the
// strut's tube and rod are set from its base and its mount. The S6 has a
// second strut, its nodes suffixed `_r`.
const STRUT = ["hood_strut_tube", "hood_strut_rod", "hood_strut_base", "hood_strut_mount"];
export const HOOD_RIG = ["hood_hinge", ...STRUT, ...STRUT.map((name) => `${name}_r`)];
// A car parked in the garage keeps all of those and its body as well: the
// S6's Virtual Link drop lowers the body over wheels that stay where they
// are, which it cannot do once the body's parts are merged into the root.
export const INSPECT_RIG = [...RIG, ...HOOD_RIG, "body"];

// What a shut hood hides: the engine bay, the hood's lining and its struts.
// The city never opens the hood (the garage's viewer does), so it leaves
// them out, of the car and of its mirror.
export const UNDER_HOOD = /^S4_(engine_carbon|engine_textured_plastic|cast_supercharger_housing|coolant_reservoir|reservoir_cap_blue|hood_acoustic_liner)(\.|$)/;
export const underHood = (o, car) => {
  if (UNDER_HOOD.test(o.material.name)) return true;
  for (let p = o; p && p !== car; p = p.parent) if (p.name === "engine_bay" || p.name.startsWith("hood_strut_")) return true;
  return false;
};

// A part with no picture on it and nothing to see through.
const plain = (m) => !m.transparent && !(m.emissive?.getHex() > 0) && !m.vertexColors && !Object.values(m).some((v) => v?.isTexture);

/**
 * One material for every plain part of the car. Each is the same double-
 * sided physical material with its own colour, roughness, metalness and
 * clearcoat, so those four ride on the vertices instead (`color`, and
 * `surface` for the other three) and the shading is what each part's own
 * material gave it.
 */
export function paintMaterial(like) {
  const material = new THREE.MeshPhysicalMaterial({
    vertexColors: true,
    roughness: 1,
    metalness: 1,
    clearcoat: 1,
    clearcoatRoughness: Number.isFinite(like.clearcoatRoughness) ? like.clearcoatRoughness : 0,
    side: like.side,
  });
  material.name = "s4_paint";
  // How much of the environment an uncoated part (rubber, cast metal,
  // plastics, the engine) takes against the lacquered paint and glass. The
  // garage lowers it so a strong workshop probe sells the paint without
  // washing the engine bay or the blacks; the street keeps 1.
  material.userData.matte = { value: 1 };
  // How much of the environment's colour the paint keeps facing the eye
  // (1 all of it). Grazing edges always keep it, so a coloured room still
  // rims the car; the garage lowers it for a pale metallic that would
  // otherwise take a coloured wall across its whole door.
  material.userData.envSat = { value: 1 };
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uMatte = material.userData.matte;
    shader.uniforms.uEnvSat = material.userData.envSat;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nattribute vec3 surface;\nvarying vec3 vSurface;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\n\tvSurface = surface;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSurface;\nuniform float uMatte;\nuniform float uEnvSat;")
      .replace("#include <lights_fragment_maps>", `#include <lights_fragment_maps>
\tfloat envShare = mix(uMatte, 1.0, smoothstep(0.35, 0.7, clearcoat * vSurface.z));
\tradiance *= envShare;
\tiblIrradiance *= envShare;
\tfloat envSat = mix(uEnvSat, 1.0, pow(1.0 - saturate(dot(geometryNormal, geometryViewDir)), 3.0));
\tradiance = mix(vec3(dot(radiance, vec3(0.2126, 0.7152, 0.0722))), radiance, envSat);
\tiblIrradiance = mix(vec3(dot(iblIrradiance, vec3(0.2126, 0.7152, 0.0722))), iblIrradiance, envSat);
\t#ifdef USE_CLEARCOAT
\t\tclearcoatRadiance = mix(vec3(dot(clearcoatRadiance, vec3(0.2126, 0.7152, 0.0722))), clearcoatRadiance, envSat);
\t#endif`)
      .replace("#include <roughnessmap_fragment>", "float roughnessFactor = roughness * vSurface.x;")
      .replace("#include <metalnessmap_fragment>", "float metalnessFactor = metalness * vSurface.y;")
      .replace(
        "#include <lights_physical_fragment>",
        THREE.ShaderChunk.lights_physical_fragment.replace("material.clearcoat = clearcoat;", "material.clearcoat = clearcoat * vSurface.z;"),
      );
  };
  material.customProgramCacheKey = () => "s4_paint";
  return material;
}

/**
 * The S4 in few draws. Every plain part carried by the same rig node (a
 * wheel, a knuckle, or the body) becomes one mesh on the shared paint
 * material, so the wheels still turn and steer; the parts with pictures
 * on them (lamps, carbon, plates) and the clear lenses keep a mesh per
 * material. About 150 parts become about a dozen draws. `rig` is every
 * node that moves (its parts stay its own); `keepUnderHood` keeps the engine
 * bay for a viewer that opens the hood. Returns what it made, for dispose().
 */
export function slim(car, options) {
  const steps = slimSteps(car, options);
  let step;
  do { step = steps.next(); } while (!step.done);
  return step.value;
}

/** Which of the car's parts are drawn together: the plain ones a node of
 *  `rig` carries (`painted`), and those of one material (`groups`), each
 *  `{ owner, meshes }`. `like` is the first plain part's material. */
export function groupParts(car, { rig = RIG, keepUnderHood = false } = {}) {
  car.updateMatrixWorld(true);
  const rigNodes = new Set(rig.map((n) => car.getObjectByName(n)).filter(Boolean));
  const ownerOf = (o) => {
    for (let p = o.parent; p && p !== car; p = p.parent) if (rigNodes.has(p)) return p;
    return car;
  };
  const painted = new Map();
  const groups = new Map();
  const hidden = [];
  let like = null;
  car.traverse((o) => {
    if (!o.isMesh || rigNodes.has(o) || Array.isArray(o.material)) return;
    if (!keepUnderHood && underHood(o, car)) {
      hidden.push(o);
      return;
    }
    const owner = ownerOf(o);
    if (plain(o.material)) {
      like ??= o.material;
      const key = `${owner.uuid}|${o.renderOrder}`;
      if (!painted.has(key)) painted.set(key, { owner, meshes: [] });
      painted.get(key).meshes.push(o);
      return;
    }
    const key = `${owner.uuid}|${o.material.uuid}|${attributeKey(o.geometry)}|${o.renderOrder}`;
    if (!groups.has(key)) groups.set(key, { owner, meshes: [] });
    groups.get(key).meshes.push(o);
  });
  return { painted, groups, hidden, like };
}

/** The same a part at a time, for a page that is being used meanwhile. */
export function* slimSteps(car, options) {
  const { painted, groups, hidden, like } = groupParts(car, options);
  for (const o of hidden) o.removeFromParent();
  // A merged part leaves the car with whatever hangs from it. Anything the
  // merge does not take (an anchor's empty, a group of other parts) moves up
  // to the nearest node that stays, where it stood.
  const merged = new Set([
    ...[...painted.values()].flatMap((g) => g.meshes),
    ...[...groups.values()].filter((g) => g.meshes.length > 1).flatMap((g) => g.meshes),
  ]);
  for (const o of merged) {
    let keep = o.parent;
    while (merged.has(keep)) keep = keep.parent;
    for (const child of [...o.children]) if (!merged.has(child)) keep.attach(child);
  }
  const made = [];
  const paint = like ? paintMaterial(like) : null;
  for (const { owner, meshes } of painted.values()) {
    const parts = [];
    for (const o of meshes) {
      yield;
      const g = mergeMeshes([o], owner, ["position", "normal"]);
      if (!g.attributes.normal) g.computeVertexNormals();
      const m = o.material;
      const n = g.attributes.position.count;
      const color = new Float32Array(n * 3);
      const surface = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        m.color.toArray(color, i * 3);
        surface[i * 3] = Number.isFinite(m.roughness) ? m.roughness : 1;
        surface[i * 3 + 1] = Number.isFinite(m.metalness) ? m.metalness : 0;
        surface[i * 3 + 2] = Number.isFinite(m.clearcoat) ? m.clearcoat : 0;
      }
      g.setAttribute("color", new THREE.BufferAttribute(color, 3));
      g.setAttribute("surface", new THREE.BufferAttribute(surface, 3));
      parts.push(g);
    }
    yield;
    const geometry = parts.length === 1 ? parts[0] : mergeGeometries(parts, false);
    if (parts.length > 1) parts.forEach((g) => g.dispose());
    geometry.computeBoundingSphere();
    const mesh = new THREE.Mesh(geometry, paint);
    mesh.name = "s4_paint";
    mesh.renderOrder = meshes[0].renderOrder;
    owner.add(mesh);
    for (const o of meshes) o.removeFromParent();
    made.push(geometry);
  }
  for (const { owner, meshes } of groups.values()) {
    if (meshes.length < 2) continue;
    yield;
    const geometry = mergeMeshes(meshes, owner);
    const mesh = new THREE.Mesh(geometry, meshes[0].material);
    mesh.renderOrder = meshes[0].renderOrder;
    owner.add(mesh);
    for (const m of meshes) m.removeFromParent();
    made.push(geometry);
  }
  return { geometries: made, material: paint };
}
