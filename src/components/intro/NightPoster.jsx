import React, { useEffect, useLayoutEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks";
import { overpass } from "./overpass";
import plateArt from "../../assets/Intro/choom.svg?inline";
import { coverRegistration } from "./registration";
import { covers, coverLayout, defaultCover, defaultCoverAvif } from "./cover";

// One inexpensive rain pass over the painted street. Drops fall through
// three depths. Only drops that land on the near road make ripples.
function Rain({ plate, brake }) {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    const picture = plate.current;
    let width, height, drops, details;
    const resize = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6, Math.sqrt(2000000 / (width * height)));
      el.width = Math.round(width * ratio);
      el.height = Math.round(height * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      details = overpass(picture);
      drops = Array.from({ length: Math.min(560, Math.ceil(width * height / 2900)) }, () => ({
        x: Math.random() * 1.2, y: Math.random(), z: Math.random(), floor: 0.86 + Math.random() * 0.16,
      }));
      ctx.strokeStyle = "#bbf4ff";
    };
    resize();
    let raf;
    let last = 0;
    let held = 0;
    let time = 0;
    const draw = (stamp) => {
      raf = requestAnimationFrame(draw);
      if (stamp - last < 1000 / 36) return;
      const dt = Math.min(0.06, (stamp - last) / 1000);
      last = stamp;
      time += dt;
      held += ((brake?.current ? 1 : 0) - held) * (1 - Math.exp(-dt * 14));
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      details?.(ctx, time, held);
      for (const d of drops) {
        const z = d.z;
        const speed = (500 + 1020 * z) / height;
        d.y += dt * speed;
        d.x -= dt * speed * height / width * 0.16;
        const x = d.x * width;
        const y = d.y * height;
        const age = (d.y - d.floor) / speed;
        ctx.globalAlpha = (0.08 + z * 0.25) * Math.min(1, d.x * 2);
        ctx.beginPath();
        if (age < 0) {
          const length = 5 + z * z * 29;
          ctx.moveTo(x, y);
          ctx.lineTo(x + length * 0.16, y - length);
          ctx.lineWidth = 0.45 + z * 0.48;
        } else if (age < 0.24 && z > 0.68) {
          ctx.globalAlpha *= 1 - age / 0.24;
          const radius = age * 62;
          ctx.ellipse(x + age * speed * height * 0.16, d.floor * height, radius, radius * 0.18, 0, 0, Math.PI * 2);
        } else {
          d.y = 0;
          d.x = Math.random() * 1.2;
          continue;
        }
        ctx.stroke();
      }
    };
    const visibility = () => {
      cancelAnimationFrame(raf);
      if (!document.hidden) raf = requestAnimationFrame(draw);
    };
    visibility();
    document.addEventListener("visibilitychange", visibility);
    window.addEventListener("resize", resize);
    picture.addEventListener("load", resize);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", resize);
      picture.removeEventListener("load", resize);
    };
  }, [plate, brake]);
  return <canvas ref={canvas} />;
}

export default function NightPoster({ rain = false, brake }) {
  const plate = useRef(null);
  const reduced = usePrefersReducedMotion();
  const registration = useRef(null);
  useLayoutEffect(() => {
    const picture = plate.current;
    const enamel = registration.current;
    const fit = () => {
      // Register even the tiny cover while the main WebP decodes.
      const matrix = coverRegistration(picture, coverLayout());
      if (matrix) enamel.style.transform = "matrix(" + matrix.join(",") + ")";
    };
    fit();
    picture.addEventListener("load", fit);
    window.addEventListener("resize", fit);
    return () => {
      picture.removeEventListener("load", fit);
      window.removeEventListener("resize", fit);
    };
  }, []);
  return (
    <div className="night-poster" aria-hidden="true">
      <picture>
        {covers.map(({ media, avif, src }) => (
          <React.Fragment key={media}>
            <source media={media} type="image/avif" srcSet={avif} />
            <source media={media} type="image/webp" srcSet={src} />
          </React.Fragment>
        ))}
        <source type="image/avif" srcSet={defaultCoverAvif} />
        <img ref={plate} src={defaultCover} alt="" decoding="async" fetchPriority="high" />
      </picture>
      <img ref={registration} className="s4-registration" src={plateArt} alt="" />
      {rain && !reduced && <Rain plate={plate} brake={brake} />}
    </div>
  );
}
