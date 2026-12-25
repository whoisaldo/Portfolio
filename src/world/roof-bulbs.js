// src/world/roof-bulbs.js: the string of bulbs over the rooftop About and
// Stack look over, where the city is drawn (uCel). The kit hangs a small cube
// for each on its wire, and its amber turned the district's green: here each
// is a glass bulb in a dark cap over that cube, warm against the blue roof,
// and one of them has gone. The wire is the kit's (districts/rooftop.py).
import * as THREE from "three";

const FROM = [457.4, 37.5, -287.5];
const TO = [460, 38.3, -265.5];
const SAG = 5.2;
const STEPS = 28; // the wire's, a bulb on every other one
const OUT = 8; // the one that has gone

/** Where the bulbs hang: the middles of the kit's cubes. */
export const BULBS = Array.from({ length: STEPS / 2 - 1 }, (_, n) => {
  const t = (2 * n + 2) / STEPS;
  const [x, y, z] = FROM.map((v, i) => v + (TO[i] - v) * t);
  return [x, y - SAG * t * (1 - t) - 0.1, z];
});

const lathe = (points) => new THREE.LatheGeometry(points.map(([r, y]) => new THREE.Vector2(r, y)), 14);

export function createRoofBulbs(scene, { reflectLayer = 2 } = {}) {
  const glass = lathe([[0, -0.17], [0.07, -0.155], [0.12, -0.1], [0.138, -0.03], [0.125, 0.04], [0.085, 0.1], [0.055, 0.13]]);
  const cap = lathe([[0.062, 0.08], [0.066, 0.17], [0.03, 0.2], [0, 0.2]]);
  const lit = new THREE.MeshBasicMaterial({ name: "roof_bulb" });
  const dark = new THREE.MeshBasicMaterial({ name: "roof_bulb_cap", color: "#0a1424" });
  const on = new THREE.Color("#ffc65c").multiplyScalar(1.7);
  const off = new THREE.Color("#2b3f52");
  const at = new THREE.Matrix4();
  const meshes = [[glass, lit], [cap, dark]].map(([geometry, material]) => {
    const mesh = new THREE.InstancedMesh(geometry, material, BULBS.length);
    BULBS.forEach((p, n) => {
      mesh.setMatrixAt(n, at.makeTranslation(...p));
      if (material === lit) mesh.setColorAt(n, n === OUT ? off : on);
    });
    mesh.name = material.name;
    mesh.computeBoundingSphere();
    scene.add(mesh);
    return mesh;
  });
  meshes[0].layers.enable(reflectLayer);
  return {
    dispose() {
      for (const mesh of meshes) {
        scene.remove(mesh);
        mesh.geometry.dispose();
        mesh.material.dispose();
        mesh.dispose();
      }
    },
  };
}
