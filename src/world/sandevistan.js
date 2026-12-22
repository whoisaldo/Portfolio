// A set of earlier exposures of the actual S4, in world space so they
// separate as the camera crosses its path. One unlit instanced draw.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { poseAt } from "../three/drift/path.js";
import { toFloat } from "./merge.js";
import { TRAIL as COLORS } from "../lib/cues.js";

/** The S4's own shape as one mesh of about `most` triangles, in its space. */
export async function silhouette(car, meshes, phone, most = phone ? 7400 : 17500, error = 0.04) {
  const { MeshoptSimplifier } = await import("meshoptimizer/simplifier");
  await MeshoptSimplifier.ready;
  car.updateMatrixWorld(true);
  const inverse = car.matrixWorld.clone().invert();
  const local = new THREE.Matrix4();
  const parts = meshes.map((mesh) => {
    local.multiplyMatrices(inverse, mesh.matrixWorld);
    return toFloat(mesh.geometry, ["position"]).applyMatrix4(local);
  });
  const merged = mergeGeometries(parts);
  parts.forEach((part) => part.dispose());

  // Keep the silhouette, mirrors and wheel arches. Details under the hood
  // and inside each wheel would get drawn six times at speed.
  const [indices] = MeshoptSimplifier.simplifySloppy(
    merged.index.array, merged.attributes.position.array, 3, null, most * 3, error,
  );
  const [remap, count] = MeshoptSimplifier.compactMesh(indices);
  const geo = new THREE.BufferGeometry();
  for (const [name, attr] of Object.entries(merged.attributes)) {
    const packed = new THREE.BufferAttribute(new Float32Array(count * 3), 3);
    for (let i = 0; i < remap.length; i++) {
      if (remap[i] < count) packed.copyAt(remap[i], attr, i);
    }
    geo.setAttribute(name, packed);
  }
  geo.setIndex(new THREE.BufferAttribute(indices, 1));
  geo.computeVertexNormals();
  merged.dispose();
  return geo;
}

export function createAfterimages(scene, car, meshes, phone) {
  const mark = new THREE.Object3D();
  const strength = { value: 0 };
  const spread = { value: new THREE.Vector2() };
  let ghosts;
  let disposed = false;

  const ready = silhouette(car, meshes, phone).then((geometry) => {
    if (disposed) return geometry.dispose();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uStrength: strength, uSpread: spread },
      vertexShader: /* glsl */ `
        uniform vec2 uSpread;
        varying vec3 vNormal, vEye, vTint, vShell;
        void main() {
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormal = normalMatrix * mat3(instanceMatrix) * normal;
          vEye = -mv.xyz;
          vTint = instanceColor;
          vShell = position;
          gl_Position = projectionMatrix * mv;
          // Carry the spacing of the drawn exposures into the first
          // quarter turn. Give the real bonnet the nearest depth when
          // our camera passes through the trail on a narrow street.
          gl_Position.x += gl_Position.w * uSpread.x * float(6 - gl_InstanceID);
          float depth = gl_Position.w + uSpread.y;
          gl_Position.z = (projectionMatrix[3][2] / depth - projectionMatrix[2][2]) * gl_Position.w;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec3 vNormal, vEye, vTint, vShell;
        void main() {
          vec3 n = normalize(vNormal);
          float edge = 1.0 - abs(dot(n, normalize(vEye)));
          float ink = smoothstep(0.73, 0.89, edge);
          float key = step(0.52, dot(n, vec3(-0.57, 0.67, 0.48)));
          // The simplified shell has no texture. Pick out the window
          // line, rims and lower reflection in each colour of ink.
          float glass = step(0.92, vShell.y) - step(1.31, vShell.y);
          float tube = 1.0 - smoothstep(0.01, 0.046, abs(vShell.y + 0.04 * vShell.z - 0.8));
          float hub = length(vec2(abs(vShell.z) - 1.405, vShell.y - 0.343));
          float tyre = 1.0 - smoothstep(0.31, 0.358, hub);
          float ring = 1.0 - smoothstep(0.007, 0.035, abs(hub - 0.263));
          float base = (0.21 + key * 0.35) * (1.0 - 0.78 * max(glass, tyre));
          vec3 body = vTint * (base + 0.71 * tube + 0.79 * ring);
          vec3 rim = vTint * 1.58 + vec3(0.11);
          gl_FragColor = vec4(mix(body, rim, ink), uStrength * (0.78 + 0.21 * ink));
        }`,
    });
    ghosts = new THREE.InstancedMesh(geometry, material, COLORS.length);
    ghosts.name = "s4_afterimages";
    ghosts.frustumCulled = false;
    ghosts.visible = false;
    // Draw the oldest first, with each newer exposure over it.
    COLORS.forEach((color, i) => ghosts.setColorAt(COLORS.length - 1 - i, new THREE.Color(color)));
    scene.add(ghosts);
    return ghosts;
  }).catch((err) => {
    if (import.meta.env?.DEV) console.warn("[intro] no afterimages", err);
  });

  return {
    ready,
    update(d, xScale) {
      if (!ghosts) return;
      ghosts.visible = d >= 0 && d < 2.9;
      if (!ghosts.visible) return;
      const { smoothstep } = THREE.MathUtils;
      strength.value = smoothstep(d, 0.02, 0.36) * (1 - smoothstep(d, 1.65, 2.9));
      // In profile the wheels line up. Fan the earlier drawings up off
      // the wet road for the pivot, letting them land again at the exit.
      const lift = smoothstep(d, 0.5, 0.96) * (1 - smoothstep(d, 1.4, 2.21));
      const entry = 1 - smoothstep(d, 0.31, 0.88);
      const pivot = smoothstep(d, 0.83, 1.28) * (1 - smoothstep(d, 1.96, 2.56));
      spread.value.set((0.074 + 0.011 * xScale) * entry, 4.7 * pivot);
      const spacing = 0.13 + 0.102 * smoothstep(d, 0.55, 1.4);
      for (let i = 0; i < COLORS.length; i++) {
        const behind = d - (COLORS.length - i) * spacing;
        const { x, z, heading, slip } = poseAt(behind, xScale);
        mark.position.set(x, (COLORS.length - i) * (0.18 - 0.054 * xScale) * lift, z);
        mark.rotation.set(0, heading + slip, 0);
        mark.updateMatrix();
        ghosts.setMatrixAt(i, mark.matrix);
      }
      ghosts.instanceMatrix.needsUpdate = true;
    },
    hide() {
      if (ghosts) ghosts.visible = false;
    },
    dispose() {
      disposed = true;
      if (!ghosts) return;
      ghosts.removeFromParent();
      ghosts.geometry.dispose();
      ghosts.material.dispose();
      ghosts.dispose();
    },
  };
}
