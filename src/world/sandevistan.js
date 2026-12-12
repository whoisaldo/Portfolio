// A set of earlier exposures of the actual S4, in world space so they
// separate as the camera crosses its path. One unlit instanced draw.
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { poseAt } from "../three/drift/path.js";
import { toFloat } from "./merge.js";

const COLORS = [0x00fff2, 0x49ff24, 0xfff400, 0xff6815, 0xff0a76, 0x7142ff];

async function silhouette(car, meshes, phone) {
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
    merged.index.array, merged.attributes.position.array, 3, null, (phone ? 7400 : 17500) * 3, 0.04,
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
  let ghosts;
  let disposed = false;

  const ready = silhouette(car, meshes, phone).then((geometry) => {
    if (disposed) return geometry.dispose();
    const material = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: true,
      uniforms: { uStrength: strength },
      vertexShader: /* glsl */ `
        varying vec3 vNormal, vEye, vTint;
        void main() {
          vec4 mv = modelViewMatrix * instanceMatrix * vec4(position, 1.0);
          vNormal = normalMatrix * mat3(instanceMatrix) * normal;
          vEye = -mv.xyz;
          vTint = instanceColor;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        uniform float uStrength;
        varying vec3 vNormal, vEye, vTint;
        void main() {
          vec3 n = normalize(vNormal);
          float edge = 1.0 - abs(dot(n, normalize(vEye)));
          float ink = smoothstep(0.73, 0.89, edge);
          float key = step(0.52, dot(n, vec3(-0.57, 0.67, 0.48)));
          vec3 body = vTint * (0.13 + key * 0.26);
          vec3 rim = vTint * 1.58 + vec3(0.11);
          gl_FragColor = vec4(mix(body, rim, ink), uStrength * (0.69 + 0.26 * ink));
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
      const spacing = 0.13 + 0.102 * smoothstep(d, 0.55, 1.4);
      for (let i = 0; i < COLORS.length; i++) {
        const behind = d - (COLORS.length - i) * spacing;
        const { x, z, heading, slip } = poseAt(behind, xScale);
        mark.position.set(x, 0, z);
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
