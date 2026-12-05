// src/front/hello.js: what the browser's console says to someone who opens
// it on the homepage. Said once a page load.
export const REPO = "https://github.com/whoisaldo/Portfolio";
export const PLAYGROUND_URL = "https://aliyounes.dev/playground";

export const LINES = [
  "Hi, I'm Ali. You opened the console, so here is the short version.",
  `The city behind this site is at ${PLAYGROUND_URL}`,
  `The code is at ${REPO}`,
  "Type us-west-2 on the homepage.",
];

/** console.log's arguments: the four lines, the first sentence in volt on
 *  the page's dark and the rest plain. */
export function hello() {
  const [first, ...rest] = LINES;
  const cut = first.indexOf(".") + 1;
  return [
    `%c${first.slice(0, cut)}%c${first.slice(cut)}\n${rest.join("\n")}`,
    "color:#fcee0a;background:#0a0a0c;font-weight:600;padding:1px 4px",
    "",
  ];
}
