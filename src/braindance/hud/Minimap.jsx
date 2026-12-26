// src/braindance/hud/Minimap.jsx: where the recording is, from above.
//
// Top right, as a game has it: the city's map (baked from the kit when the
// braindance started, src/braindance/minimap.js) turned so the camera's
// view points up, the road the car drives in the recording, the car, the
// camera's cone, and a mark for every clue in this stretch of the
// recording on any layer, in its layer's colour. Drawn on a canvas in an
// animation frame of its own. In free roam the map is the whole city's
// (the engine's `map` is then), the recording's road is left off, the
// arrow is the S4 wherever the player has left it and the middle of the
// map is the player: the chase camera behind the car, or the eye on foot.
import React, { useEffect, useRef } from "react";
import { bd, set, useBd } from "../store";
import { LAYER_COLORS } from "../layers";
import { CLUES } from "../../data/braindance";

const SIZE = 196;
const SCALE = 0.62; // canvas pixels a map pixel (the map is 2 pixels a metre)
const found = (id) => bd.found.includes(id);
const total = CLUES.filter((c) => !c.secret).length;

export default function Minimap({ engineRef }) {
  const ref = useRef(null);
  const state = useBd();

  useEffect(() => {
    const canvas = ref.current;
    const e = engineRef.current;
    if (!canvas || !e) return undefined;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = SIZE * dpr;
    canvas.height = SIZE * dpr;
    const ctx = canvas.getContext("2d");
    // (Here and not at each drawing, where it had the page's styles worked
    // out again every frame.)
    ctx.font = "600 11px 'JetBrains Mono Variable', monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    const recorded = e.map;
    const road = e.parts.city.road;
    const path = new Path2D();
    for (let u = 0; u <= road.length; u += 3) {
      const p = road.pointAt(u);
      const x = (p.x - recorded.bounds.x0) * recorded.ppm;
      const y = (p.z - recorded.bounds.z0) * recorded.ppm;
      if (u === 0) path.moveTo(x, y);
      else path.lineTo(x, y);
    }
    const css = (c) => `#${c.getHexString()}`;
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      if (!bd.hud) return;
      const map = e.map;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, SIZE, SIZE);
      ctx.save();
      ctx.beginPath();
      ctx.arc(SIZE / 2, SIZE / 2, SIZE / 2 - 1, 0, Math.PI * 2);
      ctx.clip();
      ctx.fillStyle = "#070a1c";
      ctx.fillRect(0, 0, SIZE, SIZE);
      // The world, turned so the camera looks up the canvas. The camera's
      // yaw is atan2(dx, dz); "up" on the map is -z.
      const cx = (bd.camera.x - map.bounds.x0) * map.ppm;
      const cz = (bd.camera.z - map.bounds.z0) * map.ppm;
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate(bd.camera.yaw - Math.PI);
      ctx.scale(SCALE, SCALE);
      ctx.translate(-cx, -cz);
      ctx.drawImage(map.canvas, 0, 0);
      if (map === recorded) {
        ctx.strokeStyle = "rgba(252,238,10,0.55)";
        ctx.lineWidth = 3;
        ctx.setLineDash([6, 6]);
        ctx.stroke(path);
        ctx.setLineDash([]);
      }
      // In free roam, the way to whoever is looked for; and a gig's places.
      const way = bd.roam !== "off" && bd.guided && e.roam?.leads?.way;
      if (way && bd.lead.shown) {
        ctx.lineJoin = ctx.lineCap = "round";
        for (const [colour, wide] of [["#04050f", 17], ["#fcee0a", 9]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = wide;
          ctx.beginPath();
          for (let i = way.i; i < way.pts.length; i += 3) ctx.lineTo((way.pts[i].x - map.bounds.x0) * map.ppm, (way.pts[i].z - map.bounds.z0) * map.ppm);
          ctx.stroke();
        }
      }
      for (const n of bd.roam !== "off" ? bd.job.nodes : []) {
        if (n.done) continue;
        ctx.save();
        ctx.translate((n.x - map.bounds.x0) * map.ppm, (n.z - map.bounds.z0) * map.ppm);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = "#04050f";
        ctx.fillRect(-14, -14, 28, 28);
        ctx.fillStyle = "#27dcf2";
        ctx.fillRect(-9, -9, 18, 18);
        ctx.restore();
      }
      // Clues in this stretch.
      for (const c of bd.roam !== "off" && bd.layer === "visual" ? [] : e.scanner.activeNow()) {
        const x = (c.at.x - map.bounds.x0) * map.ppm;
        const y = (c.at.z - map.bounds.z0) * map.ppm;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI / 4);
        ctx.fillStyle = found(c.id) ? "rgba(236,234,228,0.35)" : css(LAYER_COLORS[c.layer]);
        ctx.fillRect(-7, -7, 14, 14);
        ctx.restore();
      }
      // The car.
      const kx = (bd.car.x - map.bounds.x0) * map.ppm;
      const kz = (bd.car.z - map.bounds.z0) * map.ppm;
      ctx.save();
      ctx.translate(kx, kz);
      ctx.rotate(Math.PI - bd.car.heading);
      ctx.fillStyle = "#eceae4";
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(8, 10);
      ctx.lineTo(0, 5);
      ctx.lineTo(-8, 10);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
      ctx.restore();
      // The camera: the middle, looking up.
      ctx.save();
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.fillStyle = "rgba(46,230,200,0.3)";
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 58, -Math.PI / 2 - 0.5, -Math.PI / 2 + 0.5);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "#2ee6c8";
      ctx.beginPath();
      ctx.arc(0, 0, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      // Whoever is looked for: where they are, or the ring's edge that way.
      if (bd.roam !== "off" && bd.lead.shown && bd.lead.at) {
        const dx = (bd.lead.at[0] - bd.camera.x) * map.ppm * SCALE;
        const dz = (bd.lead.at[2] - bd.camera.z) * map.ppm * SCALE;
        const a = bd.camera.yaw - Math.PI;
        const [x, y] = [dx * Math.cos(a) - dz * Math.sin(a), dx * Math.sin(a) + dz * Math.cos(a)];
        const k = Math.min(1, (SIZE / 2 - 12) / Math.max(1, Math.hypot(x, y)));
        ctx.beginPath();
        ctx.arc(SIZE / 2 + x * k, SIZE / 2 + y * k, 8, 0, Math.PI * 2);
        ctx.fillStyle = "#fcee0a";
        ctx.fill();
        ctx.lineWidth = 3;
        ctx.strokeStyle = "#04050f";
        ctx.stroke();
      }
      // North.
      ctx.save();
      ctx.translate(SIZE / 2, SIZE / 2);
      ctx.rotate(bd.camera.yaw - Math.PI);
      ctx.fillStyle = "#fcee0a";
      ctx.translate(0, -(SIZE / 2 - 12));
      ctx.rotate(-(bd.camera.yaw - Math.PI));
      ctx.fillText("N", 0, 0);
      ctx.restore();
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engineRef]);

  const n = state.found.filter((id) => CLUES.find((c) => c.id === id && !c.secret)).length;
  return (
    <div className="bd-minimap" data-bd-ui="">
      <canvas ref={ref} style={{ width: SIZE, height: SIZE }} aria-hidden="true" />
      {state.roam === "off" && <button type="button" className="bd-gigs" onClick={() => set({ journal: !bd.journal, help: false })}>
        <span className="bd-gigs-n">{n}</span>
        <span className="bd-dim">/ {total} clues</span>
        <span className="bd-gigs-key">J</span>
      </button>}
    </div>
  );
}
