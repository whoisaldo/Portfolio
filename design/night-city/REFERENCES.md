# Night City entrance

## Playground fan film

The entrance to `/playground` is original fan art inspired by
[Cyberpunk: Edgerunners](https://www.cyberpunk.net/en/edgerunners).
David and Lucy sit on Ali's graphite B8.5 Audi S4 under the overpass.
The painted roof, character inserts and impact frame use the portfolio's
car photographs and the supplied character sheets as references. The
white bob, yellow EMT jacket, moon, Arasaka skyline and green shift on
acceleration connect the sequence to the show. The city kit and the
notes from the frame study live in `design/night-city-world/`.

`src/components/intro/NightPoster.jsx` selects one painting for wide,
square or tall screens. The lettering is separate. Rain and ripples
stop when the title screen closes. The same composition opens the film
as the bars close, then the camera cuts to the moon reflected in Lucy's eye.

### The cut

Times below are seconds in the supplied track, I Really Want to Stay at
Your House. The source of truth is `src/lib/cues.js`.

| Song time | Picture |
| --- | --- |
| 16.75 | The title clears, leaving the two of them on the S4. |
| 17.05 | Lucy in profile with the moon in her eye. |
| 18.28 | The original lunar painting, looking back at Earth. |
| 20.14 to 20.58 | The painting breaks away in steps, revealing the voxel set. |
| 24.60 | The camera dives down the avenue. |
| 26.10 | The starter turns over. A brake light, a wheel, then the headlights. |
| 28.90 | The short cut starts here. |
| 29.37 | David's close-up reverses Lucy's composition. |
| 30.10 | The drums hit. Hold the impact illustration for 0.32 seconds. |
| 30.42 | The live S4 slides across the intersection with six Sandevistan afterimages. |
| 33.80 to 35.65 | The camera eases into the hero shot. Portfolio content fades in from 33.90. |

The lunar simulation has its own time scale. `moonTime` in
`src/world/intro-camera.js` preserves the seated pose, the strike, the
crane and the tile flip while fitting them to the shorter cut. The
street and garage share one renderer and one S4. Its drift follows the
original spline for 3.8 seconds after the drop before the parking curve
takes over. `src/world/sandevistan.js` instances a simplified shell of
the same model at six earlier poses, all in one draw.

### Fallbacks and review

With no WebGL, a failed build or a wait longer than nine seconds after the
visitor presses Enter, the illustrations play for 6.75 seconds. If only the
voxel set is missing, the lunar painting stays up until the street is ready.
Reduced motion suppresses the film and the rain, including for a forced
full cut. Skip remains available while the city is loading.

Use `/playground?intro=full`, `?intro=short` or `?intro=off`. In a development
build, start the film, then call `window.__intro.seek(31.5, true)` for a
held frame. Pass false to play from that cue. The debug seek controls the
picture. Review audio timing at normal speed from the title screen.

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
