import wide from "../../assets/Intro/night-wide.webp";
import wideAvif from "../../assets/Intro/night-wide.avif";
import square from "../../assets/Intro/night-square.webp";
import squareAvif from "../../assets/Intro/night-square.avif";
import portrait from "../../assets/Intro/night-portrait.webp";
import portraitAvif from "../../assets/Intro/night-portrait.avif";

// Keep the router's early request and <picture> on the same source.
// These are URLs only. No drawing is requested for the plain homepage.
export const covers = [
  { media: "(max-aspect-ratio: 3/5)", src: portrait, avif: portraitAvif, width: 852, height: 1846 },
  { media: "(max-aspect-ratio: 5/4)", src: square, avif: squareAvif, width: 1254, height: 1254 },
];
export const defaultCover = wide;
export const defaultCoverAvif = wideAvif;
const landscape = { src: wide, avif: wideAvif, width: 1672, height: 941 };
export const coverLayout = () => covers.find(({ media }) => window.matchMedia(media).matches) ?? landscape;
export const currentCover = () => coverLayout().src;
export const currentCoverAvif = () => coverLayout().avif;
