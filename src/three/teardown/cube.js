// src/three/teardown/cube.js: the speed cube, which solves itself.
//
// Built rather than photographed, because a cube is twenty-six boxes and
// nothing else on that desk is. It is scrambled by a fixed run of turns and
// undone by the same run backwards, so any point on the way is a real
// position of a real cube.
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

// The colours of Ali's own (src/assets/Photos/rubiks-cube): a stickerless
// one, its yellow nearly lime. Right, left, up, down, front, back.
const FACES = [
  { axis: "x", way: 1, color: 0xd42a3a },
  { axis: "x", way: -1, color: 0xff6c1c },
  { axis: "y", way: 1, color: 0xe6f000 },
  { axis: "y", way: -1, color: 0xf2f2ee },
  { axis: "z", way: 1, color: 0x00a84f },
  { axis: "z", way: -1, color: 0x1160dc },
];
// Each turn: the axis, which layer along it, and the way round.
const TURNS = [
  ["x", 1, 1], ["y", 1, -1], ["z", 1, 1], ["x", -1, 1], ["y", -1, 1], ["z", -1, -1], ["x", 1, -1], ["y", 1, 1],
  ["z", 1, -1], ["y", -1, -1], ["x", -1, -1], ["z", 1, 1], ["y", 1, 1], ["x", 1, 1], ["z", -1, 1], ["y", -1, 1],
];
const AXES = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) };

/** Every small cube's place and turn after each number of turns: from none,
 *  which is solved, to all of them. */
function positions(cells) {
  const all = [cells.map((at) => ({ at: at.clone(), turn: new THREE.Quaternion() }))];
  const q = new THREE.Quaternion();
  for (const [axis, layer, way] of TURNS) {
    q.setFromAxisAngle(AXES[axis], (way * Math.PI) / 2);
    all.push(
      all.at(-1).map(({ at, turn }) =>
        Math.round(at[axis]) === layer ? { at: at.clone().applyQuaternion(q).round(), turn: q.clone().multiply(turn) } : { at, turn },
      ),
    );
  }
  return all;
}

export function createCube(environment) {
  const scene = new THREE.Scene();
  scene.environment = environment;
  const body = new RoundedBoxGeometry(0.985, 0.985, 0.985, 3, 0.1);
  const tile = new RoundedBoxGeometry(0.9, 0.9, 0.09, 3, 0.045);
  const black = new THREE.MeshPhysicalMaterial({ color: 0x08080a, roughness: 0.45, toneMapped: false, envMapIntensity: 0.6 });
  const paints = FACES.map(({ color }) => new THREE.MeshPhysicalMaterial({ color, roughness: 0.36, clearcoat: 0.4, clearcoatRoughness: 0.2, toneMapped: false, envMapIntensity: 1.5 }));
  const cube = new THREE.Group();
  const cells = [];
  const nodes = [];
  for (let x = -1; x <= 1; x++)
    for (let y = -1; y <= 1; y++)
      for (let z = -1; z <= 1; z++) {
        if (!x && !y && !z) continue;
        const at = new THREE.Vector3(x, y, z);
        const node = new THREE.Group();
        node.add(new THREE.Mesh(body, black));
        FACES.forEach(({ axis, way }, i) => {
          if (at[axis] !== way) return;
          const face = new THREE.Mesh(tile, paints[i]);
          face.position[axis] = way * 0.47;
          face.quaternion.setFromUnitVectors(AXES.z, AXES[axis].clone().multiplyScalar(way));
          node.add(face);
        });
        cube.add(node);
        cells.push(at);
        nodes.push(node);
      }
  scene.add(cube);
  const all = positions(cells);
  const q = new THREE.Quaternion();
  return {
    scene,
    w: 5.5,
    h: 5.5,
    d: 15,
    /** `solved` 0 to 1, and turned by so many radians. */
    pose({ yaw, pitch, solved }) {
      const left = TURNS.length * (1 - Math.min(1, Math.max(0, solved)));
      const whole = Math.min(TURNS.length, Math.floor(left));
      const [axis, layer, way] = TURNS[Math.min(whole, TURNS.length - 1)];
      const part = left - whole;
      q.setFromAxisAngle(AXES[axis], ((way * Math.PI) / 2) * part * part * (3 - 2 * part));
      nodes.forEach((node, i) => {
        const { at, turn } = all[whole][i];
        node.position.copy(at);
        node.quaternion.copy(turn);
        if (part > 0 && Math.round(at[axis]) === layer) {
          node.position.applyQuaternion(q);
          node.quaternion.premultiply(q);
        }
      });
      cube.rotation.set(0.56 + pitch, -0.7 + yaw * 1.6 + solved * 1.4, 0);
    },
    dispose() {
      for (const x of [body, tile, black, ...paints]) x.dispose();
    },
  };
}
