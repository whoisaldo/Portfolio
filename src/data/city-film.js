// src/data/city-film.js: the drive down Night City's main street, as a silent
// loop, for the homepage. It was filmed in the playground's own city, from
// 1.8 m over the middle of the northbound lane at 60 km/h, and its last frame
// runs on into its first. `tall` is the same drive framed for a phone held
// upright, not a crop of `wide`. Each entry has the shape of a project's
// `film` (src/data/projects.js), and its poster is the loop's exact first
// frame. `vanishing` is where the road meets the horizon, as a share of the
// frame's width and height, which stays put for the whole loop.
import wideWebm from "../assets/NightCity/DriveWide.webm";
import wideMp4 from "../assets/NightCity/DriveWide.mp4";
import tallWebm from "../assets/NightCity/DriveTall.webm";
import tallMp4 from "../assets/NightCity/DriveTall.mp4";
import { img } from "./images";

const title = "Driving through Night City";
const alt = "A drawn city street at night, seen from the middle of the road. Neon signs and tall buildings line both sides, a yellow crosswalk lies ahead, and a full moon hangs at the far end.";

export const cityFilm = {
  wide: { webm: wideWebm, mp4: wideMp4, poster: img("NightCity/DriveWidePoster"), width: 1920, height: 1080, vanishing: [0.5, 0.44], title, alt },
  tall: { webm: tallWebm, mp4: tallMp4, poster: img("NightCity/DriveTallPoster"), width: 1080, height: 1920, vanishing: [0.5, 0.4], title, alt },
};
