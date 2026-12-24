// src/braindance/hud/Gig.jsx: a gig on the picture: who offers it and what it
// is; the count in; its clock and how it is going; and how it went, with what
// it paid and the way to go again (roam/gigs.js plays it). The figures are
// moved in an animation frame of their own, without a render.
import React, { useEffect, useRef } from "react";
import { bd, useBd } from "../store";
import { SLASH } from "../../lib/hand";
import { gigOf } from "../roam/jobs";
import { BRAWL, GIG, SHOP } from "../roam/words";
import Face from "./Face";
import Moon from "./Moon";
import { worth } from "./gig-words";

const clock = (t) => `${Math.floor(t)}.${Math.floor((t % 1) * 10)}`;
const SAYS = 3; // seconds into a gig its pitch is still up
const money = (n) => `€$ ${n.toLocaleString("en-US")}`;

/** What is counted beside the clock. */
function going(gig, job) {
  if (job.told > 0) return GIG.hasty;
  if (gig.kind === "run" || gig.kind === "cruise") return `${gig.blink ? GIG.eye : GIG.gate} ${Math.min(job.gate + 1, job.gates)} / ${job.gates}`;
  if (gig.kind === "grab") return job.soft > 0 ? GIG.felt : `${gig.screens ? GIG.screens : gig.reach ? GIG.chips : GIG.tap} ${job.gate} / ${job.gates}`;
  if (gig.kind === "lift") return `${GIG.up} ${job.smashed} / ${gig.need}`;
  if (gig.kind === "smash") return job.soft > 0 ? GIG.soft : `${GIG.cars} ${job.smashed} / ${gig.need}`;
  if (gig.kind === "noise") return `${job.points.toLocaleString("en-US")}`;
  if (gig.kind === "rockets") return `${Math.max(0, Math.round(gig.away - job.far))} m ${GIG.toGo}`;
  return `${GIG.shaken} ${job.wave} / ${gig.waves}`;
}

// The workshop's own offer, in the same words' place.
const COUNTER = { id: "shop", stop: "workshop", by: null, name: SHOP.who, title: SHOP.offer, pitch: SHOP.pitch };

// And a fight's, won: whoever it was with, how many, and how long it took.
const fought = ({ name, count, value }) => ({ id: "fight", title: name, how: `${BRAWL.men(count)}, ${value.toFixed(1)} s`, word: BRAWL.won });

export default function Gig({ engineRef }) {
  const state = useBd();
  const time = useRef(null);
  const how = useRef(null);
  const times = useRef(null);
  const lives = useRef(null);
  const count = useRef(null);
  const pitch = useRef(null);
  const at = state.gig?.state ?? null;
  const gig = state.gig?.id === "shop" ? COUNTER : state.gig?.id === "fight" ? fought(state.gig.result) : gigOf(state.gig?.id);

  useEffect(() => {
    if (!gig || (at !== "on" && at !== "count")) return undefined;
    let raf = 0;
    const tick = () => {
      raf = requestAnimationFrame(tick);
      const { job } = bd;
      if (count.current && count.current.textContent !== String(job.clock)) {
        count.current.textContent = job.clock;
        count.current.parentElement.style.animation = "none";
        void count.current.offsetWidth;
        count.current.parentElement.style.animation = "";
      }
      if (time.current) {
        time.current.textContent = clock(job.left);
        time.current.parentElement.classList.toggle("is-short", job.left < 10);
      }
      if (how.current) {
        how.current.textContent = going(gig, job);
        how.current.classList.toggle("is-soft", job.soft > 0 || job.told > 0);
      }
      // (What it is stays up until they are well under way.)
      if (pitch.current) pitch.current.hidden = gig.limit - job.left > SAYS;
      if (times.current) {
        times.current.textContent = `×${job.chain}`;
        times.current.style.setProperty("--alive", Math.max(0, Math.min(1, job.alive / 2.6)));
        times.current.classList.toggle("is-on", job.chain > 1);
      }
      if (lives.current && lives.current.childElementCount) [...lives.current.children].forEach((el, i) => el.classList.toggle("is-gone", i >= job.lives));
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [gig, at]);

  if (at === "wait") {
    return (
      <div className="bd-offer" role="status">
        <Face id={gig.by} stop={gig.stop} size={64} />
        <span className="bd-offer-body">
          <span className="bd-offer-who">{gig.name}</span>
          <span className="bd-offer-title">{gig.title}</span>
          <span className="bd-offer-pitch">{GIG.loading}</span>
        </span>
        <span className="bd-offer-keys">
          <span>
            <kbd>{state.pad ? "←" : "X"}</kbd> {GIG.later}
          </span>
        </span>
      </div>
    );
  }
  if (!gig || state.roof) return null;
  const again = () => engineRef.current?.roam?.gigs?.take();
  // (Gone by at speed, or somebody is talking: whose it is, out of the way.)
  if (at === "offer" && (state.gig.fast || state.said)) {
    return (
      <div className="bd-offer is-small" key={gig.id} aria-hidden="true">
        <Face id={gig.by} stop={gig.stop} size={44} />
        <kbd>{state.pad ? "X" : "E"}</kbd>
      </div>
    );
  }
  if (at === "offer") {
    const done = state.best[gig.id];
    return (
      <div className="bd-offer" role="status" key={gig.id}>
        <Face id={gig.by} stop={gig.stop} size={64} />
        <span className="bd-offer-body">
          <span className="bd-offer-who">
            {gig.name} {done ? <em className={`bd-medal is-${done.medal}`}>{done.medal}</em> : null}
          </span>
          <span className="bd-offer-title">{gig.title}</span>
          <span className="bd-offer-pitch">{gig.pitch}</span>
        </span>
        <span className="bd-offer-keys">
          <span>
            <kbd>{state.pad ? "X" : "E"}</kbd> {gig.id === "shop" ? SHOP.open : GIG.take}
          </span>
          <span>
            <kbd>{state.pad ? "←" : "X"}</kbd> {GIG.later}
          </span>
        </span>
      </div>
    );
  }
  if (at === "over") {
    const { result } = state.gig;
    return (
      <div className={`bd-result ${result.won ? "is-won" : "is-lost"}`} role="status">
        <p className="bd-result-word">
          <svg viewBox="0 0 1000 200" preserveAspectRatio="none" aria-hidden="true">
            <path d={SLASH} fillRule="evenodd" />
          </svg>
          <span>{gig.word ?? (result.won ? result.medal : result.why)}</span>
        </p>
        <p className="bd-result-line">
          <b>{gig.title}</b> {gig.how ?? worth(gig, result.value)}
          {result.best && <em>{GIG.best}</em>}
        </p>
        {result.pay > 0 && <p className="bd-result-pay">+ {money(result.pay)}</p>}
        {result.pay > 0 && <Moon eddies={state.eddies} long />}
        <p className="bd-result-keys">
          {result.again !== false && (
            <button type="button" data-bd-ui="" onClick={again}>
              <kbd>{state.pad ? "X" : "E"}</kbd> {GIG.again}
            </button>
          )}
          <span>
            <kbd>{state.pad ? "←" : "X"}</kbd> {GIG.leave}
          </span>
        </p>
      </div>
    );
  }
  return (
    <>
      {at === "count" && (
        <p className="bd-count" aria-hidden="true">
          <span ref={count}>{3}</span>
        </p>
      )}
      <p className={`bd-pitch is-${at} is-${gig.kind}`} ref={pitch}>
        {gig.pitch}
      </p>
      <div className={`bd-job is-${gig.kind}`} role="timer" aria-label={gig.title}>
        <Face id={gig.by} stop={gig.stop} size={50} />
        <span className="bd-job-clock">
          <b ref={time}>{gig.limit}.0</b>
        </span>
        <span className="bd-job-how">
          <span className="bd-job-title">{gig.title}</span>
          <span ref={how} className="bd-job-figure" />
        </span>
        {gig.kind === "noise" && <span ref={times} className="bd-job-times" />}
        {gig.lives ? (
          <span ref={lives} className="bd-job-lives">
            {Array.from({ length: gig.lives }, (_, i) => (
              <i key={i} />
            ))}
          </span>
        ) : null}
      </div>
    </>
  );
}
