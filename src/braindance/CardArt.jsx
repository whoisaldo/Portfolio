// src/braindance/CardArt.jsx: a title card's picture, as the show draws one:
// the S4 in black and slashes of white on one flat colour, `paint`. The drive's
// card has it in orange, the recording's in violet.
import React from "react";
import { CAR } from "./car-figure";
import "./drive.css";

const SLASHES = "M-300 600L1090 -96L1140 -82L330 332L250 366L-300 642ZM420 330L1100 -8L1112 14L620 262ZM-300 685L560 262L566 276L120 498L-300 708ZM700 452L1120 236L1120 262L760 446ZM-300 250L300 -58L306 -46L-300 274Z";

export default function CardArt({ paint }) {
  return (
    <svg className="drive-card-art" viewBox="-60 -110 1120 630" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d={SLASHES} fill="#fff" />
      <g>
        <path d={CAR.body} fill="#04050f" />
        <path d={CAR.glass} fill={paint} />
        <path d={CAR.lit + CAR.lamp} fill="#fff" fillRule="evenodd" />
      </g>
    </svg>
  );
}
