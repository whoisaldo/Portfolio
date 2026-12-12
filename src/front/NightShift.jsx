import React, { useState } from "react";
import { photos } from "../data/home";
import garage from "../assets/front/garage/night.webp";
import lit from "../assets/front/garage/lamps.webp";
import wheels from "../assets/Photos/audi-s4-wheel-1600.webp";
import rear from "../assets/Photos/audi-s4-rear-1600.webp";
import s4 from "../assets/front/stickers/badge-s4.png";
import s6 from "../assets/front/stickers/badge-s6.png";
import Lightbox from "./Lightbox";

const pair = {
  src: garage,
  title: "The two of them",
  alt: "A render of my grey S4 and S6 parked under blue and yellow lights.",
  caption: "Both 2013s. The S4 is on the left, the S6 on the right. I put both builds in the 3D garage below.",
};
const cars = [
  {
    badge: s4, name: "S4",
    album: [
      { ...photos.s4, title: "2013 Audi S4 · B8.5", caption: "My daily. I tuned the supercharged 3.0 myself. It makes 540 whp." },
      { ...photos.s4Engine, title: "Under the hood", caption: "The supercharged V6 with an APR carbon intake." },
      { src: wheels, title: "20-inch R8 wheels", alt: "One of my S4’s wheels with an ECS caliper and drilled rotor." },
      { src: rear, title: "Boston at dusk", alt: "The back of my S4, with a carbon spoiler and four AWE tips." },
      pair,
    ],
    lamps: [[28.3, 60], [44.8, 59.6]],
  },
  {
    badge: s6, name: "S6",
    album: [
      { ...photos.s6, title: "2013 Audi S6 · C7", caption: "The S6 runs Virtual Link, the suspension module I’m lead engineer on at Pinnatec." },
      { ...photos.s6Engine, title: "Under the hood", caption: "Both turbos sit between the cylinder banks of the 4.0 V8. Look for the gold heat wrap." },
      { src: "/photos/garage-s6/s6-rear-1600.webp", title: "Parked up for the night", alt: "Both Audis from behind, the S6 to the left of the S4." },
      pair,
    ],
    lamps: [[55.8, 57.2], [71.4, 57.6]],
  },
];

// Coordinates in the Blender frame. Keep the image at its natural ratio so
// the four light sources line up even at phone widths.
export default function NightShift() {
  const [car, select] = useState(cars[0]);
  const [index, show] = useState(null);
  return (
    <div data-nosnippet="">
      <div className="night-shift chamfer">
        <img src={garage} width="2340" height="929" fetchPriority="high" alt={pair.alt} />
        {cars.map((item, i) => (
          <button key={item.name} type="button" aria-label={`See my Audi ${item.name} photos`}
            onClick={() => { select(item); show(0); }}>
            <img className="exposure" src={lit} alt="" decoding="async" />
            <img className="bay-badge" src={item.badge} alt="" />
            {item.lamps.map(([x,y]) => (
              <span key={x} className="beam" style={{ left: (x * 2 - i * 100) + "%", top: y + "%" }} />
            ))}
          </button>
        ))}
      </div>
      <Lightbox photos={car.album} index={index} onChange={show} onClose={() => show(null)} />
    </div>
  );
}
