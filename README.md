# Ali Younes · Portfolio

Personal portfolio for Ali Younes. Computer Science and Political Science at
Northeastern University; back at Philips part-time, lead full stack engineer
at Pinnatec Auto, and an SDE intern on AWS CloudFormation in summer 2026.

Live: **[aliyounes.dev](https://aliyounes.dev)**

The site's analytics and private blog backend lives in a separate private repository.

## Stack

- React 19 + Vite 7
- Tailwind CSS 3, with `ink` / `bone` / `volt` / `fuchsia` design tokens
- Framer Motion for entrances and micro-interactions
- Cyberpunk 2077 / Edgerunners visual direction: Chakra Petch for display,
  Barlow for prose, JetBrains Mono for data
- A Cyberpunk: Edgerunners fan film for Playground. A reflection in Lucy's
  eye cuts to David taking off in the rain. Six coloured afterimages trail
  his sprint and reappear as Ali's S4 drifts through the intersection.
  The camera eases into the portfolio's live hero shot.
- A live Night City behind the page (`src/world/`): vanilla three.js and one
  pmndrs `postprocessing` pass, a Blender-built kit plus procedural far
  towers, a camera shot per section, and Ali's S4 driving the road between
  them. It is a lazy chunk after first paint; the still plate is its poster
  and, with no GPU, reduced motion or `fx world off`, the whole of it
- Lenis smooths the scroll while the city is on, so a scroll reads as a
  camera move
- three.js is never part of the main bundle: the city, the intro's car and
  the garage viewer each load it on demand

## Run locally

```bash
git clone https://github.com/whoisaldo/portfolio.git
cd portfolio
npm install
npm run dev
```

Build and check:

```bash
npm run build        # outputs to dist/
npm run preview      # serves the build locally
npm run lint
npm run check:audio  # asserts the background track cannot double up
npm run check:s4     # the S4 GLB's wheel rig, hood and parts
npm run check:world  # the city's GLBs: shots, anchors, towers, road, budgets
npm run check:drift  # the intro's drift path, sample for sample against main
scripts/check-sensitive.py dist  # no phone numbers, no emails but aldo@ and hello@sideband.studio
```

The deployed question box uses `VITE_SITE_API`. For a local preview with
Ollama running on loopback and `qwen3:8b` installed, build without
`VITE_SITE_API` and generate the public page index before starting Vite.

```bash
npm run build
node scripts/static-pages.mjs dist
PORTFOLIO_OLLAMA_PORT=11434 npm run preview
```

The preview reads only the public pages in `dist/site.json`. If the service
is unavailable, the question box can search that file in the browser.

Asset pipelines, run only when the source images change:

```bash
npm run images   # key art and screenshots  -> AVIF/WebP + LQIP
npm run photos   # the Teardown photographs -> AVIF/WebP + LQIP
npm run logos    # normalises the Experience logos
npm run og       # the link preview (public/og.png), the favicon and the touch icon
```

The city behind the page is rebuilt from Blender, then optimised:

```bash
python scripts/blender/run_mcp.py --script scripts/blender/build_night_city_world.py
npm run world:assets   # -> public/scenes/world/world-high.glb, world-phone.glb
npm run home:cars      # -> src/assets/front/cars.bin.gz, from the car GLBs in public/models
npm run home:reel      # -> src/assets/front/reel-{wide,tall}.bin; run after home:cars, or a
                       #    change to the first two chapters' poses (needs ffmpeg and a GPU)
```

## How the homepage opens

Most readers scroll the moment they arrive, and what they scroll into is the S4
coming apart, so the page answers the first scroll whatever has loaded:

1. `/` is served with its own markup and the styles it needs (`static-pages.mjs`),
   so it is drawn and scrolls before any script is in.
2. The still it opens on goes where the cars would, from the first pixel, and
   then a film of the opening plays by the scroll (`src/front/reel.js`). The
   film is of the page's own scene, posed as `story.js` has it.
3. The live cars take over in the same pose. They come in one file, already cut
   up and merged as they are drawn (`scripts/pack-cars.mjs`, `cars.js`,
   `pack.js`), are painted with one shader between them (`finish.js`), and stand
   in reflections made on the spot (`rooms.js`).
4. What is further down the page is made ready when the reader pauses, or when its
   chapter is next (`prepare.js`).

What is asked for goes in that order on a slow line, and all together on a fast
one (`homeHints` in `static-pages.mjs`). `vite preview` of a plain `npm run build`
has none of the first step: run `node scripts/static-pages.mjs dist` after it, as
the deploy does, before judging how the page loads.

## Structure

- `src/Root.jsx` the first split: `/` and `/blog` go to `src/front/`,
  everything else to `App.jsx`. Both are lazy, so the homepage never
  downloads the city's code
- `src/front/` the homepage, the blog and the project and role pages. The
  homepage is Ali's two cars: scrolling takes the S4 apart, its panels become
  the products' screens, and the S6 drives in and out. What the cars do in each
  chapter is `story.js`, how that follows the scroll is `useStory.js`, drawing
  it is `src/three/teardown/`, and the layout is `teardown.css`, whose look the
  other pages share (`pages.css`, `parts.jsx`). The work history is a road at
  night the S6 drives (`road.js`, and its headlights in `beams.js`). NIGHT
  CITY is cut out of the page (`cut.js`, `plate.js`) over a film of the
  playground's own street (`src/data/city-film.js`), and the S4 is drawn as the
  playground draws it wherever the city shows (`drawn.js`). Without
  WebGL, or with reduced motion, the chapters are pictures
  (`npm run teardown:posters`), and a machine that cannot keep up is drawn
  less sharp (`governor.js`). How it starts is under "How the homepage opens"
  below. Its words and work history are
  `src/data/home.js`. `posts.js` reads every Markdown file in
  `src/blog/`; the filename is the address
- `src/App.jsx` the router, and the split between the two shells: the
  cinematic (entry gate, intro, navbar, reticle cursor, console, footer) with
  its scrolling page at `/playground`, and the braindance under `/braindance`
- `src/routes/` the scrolling page
- `src/components/` and `src/sections/` the page sections
- `src/components/EntryGate.jsx` and `src/components/intro/` draw the
  title screen, animated panels and running cels. `src/components/IntroCinematic.jsx`
  directs the cut, `src/lib/intro-clock.js` synchronises frames to the
  music, and `src/world/intro-camera.js` and `src/world/sandevistan.js`
  frame the chase and draw the car's afterimages
- `src/components/projects/WorkDeck.jsx` the work section: a rail of every
  project, a screen for one, and an expanded view with the screenshots. Five
  screens switch to a working model of the project ("Try it"); the models
  are `src/components/demos/`, each flagged SIMULATED, none of them talking
  to the real product
- `src/sections/Garage.jsx` the garage: the S4 with a numbered marker on
  every part, a detail card with a close crop of the real photograph, and
  the parts sheet. Two bays behind one bezel switch: the model
  (`src/components/GarageModel.jsx`, a three.js scene in
  `src/lib/garage-scene.js` around Ali's own S4, the GLB from
  `design/audi-s4` that the intro drifts too, with its hood on a hinge)
  and five photographs (front, engine bay, rear, a wheel, the cabin). This
  branch opens on the model. `src/data/garage.js` is the data, transcribed
  from Ali's own build list, with an anchor on a named node of the model
  for every part; the rest of the old Teardown (the 328xi, the bench, the
  two competitions) sits under the bay
- `src/world/` the live city behind every page of the cinematic shell:
  `WorldMount.jsx` (the poster, the canvas and the scrim, mounted in
  `App.jsx` above the routes), `stage.js` (the store), `scroll-stage.js`
  (Lenis and the shot maths), `world-scene.js` and the pieces it draws with.
  The shot list and the signs' words are `src/data/world.js`; the Blender
  kit and how it was built are in `design/night-city-world/README.md`. It
  replaced `Skyline.jsx` and `RoadTraffic.jsx`, which are gone: their signs
  and their traffic are the city's now
- `src/braindance/` the braindance: the same city with no page in front of
  it, as a four-minute recording cut to the song that can be played, paused,
  scrubbed, rewound and orbited, with the portfolio hidden in it as clues to
  scan on three layers (visual, audio, thermal). `recording.js` is the
  choreography (the car's drive, the shots, the board and the towers, all a
  function of time), `engine.js` drives the city through `renderDirected`,
  `layers.js` is the post effect that rebuilds world positions from depth for
  the layers, the outlines and the reconstruction, `scanner.js` and
  `places.js` say where and when each clue is, `sounds.js` synthesizes the
  car, the rain and the editor's sounds. Every word is `src/data/braindance.js`
- `src/components/ui/` the chamfered `Panel` primitive, the decode effect,
  and `CoverBox`, the cover-fit frame that keeps the garage's markers pinned
  to the picture under any crop
- `src/data/` all content. Copy lives here, never in a component
- `src/components/Console.jsx` and `Terminal.jsx` the console: the backtick,
  the terminal button in the header, or `/console`. Its commands can open the
  garage (`garage pulley`), jump to a section, drive the sound, and switch
  the environment (`fx world off`, `fx haze off`, `fx signs on`, `fx reset`) through
  `src/lib/env.js`, whose switches land on `<html>` as `data-fx-*`
- `src/lib/` scroll behaviour, the analytics beacon, and the audio:
  `audio.js` (the context and the volume), `ambient.js` (the track, its
  clock, the analyser), `cues.js` (the song timeline), `intro-sfx.js`
  (implant, rain, wind, starter, engine and tyres), `ui-sfx.js` (the blips) and
  `reactive.js` (the `--bass` and `--level` variables)
- `src/three/drift/` the drift path, parking curve, rig, lamps, beams,
  smoke and trails
- `src/three/car/` loads the custom Audi S4 GLB for the intro and Garage.
  The Blender source, reference decisions and rebuild instructions are in
  `design/audi-s4/README.md`. `npm run check:s4` validates its wheel rig.
- `src/assets/Intro/` holds the painted title screens, lettering, character
  close-ups, Sandevistan and chase art. See `design/night-city/REFERENCES.md`
  for the shot order, timing and fallbacks
- `public/audio/ambient.m4a` background track, prefetched while the door is
  up and played only after the reader clicks through it
- `public/resume.pdf` current résumé, served at `/resume.pdf` and `/resume`.
  It is the portfolio cut, with no phone number and aldo@sideband.studio as
  the email; the Resume repo's `portfolio.yml` builds it and pushes it here

## Three ways in

`/` is the homepage, with the writing at `/blog` and a page for each project
and role under `/work/`. The homepage before this one, with the garage and the
night photograph of both cars, is at the tag `old-homepage`:
`git checkout old-homepage` brings all of it back.
Old links to a section of the cinematic (`/#garage`, `/#contact`) are
forwarded to the same section under `/playground`. It replaced the plain
version that lived at `/recruiters`; that address is on the résumé, so the
deploy writes it a page that forwards to `/` with its query string, and
anything under it forwards the same way.

`/playground` opens on Night City. The first visit in a tab and links
from the homepage play the full 35 seconds. Direct repeat visits get
the 6.75-second cut. Choose `?intro=full`, `?intro=short` or `?intro=off`
to override that choice. Reduced motion always enters without the film.
Both cuts work without WebGL. A drawn car chase takes over when the
live city is unavailable. The title and film have sound and skip controls.
Escape returns from the title screen to the homepage or skips a playing
film. Back from a work detail restores the previous scroll position.

`/braindance` plays a recorded night in the city on desktop. Open it from
the title screen or with `jackin` in the console.

## Sound

The S4's engine in the film and in the drive is cut from "2018 Audi S5 B9 X FI
Exhaust" by [FiExhaust](https://www.youtube.com/watch?v=JZkM1eOLEFA), taken from
[Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Audi_S5_with_Fi_Exhaust_-_engine_and_exhaust_sound_(YouTube_JZkM1eOLEFA).opus)
and used under [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). It is
edited: filtered, levelled, and rebuilt at other engine speeds by
`src/lib/engine-grains.js`.

## Notes

Every claim on the site is meant to be checkable against a repository, a live
site, or the GitHub API. `docs/PROJECT_CONTEXT.md` records that audit, including
what was removed for failing it. Read it before editing any copy.

Two house rules that are easy to break by accident: no em dashes anywhere, and
no invented telemetry. The deck's status bar reports which entry and how many;
the introductory film is labelled as fan art.
