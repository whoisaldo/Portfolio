// src/three/teardown/pieces.js: Ali's S4 as the pieces it comes apart into.
//
// The model (src/three/car/object.js) is a car: its doors, wings, roof and
// boot are one welded shell, its lamps and its glass one mesh each. The shut
// lines are modelled, as grooves with edges of their own, so sorting the
// shell's triangles by which side of a line they sit on parts it where the
// real panels part. Done here at load, from the one file every car on the
// site already uses, so there is no second model to download.
//
// Everything is in the car's own space: metres, +Y up, +Z forward, +X the
// driver's side.
import * as THREE from "three";
import { slimSteps } from "../car/slim.js";

// Side view, (z, y): the outlines of the two doors, read off the grooves.
const FRONT_DOOR = [[0.8, 0.95], [0.83, 0.6], [0.8, 0.2], [-0.235, 0.215], [-0.235, 0.6], [-0.3, 0.95]];
const REAR_DOOR = [[-0.3, 0.95], [-0.235, 0.6], [-0.235, 0.215], [-0.79, 0.24], [-0.91, 0.31], [-1.045, 0.5], [-1.25, 0.84], [-1.26, 0.95]];

function inside(polygon, z, y) {
  let within = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [zi, yi] = polygon[i];
    const [zj, yj] = polygon[j];
    if (yi > y !== yj > y && z < ((zj - zi) * (y - yi)) / (yj - yi) + zi) within = !within;
  }
  return within;
}

const side = (x) => (x > 0 ? "l" : "r");

// The painted shell, and the black trim that rides on it.
function shell(x, y, z) {
  const s = side(x);
  if (Math.abs(x) > 0.8 && y > 0.86 && z > 0.3 && z < 0.75) return `door_f${s}`; // The mirrors.
  if (Math.abs(x) > 0.5) {
    if (inside(FRONT_DOOR, z, y)) return `door_f${s}`;
    if (inside(REAR_DOOR, z, y)) return `door_r${s}`;
  }
  if (z > 0.78 && y < 1.02) return y < 0.2 ? "floor" : `wing_${s}`;
  if (z < -1.6 && Math.abs(x) < 0.615 && y > 0.5) return "boot";
  if (y > 0.955) return "roof";
  if (y < 0.24 && z > -1.05) return "floor";
  return z < -0.75 ? `quarter_${s}` : "roof";
}

function trim(x, y, z) {
  const s = side(x);
  const ax = Math.abs(x);
  if (ax < 0.1 && z > 0.7) return "bay"; // The cowl under the windscreen.
  if (y < 0.4 && z < -1.9) return "diffuser";
  if (z > 1.8 && y > 0.5) return `head_${s}`;
  // Mirrors and window frames go with their door; the far end of the frame,
  // round the quarter light, stays with the body.
  if (ax > 0.7 && y > 0.86 && y < 1.1 && z > 0.3) return `door_f${s}`;
  if (ax > 0.52 && y > 0.86 && z < 0.8 && z > -1.56) {
    if (z > -0.308 - (y - 0.94) * 0.25) return `door_f${s}`;
    return z > -1.25 + (y - 0.944) * 0.6 ? `door_r${s}` : "roof";
  }
  if (z < -2 && y > 0.5) return "boot";
  if (y < 0.26 && z > -1.05 && z < 1) return "floor";
  return shell(x, y, z);
}

function glass(x, y, z) {
  const s = side(x);
  if (y > 1.33) return "sunroof";
  if (Math.abs(x) > 0.5) return z > -0.36 ? `window_f${s}` : z > -1.2 ? `window_r${s}` : "roof";
  return z > 0 ? "windscreen" : "backlight";
}

const lamp = (x, y, z) => (z > 0 ? `head_${side(x)}` : `tail_${side(x)}`);

// Which piece a mesh belongs to, by its node's name: a name, or, for a mesh
// that is several pieces, a function of where a part of it is. First match
// wins. three takes the dots out of node names as it loads them.
const ROUTES = [
  [/^chassis_carpaint/, (x, y, z, m) => (/gloss_black/.test(m) ? trim : shell)(x, y, z)],
  [/^glasses_Glass/, (x, y, z, m) => (/lens/.test(m) ? lamp : glass)(x, y, z)],
  [/^chassis_grid/, (x, y, z) => (z > 0 ? (y > 0.45 ? `head_${side(x)}` : "bumper_f") : y > 0.68 || Math.abs(x) > 0.3 && y > 0.6 ? `tail_${side(x)}` : "bumper_r")],
  [/^chassis_rims_chrome/, lamp],
  [/^detach_bumper_front/, "bumper_f"],
  [/^detach_bumper_back/, (x, y, z, m) => (/carbon/.test(m) ? "diffuser" : "bumper_r")],
  [/^chassis_interior/, "cabin"],
  [/^chassis_Car_bottom/, "floor"],
  [/^honeycomb/, "grille"],
  [/^(intake_|RS4_|lower_bumper|front_parking|headlamp_washer)/, "bumper_f"],
  [/^front_black_Audi_ring/, "rings"],
  [/^carbon_front_splitter/, "splitter"],
  [/^carbon_(rear_diffuser|diffuser_fin)/, "diffuser"],
  [/^carbon_trunk_spoiler/, "spoiler"],
  [/^(AWE_exhaust|exhaust_depth)/, "tips"],
  [/^(rear_plate|plate_|CHOOM_plate)/, "plate"],
  [/^S4_red_S_badge/, "boot"],
  [/^smoked_rain_guard/, (x, y, z) => `door_${z > -0.36 ? "f" : "r"}${side(x)}`],
  [/^(opening_hood|hood_acoustic)/, "hood"],
  [/^(V6_centre_cover|V6_TFSI|engine_Audi_ring)/, "v6_cover"],
  [/^V6_front_cover/, "v6_front"],
  [/^V6_supercharger/, "v6_blower"],
  [/^V6_engine_block/, "v6_block"],
  [/^APR_carbon_airbox/, "airbox"],
  [/^APR_carbon_intake/, "pipe"],
  [/^APR_red/, "coils"],
  [/^coolant/, "coolant"],
  [/^(engine_bay|engine_bulkhead|inner_wing|strut_top|tower_fast|wing_seal)/, "bay"],
];

// A wheel's own parts, each its own piece, so a corner opens along its axle.
const CORNER = [
  [/^(fixed_brake_caliper|caliper_red)/, "caliper"],
  [/^(drilled_brake|brake_hat)/, "disc"],
  // The recesses are the tread's, cut round the tyre.
  [/^(performance_tyre|tyre_|drilled_recess)/, "tyre"],
  [/^(Audi_centre_cap|Audi_hub_ring|wheel_bolt)/, "cap"],
  [/^R8_/, "rim"],
];

export const CORNERS = ["fl", "fr", "rl", "rr"];

/**
 * Where each piece goes when the car comes apart: metres from home, a turn
 * in radians, and `wait`, how late in the burst it lets go (0 first). The
 * skin goes first, what is under it after, so it opens from the outside in.
 */
const BURST = {
  hood: { to: [0, 1.5, 0.62], turn: [-0.3, 0, 0], wait: 0 },
  sunroof: { to: [0, 1.62, -0.16], wait: 0.08 },
  roof: { to: [0, 1.08, -0.2], wait: 0.14 },
  windscreen: { to: [0, 1.02, 0.42], turn: [0.1, 0, 0], wait: 0.05 },
  backlight: { to: [0, 0.98, -0.66], turn: [-0.1, 0, 0], wait: 0.05 },
  boot: { to: [0, 0.66, -0.78], turn: [0.14, 0, 0], wait: 0.1 },
  spoiler: { to: [0, 1.05, -1.06], wait: 0.04 },
  rings: { to: [0, 0.08, 2.05], wait: 0 },
  grille: { to: [0, 0, 1.62], wait: 0.05 },
  bumper_f: { to: [0, 0, 1.1], wait: 0.12 },
  splitter: { to: [0, -0.34, 1.32], wait: 0.02 },
  bumper_r: { to: [0, 0, -0.9], wait: 0.12 },
  diffuser: { to: [0, -0.24, -1.3], wait: 0.06 },
  tips: { to: [0, -0.12, -1.8], wait: 0 },
  plate: { to: [0, 0.12, -1.5], wait: 0.02 },
  cabin: { to: [0, 0.34, -0.1], wait: 0.4 },
  floor: { to: [0, -0.5, 0], wait: 0.3 },
  bay: { to: [0, 0, 0.12], wait: 0.4 },
  v6_block: { to: [0, 0.34, 0.2], wait: 0.38 },
  v6_blower: { to: [0, 0.62, 0.2], wait: 0.32 },
  coils: { to: [0, 0.82, 0.2], wait: 0.28 },
  v6_front: { to: [0, 0.66, 0.6], wait: 0.26 },
  v6_cover: { to: [0, 1.06, 0.24], wait: 0.22 },
  pipe: { to: [-0.24, 0.78, 0.3], wait: 0.24 },
  airbox: { to: [-0.46, 0.6, 0.46], wait: 0.2 },
  coolant: { to: [0.36, 0.7, 0.2], wait: 0.24 },
};
for (const s of ["l", "r"]) {
  const x = s === "l" ? 1 : -1;
  BURST[`door_f${s}`] = { to: [1.02 * x, 0.06, 0.24], turn: [0, -0.16 * x, 0], wait: 0.06 };
  BURST[`door_r${s}`] = { to: [1.02 * x, 0.06, -0.24], turn: [0, 0.12 * x, 0], wait: 0.1 };
  BURST[`window_f${s}`] = { to: [1.42 * x, 0.3, 0.24], turn: [0, -0.16 * x, 0], wait: 0.02 };
  BURST[`window_r${s}`] = { to: [1.42 * x, 0.3, -0.24], turn: [0, 0.12 * x, 0], wait: 0.04 };
  BURST[`wing_${s}`] = { to: [0.62 * x, 0.2, 0.6], wait: 0.16 };
  BURST[`quarter_${s}`] = { to: [0.62 * x, 0.12, -0.5], wait: 0.18 };
  BURST[`head_${s}`] = { to: [0.34 * x, 0.2, 1.14], wait: 0.08 };
  BURST[`tail_${s}`] = { to: [0.3 * x, 0.2, -1.12], wait: 0.08 };
}
// Along each axle, from the hub out.
const AXLE = { caliper: [0.36, 0.34], disc: [0.56, 0.3], tyre: [0.86, 0.2], rim: [1.3, 0.1], cap: [1.56, 0.04] };
for (const corner of CORNERS) {
  const x = corner.endsWith("l") ? 1 : -1;
  const z = corner.startsWith("f") ? 0.24 : -0.2;
  for (const [part, [out, wait]] of Object.entries(AXLE)) BURST[`${part}_${corner}`] = { to: [out * x, -0.12, z], wait };
}

/** The part of `geometry` whose triangles are in `picked`, with only the
 *  vertices those use. */
function subset(geometry, picked) {
  const index = geometry.index;
  const map = new Map();
  const order = [];
  const next = new Uint32Array(picked.length * 3);
  picked.forEach((t, i) => {
    for (let k = 0; k < 3; k++) {
      const v = index ? index.getX(t * 3 + k) : t * 3 + k;
      let at = map.get(v);
      if (at === undefined) {
        at = order.length;
        map.set(v, at);
        order.push(v);
      }
      next[i * 3 + k] = at;
    }
  });
  const out = new THREE.BufferGeometry();
  for (const [name, attribute] of Object.entries(geometry.attributes)) {
    const { itemSize, normalized } = attribute;
    const array = new attribute.array.constructor(order.length * itemSize);
    const copy = new THREE.BufferAttribute(array, itemSize, normalized);
    order.forEach((v, i) => {
      for (let c = 0; c < itemSize; c++) copy.setComponent(i, c, attribute.getComponent(v, c));
    });
    out.setAttribute(name, copy);
  }
  out.setIndex(new THREE.BufferAttribute(next, 1));
  return out;
}

// A shell of more triangles than this is several panels welded into one, and
// is parted a triangle at a time. A smaller one is one thing and stays whole.
const WELDED = 400;

/** The triangles of `mesh` as connected shells, each a list of triangles
 *  and its own middle, with every triangle's middle in `middles`. */
function shells(mesh) {
  const g = mesh.geometry;
  const pos = g.attributes.position;
  const at = [];
  const v = new THREE.Vector3();
  const seen = new Map();
  const same = new Uint32Array(pos.count);
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    at.push([v.x, v.y, v.z]);
    const key = `${Math.round(v.x * 2000)},${Math.round(v.y * 2000)},${Math.round(v.z * 2000)}`;
    if (!seen.has(key)) seen.set(key, i);
    same[i] = seen.get(key);
  }
  const parent = Uint32Array.from(same);
  const root = (i) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  const count = (g.index ? g.index.count : pos.count) / 3;
  const corner = (i) => (g.index ? g.index.getX(i) : i);
  for (let t = 0; t < count; t++) {
    const r = root(same[corner(t * 3)]);
    parent[root(same[corner(t * 3 + 1)])] = r;
    parent[root(same[corner(t * 3 + 2)])] = r;
  }
  const found = new Map();
  const middles = [];
  for (let t = 0; t < count; t++) {
    const [a, b, c] = [0, 1, 2].map((k) => at[corner(t * 3 + k)]);
    middles.push([0, 1, 2].map((k) => (a[k] + b[k] + c[k]) / 3));
    const r = root(same[corner(t * 3)]);
    if (!found.has(r)) found.set(r, { triangles: [], low: [9, 9, 9], high: [-9, -9, -9] });
    const s = found.get(r);
    s.triangles.push(t);
    for (const p of [a, b, c])
      for (let k = 0; k < 3; k++) {
        s.low[k] = Math.min(s.low[k], p[k]);
        s.high[k] = Math.max(s.high[k], p[k]);
      }
  }
  return { middles, list: [...found.values()].map(({ triangles, low, high }) => ({ triangles, middle: low.map((l, k) => (l + high[k]) / 2) })) };
}

/** The name a mesh is routed by: its own, or its node's where the loader
 *  split a node of several materials into numbered meshes. */
const nameOf = (mesh) => (/^Mesh_?\d/.test(mesh.name) ? mesh.parent.name : mesh.name);

/**
 * Take `car` (a createObject("s4")) apart in place. Its meshes end up under
 * one Object3D a piece, each set at the piece's own middle so it turns about
 * itself, and merged into a few draws a piece. Returns the pieces by name,
 * each `{ node, home, to, turn, wait }`, and what to dispose of. A generator:
 * it is a good part of a second on a phone, so whoever runs it can let the
 * page draw between steps (slices.js).
 */
export function* takeApart(car) {
  car.updateMatrixWorld(true);
  const meshes = [];
  car.traverse((o) => o.isMesh && meshes.push(o));
  const bins = new Map();
  const made = [];
  const put = (piece, mesh, geometry) => {
    const copy = new THREE.Mesh(geometry, mesh.material);
    copy.matrixAutoUpdate = false;
    copy.matrix.copy(mesh.matrixWorld);
    copy.matrix.decompose(copy.position, copy.quaternion, copy.scale);
    copy.matrixAutoUpdate = true;
    copy.renderOrder = mesh.renderOrder;
    if (!bins.has(piece)) bins.set(piece, []);
    bins.get(piece).push(copy);
  };
  for (const mesh of meshes) {
    yield;
    const name = nameOf(mesh);
    const corner = CORNERS.find((k) => {
      for (let p = mesh.parent; p && p !== car; p = p.parent) if (new RegExp(`^(steer|axle)_${k}$`).test(p.name)) return true;
      return false;
    });
    if (corner) {
      const part = CORNER.find(([test]) => test.test(name));
      put(`${part ? part[1] : "rim"}_${corner}`, mesh, mesh.geometry);
      continue;
    }
    const route = ROUTES.find(([test]) => test.test(name))?.[1];
    if (!route) continue; // The hood's struts: they hold nothing once it is off.
    if (typeof route === "string") {
      put(route, mesh, mesh.geometry);
      continue;
    }
    const g = mesh.geometry;
    const { middles, list } = shells(mesh);
    yield;
    const sorted = new Map();
    const sort = (piece, t) => {
      if (!sorted.has(piece)) sorted.set(piece, []);
      sorted.get(piece).push(t);
    };
    for (const { triangles, middle } of list) {
      const whole = triangles.length > WELDED ? null : route(...middle, mesh.material.name);
      for (const t of triangles) sort(whole ?? route(...middles[t], mesh.material.name), t);
    }
    for (const [piece, picked] of sorted) {
      yield;
      const part = subset(g, picked);
      made.push(part);
      put(piece, mesh, part);
    }
  }
  yield;
  car.clear();

  const pieces = {};
  const box = new THREE.Box3();
  const one = new THREE.Box3();
  for (const [name, parts] of bins) {
    const node = new THREE.Object3D();
    node.name = `piece_${name}`;
    box.makeEmpty();
    for (const m of parts) {
      m.updateMatrixWorld(true);
      m.geometry.computeBoundingBox();
      box.union(one.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld));
    }
    const home = box.getCenter(new THREE.Vector3());
    node.position.copy(home);
    car.add(node);
    node.updateMatrixWorld(true);
    for (const m of parts) node.attach(m);
    const { to = [0, 0, 0], turn = [0, 0, 0], wait = 0.2 } = BURST[name] ?? {};
    pieces[name] = { name, node, home, size: box.getSize(new THREE.Vector3()), to: new THREE.Vector3(...to), turn: new THREE.Euler(...turn), wait };
  }
  const merged = yield* slimSteps(car, { rig: Object.values(pieces).map((p) => p.node.name), keepUnderHood: true });
  return {
    pieces,
    paint: merged.material,
    dispose() {
      made.forEach((g) => g.dispose());
      merged.geometries.forEach((g) => g.dispose());
      merged.material?.dispose();
    },
  };
}
