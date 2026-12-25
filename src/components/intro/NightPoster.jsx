import React, { useEffect, useLayoutEffect, useRef } from "react";
import { usePrefersReducedMotion } from "../../hooks";
import { overpass } from "./overpass";
import plateArt from "../../assets/Intro/choom.svg?inline";
import { coverRegistration } from "./registration";
import { covers, coverLayout, defaultCover, defaultCoverAvif } from "./cover";
import { getPoster } from "./poster";
import { seen } from "./relief";

// The number plate's corner in the wide painting (registration.js).
const PLATE = [1382, 638];

// One inexpensive rain pass over the painted street. Drops fall through
// three depths. Only drops that land on the near road make ripples.
function Rain({ plate, brake, poster }) {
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
      if (over(el)) return;
      raf = requestAnimationFrame(draw);
      if (stamp - last < 1000 / 36) return;
      const dt = Math.min(0.06, (stamp - last) / 1000);
      last = stamp;
      time += dt;
      held += ((brake?.current ? 1 : 0) - held) * (1 - Math.exp(-dt * 14));
      ctx.clearRect(0, 0, width, height);
      ctx.globalAlpha = 1;
      const view = poster.current?.view() ?? null;
      details?.(ctx, view ? poster.current.time() : time, held, view);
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
  }, [plate, brake, poster]);
  return <canvas ref={canvas} />;
}

// In the film the painting is the first second's and no more.
const over = (el) => (el.closest(".night-film")?.dataset.cut ?? "roof") !== "roof";
const BRAKING = { current: true };

/** `entering`: it is the film's, and the lens is on its way in. */
export default function NightPoster({ rain = false, brake, entering = false }) {
  const plate = useRef(null);
  const deep = useRef(null);
  const poster = useRef(null);
  const reduced = usePrefersReducedMotion();
  const registration = useRef(null);
  useLayoutEffect(() => {
    const picture = plate.current;
    const enamel = registration.current;
    let matrix;
    const fit = () => {
      // Register even the tiny cover while the main WebP decodes.
      matrix = coverRegistration(picture, coverLayout());
      if (matrix) enamel.style.transform = "matrix(" + matrix.join(",") + ")";
    };
    fit();
    picture.addEventListener("load", fit);
    window.addEventListener("resize", fit);

    // The wide painting has its depth, and is drawn over the flat one as soon
    // as that is in.
    const alive = rain && !reduced && coverLayout().width === 1672 ? getPoster() : null;
    if (!alive) {
      return () => {
        picture.removeEventListener("load", fit);
        window.removeEventListener("resize", fit);
      };
    }
    poster.current = alive;
    const leave = alive.into(deep.current, picture);
    if (entering) alive.enter();
    else alive.back();
    const title = deep.current.closest(".entrance")?.querySelector(".entrance-title");
    let raf;
    const draw = (stamp) => {
      if (over(deep.current)) return;
      raf = requestAnimationFrame(draw);
      const view = alive.draw(stamp);
      if (!view || !matrix) return;
      // The number plate goes with the boot it is on, and the name over it all
      // a little the other way.
      const { clientWidth: w, clientHeight: h } = picture;
      const scale = Math.max(w / 1672, h / 941);
      const [a, b, c, d, e, f] = matrix;
      const [left, top] = [e - PLATE[0] * scale, f - PLATE[1] * scale];
      const [x, y, k] = seen(view, [PLATE[0] / 1672, PLATE[1] / 941], 0.575);
      enamel.style.transform = `matrix(${[a * k, b * k, c * k, d * k, left + x * 1672 * scale, top + y * 941 * scale].join(",")})`;
      if (title) title.style.transform = `translate3d(${(-view.move[0] * 330).toFixed(2)}px,${(-view.move[1] * 330).toFixed(2)}px,0)`;
    };
    draw(performance.now());
    return () => {
      cancelAnimationFrame(raf);
      leave();
      poster.current = null;
      picture.removeEventListener("load", fit);
      window.removeEventListener("resize", fit);
    };
  }, [rain, reduced, entering]);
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
      <div ref={deep} />
      <img ref={registration} className="s4-registration" src={plateArt} alt="" />
      {rain && !reduced && <Rain plate={plate} brake={entering ? BRAKING : brake} poster={poster} />}
    </div>
  );
}
