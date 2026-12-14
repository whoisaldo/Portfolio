// Ink and screentone marks for the full-bleed plates. Make each tile once,
// including the offset row. A camera move never changes its print size.
import { BLACK, WHITE, TAU, poly, seed } from "./ink.js";

let dots;
export function screen(g, x, y, w, h, alpha = 0.28, pitch = 12) {
  if (!dots) {
    dots = document.createElement("canvas");
    dots.width = dots.height = 32;
    const ink = dots.getContext("2d");
    ink.fillStyle = BLACK;
    for (const p of [8, 24]) {
      ink.beginPath();
      ink.arc(p, p, 6, 0, TAU);
      ink.fill();
    }
  }
  const spacing = Math.max(6, pitch);
  const matrix = g.createPattern(dots, "repeat");
  matrix.setTransform(new DOMMatrix().scale(spacing / 32));
  g.save();
  g.fillStyle = matrix;
  g.globalAlpha *= alpha;
  g.fillRect(x, y, w, h);
  g.restore();
}

// A ragged cut across the gutter. The fibres stay still on the paper.
export function rake(g, x, y, length, width, angle, color = BLACK, variation = 1) {
  g.save();
  g.translate(x, y);
  g.rotate(angle);
  g.scale(length, width);
  g.fillStyle = color;
  g.beginPath();
  g.moveTo(0, 0.18);
  g.lineTo(0.96, -0.22);
  g.lineTo(0.84, 0.12);
  g.lineTo(0.08, 0.38);
  for (let i = 0; i < 58; i++) {
    const a = seed(i + variation) * 0.94;
    const b = seed(i + variation + 74) - 0.5;
    const u = (seed(i + 615) ** 3 + 0.42) * 0.16;
    const v = seed(i + 221) ** 3 * 0.14 + 0.022;
    g.moveTo(a - u, b + v + 0.083);
    g.lineTo(a + u, b - v - 0.05);
    g.lineTo(a + u * 0.32, b - v + 0.17);
    g.lineTo(a - u * 0.52, b + v + 0.08);
  }
  g.fill();
  g.restore();
}

export function flecks(g, x, y, r, phase, amount, color = WHITE) {
  g.save();
  g.translate(x, y);
  g.scale(r, r);
  g.fillStyle = color;
  g.beginPath();
  for (let i = 0; i < amount; i++) {
    const a = seed(i + 432) * TAU;
    const d = (0.04 + seed(i + 17) * 0.96) * (0.43 + phase * 0.8);
    const dx = Math.cos(a),
      dy = Math.sin(a);
    const p = dx * d,
      q = dy * d;
    const u = 0.002 + 0.038 * seed(i + 93) ** 6;
    g.moveTo(p + u, q);
    g.lineTo(p - u * 0.6, q + u * 0.84);
    g.lineTo(p - u, q - u * 0.42);
    g.lineTo(p + dx * u * 3, q + dy * u * 3);
  }
  g.fill();
  g.restore();
}

export function gutter(g, edge, border) {
  g.save();
  poly(g, BLACK, edge);
  g.lineWidth = border;
  g.strokeStyle = BLACK;
  g.stroke();
  g.clip();
}
