// src/braindance/hud/Guide.jsx: who to look for, and where they are from here.
//
// Two pieces, up only while free roam has somebody to look for (leads.js). At
// the top of the picture, their face, their name, how far is left and which
// way the next turn goes. And over them in the city, however far off, their
// mark: it slides along the picture's edge, pointing, while they are out of
// it. Both are moved in an animation frame of their own, without a render.
import React, { useEffect, useRef } from "react";
import { Vector3 } from "three";
import { bd, useBd } from "../store";
import { stopOf } from "../roam/people";
import { ROAM } from "../roam/words";
import { gigOf } from "../roam/jobs";
import { clearOf } from "../roam/tag";
import { CHAPTERS } from "../roam/story-script";
import Face from "./Face";
import Moon from "./Moon";

const v = new Vector3();
const EDGE = 0.07;
const metres = (m) => (m >= 1000 ? `${(m / 1000).toFixed(1)} km` : `${Math.max(0, Math.round(m / 5) * 5)} m`);

export default function Guide({ engineRef }) {
  const state = useBd();
  const strip = useRef(null);
  const way = useRef(null);
  const arrow = useRef(null);
  const mark = useRef(null);
  const far = useRef(null);
  // (The story's card says what there is to do; without it, who to find.)
  const task = state.story.on ? state.task : null;
  const stop = stopOf(state.story.on ? task?.stop : state.goal);
  // (In a room, only what is to be done in it.)
  const up = Boolean(stop || task) && !(state.room && !task) && state.roam !== "off" && state.guided;

  useEffect(() => {
    if (!up) return undefined;
    let raf = 0;
    let said = "";
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const lead = bd.lead;
      const e = engineRef.current;
      const shown = lead.shown && lead.at && e;
      strip.current?.classList.toggle("is-shown", Boolean(shown || task));
      way.current?.parentElement.classList.toggle("is-still", !shown || Boolean(bd.room));
      mark.current?.classList.toggle("is-shown", Boolean(shown));
      if (!shown) return;
      const camera = e.parts.camera;
      // Where they are in the picture; behind the lens is off its far side.
      v.set(...lead.at).applyMatrix4(camera.matrixWorldInverse);
      const behind = v.z > -0.1;
      v.applyMatrix4(camera.projectionMatrix);
      let x = behind ? -v.x : v.x;
      let y = behind ? -v.y : v.y;
      // (Under the title and the lead, never over them.)
      const top = Math.abs(x) < 0.32 || x < -0.3 ? 0.5 : 0.7;
      const off = behind || Math.abs(x) > 1 - EDGE * 2 || y > top || y < -0.62;
      const angle = Math.atan2(x, y);
      if (off) {
        // Out to the edge, along the line from the middle to them.
        if (behind && Math.abs(x) < 0.5) x = Math.sign(x || 1) * 0.5;
        const k = Math.max(Math.abs(x) / (1 - EDGE * 2), y > 0 ? y / top : -y / 0.62, 1e-3);
        x /= k;
        y /= k;
      }
      // (Under the map, on the right.)
      if (x > 0.62) y = Math.min(y, 0.38);
      const el = mark.current;
      if (el) {
        // Over the S4's roof, not across its tail.
        if (!off && state.roam === "drive") y = clearOf(x, y, e.roam.vehicle.car, camera);
        el.style.transform = `translate(${((x + 1) / 2) * window.innerWidth}px, ${((1 - y) / 2) * window.innerHeight}px)`;
        el.classList.toggle("is-off", off);
        el.style.setProperty("--turn", `${angle}rad`);
        // Its point goes round the outside of it, which is wider than high.
        el.style.setProperty("--px", `${(Math.sin(angle) * 70).toFixed(1)}px`);
        el.style.setProperty("--py", `${(-Math.cos(angle) * 38).toFixed(1)}px`);
      }
      const words = metres(lead.left);
      const next = lead.halt ? (bd.pad ? ROAM.haltPad : ROAM.halt) : lead.slow ? (bd.pad ? ROAM.slowPad : ROAM.slow) : lead.behind ? (bd.pad ? ROAM.turnRoundPad : ROAM.turnRound) : lead.turn ? `${lead.turn.side} in ${metres(lead.turn.in)}` : bd.goal === "roof" && lead.left < 60 ? ROAM.goUp : ROAM.ahead;
      if (said !== words + next) {
        said = words + next;
        if (far.current) far.current.textContent = words;
        if (way.current) way.current.textContent = `${words} · ${next}`;
        arrow.current?.style.setProperty("--turn", lead.halt ? "0deg" : lead.behind ? "180deg" : lead.turn ? (lead.turn.side === "left" ? "-90deg" : "90deg") : "0deg");
      }
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [engineRef, up, state.roam, task]);

  if (!up) return null;
  const gig = gigOf(state.gig?.id);
  const grab = gig?.kind === "grab" && state.gig.state !== "offer";
  return (
    <>
      <div className="bd-lead" hidden={state.chase || state.dark} ref={strip} key={task?.key ?? stop.id} role="status">
        <Face id={task?.face ?? undefined} stop={stop?.id ?? null} size={56} />
        <span className="bd-lead-body">
          <span className="bd-lead-kicker">{task ? CHAPTERS[state.story.chapter].title : stop.place ? ROAM.goTo : ROAM.find}</span>
          <span className={`bd-lead-name ${task ? "is-task" : ""}`}>{task ? task.goal : stop.title}</span>
          <span className="bd-lead-way">
            <svg ref={arrow} viewBox="0 0 20 20" aria-hidden="true">
              <path d="M10 1L18 11H13V19H7V11H2Z" />
            </svg>
            <span ref={way} />
          </span>
        </span>
        <span className="bd-lead-map">
          <Moon eddies={state.eddies} />
          <kbd>{state.pad ? "View" : "Tab"}</kbd>
        </span>
      </div>
      <div className="bd-tag" ref={mark} aria-hidden="true">
        <span className="bd-tag-body">
          {/* (In a grab the mark is over a tap, and whoever's it is.) */}
          <Face id={grab ? gig.by : undefined} stop={stop?.id ?? null} size={38} />
          {!state.room && <span className="bd-tag-far" ref={far} />}
        </span>
        <svg className="bd-tag-point" viewBox="0 0 20 20">
          <path d="M10 0L19 16L10 12L1 16Z" />
        </svg>
      </div>
    </>
  );
}
