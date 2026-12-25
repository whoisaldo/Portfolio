// src/lib/intro-cut.js: the intro's cut, on the song's own beats.
//
// public/audio/ambient-intro.m4a is 125.00 BPM from end to end: a beat every
// 0.48 s, one of them at 1.48. (Measured 2026-12-22 from its onsets, on the
// whole file and on either half of it alone.) So a cut is a beat's number and
// not a time read off a waveform, and the picture and the sound are both cut
// here. Seconds of the song, as everything in the film is.
export const BEAT = 0.48;
/** Beat `n`: 0 is the first of the train. Halves and quarters are welcome. */
export const beat = (n) => Math.round((1.48 + n * BEAT) * 1000) / 1000;

export const CUT = {
  /** The title screen tears away. */
  open: 0.65,
  /** The train is coming; it goes by the lens; and it is past. */
  rail: 1.28,
  pass: beat(3),
  /** Two name cards, each on the first beat of its phrase. */
  david: beat(4),
  lucy: beat(8) + 0.06,
  /** The chip off her finger, turning, and into the red with it. */
  toss: beat(12),
  shard: beat(13) + 0.05,
  dive: 8.97,
  pursuit: beat(19.5),
  /** The hands, then nothing at all, then the two faces. */
  reach: 12.83,
  link: 14.04,
  align: beat(30),
  /** The moon in her eye, the shoe in the rain, the spine. */
  eye: beat(32),
  plant: beat(34),
  spine: beat(35),
  /** The implant's lights, neck upward, on the half beats: they are counted. */
  relays: [35, 35.5, 36, 36.5, 37, 37.5].map(beat),
  /** He goes: one beat from the side, half of one stretched, half head on. */
  run: beat(38),
  stretch: beat(39),
  lunge: beat(39.5),
  /** The crew, from the top of a phrase: a beat each, and the last four across
   *  the beat, three quarters of one each. (Half of one was too quick to read
   *  a name and see a face.) */
  crew: { maine: beat(40), dorio: beat(41), rebecca: beat(42), kiwi: beat(43), pilar: beat(44), faraday: beat(45), smasher: beat(45.75), talia: beat(46.5), d: beat(47.25) },
  /** Down into the city past the Trauma Team, under the train. */
  city: beat(48),
  flyer: beat(49),
  under: beat(51),
  /** The S4, already moving: at the lens, beside its wheel, chased. */
  roll: beat(52),
  beside: beat(54),
  chased: beat(56),
  /** His eye, and everything stops for it. */
  stop: beat(58),
  /** The drums, the Sandevistan; the kick, and the name of the place. */
  drop: 30.08,
  title: beat(61),
  /** Through it, sideways; the city's screens; the two on the roof. */
  slide: beat(63),
  screens: beat(65),
  roof: beat(67),
  /** The page's own words come up over the last of it. */
  words: beat(68),
  end: beat(71),
};
