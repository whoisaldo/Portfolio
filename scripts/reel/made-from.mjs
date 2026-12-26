// scripts/reel/made-from.mjs: what the opening's film was made from, as a
// fingerprint: the cars, and what they do at each moment that is filmed. It is
// in the film (scripts/film-reel.mjs), and test/reel.test.mjs works it out
// again, so a change to either that was not filmed is noticed.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { NAMED } from "../../src/front/named.js";
import { NAMES, PLACES, STEPS } from "../../src/front/reel-frames.js";
import { stateAt } from "../../src/front/story.js";

export function madeFrom(tall) {
  const poses = PLACES.map((place) => Object.entries(stateAt(NAMES, STEPS, place, tall)).map(([key, value]) => `${key}:${typeof value === "number" ? value.toFixed(5) : value}`));
  return createHash("sha256")
    .update(readFileSync(new URL("../../src/assets/front/cars.bin.gz", import.meta.url)))
    .update(JSON.stringify([poses, NAMED]))
    .digest("hex")
    .slice(0, 16);
}
