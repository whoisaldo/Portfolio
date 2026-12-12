# Night City capture guide

The live entrance is the source of the pictures and sound. The MP4s are local review files. No video player or video download is needed to enter Playground.

## Open the scene

Use the package lock in the Playground checkout. From a clean checkout, run `npm ci`, then `npm run dev -- --host 0.0.0.0 --port 5273 --strictPort`. On the same machine, open `http://localhost:5273/playground?intro=full&adapt=off&capture=1080` in a new tab. Loopback gives WebCodecs a secure context. A plain HTTP connection to a remote IP may lack VideoEncoder. The production build ignores the capture flag and has no seek controls.

The production path is `npm run build`, then `npm run preview -- --host 0.0.0.0 --port 4273 --strictPort`. Use `/playground?intro=full` for the whole entrance or `?intro=short` for the 6.75-second encore. The title lets visitors skip, enter with sound or enter silently. Reduced motion goes straight from the title into the page. The short version without WebGL condenses the implant sequence and sprint to the last bar.

To verify the build, run `npm run lint`, `npm test`, and `npm run build`. For focused timing checks use `node --test test/intro*.test.mjs`. The additional checks cover the song, the path of the drift, the assets and the handoff.

```sh
for check in audio drift world s4 s6 garage braindance
do
  npm run "check:$check" || exit 1
done
```

## Render without the site interface

1. Set the **inner viewport** to one of the sizes below. The capture used a device pixel ratio of 2. Set the size before opening the title. Leave zoom at 100%. Turn sound off using the title control.
2. In the tab's console, run the two lines below. The helper presses Enter, holds the first frame, decodes the drawings and checks both layers. Leave the tab visible. Avoid resizing until the file downloads.
3. Save the returned report as JSON with the raw H.264 file. Check `frames`, `disorder`, `sizes.native` and `sizes.aspect`. Check the shot list before muxing. Reload between renders, including when changing orientation.

```js
const film = await import("/design/night-city/capture.mjs")
await film.render("desktop", { name: "desktop.264" })
```

Use `film.render("portrait", { name: "portrait.264" })` for the vertical master. To make a ten-second test starting on frame 1085, pass `{ first: 1085, count: 480, name: "join.264" }`. The first picture is 22.60417 seconds into the full version. The final picture is 32.58333. These are the nearest 48 fps boundaries to the requested interval.

| Profile | Viewport CSS | Film CSS | Film backing | World backing | World after bars | Output |
| --- | --- | --- | --- | --- | --- | --- |
| desktop | 1536 × 1028 | 1536 × 864 | 1932 × 1087 | 1955 × 1308 | 1955 × 1099.33 | 1920 × 1080 |
| portrait | 810 × 1725 | 810 × 1440 | 1087 × 1932 | 1096 × 2334 | 1096 × 1948.38 | 1080 × 1920 |

The ordinary tier budget still applies with `adapt=off` alone. On the high tier, the additional dev flag gives the capture a 2.56 MP ceiling. Before the first frame and every second thereafter, the helper checks the film and the active part of the world. Active height is world backing height times the smaller of 1 and the ratio of film CSS height to world CSS height. Both layers must cover the requested output on both axes. A crop of a 1016 × 2164 city at the portrait viewport fails this check.

Each picture uses a single seek, WebGL draw and canvas composite in the same task. This avoids reading a discarded drawing buffer. Frame `n` samples song second `0.65 + (n + 0.05) / 48` just inside the frame. The two H.264 High 5.1 encodes target 23.6 and 19.6 Mbit/s respectively. Hardware support for Annex B with monotonic output timestamps is required. Each full master has 1680 frames in presentation order. The capture omits page controls, holds the city under the final title and fades to black over the last 0.63 s. The site reveals the portfolio and keeps the music playing. Traffic, smoke, noise and hardware encoding can vary slightly on another run.

## Capture real interaction and sound

Open a fresh title with sound **on**, without capture or adaptation flags. Select the regular full cut. Use one isolated tab. This diagnostic observes only that tab's Web Audio graph, progress bar, ink submissions and shot changes. It doesn't request a microphone or system audio. The helper restores the patched methods when stopped.

```js
const { armTake } = await import("/design/night-city/record.mjs")
armTake({ record: true })
```

For a production preview, the development module is unavailable. Paste the contents of `record.mjs` in the tab's console with the leading `export` removed from the function and call `armTake({ record: true })`. Refocus the page and press Enter exactly once. Wait until the portfolio appears, then run the following. Allow the two local downloads.

```js
await window.__take.finish()
window.__take.save("live")
```

For an instrumentation-only pass, use `armTake()` for full or `armTake({ start: 28.9 })` for short. The JSON contains picture times, the Web Audio context clock, estimated output timestamps, cue starts and canvas revisions. The output timestamp is a browser estimate. Acoustic delay at a particular phone or speaker needs separate hardware measurement. Reload after each test. To force the illustrated path in a disposable profile, set `localStorage.setItem("aly.env.v1", JSON.stringify({world: false}))` before reloading. Restore the original preference on completion.

## Align and verify the files

Run the following from the repository root. Save the raw downloads in a fresh directory. Use the measured `offset` of the new take in place of the example value. It is the song second at decoded audio sample zero. Playback starts the pictures immediately and joins the song at the current frame after audio decode. The source's start offset and the timestamp of the click alone can miss Opus priming or decode latency.

```sh
d=design/night-city
node "$d/check-sync.mjs" live.json
node "$d/check-sync.mjs" live.webm 0.99 0.32
offset=0.9841041666666667
node "$d/mux.mjs" desktop.264 live.webm desktop.mp4 "$offset"
node "$d/mux.mjs" portrait.264 live.webm portrait.mp4 "$offset"
node "$d/mux.mjs" join.264 live.webm join.mp4 "$offset" 1085
node "$d/check-sync.mjs" desktop.mp4 0.65 0.025
node "$d/check-sync.mjs" portrait.mp4 0.65 0.025
node "$d/check-sync.mjs" join.mp4 23.2541666666667 0.025
```

The measurement compares 1.1-second windows to the local song at 48 kHz. It discards weak correlations, reports the median offset, and reports drift as the range of accepted offsets. Increase the search radius for a slow decode. The capture used for both masters and both chase tests needs 16,037 leading samples in the full cuts. The tool trims the corresponding number of early samples for a mid-film excerpt. It preserves the recorded music, ducking, stereo pans and synthesized effects and applies a short release at the end of the standalone film. It copies the video stream, checks packet count and stream durations, decodes the result, and refuses to replace an existing output file.

## Keep a real walkthrough

For a screen recording, open the **production** entrance at full length with sound on. Use a fresh tab and arm the Web Audio recorder described above. Start a recording of the same browser tab before pressing Enter. Wait roughly two seconds on the cover, press Enter, and keep recording until the portfolio has settled. Save the original full-window video and the WebM mix from this playthrough. A recording from the T3 tab is variable frame rate. Keep its original timestamps.

A visible yellow playback line runs along the bottom of the film. In a 2× recording without browser chrome, `screen-clock.mjs` estimates the rendered song time from the length of that line. Each sample estimates the start time of the movie within the longer screen recording. The script reports the median across the opaque part of the line, plus the variation caused by held frames and capture delay. The output is a check on screen recording quality. The real interaction JSON measures the site independently.

```sh
d=design/night-city
node "$d/check-sync.mjs" screen.webm 0.99 0.35 > audio.json
offset=$(node -p 'require("./audio.json").offset')
node "$d/screen-clock.mjs" screen.mp4 "$offset" > clock.json
pad=$(node -p 'require("./clock.json").padSamples')
duration=$(node -p 'require("./clock.json").duration')
end=$(node -p 'require("./clock.json").duration - 0.63')
expected=$(node -p 'require("./clock.json").expectedSongOffset')
ffmpeg -n -i screen.mp4 -i screen.webm -map 0:v -map 1:a -c:v copy \
  -af "aresample=48000,asetpts=N/SR/TB,adelay=${pad}S:all=1,afade=t=out:st=$end:d=0.58,apad,atrim=duration=$duration" \
  -c:a aac -b:a 224k -movflags +faststart walkthrough.mp4
node "$d/check-sync.mjs" walkthrough.mp4 "$expected" 0.035
```

Review the window offsets, the frame at the green tear and the first live wheel before accepting a take. The recording can hold a frame even if the application and sound ran on time. Use the 48 fps masters for frame comparisons.

## Where the work lives

- `src/lib/cues.js` defines the song marks. `src/lib/intro-clock.js` drives the picture and retimes the illustrated encore. `src/lib/intro-sfx.js` builds the effects in Web Audio.
- `src/components/intro` contains the shot code, canvas drawings, rain, masks and title layout. `registration.js` fits the CHOOM enamel to each of the three covers and the drawn rear view. The 3D S4 already carries that registration. The editable vector plate and brush lettering live in `src/assets/Intro` alongside the 28 principal WebP drawings and three tiny cover previews.
- `src/world/intro-camera.js` sets the lens and projects the lamp, wheel and tyre contact points. The path, car, shaders and six instanced exposures stay in the live world. The scene uses the existing optimized GLBs directly. The checked-in Blender scene is optional for these renders.
- The native capture inputs are `review.local/final/h264/desktop03full.264` and `portrait03full.264`, with `v3-play.webm` in the parent directory. The test inputs use the suffix `03join.264`. For the production walkthrough use `review.local/final/live-hd.mp4` with `live-hd.webm` recorded at 640 × 448 CSS pixels and DPR 2. Its measured song offset is 0.9631041667 seconds, and the line first advances at an estimated 2.217006 seconds in the video. The native desktop and portrait films are the sources for frame review.
- The music comes from `public/audio/ambient.m4a`. All film textures, the vectors, the local font packages and the runtime sound source are included in the repository or its lockfile.
- Keep the local review folder together with its parent master files when archiving a cut. `review.local/source/manifest.json` links the drawings, source PNGs, generation descriptions and checksums. The raw references, alternatives, earlier cover art and previous films remain there for future edits. Some earlier paintings and prompts show a superseded plate. Reapply the separate CHOOM SVG when working from the layered source.
- `review.local/prior` holds the 18.9-second version and an early screen recording. Commit `57034cf20bb3209c75ea80dbd9c1274ec1f91c1b` is the 35-second reference version in `review.local/baseline`. `review.local/final` contains the ten-second review cuts, capture reports and original audio. `review.local/measurements` holds the timing, shot, geometry and image checks. From `review.local`, run `shasum -a 256 -c BASELINE.sha256` and `shasum -a 256 -c FINAL.sha256`. The master videos, original PNGs, reference material, measurements and render intermediates stay local.

## Environment used for this review

| Tool | Version |
| --- | --- |
| Host | Apple M1 Max, arm64, macOS 15.7.9 |
| Node and npm | 26.0.0 and 11.12.1 |
| Git and local Prettier | 2.39.5 and 3.10.2 |
| FFmpeg and ffprobe | 9.0.1 |
| T3 Code Nightly | 0.1.14-nightly.20261127.5359 |
| Chromium and Electron | 152.0.7977.169 and 44.10.1 |
| React and Vite | 19.1.1 and 7.1.1 |
| three, postprocessing and meshoptimizer | 0.186.0, 6.39.5 and 1.2.0 |
| sharp and libvips for source checks | 0.35.3 and 8.18.3 |

## Frame map

Song values are seconds in the audio file. Elapsed time starts on the cover, after the visitor enters. Frame numbers are zero-based for the full 48 fps cut. The out point is exclusive. The last encoded frame is 1679. The encore begins at full frame 1356.

| Elapsed | Song | First frame | Cue | Action |
| ---: | ---: | ---: | --- | --- |
| 0.00 | 0.65 | 0 | Cover and plate | The title clears. The handoff to the train starts in the rain. |
| 0.60 | 1.25 | 29 | NCART | Train motor and wheel clacks. |
| 2.87 | 3.52 | 138 | David | Turn to the compartment window. |
| 4.77 | 5.42 | 229 | Lucy | The second name card crosses the reflection. |
| 6.41 | 7.06 | 308 | Toss | Lucy releases the red shard. |
| 7.16 | 7.81 | 344 | Spin | The shard opens on a crescent. |
| 8.34 | 8.99 | 401 | Freefall | Lucy turns in a helix of red lines. |
| 10.27 | 10.92 | 493 | Pursuit | Six trailing exposures follow David through the glass. |
| 12.22 | 12.87 | 587 | Page spread | The eyes part around the hands. |
| 13.68 | 14.33 | 657 | Contact | The hands converge on the light. |
| 15.29 | 15.94 | 734 | Alignment | The skyline turns around the pair. |
| 16.40 | 17.05 | 788 | Eye | Lucy opens her eye. |
| 17.63 | 18.28 | 847 | Foot | Cut to the tread. |
| 17.71 | 18.36 | 851 | Footfall | Wet impact and spray. |
| 18.37 | 19.02 | 882 | Chrome | Move from the shoe to the spine. |
| 18.63 | 19.28 | 895 | Relay 1 | Implant plate and click. |
| 18.86 | 19.51 | 906 | Relay 2 | Implant plate and click. |
| 19.07 | 19.72 | 916 | Relay 3 | Implant plate and click. |
| 19.25 | 19.90 | 924 | Relay 4 | Implant plate and click. |
| 19.41 | 20.06 | 932 | Relay 5 | Implant plate and click. |
| 19.80 | 20.45 | 951 | Run | Twelve poses and six colours. |
| 22.21 | 22.86 | 1067 | Launch | Yellow speed panel. |
| 23.11 | 23.76 | 1110 | Lunge | Push into David’s right iris. |
| 23.80 | 24.45 | 1143 | Tear | The slit starts on the near eye. The green streak and pitch sweep begin. |
| 23.95 | 24.60 | 1150 | Avenue | The camera dives and the wind rises. The illustrated cut uses a drawn city. |
| 25.45 | 26.10 | 1222 | Starter | The streak hands off to the brake light beside CHOOM. |
| 25.88 | 26.53 | 1243 | Dial | The tachometer rises with the revs. |
| 27.28 | 27.93 | 1310 | Pass | Travel at wheel height. |
| 28.25 | 28.90 | 1356 | Encore in | A repeat starts partway through this pass. |
| 28.72 | 29.37 | 1379 | David | Pitch falls into the eye close-up. |
| 29.45 | 30.10 | 1414 | Downbeat | Hard cut to the S4 drawing. |
| 29.77 | 30.42 | 1429 | Match | Live S4, coloured spray and wet gravel. The fallback continues in ink. |
| 30.20 | 30.85 | 1450 | Kick | Camera impulse, bass hit and impact lettering. |
| 30.85 | 31.50 | 1481 | Apex | The curved contact trail follows the pivot. |
| 31.77 | 32.42 | 1525 | Signature | The brush title returns above the six colours. |
| 33.15 | 33.80 | 1592 | Handoff | Settle the camera and the street. |
| 33.25 | 33.90 | 1596 | Portfolio | The live hero enters. The clean film continues without the interface. |
| 34.45 | 35.10 | 1654 | Departure | End the pitch shift. |
| 35.00 | 35.65 | 1680 | Out | Return control. Web audio continues at portfolio level. |
