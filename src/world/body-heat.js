// src/world/body-heat.js: how warm the people with names are, for the thermal
// layer (src/braindance/layers.js), which reads it in the alpha of the city's
// frame as it does the crowd's (WARM, crowd-cel.js). By what each part of
// them is made of: skin is hot, what they wear less so, hair hardly; chrome,
// masks and visors are as cold as the street, so it shows who has had what
// replaced. What is not a person (Faraday's car, a crate, a gun) keeps out of
// it, and is as warm as it is bright, like all else. So does Adam Smasher,
// but for what burns in him: his plates read best so, and only the skull of
// him looks warm.
const SKIN = /^(SKIN|FACE|EAR)(_|$)/;
const HAIR = /HAIR|^(BLOND|MINT|CREAM|RUST|PALE_T)$/;
const COLD = /^(CHROME|MASK|VISOR|PLATE|JAW|HELMET|BUCKLE|SUIT|SEAM|CABLE|BLADE)/;
const BURNS = /^(OPTIC|GLOW|EYE)$/;
const THINGS = /^(CAR|GLASS|DOOR|TAIL|TYRE|RING|DRUM|POOL|CRATE|GUN|RIFLE|WAND|CYAN|WALL|STEEL|CAN|FLASK|BULB|WIRE)$/;

/** 0 for what is no part of a person, to 1 for skin. */
export const heatOf = (kind) => (THINGS.test(kind) ? 0 : BURNS.test(kind) ? 1.12 : SKIN.test(kind) ? 1 : HAIR.test(kind) ? 0.36 : COLD.test(kind) ? 0.26 : 0.66);

/** The same for a machine: only what burns. */
export const coreOf = (kind) => (BURNS.test(kind) ? 1.12 : 0);

/** The table for a shader whose parts are numbered as `kinds` are. */
export const heatTable = (kinds, of = heatOf) => `const float HEAT[${kinds.length}] = float[](${kinds.map((k) => of(k).toFixed(2)).join(", ")});`;
/** The alpha of part `k` of colour `col`, `lit` or not (0..1): cold metal in
 *  two tones further apart, or its plates would run together. What is drawn
 *  on it in ink, darker than its own shade (eyes, brows, a mouth, seams), is
 *  cooler, or a face would be a blank. */
const INKED = "mix(0.42, 1.0, smoothstep(0.2, 0.6, dot(col, vec3(0.3, 0.6, 0.1)) / max(dot(SHADE[k], vec3(0.3, 0.6, 0.1)), 1e-4)))";
export const HEATED = `1.0 - 0.5 * min(HEAT[k] * mix(HEAT[k] < 0.3 ? 0.6 : 0.8, 1.0, lit), 1.0) * ${INKED}`;
