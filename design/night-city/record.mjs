// Isolated review tab only. Arm before pressing Enter on the title screen.
// The first observer catches the actual first frame. After that the progress
// transform is our playback clock, including for cues inside a single shot.
// Record only audio connected to this tab's Web Audio destination.
export function armTake({ record = false, start = 0.65, end = 35.65 } = {}) {
  const button = document.querySelector(".entrance-start");
  if (!button || !window.AudioBufferSourceNode) throw Error("Open the title screen first");
  if (window.__take?.stop) throw Error("Reload between takes");
  const take = (window.__take = {
    rows: [],
    marks: [],
    cues: [],
    chunks: [],
    times: {},
    stalls: [],
    format: ["relative_ms", "picture_s", "audio_clock_s", "estimated_output_s", "cut", "ink_revision"],
    viewport: [innerWidth, innerHeight, devicePixelRatio],
    start,
    end,
    done: false,
    record,
  });
  const begin = AudioBufferSourceNode.prototype.start;
  const tone = OscillatorNode.prototype.start;
  const connect = AudioNode.prototype.connect;
  let context,
    songZero,
    origin,
    line,
    film,
    stream,
    recorder,
    lastCut,
    last = 0,
    timer;
  const buses = [];
  // Identify the actual ink frames among the faster progress updates.
  // The film submits its canvas at 48 Hz (30 Hz in the illustrated cut).
  let revision = 0;
  const clear = CanvasRenderingContext2D.prototype.clearRect;
  CanvasRenderingContext2D.prototype.clearRect = function (...args) {
    if (this.canvas.parentElement?.classList.contains("film-art")) revision++;
    return clear.apply(this, args);
  };
  const snap = (v) => Math.round(v * 1e5) / 1e5;
  AudioBufferSourceNode.prototype.start = function (...args) {
    const [when = 0, offset = 0] = args;
    if (this.buffer?.duration > 60) {
      context = this.context;
      songZero = Math.max(context.currentTime, when) - offset;
      take.audio = {
        start: snap(context.currentTime),
        offset,
        rate: context.sampleRate,
        duration: this.buffer.duration,
        baseLatency: context.baseLatency,
        outputLatency: context.outputLatency,
        relativeMs: snap(performance.now() - origin),
      };
    } else if (context) take.cues.push(["noise", snap(when - songZero)]);
    return begin.apply(this, args);
  };
  OscillatorNode.prototype.start = function (when = 0) {
    if (context) take.cues.push([this.type, snap(when - songZero)]);
    return tone.call(this, when);
  };
  if (record)
    AudioNode.prototype.connect = function (dest, ...rest) {
      const result = connect.call(this, dest, ...rest);
      if (dest !== this.context.destination) return result;
      if (!stream) {
        stream = this.context.createMediaStreamDestination();
        recorder = new MediaRecorder(stream.stream, { mimeType: "audio/webm;codecs=opus", audioBitsPerSecond: 192000 });
        recorder.ondataavailable = (e) => {
          if (e.data.size) take.chunks.push(e.data);
        };
        recorder.onstop = () => {
          take.blob = new Blob(take.chunks, { type: "audio/webm" });
          take.chunks.length = 0;
          for (const track of stream.stream.getTracks()) track.stop();
          take.done = true;
        };
        take.times.audio = Date.now();
        recorder.start(250);
      }
      connect.call(this, stream);
      buses.push(this);
      return result;
    };
  const frame = () => {
    const now = performance.now();
    const frac = parseFloat(line.style.transform.slice(7));
    if (!Number.isFinite(frac)) return;
    const picture = start + frac * (end - start);
    const cut = film.dataset.cut;
    const track = context ? snap(context.currentTime - songZero) : null;
    const stamp = context?.getOutputTimestamp?.();
    const heard = stamp?.performanceTime ? snap(stamp.contextTime + (now - stamp.performanceTime) / 1000 - songZero) : null;
    take.rows.push([snap(now - origin), snap(picture), track, heard, cut, revision]);
    if (cut !== lastCut) {
      take.marks.push([cut, Date.now()]);
      lastCut = cut;
    }
    if (last && now - last > 65) take.stalls.push([cut, Math.round(now - last), Date.now()]);
    last = now;
  };
  const progress = new MutationObserver(frame);
  const page = new MutationObserver(() => {
    if (film) {
      if (!film.isConnected) {
        take.times.end = Date.now();
        progress.disconnect();
        page.disconnect();
        clearTimeout(timer);
        timer = setTimeout(take.stop, 1800);
      }
      return;
    }
    line = document.querySelector(".night-film .film-line span");
    if (!line) return;
    film = line.closest(".night-film");
    progress.observe(line, { attributes: true, attributeFilter: ["style"] });
    frame();
  });
  const pressed = () => {
    take.times.click = Date.now();
    origin = performance.now();
    page.observe(document.body, { childList: true, subtree: true });
    timer = setTimeout(take.stop, 45000);
  };
  button.addEventListener("click", pressed, { once: true, capture: true });
  take.stop = () => {
    audioCleanup();
    if (recorder?.state === "recording") recorder.stop();
    if (!recorder) take.done = true;
  };
  function audioCleanup() {
    clearTimeout(timer);
    progress.disconnect();
    page.disconnect();
    button.removeEventListener("click", pressed, true);
    CanvasRenderingContext2D.prototype.clearRect = clear;
    AudioBufferSourceNode.prototype.start = begin;
    OscillatorNode.prototype.start = tone;
    if (record) AudioNode.prototype.connect = connect;
    for (const node of buses.splice(0)) node.disconnect(stream);
  }
  take.report = () => {
    const { chunks, blob, base64, ...data } = take;
    return data;
  };
  take.finish = async () => {
    take.stop();
    for (let i = 0; !take.done && i < 200; i++) await new Promise((r) => setTimeout(r, 30));
    if (!take.done) throw Error("MediaRecorder did not finish");
    return { marks: take.marks, stalls: take.stalls, times: take.times, bytes: take.blob?.size ?? 0 };
  };
  take.save = (filename = "live") => {
    const link = document.createElement("a");
    const download = (blob, ext) => {
      link.download = filename + ext;
      link.href = URL.createObjectURL(blob);
      link.click();
      const url = link.href;
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
    download(new Blob([JSON.stringify(take.report())], { type: "application/json" }), ".json");
    if (take.blob) download(take.blob, ".webm");
  };
  return [document.activeElement.className, document.querySelector(".entrance-sound")?.ariaPressed];
}
