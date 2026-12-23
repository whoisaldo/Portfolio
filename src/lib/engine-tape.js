// src/lib/engine-tape.js: the S4's recording (engine-grains.js), fetched and
// decoded once. Null if it cannot be had: the engine is drawn then.
import url from "../assets/audio/s5-v6.m4a";
import { audioContext } from "./audio";

let tape = null;

/** `ac`: any audio context there is, to decode it with. */
export function engineTape(ac = audioContext()) {
  tape ??= fetch(url)
    .then((res) => (res.ok ? res.arrayBuffer() : Promise.reject(new Error(String(res.status)))))
    .then((bytes) => ac.decodeAudioData(bytes))
    .then((buffer) => ({ samples: buffer.getChannelData(0).slice(), rate: buffer.sampleRate }))
    .catch(() => { tape = null; return null; });
  return tape;
}
