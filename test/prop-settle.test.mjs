// What the site moves or puts out of the builder's props (prop-deal.js
// settle): the lamp before the Academy's name, and one shed lamp in three.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { settle } from "../src/world/prop-deal.js";

const read = (tier) => {
  const file = readFileSync(new URL(`../public/scenes/world/props-${tier}.bin`, import.meta.url));
  const hl = file.readUInt32LE(0);
  const header = JSON.parse(file.subarray(4, 4 + hl));
  const from = file.byteOffset + 4 + hl;
  return { header, data: new Int16Array(file.buffer.slice(from, from + header.count * 16)) };
};
const named = ({ header, data }, name) => Array.from({ length: header.count }, (_, i) => i * 8)
  .filter((o) => header.protos[data[o]].name === name)
  .map((o) => ({ x: data[o + 1] / 20, y: data[o + 2] / 50, z: data[o + 3] / 20, size: data[o + 6] }));

for (const tier of ["high", "phone"]) {
  test(`${tier}: no lamp stands before the Academy's name`, () => {
    const props = read(tier);
    const before = named(props, "lamp_sodium").length;
    settle(props.header, props.data);
    const lamps = named(props, "lamp_sodium");
    assert.equal(lamps.length, before);
    assert.deepEqual(lamps.filter(({ x, z }) => Math.abs(x - 229) < 10.8 && z > -330 && z < -312), []);
  });

  test(`${tier}: some of the sheds' lamps are out, never two side by side, and settling twice changes nothing`, () => {
    const props = read(tier);
    const dark = settle(props.header, props.data);
    const packs = named(props, "wall_pack").filter(({ x, y, z }) => x > 108 && z > -186 && Math.abs(y - 2.46) < 0.05);
    assert.equal(packs.filter((p) => !p.size).length, dark.length);
    assert.ok(dark.length >= packs.length * 0.15 && dark.length <= packs.length * 0.4, `${dark.length} of ${packs.length}`);
    for (const [i, a] of dark.entries()) for (const b of dark.slice(i + 1)) assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) > 10, `${a} and ${b}`);
    const kept = props.data.slice();
    assert.deepEqual(settle(props.header, props.data), dark);
    assert.deepEqual(props.data, kept);
  });
}
