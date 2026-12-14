// A stalled response must release its cache entry so an explicit retry can
// make a fresh request. Received bytes restart the inactivity timer; parsing
// gets the same allowance from the last chunk, even if it ignores abort.
export function withLoadDeadline(load, ms = 20000) {
  const controller = new AbortController();
  let timer, rejectDeadline, settled = false;
  const deadline = new Promise((_, reject) => { rejectDeadline = reject; });
  const touch = () => {
    if (settled) return;
    clearTimeout(timer);
    timer = setTimeout(() => {
      const error = Object.assign(new Error("The workshop download stopped responding. Please try again."), { code: "load-stalled" });
      controller.abort(error);
      rejectDeadline(error);
    }, ms);
  };
  touch();
  return Promise.race([Promise.resolve().then(() => load(controller.signal, touch)), deadline]).finally(() => {
    settled = true;
    clearTimeout(timer);
  });
}

const PACKED_MODEL = /\.gz(?=\?|$)/;

async function unpackModel(data, packed) {
  const head = new Uint8Array(data, 0, Math.min(2, data.byteLength));
  if (!packed || head[0] !== 0x1f || head[1] !== 0x8b || typeof DecompressionStream === "undefined") return data;
  return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
}

// Own the network request instead of leaving a timed-out FileLoader request
// in Three's shared pending map, where it would trap the next retry too.
export async function loadModelWithDeadline(url, loader, priority = "auto", { onBytes = null, retries = 0 } = {}) {
  const packed = PACKED_MODEL.test(url) && typeof DecompressionStream !== "undefined";
  const target = PACKED_MODEL.test(url) && !packed ? url.replace(PACKED_MODEL, "") : url;

  const attempt = () =>
    withLoadDeadline(async (signal, touch) => {
      const response = await fetch(target, { signal, priority });
      if (!response.ok) throw Object.assign(new Error(`${target}: ${response.status}`), { status: response.status });
      const total = Number(response.headers?.get?.("x-file-size") || response.headers?.get?.("content-length")) || 0;
      const reader = response.body.getReader();
      const chunks = [];
      let length = 0;
      try {
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value.byteLength) continue;
          touch();
          chunks.push(value);
          length += value.byteLength;
          onBytes?.(Math.min(length, total || length), total);
        }
      } finally {
        reader.releaseLock();
      }
      const data = new Uint8Array(length);
      let offset = 0;
      for (const chunk of chunks) { data.set(chunk, offset); offset += chunk.byteLength; }
      const buffer = await unpackModel(data.buffer, packed);
      return loader.parseAsync(buffer, target.slice(0, target.lastIndexOf("/") + 1));
    });

  let lastError;
  for (let i = 0; i <= retries; i++) {
    try {
      return await attempt();
    } catch (err) {
      lastError = err;
      if (err?.status >= 400 && err.status < 500) throw err;
      if (i < retries) await new Promise((resolve) => setTimeout(resolve, 250 * (i + 1)));
    }
  }
  throw lastError;
}

// A transient district stall gets one fresh request after its failed cache
// entry is cleared. Permanent failures and a second stall still terminate.
export async function retryStalledLoad(load, canRetry = () => true) {
  try { return await load(); }
  catch (error) {
    if (error.code !== "load-stalled" || !canRetry()) throw error;
    return load();
  }
}
