import test from "node:test";
import assert from "node:assert/strict";
import { fetchUnpacked } from "../src/world/fetched.js";
import { deferWorldBoot, releaseWorldBoot, waitWorldBoot } from "../src/world/load.js";
import { exteriorPropRecords } from "../src/data/world-exterior-records.js";
import { unlockAudio } from "../src/lib/audio.js";
import {
  forgetTrack,
  isTrackPlaying,
  startAmbient,
  stopAmbient,
} from "../src/lib/ambient.js";

test("fetchUnpacked retries transient network failures and succeeds on retry", async () => {
  const prevFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    if (calls === 1) throw new Error("transient socket reset");
    return new Response(new Uint8Array([1, 2, 3, 4]), { status: 200 });
  };
  try {
    const buf = await fetchUnpacked("/scenes/world/test.bin", null, { timeoutMs: 2000, retries: 1 });
    assert.equal(calls, 2);
    assert.deepEqual(new Uint8Array(buf), new Uint8Array([1, 2, 3, 4]));
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("fetchUnpacked does not retry permanent 404 errors", async () => {
  const prevFetch = globalThis.fetch;
  let calls = 0;
  globalThis.fetch = async () => {
    calls++;
    return new Response("missing", { status: 404 });
  };
  try {
    await assert.rejects(
      () => fetchUnpacked("/scenes/world/missing.bin", null, { timeoutMs: 2000, retries: 2 }),
      /404/,
    );
    assert.equal(calls, 1);
  } finally {
    globalThis.fetch = prevFetch;
  }
});

test("world boot gate waits for opening assets, caps at maxWaitMs, and releases immediately on skip", async () => {
  let resolveOpening;
  const opening = new Promise((r) => { resolveOpening = r; });
  deferWorldBoot(opening, 5000);
  let released = false;
  const waiting = waitWorldBoot().then(() => { released = true; });
  await new Promise((r) => setTimeout(r, 15));
  assert.equal(released, false);
  releaseWorldBoot();
  await waiting;
  assert.equal(released, true);
  resolveOpening();

  const t0 = performance.now();
  deferWorldBoot(new Promise(() => {}), 40);
  await waitWorldBoot();
  assert.ok(performance.now() - t0 >= 30 && performance.now() - t0 < 500);
});

test("startAmbient({ intro: true }) uses the fast intro stem and falls back cleanly if absent", async () => {
  const prevFetch = globalThis.fetch;
  const prevWindow = globalThis.window;
  const prevStorage = globalThis.localStorage;
  const urls = [];

  class FakeContext {
    constructor() {
      this.state = "suspended";
      this.currentTime = 0;
      this.destination = {};
    }
    createGain() {
      return {
        gain: {
          value: 1,
          cancelScheduledValues() {},
          setValueAtTime() {},
          setTargetAtTime() {},
          exponentialRampToValueAtTime() {},
        },
        connect(n) { return n; },
      };
    }
    createAnalyser() {
      return {
        fftSize: 512,
        smoothingTimeConstant: 0.5,
        minDecibels: -72,
        maxDecibels: -12,
        connect(n) { return n; },
        getByteFrequencyData() {},
      };
    }
    createBufferSource() {
      return {
        buffer: null,
        loop: false,
        onended: null,
        connect(n) { return n; },
        start() {},
        stop() {},
      };
    }
    async decodeAudioData() { return { duration: 42.0 }; }
    async resume() { this.state = "running"; }
  }

  globalThis.window = { AudioContext: FakeContext };
  globalThis.localStorage = {
    _v: new Map(),
    getItem(k) { return this._v.has(k) ? this._v.get(k) : null; },
    setItem(k, v) { this._v.set(k, String(v)); },
    removeItem(k) { this._v.delete(k); },
  };
  await unlockAudio();
  forgetTrack();
  stopAmbient();

  try {
    // 1. Prefers ambient-intro.m4a when available without immediately fetching ambient.m4a.
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(16) };
    };
    const ok = await startAmbient({ intro: true });
    assert.equal(ok, true);
    assert.equal(isTrackPlaying(), true);
    assert.deepEqual(urls, ["/audio/ambient-intro.m4a"]);

    // 2. Falls back cleanly to ambient.m4a if ambient-intro.m4a returns 404.
    stopAmbient();
    forgetTrack();
    urls.length = 0;
    globalThis.fetch = async (url) => {
      urls.push(String(url));
      if (String(url).includes("ambient-intro")) return { ok: false, status: 404 };
      return { ok: true, arrayBuffer: async () => new ArrayBuffer(16) };
    };
    const okFallback = await startAmbient({ intro: true });
    assert.equal(okFallback, true);
    assert.deepEqual(urls, ["/audio/ambient-intro.m4a", "/audio/ambient.m4a"]);
  } finally {
    stopAmbient();
    forgetTrack();
    globalThis.fetch = prevFetch;
    globalThis.window = prevWindow;
    globalThis.localStorage = prevStorage;
  }
});

test("exteriorPropRecords provides lookup tables for both high and phone tiers", () => {
  for (const tier of ["high", "phone"]) {
    const table = exteriorPropRecords[tier];
    assert.ok(table && table.protos && Object.keys(table.protos).length > 0, `missing protos for ${tier}`);
    assert.ok(table.records && Object.keys(table.records).length > 0, `missing records for ${tier}`);
  }
});
