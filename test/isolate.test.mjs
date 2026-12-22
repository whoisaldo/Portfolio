// test/isolate.test.mjs: what is beside a full-screen dialog stays out of
// reach while it is up (src/lib/isolate.js), through the hook that asks for
// it (useFocusTrap, src/hooks/index.js), mounted in happy-dom.
import "./dom.mjs";
import { test, after } from "node:test";
import assert from "node:assert/strict";
import React, { act, useRef } from "react";
import { createRoot } from "react-dom/client";
import { loadModule, unload } from "./page.mjs";

globalThis.IS_REACT_ACT_ENVIRONMENT = true;
after(unload);

// A MutationObserver reports in a microtask or, in happy-dom, a timer.
const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

const state = (el) => ({ inert: Boolean(el.inert), hidden: el.getAttribute("aria-hidden") });
const OFF = { inert: true, hidden: "true" };
const PLAIN = { inert: false, hidden: null };

function sibling({ inert, hidden } = {}) {
  const el = document.createElement("div");
  if (inert) el.inert = true;
  if (hidden) el.setAttribute("aria-hidden", hidden);
  return el;
}

/** A dialog on the trap, in a shell with `siblings` already beside it. */
async function open(siblings, options) {
  const { useFocusTrap } = await loadModule("/src/hooks/index.js");
  const shell = document.createElement("div");
  document.body.append(shell);
  // The root's own container is not the dialog's parent: the shell is what
  // React renders, and the siblings are put beside the dialog by hand.
  function Dialog({ active }) {
    const ref = useRef(null);
    useFocusTrap(ref, active, () => {}, options);
    return React.createElement("div", { ref, role: "dialog" });
  }
  const root = createRoot(shell);
  const render = (active) => act(async () => root.render(React.createElement("main", null, React.createElement(Dialog, { active }))));
  await render(false);
  const parent = shell.querySelector("main");
  parent.append(...siblings);
  await render(true);
  return {
    parent,
    dialog: parent.querySelector("[role=dialog]"),
    close: () => render(false),
    done: async () => {
      await act(async () => root.unmount());
      shell.remove();
    },
  };
}

test("siblings there at the start and added later are inert until the trap ends", async () => {
  const first = sibling();
  const trap = await open([first], { isolate: true });
  assert.deepEqual(state(first), OFF);

  const later = sibling();
  const last = sibling();
  trap.parent.append(later);
  trap.parent.prepend(last);
  await settle();
  assert.deepEqual(state(later), OFF);
  assert.deepEqual(state(last), OFF);
  assert.deepEqual(state(trap.dialog), PLAIN);

  await trap.close();
  for (const el of [first, later, last]) assert.deepEqual(state(el), PLAIN);

  const after = sibling();
  trap.parent.append(after);
  await settle();
  assert.deepEqual(state(after), PLAIN, "still watching after the trap ended");
  await trap.done();
});

test("what a sibling had before is what it gets back", async () => {
  const had = [{ hidden: "true" }, { inert: true }, { hidden: "false" }, { inert: true, hidden: "true" }];
  const start = had.map(sibling);
  const later = had.map(sibling);
  const trap = await open(start, { isolate: true });
  trap.parent.append(...later);
  await settle();
  for (const el of [...start, ...later]) assert.deepEqual(state(el), OFF);

  // Moved while isolated: what it had is still what it had at first.
  trap.parent.append(start[0]);
  await settle();

  await trap.close();
  for (const els of [start, later]) {
    els.forEach((el, i) => assert.deepEqual(state(el), { inert: had[i].inert ?? false, hidden: had[i].hidden ?? null }));
  }
  await trap.done();
});

test("a sibling removed before the trap ends is left alone", async () => {
  const gone = sibling();
  const trap = await open([gone], { isolate: true });
  gone.remove();
  await trap.close();
  assert.deepEqual(state(gone), OFF);
  await trap.done();
});

test("a trap that does not ask to isolate touches nothing", async () => {
  const first = sibling();
  const trap = await open([first]);
  const later = sibling();
  trap.parent.append(later);
  await settle();
  assert.deepEqual(state(first), PLAIN);
  assert.deepEqual(state(later), PLAIN);
  await trap.done();
});
