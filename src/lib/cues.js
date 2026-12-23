// src/lib/cues.js: the song's timeline, in seconds of the audio file.
//
// The intro is choreographed to the track at public/audio/ambient.m4a rather
// than to a stopwatch, so every visual beat below is a measurement of that
// file, not a guess. They were read off the waveform on 2026-09-16 (full-band
// and bass RMS at 10ms resolution, see the note at the bottom) and if the
// track is ever replaced, every number here has to be measured again.
//
// Since 2026-12-22 the film is cut on the song's beats: the times are in
// intro-cut.js, and what is here are the names the rest of the site has for
// them.
//
// One file, all the numbers. The cinematic, the synthesised car sounds and
// the volume duck all import from here, so moving a cue moves everything that
// hangs off it.

import { CUT } from "./intro-cut.js";

// The first cut begins just before the opening swell. The encore joins
// the last beat of the chase with time to look up before the drums.
export const SONG_START = CUT.open;
export const SHORT_START = CUT.chased;
export const startOfCut = (mode) => mode === "short" ? SHORT_START : SONG_START;

// The two synth phrases start on the train and inside the shard.
// The hands meet during the break, before the vocal comes in.
export const RAIL = CUT.rail;
export const GLANCE = CUT.david;
export const SMILE = CUT.lucy;
export const TOSS = CUT.toss;
export const SHARD = CUT.shard;
export const DIVE = CUT.dive;
export const PURSUIT = CUT.pursuit;
export const REACH = CUT.reach;
export const LINK = CUT.link;
export const ALIGN = CUT.align;
export const LUCY = CUT.eye;
export const PLANT = CUT.plant;
export const CHROME = CUT.spine;
// The implant fires from the base of the neck up, then the vocal
// pickup releases the first stride. Each light has a matching relay.
export const RELAYS = CUT.relays;
export const SPRINT = CUT.run;
// Read from the newest exposure to the oldest. Shared by the running
// drawings, the impact cut and the instanced S4 in the live scene.
export const TRAIL = ["#00fff2", "#49ff24", "#fff400", "#ff6815", "#ff0a76", "#7142ff"];
export const EXTEND = CUT.stretch;
export const LUNGE = CUT.lunge;
export const CITY_IN = CUT.city;
export const EYE_SLASH = CITY_IN - 0.15;
export const IGNITION = CUT.roll;
export const DAVID = CUT.stop;

/** The drums enter at 30.10s. The car launches on this frame. */
export const DROP = CUT.drop;
export const LIVE_S4 = DROP + 0.32;

/** The first kick lands at 30.85s: a light pulse and the hardest shake. */
export const KICK = CUT.title;

/** The car reaches its apex and starts powering away. */
export const WIPE_START = CUT.slide;

/** Let the drift establish the street before any portfolio content enters. */
export const HANDOFF = CUT.roof;
export const HERO_IN = CUT.words;

/** The S4 recedes toward its curb. End the Doppler effect here. */
export const CAR_GONE = CUT.words + 0.5;

/** The same city is now the portfolio backdrop. Release the intro here,
 *  after the car has left and the page has finished arriving. */
export const REVEAL = CUT.end;

/** The chorus, for anyone who wants to time something to it later. */
export const CHORUS = 61.07;

/** Playback gain multipliers on top of the reader's own volume. The intro
 *  runs hot; once the site is up the track drops to being a bed. The reader's
 *  volume default (0.55) times CRUISE_GAIN is exactly the level the site
 *  played at before the intro existed. */
export const INTRO_GAIN = 1.5;
export const CRUISE_GAIN = 1.0;

/** How long the duck takes after the reveal. */
export const DUCK_SECONDS = 2.5;

/** How long the track takes to leave when the reader steps out of the
 *  cinematic: across to the plain version, or back out to the door. Long
 *  enough to read as a fade rather than a cut, short enough to be gone by the
 *  time whatever they asked for has finished arriving. */
export const LEAVE_SECONDS = 0.8;

// Measurement notes, so they do not have to be redone from scratch:
//   full-band RMS steps from -26 dB to -15 dB at 30.10s (hats and snare in),
//   bass steps to -14 dB at 30.85s (first kick), bass exceeds -10 dB at
//   61.07s (chorus), and the big second drop lands at 100.12s after a rest
//   whose floor is at 98.73s. The intro phrases swell at 1.25, 9.0, 16.75 and
//   24.6s. Drums enter mid-phrase, which is the song's own idea.
