// src/three/car/rig.js: what moves on Ali's cars once they are loaded: the
// hood on its hinge, with its struts, and the body over its wheels. Both
// models have the same nodes (object.js), and the homepage's own copy of them
// keeps those (src/three/teardown/cars.js).
import { Vector3 } from "three";

/** Gives `car` its `parts`, `setHoodProgress` and `setLowering`. */
export function articulate(car, names) {
  car.userData.parts = Object.fromEntries(names.map((name) => [name, car.getObjectByName(name)]));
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
}
