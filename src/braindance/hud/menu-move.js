// src/braindance/hud/menu-move.js: which thing on the play menu is next, for
// the arrows and for a controller's stick. No DOM, so the tests can hold it.

/**
 * The nearest of `boxes` ({ x, y, w, h }) from `from` in a direction: 0 for
 * nothing there. `dx`, `dy`: one of them 1 or -1. What lies straight that way
 * is nearer than what is off to a side.
 */
export function nextOf(boxes, from, dx, dy) {
  const a = boxes[from];
  if (!a) return boxes.length ? 0 : -1;
  const mid = (b) => [b.x + b.w / 2, b.y + b.h / 2];
  const [ax, ay] = mid(a);
  let best = from;
  let least = Infinity;
  boxes.forEach((b, i) => {
    if (i === from) return;
    const [bx, by] = mid(b);
    // Past its edge that way, and not only its middle.
    const along = dx ? (dx > 0 ? b.x - (a.x + a.w) : a.x - (b.x + b.w)) : dy > 0 ? b.y - (a.y + a.h) : a.y - (b.y + b.h);
    if (along < -4) return;
    const across = dx ? Math.max(0, Math.abs(by - ay) - (a.h + b.h) / 2) : Math.max(0, Math.abs(bx - ax) - (a.w + b.w) / 2);
    const off = dx ? Math.abs(by - ay) : Math.abs(bx - ax);
    const far = along + across * 3 + off * 0.2;
    if (far < least) [best, least] = [i, far];
  });
  return best;
}
