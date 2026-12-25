// src/front/covers.jsx: a post's picture. One that opens on none of its own
// has one drawn for it: something its words are about, drawn in the page's own type and
// colours. Decoration, since the title says what the post is.
import React from "react";

// Real values from a fresh world with no other mods in it
// (eternalexchangemod.com), cheapest first.
const PRICES = [["Cobblestone", "1"], ["Coal", "128"], ["Diamond", "8,192"], ["Dark Matter", "139,264"], ["Red Matter", "466,944"]];

function Prices() {
  return (
    <div className="td-cover-prices">
      {PRICES.map(([item, price]) => (
        <p key={item}>{item} <b>{price}</b></p>
      ))}
    </div>
  );
}

// A thousand PCs, one square each, and the same thousand lit, which come up
// from one side while the post is pointed at: nobody walks up to one.
const ACROSS = 50;
const DOWN = 20;
function Machines() {
  return (
    <svg className="td-cover-machines" viewBox={`0 0 ${ACROSS * 10 - 3} ${DOWN * 10 - 3}`}>
      <defs>
        {["pc", "pc-lit"].map((id) => (
          <pattern key={id} id={id} className={id} width="10" height="10" patternUnits="userSpaceOnUse"><path fill="currentColor" d="M0 0h7v7h-7z" /></pattern>
        ))}
      </defs>
      <rect width="100%" height="100%" fill="url(#pc)" />
      <rect width="100%" height="100%" fill="url(#pc-lit)" className="td-cover-lit" />
    </svg>
  );
}

const DRAWN = { "porting-projecte-to-fabric": Prices, "zero-touch-secure-boot": Machines };

/** A post's picture: the one it opens on, or the one drawn for it here. */
export default function Cover({ post }) {
  const Drawn = DRAWN[post.slug];
  if (!post.cover && !Drawn) return null;
  return (
    <div className="td-cover" aria-hidden="true">
      {post.cover ? <img src={post.cover} alt="" width="1920" height="1080" loading="lazy" decoding="async" /> : <Drawn />}
    </div>
  );
}
