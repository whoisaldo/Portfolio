// src/world/inside/index.js: the rooms (plans.js) and what makes each of them:
// make(scene, shared, { at, reduced }) gives { meshes, make() (a step of making
// it, true when it is made), update(here, { wants, story }), touch(id), dispose() }.
import { PLANS } from "./plans.js";
import { createAfterlife } from "./afterlife.js";
import { createBadlands } from "./badlands.js";
import { createClass } from "./class.js";
import { createEnd } from "./end.js";
import { createFall } from "./fall.js";
import { createFlat } from "./flat.js";
import { createLucyFlat } from "./lucy-flat.js";
import { createMoon } from "./moon.js";
import { createNcart } from "./ncart.js";
import { createReel } from "./reel.js";
import { createStudio } from "./studio.js";
import { createTower } from "./tower.js";
import { createTotentanz } from "./totentanz.js";
import { createTruck } from "./truck.js";
import { createWreck } from "./wreck.js";
import { createYard } from "./yard.js";

const MAKERS = { flat: createFlat, totentanz: createTotentanz, ncart: createNcart, afterlife: createAfterlife, lucy: createLucyFlat, moon: createMoon, class: createClass, wreck: createWreck, yard: createYard, end: createEnd, studio: createStudio, reel: createReel, truck: createTruck, badlands: createBadlands, tower: createTower, fall: createFall };
export const ROOMS = Object.fromEntries(Object.entries(PLANS).map(([id, plan]) => [id, { ...plan, make: MAKERS[id] }]));
