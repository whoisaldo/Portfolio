// src/front/pages.js: the pages of this shell that are files of their own,
// and which of them an address is on, so that one can be asked for before
// the reader is there: with the shell when the visit starts on it (Root.jsx),
// or as a link to it is reached for (Front.jsx).
import { part } from "../lib/part";

export const BlogPost = part(() => import("./BlogPost"));
export const ReadPost = part(() => import("./ReadPost"));
export const WorkPage = part(() => import("./WorkPage"));
export const PrivateBlog = part(() => import("./private/PrivateBlog"));

const PAGES = [[/^\/blog\/./, BlogPost], [/^\/read\/./, ReadPost], [/^\/work\/./, WorkPage], [/^\/privateblog(\/|$)/, PrivateBlog]];

/** Starts on the page at `pathname`, if it is one of these. */
export const askForPage = (pathname) => PAGES.find(([at]) => at.test(pathname))?.[1].ask();
