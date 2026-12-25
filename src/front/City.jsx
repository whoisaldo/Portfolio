// src/front/City.jsx: the playground's chapter. The words NIGHT CITY are cut
// out of the page and the city goes by behind them; the page goes in through
// a letter, and the S4 is on the street, driving (story.js, `city`).
import React from "react";
import { Link } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { playgroundCard } from "../data/home";
import { PLAYGROUND } from "../data/site";
import { cityFilm } from "../data/city-film";
import Clip from "./Clip";
import { CUT, pathOf } from "./cut";

const isTall = () => typeof window !== "undefined" && window.matchMedia("(max-aspect-ratio: 86/100)").matches;

export default function City({ slot, onLamps }) {
  const film = isTall() ? cityFilm.tall : cityFilm.wide;
  return (
    <section id="night-city" data-chapter="city" data-ground="volt" aria-labelledby="city" data-lens={[...film.vanishing, film.width / film.height].join(",")} className="td-chapter td-hold td-city">
      <div className="td-back">
        <Clip video={film} alt={film.alt} title={film.title} sizes="100vw" />
        {/* The sheet, for while there is no canvas to draw it; with it, only
            where the words are (`data-cut`). */}
        {Object.entries(CUT).map(([name, cut]) => (
          <svg key={name} data-cut={name} className="td-cut" viewBox={`0 0 ${cut.w} ${cut.h}`} aria-hidden="true">
            <path d={pathOf(cut)} fillRule="evenodd" fill="#fcee0a" />
          </svg>
        ))}
      </div>
      <div className="td-front">
        {slot}
        <p className="td-city-first td-statement">That was all real.<br />This next part isn’t.</p>
        <div className="td-city-card">
          <h2 id="city" className="td-title">{playgroundCard.title}</h2>
          <p className="td-statement">{playgroundCard.body}</p>
          <Link to={PLAYGROUND} state={{ door: true }} className="td-button" onPointerEnter={onLamps} onFocus={onLamps}>
            {playgroundCard.cta} <ArrowRight aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
