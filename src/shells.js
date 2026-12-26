// src/shells.js: the site's two halves (Root.jsx), each in a file of its own,
// and which of them an address is in.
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

/** The code for the page at `pathname`, asked for before anything is drawn
 *  (main.jsx). Resolves when it is in. */
export const arrive = (pathname) => (isFront(pathname) ? Promise.all([Front.ask(), askForPage(pathname)]) : App.ask());
