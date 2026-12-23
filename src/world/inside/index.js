// src/world/inside/index.js: the rooms (plans.js) and what makes each of them:
// make(scene, shared, { at, reduced }) gives { meshes, make() (a step of making
// it, true when it is made), update(here, { wants, story }), touch(id), dispose() }.
import { PLANS } from "./plans.js";
import { createFlat } from "./flat.js";
import { createLowTide } from "./low-tide.js";

const MAKERS = { flat: createFlat, lowtide: createLowTide };
export const ROOMS = Object.fromEntries(Object.entries(PLANS).map(([id, plan]) => [id, { ...plan, make: MAKERS[id] }]));
