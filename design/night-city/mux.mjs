// Use the measured offset of this take, in song seconds. Align in
// samples to avoid timestamp rounding in Opus and AAC containers.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { SONG_START, REVEAL } from "../../src/lib/cues.js";

const [raw, mix, file, reference, firstArg = "0"] = process.argv.slice(2);
const first = Number(firstArg),
  offset = Number(reference);
if (!raw || !mix || !file || !Number.isFinite(offset) || !Number.isInteger(first) || first < 0) {
  throw Error("Usage: node design/night-city/mux.mjs input.264 live.webm output.mp4 measuredSongOffset [firstFrame]");
}
if (existsSync(file)) throw Error("Choose a new output path to keep previous cuts intact");
const rate = 48000,
  fps = 48;
const total = (REVEAL - SONG_START) * fps;
function inspect(path) {
  const output = execFileSync("ffprobe", [
    "-v",
    "error",
    "-show_entries",
    "stream=codec_name,width,height,sample_rate,channels,nb_frames,avg_frame_rate,duration",
    "-of",
    "json",
    path,
  ]);
  return JSON.parse(output).streams;
}
const frames = Number(
  execFileSync("ffprobe", [
    "-v",
    "error",
    "-select_streams",
    "v:0",
    "-count_packets",
    "-show_entries",
    "stream=nb_read_packets",
    "-of",
    "csv=p=0",
    raw,
  ]),
);
if (!Number.isInteger(frames) || frames <= 0 || first + frames > total) throw Error("Invalid encoded range");
const pad = Math.round((offset - SONG_START - first / fps) * rate);
const filters = ["aresample=" + rate, "asetpts=N/SR/TB"];
if (pad > 0) filters.push("adelay=" + pad + "S:all=1");
if (pad < 0) filters.push("atrim=start_sample=" + -pad, "asetpts=N/SR/TB");
if (first + frames === total) filters.push("afade=t=out:st=" + (frames / fps - 0.73) + ":d=0.69");
filters.push("apad", "atrim=end_sample=" + (frames * rate) / fps);
execFileSync(
  "ffmpeg",
  [
    "-n",
    "-v",
    "error",
    "-nostdin",
    "-r",
    String(fps),
    "-i",
    raw,
    "-i",
    mix,
    "-map",
    "0:v:0",
    "-map",
    "1:a:0",
    "-c:v",
    "copy",
    "-af",
    filters.join(","),
    "-c:a",
    "aac",
    "-b:a",
    "224k",
    "-movflags",
    "+faststart",
    "-metadata",
    "title=Night City · Playground",
    "-metadata",
    "artist=Ali Younes",
    "-metadata",
    "comment=Cyberpunk: Edgerunners fan art",
    file,
  ],
  { stdio: "inherit" },
);
const [v, a] = inspect(file);
if (
  v.codec_name !== "h264" ||
  Number(v.nb_frames) !== frames ||
  v.avg_frame_rate !== "48/1" ||
  a.codec_name !== "aac" ||
  Number(a.sample_rate) !== rate ||
  a.channels !== 2 ||
  Math.abs(+v.duration - frames / fps) > 0.001 ||
  Math.abs(+a.duration - frames / fps) > 0.003
) {
  throw Error("Unexpected output streams. " + JSON.stringify([v, a]));
}
execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-xerror", "-i", file, "-map", "0", "-f", "null", "-"], {
  stdio: "inherit",
});
console.log(JSON.stringify({ file, first, frames, offset, pad, filters, v, a }, null, 2));
