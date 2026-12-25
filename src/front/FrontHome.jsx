// src/front/FrontHome.jsx: aliyounes.dev.
//
// The page is Ali's two cars. Scrolling takes the S4, the build, apart, and
// the S6, the daily, drives in and out of it. Each section is a
// chapter with one flat ground (yellow, bone or black); between the grounds
// and the words is one canvas over the whole window, where the cars are. What
// they do in each chapter is story.js, how that is wired to the scroll is
// useStory.js, and drawing it is src/three/teardown/. The layout, and what
// the page is without the car, is teardown.css.
//
// A chapter's words are in `td-front`, over the canvas; its giant type is in
// `td-back`, under it, so the car stands in front of the letters. `data-slot`
// marks where in the chapter the car goes and `data-screen` the picture one
// of its panels lands on.
import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, BookOpen, Globe, Mail } from "lucide-react";
import ProjectImage from "../components/projects/ProjectImage";
import { featuredProjects, frontProjects } from "../data/projects";
import { profile, links } from "../data/profile";
import { also, built, headline, intro, timeline } from "../data/home";
import { mods, priceLabel, views as s4Views } from "../data/garage";
import { car as daily, mods as dailyMods, views as s6Views } from "../data/garage-s6";
import { operator, portrait, teardown, workPhotos } from "../data/life";
import { PLAYGROUND } from "../data/site";
import github from "../data/github.json";
import s6Night from "../assets/front/photos/large/s6-night.webp";
import boston from "../assets/front/photos/large/boston.webp";
import { posts } from "./posts";
import { handle, useTitle } from "./lib";
import { BrandIcon } from "./icons";
import { readCalendar } from "./github-year";
import { Movable, PickupBoard } from "./Pickup";
import { Sticker } from "./Stickers";
import AskBox from "./AskBox";
import Cities from "./Cities";
import City from "./City";
import Clip from "./Clip";
import GithubYear from "./GithubYear";
import Lightbox from "./Lightbox";
import OpenSource, { MyProjects } from "./OpenSource";
import { Contact, FrontHeader, PlaygroundLink, PostList } from "./parts";
import { StarCount, StudioStars } from "./Stars";
import StickerSection from "./StickerSection";
import { hello } from "./hello";
import { sizeOf } from "./letters";
import { CHAPTERS } from "./story";
import { setRide, useStory } from "./useStory";
import "./teardown.css";

// The deployed site shares a service for Ask and the sticker wall.
const SITE_API = (import.meta.env.VITE_SITE_API || "").replace(/\/+$/, "");

// The chapters as pictures, for a page without the car (`npm run
// teardown:posters`), and the first one while the car loads.
const posters = Object.fromEntries(
  Object.entries(import.meta.glob("../assets/front/teardown/*.webp", { eager: true, import: "default" })).map(([file, url]) => [file.split("/").pop().replace(".webp", ""), url]),
);

/** Where the car goes in a chapter, and its picture for when there is none. */
function Slot({ name, alt = "", eager = false, className = "", onClick }) {
  // Clicking a car blinks its lights. A nicety: nothing depends on it.
  return (
    <div data-slot="" className={`td-slot ${className}`} onClick={onClick}>
      {posters[`${name}-wide`] && (
        <picture>
          <source media="(max-width: 767px)" srcSet={posters[`${name}-tall`]} />
          <img className="td-poster" src={posters[`${name}-wide`]} alt={alt} loading={eager ? "eager" : "lazy"} fetchPriority={eager ? "high" : undefined} decoding="async" />
        </picture>
      )}
    </div>
  );
}

const social = [
  { name: "github", label: "GitHub", href: links.github },
  { name: "linkedin", label: "LinkedIn", href: links.linkedin },
];

function Hero({ onFlash }) {
  return (
    <section id="top" data-chapter="hero" data-ground="volt" aria-labelledby="intro" className="td-chapter td-hero">
      <div className="td-back">
        <h1 id="intro" className="td-name">
          <span>{profile.first}</span> <span>{profile.last}</span>
        </h1>
      </div>
      <div className="td-front">
        <Slot name="hero" onClick={onFlash} alt="Ali's two cars, a grey 2013 Audi S4 and a grey 2013 Audi S6, seen from the front." eager />
        <div className="td-hero-words">
          <div>
            <p className="td-statement"><span>{headline[0]}</span> <span>{headline[1]}</span></p>
            <p className="td-body mt-2">I open things up and put something better in.</p>
          </div>
          <div className="td-actions">
            <a href={links.x} target="_blank" rel="noreferrer" className="td-button">
              <BrandIcon name="x" className="size-4" /> Follow {handle}
            </a>
            {social.map(({ name, label, href }) => (
              <a key={name} href={href} target="_blank" rel="noreferrer" className="td-link"><BrandIcon name={name} /> {label}</a>
            ))}
            <a href={links.email} className="td-link"><Mail aria-hidden="true" /> Email</a>
          </div>
        </div>
      </div>
    </section>
  );
}

// The parts named on the car as it comes apart: a line of the build list
// (src/data/garage.js), the piece it is on, and where on that piece, in
// metres from its middle.
const NAMED = [
  { id: "tune", piece: "v6_cover", at: "0,0.06,0" },
  { id: "intake", piece: "airbox", at: "-0.1,0.02,0.1" },
  { id: "front-bumper", piece: "bumper_f", at: "0.5,-0.1,0.1" },
  { id: "brakes", piece: "disc_fl", at: "0,-0.05,0" },
  { id: "wheels", piece: "rim_fl", at: "0.1,-0.3,0" },
  { id: "spoiler", piece: "spoiler", at: "0.3,0.02,0" },
  { id: "exhaust", piece: "tips", at: "0.55,0,-0.1" },
];

function Parts() {
  return (
    <section id="bay" data-chapter="parts" data-ground="volt" aria-labelledby="parts" className="td-chapter td-hold td-parts">
      <div className="td-back">
        <h2 id="parts" className="td-giant">
          <span>Nothing <i>stays</i></span> <span>stock</span>
        </h2>
      </div>
      <div className="td-front">
        <Slot name="parts" alt="The S4 with every panel, wheel and engine part lifted away from it." />
        <ul className="td-labels" data-labels="parts" aria-label="On the S4">
          {NAMED.map(({ id, piece, at }) => {
            const mod = mods.find((m) => m.id === id);
            const price = priceLabel(mod, { short: true });
            return (
              <li key={id} data-piece={piece} data-nudge={at}>
                <span>
                  {mod.name}
                  {price && <b>{price}</b>}
                </span>
              </li>
            );
          })}
        </ul>
        <div className="td-parts-words">
          <p className="td-body">The S4 is my build. I tuned it to 540 whp myself because I knew that engine had more in it.</p>
          <p className="td-body mt-3 font-semibold">Software gets the same treatment.</p>
        </div>
      </div>
    </section>
  );
}

// Photographs lifted off their backgrounds, with how far away each point of
// them is (scripts/cutouts/), by name.
const cutouts = Object.fromEntries(
  Object.entries(import.meta.glob("../assets/front/cutouts/*.webp", { eager: true, import: "default" })).map(([file, url]) => [file.split("/").pop().replace(".webp", ""), url]),
);

/** A thing out of a photograph, which turns (src/three/teardown/relief.js),
 *  and is the flat cutout until it does. */
function Thing({ name, alt, deep, shadow, className = "" }) {
  return (
    <div data-thing={name} data-src={cutouts[name]} data-depth={cutouts[`${name}-depth`]} data-deep={deep} data-shadow={shadow} className={`td-thing ${className}`}>
      <img src={cutouts[name]} alt={alt} loading="lazy" decoding="async" />
    </div>
  );
}

function Intro() {
  const [hi, ...rest] = intro.lede.split(/(?<=Aldo\.) /);
  return (
    <section data-chapter="intro" data-ground="bone" aria-labelledby="hi" className="td-chapter td-intro">
      <div className="td-front td-wrap">
        <Thing name="ali" alt="Ali in sunglasses, an AWS shirt and a backpack." deep="0.2" shadow="0.34" className="td-me" />
        <div className="td-intro-words">
          <h2 id="hi" data-rise="" className="td-title">{hi}</h2>
          <p data-rise="" className="td-statement mt-8">{rest.join(" ")}</p>
          <p data-rise="" className="td-statement mt-5">{intro.line}</p>
        </div>
      </div>
    </section>
  );
}

/** A company's logo on a square of its own, dark or light. */
function Logo({ src, plate = "ink" }) {
  return <img src={src} alt="" className="td-plate" data-plate={plate} decoding="async" />;
}

// One stop on the road: what the job was, in front of the car's lights. Its
// name is painted on the road behind it (`data-sign`), and here for a page
// without the car and for a reader who is read to.
function Stop({ id, stop: { org, logo, plate, slug, when, role, note, links: out = [], more, figure } }) {
  return (
    <li id={id} data-stop="" className="td-stop">
      <h3 style={sizeOf(org)}><span>{org}</span></h3>
      <div className="td-stop-role">
        <Logo src={logo} plate={plate} />
        <div>
          <p className="td-role">{role}</p>
          <p className="td-body">{when}</p>
        </div>
      </div>
      <div className="td-stop-what">
        <p className="td-body">{note}</p>
        {(out.length > 0 || slug || more) && (
          <p className="td-stop-links">
            {out.map(({ label, href }, i) => (
              <a key={href} href={href} target="_blank" rel="noreferrer" className="td-link">{i === 0 ? <ArrowUpRight aria-hidden="true" /> : <BookOpen aria-hidden="true" />} {label}</a>
            ))}
            {more && <Link to={`/work/${more.slug}`} className="td-link"><ArrowRight aria-hidden="true" /> {more.label}</Link>}
            {slug && <Link to={`/work/${slug}`} className="td-link"><ArrowRight aria-hidden="true" /> The full story<span className="sr-only">: {role}</span></Link>}
          </p>
        )}
      </div>
      <p className="td-stop-figure"><strong>{figure.value}</strong> <span>{figure.label}</span></p>
    </li>
  );
}

function Work() {
  return (
    <section id="career" data-chapter="work" data-ground="ink" aria-labelledby="experience" className="td-chapter td-hold td-work" style={{ "--stops": timeline.length }}>
      <div className="td-back" aria-hidden="true">
        <ul className="td-signs">
          {timeline.map(({ sign, when }) => (
            <li key={sign + when} data-sign="" style={sizeOf(sign)}><span>{sign}</span></li>
          ))}
        </ul>
      </div>
      <div className="td-front">
        <Slot name="work" alt="Ali's grey Audi S6 from straight above at night, its headlights on the road ahead of it." />
        <div className="td-work-top">
          <div>
            <h2 id="experience" className="td-title">Experience</h2>
            <p className="td-statement">Twice at AWS, twice at Philips, and I’m at Philips now.</p>
          </div>
          <ol className="td-route" aria-label="Every stop">
            {timeline.map(({ sign, logo, plate, when, year }, i) => (
              <li key={sign + when}>
                <a href={`#stop-${i + 1}`} data-to="">
                  <Logo src={logo} plate={plate} />
                  <strong>{sign}</strong> <span><span className="td-when-long">{when}</span><span className="td-when-short" aria-hidden="true">{year}</span></span>
                </a>
              </li>
            ))}
          </ol>
        </div>
        <ol className="td-stops">
          {timeline.map((stop, i) => <Stop key={stop.org + stop.when} id={`stop-${i + 1}`} stop={stop} />)}
        </ol>
        <ul className="td-labels" data-labels="work" data-from="0.86" data-to="0.955" aria-label="Under the S6’s hood">
          <li data-piece="s6" data-nudge="-0.98,0.9,1.25"><span>{daily.engine.replace("-", "\u2011")}</span></li>
          <li data-piece="s6" data-nudge="-0.98,0.8,1.75"><span>{dailyMods.find((m) => m.id === "ie-ecu-tune").name}</span></li>
        </ul>
      </div>
    </section>
  );
}

// The three products, by the panel each arrives on: the windscreen, the hood
// and the back window.
const pool = [...frontProjects, ...featuredProjects];
const PANELS = ["eternal-monitor", "clawtrate", "sideband"];
const products = PANELS.map((slug) => ({ ...pool.find((p) => p.slug === slug), line: built.find((b) => b.slug === slug).line }));
const others = pool.filter((p) => !PANELS.includes(p.slug));

function Product({ project, first }) {
  return (
    <li id={first ? "built" : undefined} data-chapter={project.slug} data-ground={CHAPTERS[project.slug].ground} className="td-chapter td-hold td-product">
      <div className="td-front">
        <div className="td-wrap">
          <div className="td-product-words">
            <ProjectImage image={project.logo} alt="" sizes="64px" loading="lazy" className="td-logo" />
            <h3 className="td-title">{project.title}</h3>
            <p className="td-statement mt-5">{project.line}</p>
            {project.studio && <StudioStars studio={project.studio} />}
            {project.stars != null && <StarCount stars={project.stars} name={project.title} href={project.github} />}
            <div className="td-actions mt-8">
              <Link to={`/work/${project.slug}`} className="td-button">
                <span>View project<span className="sr-only">: {project.title}</span></span> <ArrowRight aria-hidden="true" />
              </Link>
              {project.live && <a href={project.live} target="_blank" rel="noreferrer" className="td-link"><Globe aria-hidden="true" /> Website</a>}
              {project.github && <a href={project.github} target="_blank" rel="noreferrer" className="td-link"><BrandIcon name="github" /> GitHub</a>}
            </div>
          </div>
          <div data-screen="" data-slot="" className="td-screen">
            <Clip video={project.film} alt={project.film.alt} title={project.film.title} sizes="(max-width: 767px) 92vw, 60vw" />
          </div>
        </div>
      </div>
    </li>
  );
}

function Projects() {
  return (
    <section aria-labelledby="portfolio-work">
      <h2 id="portfolio-work" className="sr-only">Things I’ve built</h2>
      <ul>
        {products.map((project, i) => <Product key={project.slug} project={project} first={i === 0} />)}
      </ul>
      <div data-chapter="more" data-ground="ink" className="td-chapter td-more">
        <div className="td-front td-wrap">
          <div className="td-more-top">
            <h3 className="td-title">I also built</h3>
            <Slot name="more" />
          </div>
          <ul>
            {others.map((p) => (
              <li key={p.slug} data-rise="">
                <Link to={`/work/${p.slug}`}>
                  <strong>{p.title}</strong>
                  <span>{also[p.slug].line}</span>
                </Link>
                {/* Where the car is, while a pointer is on the row. */}
                <span className="td-more-picture" aria-hidden="true">
                  <ProjectImage image={p.images[also[p.slug].picture]} alt="" sizes="40vw" loading="lazy" />
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

function VirtualLink({ ride, onRide }) {
  return (
    <section data-chapter="link" data-ground="volt" aria-labelledby="virtual-link" className="td-chapter td-hold td-link-chapter">
      <div className="td-back">
        <h2 id="virtual-link" className="td-giant"><i>Virtual</i> <i>Link</i></h2>
      </div>
      <div className="td-front">
        <Slot name="link" alt="Ali's grey Audi S6 from the side." />
        <div className="td-link-words">
          <p className="td-body">
            The S6 is my daily. It sits a little lower thanks to Virtual Link, the suspension module I’m lead engineer on at Pinnatec.{" "}
            <Link to="/work/pinnatec-auto" className="td-link whitespace-nowrap">How it works</Link>
          </p>
          <div className="td-ride">
            <label htmlFor="ride">Ride height</label>
            <input
              id="ride"
              type="range"
              min="0"
              max="100"
              step="1"
              defaultValue="0"
              aria-valuetext="Normal"
              ref={(input) => {
                ride.current.input = input;
              }}
              onChange={(e) => {
                const value = Number(e.target.value);
                setRide(e.target, value);
                Object.assign(ride.current, { to: value / 100, own: true });
                onRide();
              }}
            />
            <span aria-hidden="true">Normal</span>
            <span aria-hidden="true">Lowered</span>
          </div>
        </div>
      </div>
    </section>
  );
}

const inShop = (slug) => teardown.photos.find((p) => p.slug === slug);

// The real thing, after all those renders: the photographs of both cars, of
// Ali, and of where they were taken, flown through in this order. `at` is how
// far from the middle each hangs, as a share of the window. The last, both
// cars together, comes up until it fills the page.
const s4View = (id, caption) => ({ ...s4Views.find((v) => v.id === id), caption });
const s6View = (id, caption) => ({ ...s6Views.find((v) => v.id === id), caption });
const ROLL = [
  { ...s4View("front", "The S4, Boston Public Library"), at: [-0.31, -0.03] },
  { ...s6View("front", "The S6"), at: [0.31, 0.06] },
  { ...operator, at: [-0.37, 0.17], wide: true },
  { ...s4View("rear", "The S4, February 2026"), at: [0.31, -0.12] },
  { image: { src: s6Night, width: 960, height: 1280 }, alt: "Ali's grey Audi S6 at night in front of the Boston Public Library, headlights on.", caption: "The S6, same spot", at: [-0.31, 0.02] },
  { ...workPhotos["Amazon Web Services"][0], caption: "Kiro launch event, July 2026", at: [0.31, 0.1] },
  { ...s6View("bay", "The S6’s twin turbos"), at: [-0.37, -0.2], wide: true },
  { ...workPhotos["Amazon Web Services"][1], caption: "First day at Amazon", at: [0.31, 0.02] },
  { ...s4View("bay", "The S4’s supercharged V6"), at: [-0.37, 0.18], wide: true },
  { ...portrait, caption: "Seattle, July 2026", at: [0.31, -0.08] },
  { ...inShop("bmw-carplay-retrofit"), caption: "CarPlay in a friend’s 328xi", at: [-0.31, 0.04] },
  { image: { src: boston, width: 960, height: 1280 }, alt: "Boston at night from high up.", caption: "Boston", at: [0.31, 0.08] },
  { ...s4View("wheel", "R8 wheel, October 2024"), at: [-0.37, -0.14], wide: true },
  { ...s6View("rear", "Both of them"), at: [0, 0], wide: true },
];

function Real({ onOpen }) {
  return (
    <section data-chapter="real" data-ground="ink" aria-labelledby="real" className="td-chapter td-hold td-real">
      <div className="td-back">
        <h2 id="real" className="td-giant"><i>Not a</i> <i>render</i></h2>
      </div>
      <div className="td-front">
        <ul className="td-roll">
          {ROLL.map(({ image, alt, caption, at, wide }, i) => (
            <li key={alt} data-photo={at.join(",")} data-wide={wide} style={{ zIndex: ROLL.length - i }}>
              <button
                type="button"
                aria-label={`Open the photo: ${caption ?? alt}`}
                onClick={(e) => {
                  e.currentTarget.focus({ preventScroll: true });
                  onOpen(i);
                }}
              >
                <ProjectImage image={image} alt={alt} sizes="(max-width: 767px) 90vw, 60vw" loading="lazy" />
              </button>
              {caption && <p>{caption}</p>}
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// What is on the bench: the photograph each came out of, and the thing.
const BENCH = [
  { ...inShop("sumo-robot"), thing: "robot", deep: "0.3" },
  { ...inShop("iphone-teardown"), thing: "phone", deep: "0.3" },
  { ...inShop("rubiks-cube"), thing: "cube" },
  { ...inShop("bmw-tuning-module"), body: "Loading a custom tune onto a friend’s 328xi through this module.", thing: "module", deep: "0.26" },
  { ...inShop("wrestling"), thing: "wrestling", deep: "0.22" },
];

// The stickers, thrown down beside the shop's title: [name, left and top as
// a share of the space, tilt]. The Claude and OpenAI ones know each other.
const STUCK = [
  ["s4", 2, 16, -8], ["claude", 22, 4, -14], ["jackal", 41, 20, 8], ["porsche", 62, 2, -7], ["kiro", 82, 14, 11],
  ["philips", 9, 48, 12], ["aws", 28, 42, -9], ["jett", 49, 46, 18], ["openai", 67, 44, 8], ["ie", 86, 52, -6],
  ["nvidia", 1, 78, -9], ["daggers", 19, 72, 15], ["s6", 38, 84, 6], ["gourd", 57, 76, -8], ["pinnatec", 70, 80, -12], ["audi", 82, 86, -5],
];

function Shop({ onOpen }) {
  return (
    <section data-chapter="shop" data-ground="bone" aria-labelledby="shop" className="td-chapter td-shop">
      <div className="td-front">
        <div className="td-wrap td-shop-top">
          <div>
            <h2 id="shop" data-rise="" className="td-title">{teardown.title}</h2>
            <p data-rise="" className="td-statement mt-5">{teardown.lede}</p>
          </div>
          <div className="td-stickers">
            {STUCK.map(([name, left, top, tilt]) => (
              <Movable key={name} id={`sticker:${name}`} kind="sticker" className="absolute" style={{ left: `${left}%`, top: `${top}%` }}>
                <span className="block" style={{ rotate: `${tilt}deg` }}><Sticker name={name} /></span>
              </Movable>
            ))}
          </div>
        </div>
        <ul className="td-wrap td-bench">
          {BENCH.map(({ slug, thing, deep, title, body, alt, image }, i) => (
            <li key={slug} data-item={thing}>
              <button type="button" aria-label={`${title}: open the photo`} onClick={() => onOpen(ROLL.length + i)}>
                {thing === "cube" ? (
                  // Built, not photographed: the picture is only for a page
                  // without it.
                  <span data-thing="cube" className="td-thing">
                    <ProjectImage image={image} alt={alt} sizes="40vw" loading="lazy" />
                  </span>
                ) : (
                  <Thing name={thing} alt={alt} deep={deep} />
                )}
              </button>
              <h3 data-rise="">{title}</h3>
              <p data-rise="" className="td-body">{body}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Writing() {
  return (
    <section data-chapter="writing" data-ground="bone" aria-labelledby="writing" className="td-chapter td-writing">
      <div className="td-front td-wrap">
        <h2 id="writing" className="td-title">Writing</h2>
        <PostList posts={posts.slice(0, 5)} />
      </div>
    </section>
  );
}

function Open() {
  return (
    <section data-chapter="open" data-ground="ink" aria-labelledby="open-source" className="td-chapter td-open">
      <div className="td-front td-wrap">
        <h2 id="open-source" className="td-title">Open source</h2>
        <MyProjects />
        <div className="td-open-grid">
          <div data-rise=""><OpenSource groups={github.contributions} /></div>
          <div data-rise="">
            {readCalendar(github.calendar) && <GithubYear calendar={github.calendar} starTotal={github.starTotal} profile={links.github} />}
            <section aria-labelledby="ask" className="td-ask" data-nosnippet="">
              <h2 id="ask" className="td-sub">Ask AI</h2>
              <AskBox api={SITE_API || "/_portfolio"} />
            </section>
          </div>
        </div>
        {SITE_API && <div className="td-lid"><StickerSection api={SITE_API} /></div>}
      </div>
    </section>
  );
}

function End({ onPlay }) {
  return (
    <section data-chapter="end" data-ground="ink" aria-labelledby="contact" className="td-chapter td-hold td-end">
      <div className="td-back">
        <p className="td-name" aria-hidden="true">
          <span>{profile.first}</span> <span>{profile.last}</span>
        </p>
      </div>
      <div className="td-front">
        <Slot name="end" onClick={onPlay} alt="The S4 whole again beside the S6, at night, headlights on." />
        <footer className="td-end-words">
          <Contact />
          <div className="td-end-side">
            <PlaygroundLink onPointerEnter={onPlay} onFocus={onPlay} />
            <Cities />
          </div>
        </footer>
      </div>
    </section>
  );
}

// The console's greeting, once a page load.
let greeted = false;

const gallery = [
  ...ROLL.map(({ image, alt, caption }) => ({ src: image.src, alt, title: caption })),
  ...BENCH.map(({ image, alt, title, body }) => ({ src: image.src, alt, title, caption: body })),
];

export default function FrontHome() {
  useTitle(`${profile.name} · Software Engineer`);
  const root = useRef(null);
  const canvas = useRef(null);
  const ride = useRef({ to: 0, own: false, input: null });
  const [shown, setShown] = useState(null);
  const [stage, scene] = useStory(root, canvas, ride);

  useEffect(() => {
    if (greeted) return;
    greeted = true;
    console.log(...hello());
  }, []);

  return (
    <PickupBoard>
      <div ref={root} className="td" data-stage={stage} data-ground="volt">
        <FrontHeader />
        <canvas ref={canvas} className="td-canvas" aria-hidden="true" />
        {/* Focusable from script only, for "Put them back" to hand the focus
            back to when it goes. */}
        <main tabIndex={-1} className="focus-visible:shadow-none">
          <Hero onFlash={() => scene.current?.flash()} />
          <Parts />
          <Intro />
          <Work />
          <Projects />
          <VirtualLink ride={ride} onRide={() => scene.current?.wake()} />
          <Real onOpen={setShown} />
          <City slot={<Slot name="city" alt="Ali's Audi S4 from behind, tail lights on." />} onLamps={() => scene.current?.flash()} />
          <Shop onOpen={setShown} />
          <Writing />
          <Open />
          <End onPlay={() => scene.current?.flash()} />
        </main>
        <Lightbox photos={gallery} index={shown} onChange={setShown} onClose={() => setShown(null)} />
      </div>
    </PickupBoard>
  );
}
