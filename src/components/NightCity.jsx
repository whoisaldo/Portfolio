import React from "react";

// The same camera and image stay behind both the drift and the portfolio.
// Portrait has its own camera-matched plate, keeping the entrance in frame.
export default function NightCity({ className = "", priority = "high" }) {
  const base = `${import.meta.env.BASE_URL}scenes/night-city/`;
  return (
    <picture className={className} aria-hidden="true" data-night-city="">
      <source media="(orientation: portrait)" type="image/avif" srcSet={`${base}neon-portrait.avif`} width="853" height="1844" />
      <source media="(orientation: portrait)" srcSet={`${base}neon-portrait.webp`} width="853" height="1844" />
      <source type="image/avif" srcSet={`${base}neon-wide.avif`} width="1586" height="992" />
      <img
        src={`${base}neon-wide.webp`}
        width="1586"
        height="992"
        alt=""
        loading="eager"
        decoding="async"
        fetchPriority={priority}
        className="absolute inset-0 h-full w-full object-cover"
      />
    </picture>
  );
}
