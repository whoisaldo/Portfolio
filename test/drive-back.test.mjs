// Back from the car to the page: the playground remembers its place for the
// hero's DRIVE THE S4 (/braindance?drive), and not for the recording.
import assert from "node:assert/strict";
import test from "node:test";
import { createServer } from "vite";

globalThis.window = { location: { pathname: "/playground", search: "" }, addEventListener() {}, matchMedia: () => ({ matches: false, addEventListener() {} }) };
globalThis.document = { documentElement: { hasAttribute: () => false, dataset: {} }, addEventListener() {} };

const vite = await createServer({ configFile: false, appType: "custom", logLevel: "error", server: { middlewareMode: true, ws: false } });
const { setIntroDone, leavePlayground, backFromWork } = await vite.ssrLoadModule("/src/lib/intro.js").finally(() => vite.close());

const leave = (pathname, search) => {
  Object.assign(window.location, { pathname, search });
  leavePlayground("entry", 1234);
  return backFromWork("entry", "POP");
};

test("Back from the car goes to where the page was; the recording starts it afresh", () => {
  setIntroDone(true);
  assert.deepEqual(leave("/braindance", "?drive"), { key: "entry", y: 1234 });
  assert.equal(leave("/braindance", ""), null);
  assert.deepEqual(leave("/work/clawtrate", ""), { key: "entry", y: 1234 });
});
