// src/front/sticker-board.js: the arithmetic and the words behind "Leave a
// sticker" (src/front/StickerBoard.jsx). Pure, so it is tested on its own:
// which kinds there are, where on the lid a point falls and where a
// sticker is drawn, a sticker's tilt and a random spot, what the backend's board is read as, the order the
// stickers are drawn in, and the line under the sheet after each outcome.
// The backend's side is the contract's section 1 (GET and POST /stickers).

export const KINDS = ["lgtm", "ship-it", "works", "hello", "ok", "star", "heart", "coffee", "cars", "wave"];

/** Each one's spoken name on the sheet. */
export const NAMES = {
  lgtm: "LGTM",
  "ship-it": "Ship it",
  works: "Works on my machine",
  hello: "Hello, world",
  ok: "200 OK",
  star: "Star",
  heart: "Heart",
  coffee: "Coffee",
  cars: "Nice cars",
  wave: "Wave",
};

// The backend takes a sticker's centre anywhere from 0.05 to 0.95 of the
// lid on both axes, and refuses anything outside that. The page keeps it
// further in, so a sticker sits wholly on the lid: a sticker put on is
// moved into this range before it is sent, and one from the backend that
// is nearer an edge is drawn at the nearest point in it.
const LO = 0.05;
const HI = 0.95;
export const ON_LID = { x: [0.08, 0.92], y: [0.12, 0.88] };
const TILT = 12;

export const FIRST_LINE = "Pick a sticker and put it on the lid. It stays for everyone.";
export const OFFLINE_LINE = "The sticker board is offline right now.";
const FAILED_LINE = "That didn't stick. Try again.";
const LAST_LINE = "That's your three for today.";
// A 429 that does not say why, which the contract never sends.
const LIMIT_LINE = "No more stickers today.";

const clamp = (n, [lo, hi]) => Math.min(hi, Math.max(lo, n));
const round = (n) => Math.round(n * 10000) / 10000;

/** Where the point (px, py) falls on the lid whose box is `box` ({ left,
 *  top, width, height }, the same coordinates), as the contract's x and y:
 *  fractions of the lid's width and height, moved in to ON_LID. */
export function lidPoint(px, py, box) {
  return {
    x: round(clamp((px - box.left) / box.width, ON_LID.x)),
    y: round(clamp((py - box.top) / box.height, ON_LID.y)),
  };
}

/** Where a sticker is drawn: its own place, or the nearest point in ON_LID
 *  if it is nearer an edge than that. */
export function drawnAt({ x, y }) {
  return { x: clamp(x, ON_LID.x), y: clamp(y, ON_LID.y) };
}

/** A sticker's rotation: a whole number of degrees from -12 to 12. */
export function tiltOf(random = Math.random) {
  return Math.min(TILT, Math.floor(random() * (2 * TILT + 1)) - TILT);
}

/** A random spot in ON_LID for a sticker put on from the keyboard. */
export function randomSpot(random = Math.random) {
  const at = ([lo, hi]) => round(lo + random() * (hi - lo));
  return { x: at(ON_LID.x), y: at(ON_LID.y) };
}

const inRange = (n, lo, hi) => typeof n === "number" && Number.isFinite(n) && n >= lo && n <= hi;

/** One sticker from the backend, or null if it is not one. */
function readSticker(s) {
  if (!s || typeof s !== "object" || !KINDS.includes(s.kind)) return null;
  if (!inRange(s.x, LO, HI) || !inRange(s.y, LO, HI) || !inRange(s.r, -15, 15)) return null;
  return { id: String(s.id), kind: s.kind, x: s.x, y: s.y, r: s.r, at: typeof s.at === "string" ? s.at : "" };
}

/** GET /stickers's body as { stickers, total }, the stickers in the order
 *  they are drawn; null when it is not the contract's shape. A sticker that
 *  is not one is left out. */
export function readBoard(body) {
  if (!body || !Array.isArray(body.stickers) || !Number.isInteger(body.total) || body.total < 0) return null;
  return { stickers: ordered(body.stickers.map(readSticker).filter(Boolean)), total: body.total };
}

/** The stickers oldest first, the way they were placed, so a newer one is
 *  drawn over an older. The backend sends them that way; this keeps it so
 *  whatever comes, and keeps the given order between two at the same time
 *  or without one. */
export function ordered(stickers) {
  const time = (s) => {
    const t = Date.parse(s.at);
    return Number.isNaN(t) ? Infinity : t;
  };
  return stickers
    .map((s, i) => ({ s, i, t: time(s) }))
    .sort((a, b) => (a.t === b.t ? a.i - b.i : a.t < b.t ? -1 : 1))
    .map(({ s }) => s);
}

/**
 * What a POST /stickers answer means: `keep`, whether the sticker stays on
 * the lid; `closed`, whether the sheet is done for today; and the line
 * under it. `status` is 0 when no answer came at all.
 */
export function afterPost(status, body) {
  if (status === 201) {
    const left = body?.left;
    if (!Number.isInteger(left)) return { keep: true, closed: false, line: "Stuck." };
    if (left <= 0) return { keep: true, closed: true, line: LAST_LINE };
    return { keep: true, closed: false, line: `Stuck. ${left} more today.` };
  }
  if (status === 429) {
    const said = typeof body?.error === "string" && body.error.trim() ? body.error.trim() : LIMIT_LINE;
    return { keep: false, closed: true, line: said };
  }
  return { keep: false, closed: false, line: FAILED_LINE };
}
