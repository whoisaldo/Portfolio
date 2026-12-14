# Night City entrance

## Playground fan film

The 35-second entrance to `/playground` is original
[Cyberpunk: Edgerunners](https://www.cyberpunk.net/en/edgerunners)
fan art. The character references supplied for David and Lucy and
the portfolio's photos of Ali's graphite B8.5 Audi S4 informed the
drawings. Night City, the NCART train, the yellow EMT jacket, Lucy's
moon and David's Sandevistan tie their story to the show.

`NightPoster.jsx` picks a wide, square or portrait painting. The
lettering is a separate brush drawing in `src/assets/Intro/night-title.svg`.
On the cover, rain falls onto the road, an AV passes overhead and a
train crosses the overpass. Hovering over Enter city or focusing it
from the keyboard lights the S4's brakes.

The [capture guide](./CAPTURE.md) includes the frame map, audio checks, source archive and export settings. The cover and illustrated rear view use the same separate CHOOM plate as their reference on the live S4.

### The cut

All times are **song seconds** in *I Really Want to Stay at Your House*.
`src/lib/cues.js` holds these marks. The film starts 0.65 seconds into
the track. The 6.75-second encore joins it at 28.90 seconds.

| Song time | Picture and sound |
| --- | --- |
| 0.65 | The cover clears and a tear in the paper reveals the guideway. |
| 1.25 | The NCART train approaches. The sound of its motor passes from one side to the other. |
| 3.52, 5.42 | David turns. Lucy looks back. Reflections give way to the two name cards. |
| 7.06, 7.81 | Lucy tosses a red shard. It spins open to reveal a crescent. |
| 8.99, 10.92 | Lucy falls through the city. David accelerates past suspended fragments of glass. |
| 12.87 | Two black and white panels part to reveal the shard and their hands. |
| 14.33, 15.94 | The shard chime returns as their hands meet over the skyline. They turn toward each other. |
| 17.05 | Lucy opens her eye and the crescent resolves into the full moon. |
| 18.28, 19.02 | A shoe hits the wet road. Five clicks travel up the implant. |
| 20.45 | David breaks into a run. Six colours follow him across the rooftops. |
| 22.86, 23.76 | He lunges into the foreground and bursts through the panel. |
| 24.45, 24.60 | A green line cuts through the iris. It speeds down the avenue and lands on the brake light. |
| 26.10 | The starter turns over. The tachometer climbs beside the car. |
| 29.37 | David's eyes mirror Lucy's earlier close-up. |
| 30.10, 30.42 | The drums hit on the drawn S4. The live car picks up its headlamp and front wheel. Six colours trace the drift. |
| 30.85 | The first kick shakes the camera as the tyres throw up spray. |
| 32.42 | The brush title returns above the departing car. |
| 33.80 to 35.65 | The camera settles onto the portfolio. The content starts to appear at 33.90. |

### Drawings and camera

`src/components/intro/manga.js` draws between the letterbox bars on a
single transparent canvas. `rail.js` projects the train's moving windows,
`passengers.js` selects the turn drawings and `shard.js` rotates the
shard. The two falling figures have separate paths and key poses. In
`rendezvous.js` the hands become a shared pivot. The vertical cut turns
the pose to use the height of a phone.

`src/lib/intro-stride.js` positions the feet and solves the leg angles. `runner.js`
inks the poses. Ground speed, contact splashes and sound cues use the
same stride. `reflections.js` draws the lamps and water relative to the
projected car. `src/world/sandevistan.js` instances the S4 shell at six
earlier points on the same drift in one draw. The street and garage
share a renderer and car.

### Fallbacks and review

If the live city fails or takes more than nine seconds after Enter,
the full film keeps its 35-second timing with a drawn chase. The short
illustrated cut compresses the sprint into 6.75 seconds. Both use the
same track. With sound off or audio still loading, a monotonic clock
keeps the pictures moving. Skip works while the city loads and during
playback. Reduced motion disables the rain and film, including replays.

Use `/playground?intro=full`, `?intro=short` or `?intro=off`. In a
development build, start the film and call `window.__intro.seek(31.5, true)`
for a held frame. Pass false to resume from that cue. Seek controls the
picture. Check audio from the title at normal speed. Run
`node --test test/intro*.test.mjs` for cut order, stride, timing, camera,
projected highlights and afterimage checks.

## Portfolio backdrop

The avenue in `src/world/` is a live three.js scene built from the
Blender kit described in `design/night-city-world/README.md`. Kiroshi
sits on the left, Nicola on the right and the Arasaka tower at the far
end of the street. Each section has a camera shot. Ali's S4 follows the
road between them.

`neon-road-wide.png` and `neon-road-portrait.png` supply the underlying
portfolio backdrop before the world loads, when graphics acceleration
is unavailable or when the visitor selects reduced motion or `fx world off`.
Run `node scripts/optimize-night-city.mjs` to encode these plates.

## Archived version: Cherry Blossom Market, Japantown

The destination is a reconstruction of the street outside Cherry Blossom
Market in Cyberpunk 2077, from views of that location rather than a mixture
of signs and landmarks from unrelated districts: the market's pink
holographic trees, giant statue, lanterns and glass roof; the concrete
portal, red English sign, mint Japanese sign, flower outline, KENDACHI
frontage and cantilevered yellow building; the lighting, railings and depth
of the covered market at night; the road, pavement and entrance at car
height.

The portal, signs, canopy, storefront lighting and trees follow those views.
Street dimensions and the camera position are estimated to accommodate the
existing Audi drift. This is an interpretation of that location, not an
extracted game level or a measured one-to-one reconstruction. No downloaded
game screenshot is served by the website.

## Assets and rendering

`night-city.blend` is the editable Blender scene, built through Blender MCP.
`scripts/blender/build_night_city.py` rebuilds its geometry, lighting and two
cameras. It creates only `Night_City_Street` and preserves the Audi scenes.
The camera lens and positions match the existing live drift at 16:10 and
390:844 screen proportions.

`blockout-wide.png` and `blockout-portrait.png` are Cycles renders. The final
`market-wide.png` and `market-portrait.png` are AI-assisted paintovers of those
renders using the actual location photographs as visual references. They add
surface wear, shop detail and lighting while retaining the road perspective.
The browser serves compressed WebP versions. It renders the Audi, its wheels,
smoke, lights, contact shadow and reflection in Three.js over those plates.
The city itself is an offline background, not a live 3D city model.

The following sections describe the archived market version. Its original PNGs and Blender source remain available for comparison. The encoding command above now targets the current neon plates.

Original encoding command:

```sh
node scripts/optimize-night-city.mjs
```

## Choreography

All cues remain in song seconds in `src/lib/cues.js`.

| Song time | Action |
| --- | --- |
| 27.0–30.45 | The lunar scene dissolves into the street during the ignition swell. |
| 30.1 | The existing drift starts on the drum entry. |
| 31.5 | The car reaches its original apex. The city holds fully visible. |
| 33.65 | The street starts dimming toward the portfolio's treatment. |
| 34.15 | The portfolio content begins appearing over the same image and framing. |
| 35.1 | The departing car and smoke have faded out. |
| 36.0 | The cinematic releases input and disposes its WebGL resources. |

The original path keys, spline evaluation, slip, steering and body movement
are unchanged. The departure continues on the spline's existing end tangent.
Night lighting and shorter, softer lamp trails integrate the car with the
street. The extra reflection pass includes only the car, uses a 512-square
target, and respects the wet-reflection effect switch. Reduced motion skips
the cinematic; WebGL failure retains the flat-car fallback.

## Verification

Checked in Chrome on devbox1 at 1440×900 and 390×844. The browser checks
covered both cuts, the same image and framing on either side of the handoff,
the absence of a clipping transition, title clearance, delayed portfolio
entrance, the full car fade, WebGL fallback, reduced motion, keyboard/button
skip, replay and resource teardown. A live run with the actual soundtrack
confirmed cue ordering and that audio continues after the cinematic.

The original and revised drift evaluators returned identical position,
heading, slip and speed at 1,083 samples across three viewport scale factors.
Changing the wet-reflection switch produced a visible pixel difference in a
held car frame, confirming the new reflection is rendered.

`npm run build`, `npm run lint`, `npm run check:audio`, `npm run check:s4`, and
`git diff --check` passed. The build retains its existing large-chunk warning.
Local review artifacts `preview.mp4`, `drift-preview.png`,
`portfolio-preview.png` and `verification.json` are excluded from Git.
