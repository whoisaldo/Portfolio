import { loadModelWithDeadline, withLoadDeadline } from "../../world/load-deadline.js";
import { unpackGzip } from "../../world/fetched.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";
import { s4ModelUrl } from "../../data/s4";
import { s6ModelUrl } from "../../data/s6";
import { markBytes } from "../../world/progress";
import { Vector3 } from "three";
import { garageS6Policy } from "../../world/garage-policy.js";
import { readBody, takeAhead, targetOf } from "./ahead.js";

const PARTS = ["wheel_fl", "wheel_fr", "wheel_rl", "wheel_rr", "steer_fl", "steer_fr", "body", "headlights", "taillights", "hood_hinge"];

// Ali's two cars. Both GLBs share one rig (design/audi-s4, design/audi-s6):
// metres, +Y up, +Z forward, steering pivots about Y, wheels spinning about
// X, the hood on its hinge and the body as one node over the wheels.
// The provisional S6 stays on the development test path until review.
// The S6's size is
// its exported bounds: 2,088 mm across the mirrors, 1,463 high, 4,939 long.
export const cars = {
  s4: { url: s4ModelUrl, name: "ali_s4", title: "Ali's 2013 Audi S4", size: [2.02, 1.38, 4.74], wheelRadius: 0.34325, wheelbase: 2.811, unavailable: null },
  s6: {
    ...garageS6Policy(s6ModelUrl), name: "ali_s6", title: "Ali's 2013 Audi S6", size: [2.102, 1.477, 4.933], wheelRadius: 0.3433, wheelbase: 2.912,
  },
};

export const meta = { name: cars.s4.title, size: cars.s4.size, parts: PARTS };

const pending = {};
const sources = {};

const unavailable = (kind) => Object.assign(new Error(cars[kind].unavailable), { code: "car-unavailable", kind });

// Every scene that shows a car shares its one download. A failed request
// can be retried; each mounted scene gets its own disposable GPU resources.
// Only the S4 reports to the city's loading bar: the S6 is the garage's. A
// car that is not available rejects at once and fetches nothing.
//
// `within` (ms) is the homepage's: a car of which nothing has come for that
// long is a failed load for that caller, however long the whole of it takes
// on a slow connection, and so is one still on its way when the caller's
// `signal` aborts (the page is left).
// A download the garage started and nobody else waits for is then dropped
// and forgotten, so the next ask makes a fresh request; one the playground
// waits on as well runs on for it as it always has. Without `within`
// nothing here changes.
export function preloadCar(kind = "s4", { within, signal } = {}) {
  if (cars[kind].unavailable) return Promise.reject(unavailable(kind));
  if (within !== undefined) {
    if (!pending[kind]) startOwned(kind);
    return arriveWithin(kind, pending[kind], within, signal);
  }
  if (owned[kind] && owned[kind].promise === pending[kind]) owned[kind].held = true;
  if (!pending[kind]) {
    const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
    const url = cars[kind].url;
    const load =
      kind === "s6"
        ? loadModelWithDeadline(url, loader, "low")
        : loadModelWithDeadline(url, loader, "auto", { onBytes: (got, total) => markBytes("car", got, total), retries: 2 });
    pending[kind] = load
      .then((gltf) => { sources[kind] = gltf.scene; })
      .catch((error) => { pending[kind] = null; throw error; });
  }
  return pending[kind];
}

// The downloads the garage started: each one's abort, how many garage
// callers are still waiting on it, and whether a caller without a deadline
// waits on it too.
const owned = {};

// The same request and parse as the playground's own (the S4 through a
// fetch of its own, reporting to the city's loading bar as before; the S6
// under the same inactivity deadline), but one the garage can drop: three's
// FileLoader keeps a request it started in a map of its own, where a stalled
// one would catch the next ask too.
function startOwned(kind) {
  const controller = new AbortController();
  const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const url = cars[kind].url;
  // `heard` is each waiting caller's, called as the file comes.
  const entry = { controller, waiting: 0, held: false, promise: null, heard: new Set() };
  const came = () => entry.heard.forEach((hear) => hear());
  const load =
    kind === "s6"
      ? withLoadDeadline((signal, touch) => fetchModel(url, loader, { signal: either(signal, controller.signal), priority: "low", onChunk: () => { touch(); came(); } }))
      : fetchModel(url, loader, { signal: controller.signal, onChunk: (got, total) => { markBytes("car", got, total); came(); } });
  const promise = load
    .then((gltf) => { sources[kind] = gltf.scene; })
    .catch((error) => {
      if (pending[kind] === promise) pending[kind] = null;
      throw error;
    })
    .finally(() => {
      if (owned[kind] === entry) owned[kind] = null;
    });
  // Dropped with no one waiting, it rejects into nothing.
  promise.catch(() => {});
  entry.promise = promise;
  owned[kind] = entry;
  pending[kind] = promise;
}

// A signal that aborts when either does (AbortSignal.any is too new for
// some of the phones that come here).
function either(a, b) {
  const both = new AbortController();
  for (const s of [a, b]) {
    if (s.aborted) both.abort(s.reason);
    else s.addEventListener("abort", () => both.abort(s.reason), { once: true });
  }
  return both.signal;
}

// The page may have asked for the file already (ahead.js). If that request
// came to nothing this makes one of its own.
async function takeOver(target, { signal, onChunk }) {
  const ahead = takeAhead(target);
  if (!ahead) return null;
  ahead.onChunk = onChunk;
  const drop = () => ahead.controller.abort(signal.reason);
  if (signal.aborted) drop();
  else signal.addEventListener("abort", drop, { once: true });
  const data = await ahead.data.catch(() => null);
  signal.throwIfAborted();
  return data;
}

async function fetchModel(url, loader, { signal, priority = "auto", onChunk }) {
  const { packed, target } = targetOf(url);
  let data = await takeOver(target, { signal, onChunk });
  if (!data) {
    const response = await fetch(target, { signal, priority });
    if (!response.ok) throw new Error(`${target}: ${response.status}`);
    data = await readBody(response, onChunk);
  }
  const unpacked = await unpackGzip(data, packed);
  return loader.parseAsync(unpacked, target.slice(0, target.lastIndexOf("/") + 1));
}

// `promise` for one caller with a deadline: rejected once nothing has come of
// it for `ms`, or when `signal` aborts before it has settled. Of a download
// this did not start nothing is heard, so there it is `ms` from the ask.
// Either way the download is dropped if it is this one's and no one else is
// waiting.
function arriveWithin(kind, promise, ms, signal) {
  const entry = owned[kind]?.promise === promise ? owned[kind] : null;
  if (entry) entry.waiting++;
  return new Promise((resolve, reject) => {
    let settled = false;
    const settle = () => {
      if (settled) return false;
      settled = true;
      clearTimeout(timer);
      signal?.removeEventListener("abort", left);
      if (entry) {
        entry.waiting--;
        entry.heard.delete(listen);
      }
      return true;
    };
    // Forgotten as well as aborted: one whose bytes all came but whose
    // parse never ends has nothing left to abort.
    const giveUp = (error) => {
      if (!settle()) return;
      if (entry && !entry.held && entry.waiting === 0) {
        entry.controller.abort(error);
        if (pending[kind] === promise) pending[kind] = null;
        if (owned[kind] === entry) owned[kind] = null;
      }
      reject(error);
    };
    let timer;
    const listen = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => giveUp(Object.assign(new Error(`Nothing of the Audi ${kind.toUpperCase()} came for ${ms / 1000} s.`), { code: "load-late" })),
        ms,
      );
    };
    listen();
    entry?.heard.add(listen);
    const left = () => giveUp(Object.assign(new Error(`The Audi ${kind.toUpperCase()} was no longer waited for.`), { code: "load-left" }));
    if (signal?.aborted) left();
    else signal?.addEventListener("abort", left, { once: true });
    promise.then(
      (value) => settle() && resolve(value),
      (error) => settle() && reject(error),
    );
  });
}

// No-argument callers keep the synchronous loader contract. Inspection
// callers may supply frame slots and cancellation for owned resource copies.
export function createObject(kind = "s4", options) {
  const steps = createObjectSteps(kind);
  if (options?.between) return createSliced(steps, options);
  let step;
  do { step = steps.next(); } while (!step.done);
  return step.value;
}

async function createSliced(steps, { between, signal }) {
  try {
    for (;;) {
      await between();
      if (signal?.aborted) throw Object.assign(new Error("Garage preparation was disposed."), { code: "garage-disposed" });
      const step = steps.next();
      if (step.done) return step.value;
    }
  } catch (error) {
    steps.return();
    throw error;
  }
}

function* createObjectSteps(kind) {
  const spec = cars[kind];
  if (spec.unavailable) throw unavailable(kind);
  if (!sources[kind]) throw new Error(`Load the Audi ${kind.toUpperCase()} before creating its scene.`);
  const car = sources[kind].clone(true);
  const geometries = new Map();
  const materials = new Map();
  const textures = new Map();
  let complete = false;
  try {
    yield;
    const meshes = [];
    car.traverse((obj) => { if (obj.isMesh) meshes.push(obj); });
    for (const obj of meshes) {
      const geometry = obj.geometry;
      if (!geometries.has(geometry)) geometries.set(geometry, geometry.clone());
      obj.geometry = geometries.get(geometry);
      const copyMaterial = (original) => {
        if (!materials.has(original)) {
          const material = original.clone();
          for (const [key, value] of Object.entries(material)) {
            if (!value?.isTexture) continue;
            if (!textures.has(value)) textures.set(value, value.clone());
            material[key] = textures.get(value);
          }
          materials.set(original, material);
        }
        return materials.get(original);
      };
      obj.material = Array.isArray(obj.material) ? obj.material.map(copyMaterial) : copyMaterial(obj.material);
      obj.castShadow = true;
      obj.receiveShadow = true;
      yield;
    }
    yield;
    car.name = spec.name;
    car.userData.parts = Object.fromEntries(PARTS.map((name) => [name, car.getObjectByName(name)]));
    car.userData.wheelRadius = spec.wheelRadius;
    car.userData.wheelbase = spec.wheelbase;
    car.userData.forwardAxis = "+Z";
    const { body, hood_hinge: hood } = car.userData.parts;
    // A strut is four nodes: its base on the body, its mount on the hood, and
    // the tube and rod set between them. The S6 has a second, suffixed `_r`.
    const struts = ["", "_r"].map((suffix) => ["base", "mount", "tube", "rod"].map((part) => car.getObjectByName(`hood_strut_${part}${suffix}`)))
      .filter((nodes) => nodes.some(Boolean));
    const start = new Vector3(), end = new Vector3(), direction = new Vector3(), up = new Vector3(0, 1, 0);
    car.userData.setHoodProgress = (progress) => {
      if (!hood) return;
      hood.rotation.x = -1.1 * Math.max(0, Math.min(1, progress));
      car.updateMatrixWorld(true);
      for (const [base, mount, tube, rod] of struts) {
        body.worldToLocal(base.getWorldPosition(start));
        body.worldToLocal(mount.getWorldPosition(end));
        direction.subVectors(end, start);
        const length = direction.length();
        direction.normalize();
        tube.position.copy(start);
        tube.quaternion.setFromUnitVectors(up, direction);
        tube.scale.set(1, length * 0.58, 1);
        rod.position.copy(start).addScaledVector(direction, length * 0.45);
        rod.quaternion.copy(tube.quaternion);
        rod.scale.set(1, length * 0.55, 1);
      }
    };
    car.userData.setHoodProgress(0);
    // The body rides over the wheels, so lowering it is one translation: the
    // S6's Virtual Link drop on its air suspension. Metres below the export;
    // the caller clamps it to the car's real clearance.
    const rideHeight = body.position.y;
    car.userData.setLowering = (metres) => {
      body.position.y = rideHeight - metres;
    };
    car.userData.dispose = () => {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
    };
    complete = true;
    return car;
  } finally {
    if (!complete) {
      geometries.forEach((geometry) => geometry.dispose());
      materials.forEach((material) => material.dispose());
      textures.forEach((texture) => texture.dispose());
    }
  }
}
