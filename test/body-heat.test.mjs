// test/body-heat.test.mjs: the people with names are warm in the thermal
// layer, by what they are made of (src/world/body-heat.js).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { coreOf, heatOf, heatTable } from "../src/world/body-heat.js";
import { KINDS as CREW } from "../src/world/crew-model.js";
import { KINDS as PAIR } from "../src/world/heroes-model.js";
import { KINDS as SMASHER } from "../src/world/smasher-model.js";

test("every face and all skin is hot, chrome and masks are cold, clothes between", () => {
  for (const kind of [...CREW, ...PAIR].filter((k) => /^(FACE|SKIN)_/.test(k))) assert.equal(heatOf(kind), 1, kind);
  for (const kind of ["CHROME", "MASK", "VISOR_M", "VISOR_P", "JAW", "MASK_T", "PLATE_T"]) assert.ok(CREW.includes(kind) && heatOf(kind) < 0.3, kind);
  for (const kind of ["VEST", "RED_COAT", "DENIM"]) assert.ok(heatOf(kind) > 0.5 && heatOf(kind) < 0.8, kind);
  for (const kind of ["CAR", "CRATE", "RIFLE", "POOL"]) assert.equal(heatOf(kind), 0, kind);
});

test("of Adam Smasher only what burns in him and his eyes are warm", () => {
  assert.deepEqual(SMASHER.filter((k) => coreOf(k) > 0), ["GLOW", "EYE"]);
});

test("each of the three shaders carries the table and writes it", () => {
  for (const file of ["crew", "heroes", "smasher"]) {
    const source = readFileSync(new URL(`../src/world/${file}.js`, import.meta.url), "utf8");
    assert.match(source, /\$\{heatTable\(KINDS/, file);
    assert.match(source, /gl_FragColor = vec4\(col, \$\{HEATED\}\)/, file);
  }
  assert.match(heatTable(["RED", "FACE_D"]), /float\[\]\(0\.66, 1\.00\)/);
});
