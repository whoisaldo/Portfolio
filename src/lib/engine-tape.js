// src/lib/engine-tape.js: the S4's recording (engine-grains.js), fetched and
// decoded once. Null if it cannot be had: the engine is drawn then.
import url from "../assets/audio/s5-v6.m4a";

let tape = null;

/** (Decoded offline: that needs nobody's leave, and opens no sound.) */
export function engineTape() {
  tape ??= fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status)))))
    .then((bytes) => new OfflineAudioContext(1, 1, 48000).decodeAudioData(bytes))
    .then((buffer) => ({ samples: buffer.getChannelData(0).slice(), rate: buffer.sampleRate }))
    .catch(() => { tape = null; return null; });
  return tape;
}
