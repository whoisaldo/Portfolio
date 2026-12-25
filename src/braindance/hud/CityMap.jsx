// src/braindance/hud/CityMap.jsx: the whole city, and everybody in it.
//
// Tab puts it up and takes it away, and the city waits. The map is the
// minimap's own ground (minimap.js), north up, with the player on it, the way
// to whoever the guide leads to, and everybody by their face, greyed once
// found. Beside it the same people as a list. Choosing one, on either, is
// choosing who to be led to; and anybody can be driven to at once.
import React, { useEffect, useRef, useState } from "react";
import { bd, set, useBd } from "../store";
import { CAST, STOPS } from "../roam/people";
import { ROAM, SHOP, STREET } from "../roam/words";
import { GIGS } from "../roam/jobs";
import Face from "./Face";
import { Chapters } from "./Story";

const VIEW = { x0: -118, x1: 492, z0: -768, z1: 62 }; // metres: all there is to find

export default function CityMap({ engineRef }) {
  const state = useBd();
  const ref = useRef(null);
  const panel = useRef(null);
  const [over, setOver] = useState(null);
  const open = state.atlas === true && state.roam !== "off";
  const chosen = over ?? state.goal;

  useEffect(() => {
    if (!open) return undefined;
    panel.current?.querySelector(".is-goal .bd-atlas-who, .bd-atlas-who")?.focus({ preventScroll: true });
    const canvas = ref.current;
    const ctx = canvas.getContext("2d");
    let raf = 0;
    const draw = () => {
      raf = requestAnimationFrame(draw);
      const e = engineRef.current;
      if (!e) return;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const [w, h] = [canvas.clientWidth, canvas.clientHeight];
      if (canvas.width !== Math.round(w * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      const map = e.map;
      const k = Math.min(w / (VIEW.x1 - VIEW.x0), h / (VIEW.z1 - VIEW.z0));
      const ox = (w - (VIEW.x1 - VIEW.x0) * k) / 2 - VIEW.x0 * k;
      const oz = (h - (VIEW.z1 - VIEW.z0) * k) / 2 - VIEW.z0 * k;
      const at = (x, z) => [x * k + ox, z * k + oz];
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.fillStyle = "#070a1c";
      ctx.fillRect(0, 0, w, h);
      const [mx, mz] = at(map.bounds.x0, map.bounds.z0);
      ctx.drawImage(map.canvas, mx, mz, (map.canvas.width / map.ppm) * k, (map.canvas.height / map.ppm) * k);
      // The way: ink, and the page's yellow in it.
      const way = e.roam?.leads?.way;
      if (way) {
        ctx.lineJoin = ctx.lineCap = "round";
        for (const [colour, wide] of [["#04050f", 9], ["#fcee0a", 4.5]]) {
          ctx.strokeStyle = colour;
          ctx.lineWidth = wide;
          ctx.beginPath();
          for (let i = way.i; i < way.pts.length; i += 2) ctx.lineTo(...at(way.pts[i].x, way.pts[i].z));
          ctx.stroke();
        }
      }
      // The player: the way they face.
      const p = e.roam?.player;
      if (p) {
        const [x, y] = at(p.x, p.z);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(Math.PI - (bd.roam === "walk" ? e.roam.walker.yaw : e.roam.car.heading));
        ctx.beginPath();
        for (const [a, b] of [[0, -15], [10, 11], [0, 5], [-10, 11]]) ctx.lineTo(a, b);
        ctx.closePath();
        ctx.lineWidth = 5;
        ctx.strokeStyle = "#04050f";
        ctx.stroke();
        ctx.fillStyle = "#fff";
        ctx.fill();
        ctx.restore();
      }
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [engineRef, open]);

  if (!open) return null;
  const roam = engineRef.current?.roam;
  const lead = (id) => {
    roam?.guideTo(id);
    set({ atlas: false });
  };
  const drop = (id) => {
    set({ atlas: false });
    roam?.dropAt(id);
  };
  const play = (id) => {
    set({ atlas: false });
    roam?.gigs.play(id);
  };
  // Each face where it is, as a share of the map's own box.
  const spot = ([x, z]) => {
    return { "--u": (x - (VIEW.x0 + VIEW.x1) / 2) / (VIEW.x1 - VIEW.x0), "--v": (z - (VIEW.z0 + VIEW.z1) / 2) / (VIEW.z1 - VIEW.z0) };
  };
  const met = CAST.filter((c) => state.met.includes(c.stop)).length;
  return (
    <div className="bd-atlas" data-bd-ui="" role="dialog" aria-modal="true" aria-label={ROAM.mapTitle} ref={panel}>
      <div className="bd-atlas-map">
        <canvas ref={ref} aria-hidden="true" />
        <div className="bd-atlas-pins">
          {STOPS.map((s) => (
            <button
              key={s.id}
              type="button"
              tabIndex={-1}
              className={`bd-pin ${state.met.includes(s.id) ? "is-met" : ""} ${chosen === s.id ? "is-goal" : ""}`}
              style={spot(s.at)}
              aria-label={s.title}
              onClick={() => lead(s.id)}
              onPointerEnter={() => setOver(s.id)}
              onPointerLeave={() => setOver(null)}
            >
              <Face stop={s.id} size={42} />
            </button>
          ))}
        </div>
      </div>
      <div className="bd-atlas-side">
        <header>
          <h2>{ROAM.mapTitle}</h2>
          <button type="button" className="bd-atlas-spend" onClick={() => set({ atlas: "shop" })}>
            {SHOP.spend} €$ {state.eddies.toLocaleString("en-US")}
          </button>
          <p>
            <b>{met}</b> / {CAST.length} {ROAM.found}
          </p>
        </header>
        <Chapters engineRef={engineRef} />
        <ul>
          {STOPS.map((s) => {
            const done = state.met.includes(s.id);
            const goal = state.goal === s.id;
            return (
              <li key={s.id} className={`${done ? "is-met" : ""} ${goal ? "is-goal" : ""} ${over === s.id ? "is-over" : ""}`} onPointerEnter={() => setOver(s.id)} onPointerLeave={() => setOver(null)}>
                <button type="button" className="bd-atlas-who" onClick={() => lead(s.id)}>
                  <span className="bd-atlas-faces">
                    {s.cast.length ? s.cast.map(([id]) => <Face key={id} id={id} size={s.cast.length > 2 ? 34 : 40} />) : <Face stop={s.id} size={40} />}
                  </span>
                  <span className="bd-atlas-name">{s.title}</span>
                  <span className="bd-atlas-where">{s.cast.length > 1 ? s.cast.map(([, name]) => name).join(", ") : s.where}</span>
                  <span className="bd-atlas-state">{done ? ROAM.wasFound : goal ? ROAM.leading : ROAM.leadMe}</span>
                </button>
                <button type="button" className="bd-atlas-drop" onClick={() => drop(s.id)}>
                  {ROAM.drop}
                </button>
                {done && GIGS.some((g) => g.stop === s.id) && (
                  <span className="bd-atlas-gigs">
                    {GIGS.filter((g) => g.stop === s.id).map((g) => (
                      <button key={g.id} type="button" onClick={() => play(g.id)}>
                        {g.title}
                        {state.best[g.id] && <em className={`bd-medal is-${state.best[g.id].medal}`}>{state.best[g.id].medal}</em>}
                      </button>
                    ))}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
        <footer>
          <label>
            <input type="checkbox" checked={state.guided} onChange={(event) => set({ guided: event.target.checked })} />
            {ROAM.paint}
          </label>
          {state.record > 0 && (
            <p>
              {STREET.record} <b>€$ {state.record.toLocaleString("en-US")}</b>
            </p>
          )}
          <span>
            <kbd>{state.pad ? "View" : "Tab"}</kbd> {ROAM.close}
          </span>
        </footer>
      </div>
    </div>
  );
}
