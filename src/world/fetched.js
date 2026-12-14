// src/world/fetched.js: one of the city's files, whole, as an ArrayBuffer.
//
// The core's model, cars and props files can be stored gzipped beside the plain
// ones: a host that sends a .gz file with Content-Encoding has the browser
// unpack it; one that sends raw gzip bytes is unpacked here with
// DecompressionStream. Every request runs under an inactivity deadline and
// retries once on transient failure or stall so a single socket hiccup cannot
// hang or brick the load.
import { withLoadDeadline } from "./load-deadline.js";

const PACKED = /\.gz(?=\?|$)/;

const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function unpackGzip(data, packed) {
  const head = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (!packed || head[0] !== 0x1f || head[1] !== 0x8b) return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

export async function fetchUnpacked(url, onBytes = null, { priority = "auto", timeoutMs = 15000, retries = 1 } = {}) {
  const packed = PACKED.test(url) && typeof DecompressionStream !== "undefined";
  const target = PACKED.test(url) && !packed ? url.replace(PACKED, "") : url;

  const attempt = () =>
    withLoadDeadline(async (signal, touch) => {
      const res = await fetch(target, { signal, priority });
      if (!res.ok) throw Object.assign(new Error(`${target}: ${res.status}`), { status: res.status });
      const total = Number(res.headers.get("x-file-size") || res.headers.get("content-length")) || 0;
      let data;
      if (res.body?.getReader) {
        const reader = res.body.getReader();
        const chunks = [];
        let got = 0;
        try {
          for (;;) {
            const { done, value } = await reader.read();
            if (done) break;
            if (!value.byteLength) continue;
            touch();
            chunks.push(value);
            got += value.byteLength;
            onBytes?.(Math.min(got, total || got), total);
          }
        } finally {
          reader.releaseLock();
        }
        const merged = new Uint8Array(got);
        let offset = 0;
        for (const chunk of chunks) {
          merged.set(chunk, offset);
          offset += chunk.byteLength;
        }
        data = merged.buffer;
      } else {
        data = await res.arrayBuffer();
        touch();
        onBytes?.(data.byteLength, total || data.byteLength);
      }
      return unpackGzip(data, packed);
    }, timeoutMs);

  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await attempt();
    } catch (err) {
      lastError = err;
      // Do not retry permanent 4xx responses.
      if (err?.status >= 400 && err.status < 500) throw err;
      if (i < retries) await wait(250 * (i + 1));
    }
  }
  throw lastError;
}
