// Read the yellow progress bar in an unscaled browser recording. Each
// original video timestamp gives an independent estimate of the in point.
// Keep the actual video and its variable timing. Report any capture holds.
import { execFileSync } from "node:child_process";
import { REVEAL, SONG_START } from "../../src/lib/cues.js";

const [file, audioOffset] = process.argv.slice(2);
if (!file) throw Error("Usage: node design/night-city/screen-clock.mjs capture.mp4 [measuredSongOffset]");
const duration = REVEAL - SONG_START;
const probe = JSON.parse(
  execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,duration:packet=pts_time",
      "-of",
      "json",
      file,
    ],
    { maxBuffer: 8 << 20 },
  ),
);
const { width, height, duration: total } = probe.streams[0];
const pts = probe.packets.map((p) => Number(p.pts_time)).sort((a, b) => a - b);
const rgb = execFileSync(
  "ffmpeg",
  [
    "-v",
    "error",
    "-nostdin",
    "-threads",
    "4",
    "-i",
    file,
    "-vf",
    "crop=iw:4:0:ih-4,scale=iw:1:flags=area,format=rgb24",
    "-fps_mode",
    "passthrough",
    "-enc_time_base:v",
    "demux",
    "-f",
    "rawvideo",
    "-",
  ],
  { maxBuffer: (pts.length + 1) * 3 * width },
);
if (rgb.length !== width * 3 * pts.length) throw Error("Timestamp count differs from decoded frame count");
const luma = (i) => (rgb[i] + 2 * rgb[i + 1]) / 3;
const rows = [];
for (let n = 0; n < pts.length; n++) {
  const base = n * width * 3;
  // Reject the title, the fading bar and the live page.
  if (luma(base) < 185 || rgb[base + 2] > 142 || luma(base + width * 3 - 3) > 45) continue;
  let x = 0;
  while (x < width && luma(base + x * 3) > 121) x++;
  if (x < width * 0.02 || x > width * 0.94) continue;
  // Resolve the fraction of a pixel left by a scaled CSS layer.
  const white = luma(base + 12);
  let edge = x - 3;
  for (let a = x - 3; a < x + 3; a++) edge += Math.min(1, Math.max(0, (luma(base + a * 3) - 5) / (white - 5)));
  const t = (duration * edge) / width;
  rows.push({ t, gate: pts[n] - t, pts: pts[n] });
}
if (rows.length < 200) throw Error("No reliable progress bar. Use the unscaled full-window file at DPR 2.");
function percentile(times, p) {
  const sorted = [...times].sort((a, b) => a - b);
  return sorted[Math.floor((sorted.length - 1) * p)];
}
const sample = rows.map((r) => r.gate);
const gate = percentile(sample, 0.5);
const errors = sample.map((t) => Math.abs(t - gate) * 1000);
const lag = Number(audioOffset) - SONG_START + gate;
const ms = (n) => Math.round(n * 100) / 100;
const cuts = Array.from({ length: 7 }, (_, i) => {
  const points = rows.filter((r) => r.t >= i * 5 && r.t < (i + 1) * 5);
  const median = percentile(
    points.map((r) => r.gate),
    0.5,
  );
  return { from: i * 5, count: points.length, offsetMs: ms((median - gate) * 1000) };
});
const report = {
  file,
  width,
  height,
  duration: +total,
  frames: pts.length,
  samples: rows.length,
  gate,
  expectedSongOffset: SONG_START - gate,
  padSamples: Number.isFinite(lag) ? Math.round(lag * 48000) : null,
  captureErrorMs: { p50: ms(percentile(errors, 0.5)), p95: ms(percentile(errors, 0.95)), max: ms(Math.max(...errors)) },
  over100ms: errors.filter((x) => x > 100).length,
  cuts,
};
console.log(JSON.stringify(report, null, 2));
