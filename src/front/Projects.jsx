import React, { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronLeft, ChevronRight, Maximize2, Play, ScanFace, Scissors, Star } from "lucide-react";
import { featuredProjects, frontProjects } from "../data/projects";
import { built } from "../data/home";
import { BrandIcon } from "./icons";
import { formatCount } from "./github-year";
import ProjectImage from "../components/projects/ProjectImage";
import Clip from "./Clip";
import Lightbox from "./Lightbox";
import ProductPreview from "./ProductPreview";

const pool = [...frontProjects, ...featuredProjects];
const picks = built.map(({ slug, line }) => ({ ...pool.find((p) => p.slug === slug), line }));
const archive = [...picks, ...pool.filter((p) => !picks.some((pick) => pick.slug === p.slug))];
const imagesOf = (project) => project.shots.filter((shot) => shot.image);

function Gallery({ project }) {
  const [frame, setFrame] = useState(0);
  const rail = useRef(null);
  const swipe = useRef(null);
  // Reveal a selection made with the arrows without moving the page.
  useEffect(() => {
    const strip = rail.current;
    const target = strip.children[frame];
    if (strip.scrollWidth > strip.clientWidth) {
      strip.scrollLeft = target.offsetLeft + (target.clientWidth - strip.clientWidth) / 2;
    }
  }, [frame]);
  const [open, setOpen] = useState(null);
  const images = imagesOf(project);
  const slides = project.film ? [{ video: project.film }, ...images] : images;
  const current = slides[frame];
  const title = current.video?.title ?? current.title ?? current.label;
  const gallery = images.map((shot) => ({
    src: (shot.full ?? shot).image.src,
    alt: (shot.full ?? shot).alt,
    title: shot.title ?? shot.label,
    caption: shot.caption,
  }));
  const step = (by) => setFrame((n) => (n + by + slides.length) % slides.length);
  const finishSwipe = (event) => {
    const start = swipe.current;
    swipe.current = null;
    if (!start || event.touches.length) return;
    const dx = event.changedTouches[0].clientX - start.clientX;
    const dy = event.changedTouches[0].clientY - start.clientY;
    if (Math.abs(dx) > 46 && Math.abs(dx) > 2 * Math.abs(dy)) step(dx < 0 ? 1 : -1);
  };

  return (
    <div className="proof" aria-label={`${project.title} gallery`} role="group" onKeyDown={(e) => {
      if (open !== null) return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        e.preventDefault();
        const by = e.key === "ArrowRight" ? 1 : -1;
        step(by);
        if (rail.current.contains(e.target)) {
          rail.current.children[(frame + by + slides.length) % slides.length].focus({ preventScroll: true });
        }
      }
    }}>
      <div className="proof-media chamfer" data-product={project.slug} key={frame}
        onTouchStart={(event) => { swipe.current = event.touches.length === 1 ? event.touches[0] : null; }}
        onTouchCancel={() => { swipe.current = null; }} onTouchEnd={finishSwipe}>
        {current.video ? (
          <Clip video={current.video} alt={current.video.alt} title={title} sizes="(min-width: 900px) 580px, 85vw" />
        ) : (
          <button className="zoom-plate" type="button" aria-label={`Enlarge ${title}`} onClick={() => setOpen(images.indexOf(current))}>
            <ProjectImage image={current.image} alt={current.alt} sizes="(min-width: 900px) 580px, 85vw" />
            <Maximize2 aria-hidden="true" />
          </button>
        )}
      </div>
      <div className="frame-caption" data-nosnippet="">
        <p aria-live="polite"><span className="mr-3 tabular-nums text-dim">{frame + 1} / {slides.length}</span>{title}{current.video && project.slug === "eternal-monitor" ? " · Demo data" : ""}</p>
        <div className="frame-controls">
          <button type="button" aria-label="Previous screen" onClick={() => step(-1)}><ChevronLeft /></button>
          <button type="button" aria-label="Next screen" onClick={() => step(1)}><ChevronRight /></button>
        </div>
      </div>
      <div className="contact-sheet" ref={rail}>
        {slides.map((shot, i) => {
          const image = shot.video?.poster ?? shot.image;
          return (
            <button key={i} type="button" aria-label={shot.video?.title ?? shot.title ?? shot.label}
              aria-pressed={frame === i} onClick={() => setFrame(i)}>
              <img src={image.thumb || image.src} loading="lazy" width="96" height="60" alt="" />
              {shot.video && <Play aria-hidden="true" fill="white" size={18} />}
            </button>
          );
        })}
      </div>
      <Lightbox photos={gallery} index={open} onChange={setOpen} onClose={() => setOpen(null)} />
    </div>
  );
}

function LaunchLinks({ project }) {
  return (
    <div className="launch-links" role="group" aria-label={project.title} data-nosnippet="">
      <Link className="chamfer chamfer-sm" to={`/work/${project.slug}`} aria-label={`View ${project.title} project`}>
        <span className="project-action">View {project.title}</span>
        <span className="compact-action">View project</span>
      </Link>
      {project.live && <a href={project.live} target="_blank" rel="noreferrer">Website</a>}
      {project.github && <a href={project.github} target="_blank" rel="noreferrer">
        <BrandIcon name="github" className="size-5" />
        <span className="sr-only">{project.title} source on GitHub</span>
        {project.stars != null && (
          <span className="inline-flex items-center gap-1.5 text-base font-semibold tabular-nums">
            {formatCount(project.stars)}
            <Star className="size-4 fill-current text-[#f2b632]" aria-hidden="true" />
            <span className="sr-only">{project.stars === 1 ? "star" : "stars"}</span>
          </span>
        )}
      </a>}
    </div>
  );
}

function Archive() {
  const list = useRef(null);
  return (
    <div className="archive">
      <ul ref={list}>
        {archive.map((p) => (
          <li key={p.slug} data-preview={p.slug}>
            <Link to={`/work/${p.slug}`}>
              <span className="archive-icon" aria-hidden="true">
                {p.logo ? <ProjectImage image={p.logo} sizes="80px" alt="" loading="lazy" /> :
                  p.slug === "face-analytics" ? <ScanFace /> : p.slug === "signature-cuts" ? <Scissors /> : p.title[0]}
              </span>
              <strong>{p.title}</strong>
              <span>{p.line ?? p.tagline}</span>
            </Link>
          </li>
        ))}
      </ul>
      <ProductPreview list={list} projects={archive} />
    </div>
  );
}

// Keep the selection on Back, including the full index, without putting
// the project's name into a hash reserved by the playground.
export default function Projects() {
  const id = useId();
  const [choice, setChoice] = useState(() => {
    try { return sessionStorage.getItem("folio:project") || picks[0].slug; }
    catch { return picks[0].slug; }
  });
  const all = choice === "index";
  const [last, setLast] = useState(() => picks.find((p) => p.slug === choice) ?? picks[0]);
  const show = (project) => {
    if (project) setLast(project);
    const value = project?.slug ?? "index";
    setChoice(value);
    try { sessionStorage.setItem("folio:project", value); }
    catch { /* In-memory selection is enough. */ }
  };
  return (
    <section className="project-space" id="built" aria-labelledby="portfolio-work">
      <div className="relative">
        <div className="heading-pair">
          <h2 className="font-display text-lg font-semibold text-bone" id="portfolio-work">Things I’ve built</h2>
          <div className="switcher chamfer chamfer-sm" data-nosnippet="" role="group" aria-label="Project view">
            <button type="button" aria-pressed={!all} onClick={() => show(last)}>Featured</button>
            <button type="button" aria-pressed={all} onClick={() => show(null)}>All projects ({archive.length})</button>
          </div>
        </div>
        {all ? <Archive /> : (
          <div className="showcase">
            <ul className="products">
              {picks.map((project) => {
                const selected = last === project;
                return (
                  <li key={project.slug} data-current={selected} data-product={project.slug}>
                    <h3>
                      <button type="button" aria-pressed={selected} aria-controls={id} onClick={() => show(project)}>
                        <ProjectImage image={project.logo} alt="" sizes="56px" loading="lazy" />
                        {project.title}
                      </button>
                    </h3>
                    <p className={selected ? "" : "sr-only"}>{project.line}</p>
                  </li>
                );
              })}
            </ul>
            <div id={id} className="screening"><Gallery key={last.slug} project={last} /></div>
            <LaunchLinks project={last} />
          </div>
        )}
      </div>
    </section>
  );
}
