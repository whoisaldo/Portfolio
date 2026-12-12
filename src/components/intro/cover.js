import wide from "../../assets/Intro/night-wide.webp";
import square from "../../assets/Intro/night-square.webp";
import portrait from "../../assets/Intro/night-portrait.webp";

// Keep the router's early request and <picture> on the same source.
// These are URLs only. No drawing is requested for the plain homepage.
export const covers = [
  { media: "(max-aspect-ratio: 3/5)", src: portrait },
  { media: "(max-aspect-ratio: 5/4)", src: square },
];
export const defaultCover = wide;
export const currentCover = () => covers.find(({ media }) => window.matchMedia(media).matches)?.src ?? wide;
