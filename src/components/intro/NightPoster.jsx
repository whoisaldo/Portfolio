import React, { useEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks";
import wide from "../../assets/Intro/night-wide.webp";
import square from "../../assets/Intro/night-square.webp";
import portrait from "../../assets/Intro/night-portrait.webp";

// One inexpensive rain pass over the painted street. Drops fall through
// three depths. Only drops that land on the near road make ripples.
function Rain() {
  const canvas = useRef(null);
  useEffect(() => {
    const el = canvas.current;
    const ctx = el.getContext("2d");
    if (!ctx) return;
    let width, height, drops;
    const resize = () => {
      width = el.clientWidth;
      height = el.clientHeight;
      el.width = width;
      el.height = height;
      drops = Array.from({ length: Math.min(560, Math.ceil(width * height / 2900)) }, () => ({
        x: Math.random() * 1.2, y: Math.random(), z: Math.random(), floor: 0.86 + Math.random() * 0.16,
      }));
      ctx.strokeStyle = "#bbf4ff";
    };
    resize();
    let raf;
    let last = 0;
    const draw = (stamp) => {
      raf = requestAnimationFrame(draw);
      if (stamp - last < 1000 / 36) return;
      const dt = Math.min(0.06, (stamp - last) / 1000);
      last = stamp;
      ctx.clearRect(0, 0, width, height);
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
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("visibilitychange", visibility);
      window.removeEventListener("resize", resize);
    };
  }, []);
  return <canvas ref={canvas} />;
}

export default function NightPoster({ rain = false }) {
  const reduced = usePrefersReducedMotion();
  return (
    <div className="night-poster" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 3/5)" srcSet={portrait} />
        <source media="(max-aspect-ratio: 5/4)" srcSet={square} />
        <img src={wide} alt="" fetchPriority="high" />
      </picture>
      {rain && !reduced && <Rain />}
    </div>
  );
}
