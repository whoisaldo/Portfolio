// src/braindance/hud/Rearview.jsx: the frame of the rear-view screen.
//
// While the two bikers are on the S4's tail a six-sided glass hangs at the
// top of the picture with them in it. The picture inside is drawn on the
// city's own canvas (roam/rear.js); this is what stands round it: the line,
// a plate that says who is behind, each rider's name under his bike, and
// along the foot the bars of a parking sensor, one row a side, that close in
// on the distance as they do. All of it is moved by the frame's own figures
// (rear.read), never by React.
import React, { useEffect, useRef } from "react";
import { useBd } from "../store";
import { ROAM } from "../roam/words";
import { BARS, OUTLINE, REAR, barsLit, dropAt } from "../roam/rear-shape";
import "./rearview.css";

const line = (points) => points.map(([x, y]) => `${x},${y}`).join(" ");
const ends = [[OUTLINE[4], OUTLINE[5], OUTLINE[0]], [OUTLINE[1], OUTLINE[2], OUTLINE[3]]];
const MIDDLE = REAR.width / 2;

export default function Rearview({ engineRef }) {
  const state = useBd();
  const rootRef = useRef(null);
  const farRef = useRef(null);
  useEffect(() => {
    let raf = 0;
    let out = -1;
    let far = "";
    const lit = [-1, -1];
    const names = [...rootRef.current.querySelectorAll(".bd-rear-name")];
    const rows = [...rootRef.current.querySelectorAll(".bd-rear-bars")];
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const read = engineRef.current?.roam?.bikers.rear.read;
      const root = rootRef.current;
      if (!read || !root) return;
      if (read.out !== out) {
        out = read.out;
        root.style.visibility = out ? "visible" : "hidden";
        root.style.transform = `translate(-50%, ${dropAt(out)}px)`;
      }
      if (!out) return;
      const metres = read.near > 98 ? "--" : String(Math.round(read.near)).padStart(2, "0");
      if (metres !== far) farRef.current.textContent = far = metres;
      read.sides.forEach((gap, side) => {
        const n = barsLit(gap);
        if (n === lit[side]) return;
        lit[side] = n;
        for (let i = 0; i < BARS; i++) rows[side].children[i].classList.toggle("is-lit", i < n);
      });
      read.across.forEach((at, i) => {
        names[i].style.opacity = at > 0.1 && at < 0.9 ? 1 : 0;
        names[i].style.transform = `translate(${(at * REAR.width).toFixed(1)}px, 0)`;
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engineRef]);
  return (
    <div ref={rootRef} className="bd-rear" style={{ width: REAR.width, height: REAR.height, visibility: "hidden" }}>
      <p className="sr-only" role="status">{state.chase ? ROAM.behind : ""}</p>
      <svg viewBox={`0 0 ${REAR.width} ${REAR.height}`} aria-hidden="true">
        <polygon className="bd-rear-ink" points={line(OUTLINE)} />
        <polygon className="bd-rear-line" points={line(OUTLINE)} />
        {ends.map((points, i) => (
          <polyline key={i} className="bd-rear-end" points={line(points)} />
        ))}
        <polygon className="bd-rear-plate" points="112,8 308,8 298,30 122,30" />
        <text className="bd-rear-who" x={MIDDLE} y="23.5" textAnchor="middle">{ROAM.behind}</text>
        <polygon className="bd-rear-foot" points="42,154 378,154 364,176 56,176" />
        {[-1, 1].map((side) => (
          <g key={side} className="bd-rear-bars">
            {Array.from({ length: BARS }, (_, i) => {
              // From the outer end in, each a little taller than the last.
              const x = MIDDLE + side * (150 - i * 17);
              const tall = 5 + i;
              return <polygon key={i} className={i > 4 ? "is-near" : i > 2 ? "is-close" : ""} points={line([[x, 172 - tall], [x - side * 12, 172 - tall], [x - side * 8, 172], [x + side * 4, 172]])} />;
            })}
          </g>
        ))}
        <text className="bd-rear-far" x={MIDDLE} y="173" textAnchor="middle"><tspan ref={farRef}>00</tspan> m</text>
        {ROAM.riders.map((name) => (
          <g key={name} className="bd-rear-name">
            <path d="M-4 131h8l-4 -6z" />
            <text y="142" textAnchor="middle">{name}</text>
          </g>
        ))}
        <text className="bd-rear-tag" x="40" y="35">{ROAM.rear}</text>
      </svg>
    </div>
  );
}
