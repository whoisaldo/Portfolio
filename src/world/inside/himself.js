// src/world/inside/himself.js: David, where somebody talks with him
// (himself-places.js): one of him for each thing he wears, stood wherever the
// story has him and lit as it is there.
import * as THREE from "three";
import { davidAtSchool, davidOf } from "./david.js";
import { createFigure } from "./figure.js";
import { HIM, facing } from "./himself-places.js";
import { PLANS } from "./plans.js";

const NEAR = 0.6; // a camera nearer his head than this looks out of it

export function createHimself(scene, shared, { reduced = false } = {}) {
  const uTint = { value: new THREE.Vector4(1, 1, 1, 0) };
  const wears = {};
  const at = (id, p) => (PLANS[id] ? p.map((v, i) => v + PLANS[id].at[i]) : p);
  const lightOf = (id) => ({ key: HIM[id].key, rim: { ...HIM[id].rim, at: at(id, HIM[id].rim.at) } });
  const suit = (id) => {
    const what = HIM[id].wears ?? "jacket";
    if (!wears[what]) {
      const { key, rim } = lightOf(id);
      const who = what === "school" ? davidAtSchool(rim, { key }) : davidOf(rim, { key, name: `himself_${what}`, edge: 0.16, uTint, home: what === "home" });
      wears[what] = createFigure(scene, shared, { ...who, id: "david" }, { at: at(id, HIM[id].at), faces: facing(HIM[id]), reduced });
    }
    return wears[what];
  };
  let now = null;
  return {
    /** All of him there is, for a room to leave in the picture. */
    get meshes() {
      return Object.values(wears).flatMap((w) => w.meshes);
    },
    /** What he wears at `id`, a step of making it: true when it is made. */
    make: (id) => !HIM[id] || suit(id).make(),
    /** One frame: he is at `id`, or nowhere. */
    update(id) {
      if (id !== now) {
        now = id;
        if (id) {
          const { key, rim } = lightOf(id);
          suit(id).stand(at(id, HIM[id].at), facing(HIM[id]));
          suit(id).light({ key, rim });
          uTint.value.set(...(HIM[id].tint ?? [1, 1, 1, 0]));
        }
      }
      for (const w of Object.values(wears)) {
        const is = Boolean(id) && w === suit(id);
        const [x, , z] = is ? at(id, HIM[id].at) : [0, 0, 0];
        w.update(is && w.make() && Math.hypot(shared.uCam.value.x - x, shared.uCam.value.z - z) > NEAR);
      }
    },
    dispose() {
      for (const w of Object.values(wears)) w.dispose();
    },
  };
}
