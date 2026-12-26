// src/shells.js: the site's two halves (Root.jsx), each in a file of its own,
// and which of them an address is in.
import { oldHashes } from "./data/site";
import { askForPage } from "./front/pages";
import { part } from "./lib/part";

export const App = part(() => import("./App.jsx"));
export const Front = part(() => import("./front/Front.jsx"));

export function isFront(pathname) {
  const path = pathname.replace(/\/+$/, "") || "/";
  return (
    path === "/" || path === "/blog" || path.startsWith("/blog/") ||
    path === "/privateblog" || path.startsWith("/privateblog/") ||
    path.startsWith("/work/") || path.startsWith("/read/")
  );
}

/** A link from when the playground was at "/", to one of its sections. */
export const isOldLink = ({ pathname, hash }) => pathname === "/" && oldHashes.includes(hash.slice(1));

/** The code for the page at `location`, asked for before anything is drawn
 *  (main.jsx). Resolves when it is in. */
export const arrive = (location) =>
  isFront(location.pathname) && !isOldLink(location) ? Promise.all([Front.ask(), askForPage(location.pathname)]) : App.ask();
