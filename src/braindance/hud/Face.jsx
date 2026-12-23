// src/braindance/hud/Face.jsx: everybody's face, for the guide, the map and
// the cards: one sheet of the city's own figures (world/crew.js, smasher.js,
// ncpd.js, heroes.js), and a drawn sign for a place.
import React from "react";
import sheet from "./faces.webp";
import { stopOf } from "../roam/people";

const ORDER = ["maine", "dorio", "rebecca", "kiwi", "pilar", "faraday", "smasher", "ncpd", "david", "lucy", "d", "capri", "talia", "maelstrom", "gloria", "doc", "katsuo", "claire", "rogue", "emmerick", "teacher", "trauma", "academy", "psycho", "jimmy", "falco", "militech", "douglas", "tanaka"];
/** A place's sign: its letters or arrow, and its colours. */
const SIGNS = { h4: ["H4", "#ff9b2e", "#2a1208"], afterlife: ["↓", "#7dff2e", "#0c2a12"], workshop: ["AY", "#fcee0a", "#1a1503"] };

export default function Face({ id, stop = null, name = null, size = 44, className = "" }) {
  // (Whoever is first at a stop stands for it.)
  const who = id ?? stopOf(stop)?.cast[0]?.[0];
  const i = ORDER.indexOf(who);
  if (i >= 0) return <span className={`bd-face ${className}`} style={{ width: size, height: size, backgroundImage: `url(${sheet})`, backgroundSize: `${size * ORDER.length}px ${size}px`, backgroundPosition: `${-i * size}px 0` }} aria-hidden="true" />;
  // (Somebody there is no picture of has their letter; a place nobody's, a point.)
  const [mark, ink, sheetInk] = SIGNS[stop] ?? (name ? [name[0], "#fff", "#7a1f4c"] : ["◆", "#fcee0a", "#1d2450"]);
  return (
    <span className={`bd-face is-sign ${className}`} style={{ width: size, height: size, fontSize: size * 0.42, color: ink, background: sheetInk }} aria-hidden="true">
      {mark}
    </span>
  );
}
