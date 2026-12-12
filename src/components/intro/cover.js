import wide from "../../assets/Intro/night-wide.webp";
import square from "../../assets/Intro/night-square.webp";
import portrait from "../../assets/Intro/night-portrait.webp";

// Keep the router's early request and <picture> on the same source.
// These are URLs only. No drawing is requested for the plain homepage.
export const covers = [
  { media: "(max-aspect-ratio: 3/5)", src: portrait, width: 852, height: 1846 },
  { media: "(max-aspect-ratio: 5/4)", src: square, width: 1254, height: 1254 },
];
export const defaultCover = wide;
const landscape = { src: wide, width: 1672, height: 941 };
export const coverLayout = () => covers.find(({ media }) => window.matchMedia(media).matches) ?? landscape;
export const currentCover = () => coverLayout().src;
