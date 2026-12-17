// src/front/FrontHome.jsx: aliyounes.dev.
//
// The pictures in the margins can be picked up, moved and opened full size.
import React, { createContext, useContext, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, ArrowUpRight, ChevronDown, FileText, Mail, Star } from "lucide-react";
import ProjectImage from "../components/projects/ProjectImage";
import { featuredProjects, frontProjects } from "../data/projects";
import { profile, links } from "../data/profile";
import { headline, intro, photos, playgroundCard, timeline } from "../data/home";
import { PLAYGROUND } from "../data/site";
import portrait from "../assets/Photos/portrait-seattle-640.webp";
import driving from "../assets/Photos/portrait-drive-640.webp";
import playgroundFrame from "../assets/Intro/rush.webp";
import github from "../data/github.json";
import { formatDate, posts } from "./posts";
import { COLUMN, useTitle } from "./lib";
import { BrandIcon } from "./icons";
import { FollowOnX, FrontFooter, FrontHeader, PostList, SectionLabel } from "./parts";
import NightShift from "./NightShift";
import Lightbox from "./Lightbox";
import GithubYear from "./GithubYear";
import { formatCount, readCalendar } from "./github-year";
import { Sticker } from "./Stickers";
import { Movable, PickupBoard } from "./Pickup";
import Cities from "./Cities";
import Projects from "./Projects";
import StickerSection from "./StickerSection";
import Garage from "./Garage";
import { FIRST, kindLabel, shortDate, splitTitle } from "./pull-title";
import { hello } from "./hello";
import AskBox from "./AskBox";

const LATEST = 5;
const resume = `${import.meta.env.BASE_URL}resume.pdf`;

// The deployed site shares a service for Ask and the sticker wall.
const SITE_API = (import.meta.env.VITE_SITE_API || "").replace(/\/+$/, "");

/** The work history, one entry a company, laid out the way hadisalman.com
 *  lays out its journey: a dot on a line, the logo, the dates, the company,
 *  what it is, and each role there with its own dates. A filled dot is one
 *  still going, or about to start. A company or role with a page of its own
 *  is a link to it. */
function Timeline({ items }) {
  return (
    <ol className="mt-6">
      {items.map((item, i) => (
        <li key={item.org} className="relative grid grid-cols-[2.5rem_1fr] gap-x-4 pb-9 pl-7 last:pb-0 sm:grid-cols-[3rem_1fr] sm:gap-x-5">
          {i < items.length - 1 && <span className="absolute -bottom-1 left-[5px] top-5 w-px bg-bone/15" aria-hidden="true" />}
          <span
            className={`absolute left-0 top-1.5 size-[11px] rounded-full border-2 ${item.current ? "border-volt bg-volt" : "border-bone/40 bg-ink"}`}
            aria-hidden="true"
          />
          {/* On the dark tile every logo shares; all were checked against it. */}
          <div className="chamfer chamfer-sm flex size-10 items-center justify-center bg-ink-raised p-1.5 sm:size-12 sm:p-2">
            <img src={item.logo} alt="" loading="lazy" decoding="async" className="size-full object-contain" />
          </div>
          <div className="min-w-0">
            <p className="text-sm tabular-nums text-dim">{item.when}</p>
            <h3 className="mt-0.5 font-display text-lg font-semibold leading-snug text-bone text-balance">
              {item.slug ? <WorkLink slug={item.slug}>{item.org}</WorkLink> : item.org}
            </h3>
            {item.role && <p className="text-muted">{item.role}</p>}
            {item.note && <p className="mt-1 text-pretty text-sm text-dim">{item.note}</p>}
            {item.roles && (
              <ul className="mt-3 space-y-3">
                {item.roles.map((role) => (
                  <li key={role.title} className="relative pl-4">
                    <span className="absolute left-0 top-2.5 size-1 rounded-full bg-volt" aria-hidden="true" />
                    <p className="font-medium text-bone">
                      {role.slug ? <WorkLink slug={role.slug}>{role.title}</WorkLink> : role.title}
                      {role.incoming && <span className="ml-2 text-sm font-semibold text-volt">Incoming</span>}
                    </p>
                    <p className="text-sm tabular-nums text-dim">{role.when}</p>
                    {role.note && <p className="mt-0.5 text-pretty text-sm text-dim">{role.note}</p>}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}

function WorkLink({ slug, children }) {
  return (
    <Link to={`/work/${slug}`} className="transition-colors duration-150 hover:text-volt">
      {children}
    </Link>
  );
}

// Every photo on the page, in the order they appear, for the full-size view
// to step through, and each one's name, to tell a moved one apart.
const portraitPhotos = [
  { src: portrait, alt: "Ali in Seattle wearing headphones." },
  { src: driving, alt: "Ali wearing sunglasses in his car." },
];
const gallery = [...Object.values(photos), ...portraitPhotos];
const photoName = new Map(Object.entries(photos).map(([name, photo]) => [photo, name]));
const OpenPhoto = createContext(() => {});

// The tilted ones straighten, lift and grow a little under the pointer. The
// Boston band is the width of the page and stays where it is.
const lift =
  "transition-transform duration-200 ease-out hover:z-10 hover:-translate-y-1.5 hover:rotate-0 hover:scale-105 focus-visible:rotate-0 motion-reduce:transition-none";

/** One photo, no caption. Size and tilt are set where it is placed. Pointed
 *  at, it straightens and lifts; pressed, it opens full size. */
function Photo({ photo, wide = false, className = "" }) {
  const open = useContext(OpenPhoto);
  return (
    <span className={`relative block ${wide ? "w-full" : lift} ${className}`}>
      {/* Focused first, so the viewer gives the focus back to this button
          when it closes; a mouse press does not focus it. */}
      <button
        type="button"
        onClick={(e) => {
          e.currentTarget.focus({ preventScroll: true });
          open(photo);
        }}
        className="block w-full cursor-zoom-in"
      >
        <img
          src={photo.src}
          alt={photo.alt}
          width={wide ? 1120 : 480}
          height={wide ? 630 : 640}
          loading="lazy"
          decoding="async"
          className={`chamfer chamfer-sm block w-full bg-ink-raised object-cover ${wide ? "aspect-video" : "aspect-[3/4]"}`}
        />
      </button>
    </span>
  );
}

/** A thing in the margin that drifts toward the cursor, and can be picked
 *  up. --px and --py run -1 to 1 across the window (set on <main> below);
 *  `depth` is how many pixels that is at the edge, so nearer things move
 *  further. The drift is `translate` rather than `transform`, so it adds to
 *  a photo's own tilt and lift instead of replacing them; once an item has
 *  been moved, its place is the translate instead. */
function Float({ className = "", ...props }) {
  return <Movable {...props} className={`absolute hidden hover:z-10 xl:block ${className}`} />;
}

// Where each section's photos and stickers go. From xl up the page has room
// either side of the column, so they hang in the margins beside the section,
// tilted a little either way, and drift with the cursor (`depth`: stickers
// more than photos, and not two the same). Below xl the photos sit in the
// column as a tilted row, except the ones marked `inline: false`, which a
// phone has no room for; the stickers are margin-only.
//
// A photo's `place` is Tailwind. A sticker's `at` is [side, x, y, tilt]:
// the left or right margin, pixels out from the column, pixels down from the
// section's top, degrees. Set by hand to look thrown on rather than laid
// out, and checked at 1280 and 1440 wide so none lands on a photo or off
// the screen. The S4 and S6 badges sit by their engine bays.
const SCATTER = {
  intro: [
    { photo: photos.aws, tilt: "rotate-[5deg]", place: "left-full top-44 ml-14 w-44", depth: 10 },
    { photo: photos.amazon, tilt: "-rotate-[6deg]", place: "right-full top-72 mr-14 w-40", depth: 12 },
    { sticker: "claude", at: ["l", 138, 84, -14], depth: 24 },
    { sticker: "kiro", at: ["r", 164, 55, 11], depth: 18 },
    { sticker: "openai", at: ["r", 26, 464, 8], depth: 22 },
    { sticker: "aws", at: ["l", 20, 548, -9], depth: 16 },
  ],
  writing: [
    { photo: photos.seattle, tilt: "-rotate-2", place: "right-full top-0 mr-14 w-44", depth: 12 },
    { photo: photos.needle, tilt: "rotate-3", place: "left-full top-36 ml-16 w-36", depth: 10 },
    { sticker: "philips", at: ["r", 168, 4, 13], depth: 20 },
    { sticker: "jett", at: ["l", 150, 282, -21], depth: 26 },
    { sticker: "eddies", at: ["r", 32, 404, -11], depth: 17 },
  ],
  experience: [
    { photo: photos.s4Engine, tilt: "-rotate-2", place: "right-full top-12 mr-14 w-40", depth: 10, inline: false },
    { sticker: "s4", at: ["l", 112, 282, -8], depth: 15 },
    { photo: photos.s6Engine, tilt: "rotate-2", place: "left-full top-12 ml-14 w-40", depth: 12, inline: false },
    { sticker: "s6", at: ["r", 84, 284, 7], depth: 19 },
    { sticker: "jackal", at: ["r", 188, 372, 14], depth: 23 },
    { sticker: "ie", at: ["l", 38, 392, -6], depth: 18 },
    { sticker: "daggers", at: ["l", 168, 528, 17], depth: 25 },
    { sticker: "pinnatec", at: ["r", 34, 566, -12], depth: 16 },
    { sticker: "porsche", at: ["l", 62, 812, -10], depth: 21 },
  ],
  built: [
    { photo: photos.wrestling, tilt: "-rotate-2", place: "right-full top-6 mr-14 w-44", depth: 10 },
    { photo: photos.robot, tilt: "rotate-2", place: "left-full top-2 ml-14 w-40", depth: 12, inline: false },
    { sticker: "nvidia", at: ["r", 186, 252, -9], depth: 22 },
    { sticker: "amd", at: ["l", 26, 300, 6], depth: 18 },
  ],
  // The two cars, both outside the Boston Public Library, beside the way
  // into the garage they are parked in.
  playground: [
    { photo: photos.s4, tilt: "rotate-2", place: "right-full top-6 mr-14 w-44", depth: 10 },
    { photo: photos.s6, tilt: "-rotate-2", place: "left-full top-24 ml-14 w-44", depth: 12 },
    { sticker: "gourd", at: ["l", 156, 300, -8], depth: 24 },
    { sticker: "audi", at: ["r", 96, 360, -5], depth: 17 },
  ],
};

/** A sticker's spot, from its `at`. */
function spot([side, x, y]) {
  return { top: y, [side === "l" ? "right" : "left"]: `calc(100% + ${x}px)` };
}

function Scatter({ items, className = "" }) {
  const open = useContext(OpenPhoto);
  const inline = items.filter((item) => item.photo && item.inline !== false);
  return (
    <>
      {inline.length > 0 && (
        <div className={`flex items-end justify-center gap-5 xl:hidden ${className}`}>
          {inline.map((item) => (
            <Movable
              key={item.photo.src}
              id={`row:${photoName.get(item.photo)}`}
              kind="photo"
              onOpen={() => open(item.photo)}
              className="w-36 sm:w-44"
            >
              <Photo photo={item.photo} className={item.tilt} />
            </Movable>
          ))}
        </div>
      )}
      {items.map((item) =>
        item.photo ? (
          <Float
            key={item.photo.src}
            id={`photo:${photoName.get(item.photo)}`}
            kind="photo"
            depth={item.depth}
            onOpen={() => open(item.photo)}
            className={item.place}
          >
            <Photo photo={item.photo} className={item.tilt} />
          </Float>
        ) : (
          <Float key={item.sticker} id={`sticker:${item.sticker}`} kind="sticker" depth={item.depth} style={spot(item.at)}>
            <span className="block" style={{ rotate: `${item.at[3]}deg` }} data-sticker={item.sticker}>
              <Sticker name={item.sticker} />
            </span>
          </Float>
        ),
      )}
    </>
  );
}

const textLink =
  "inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-volt";

const compact = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 1 });
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;

// Each contributed repository's owner's avatar, saved next to the snapshot
// by scripts/github-snapshot.mjs, so no picture comes from another host.
// Keyed by the owner's name in lower case. A row without one shows the
// owner's initial instead.
const avatars = Object.fromEntries(
  Object.entries(import.meta.glob("../assets/front/avatars/*.{png,jpg}", { eager: true, import: "default" })).map(([file, url]) => [
    file.split("/").pop().replace(/\.\w+$/, ""),
    url,
  ]),
);

const row = "grid grid-cols-[2.5rem_1fr_auto] items-start gap-x-4 px-3 py-5 sm:grid-cols-[3rem_1fr_auto] sm:items-center sm:gap-x-5";
const rowHover = "transition-colors duration-150 hover:bg-ink-raised active:bg-ink-line/60";
// The picture's slot: one cut tile for a logo or an avatar alike, so a logo
// whose own dark plate would vanish into the page still has an edge.
const tile = "chamfer chamfer-sm flex size-10 items-center justify-center bg-ink-raised p-1 sm:size-12 sm:p-1.5";
const rowName = "font-display text-lg font-semibold leading-snug text-bone transition-colors duration-150 sm:text-xl";

/** A count of stars, with what it counts for a screen reader. The star is
 *  filled gold, the one place the page uses it, so the count is the first
 *  thing the eye finds at the end of a row; volt stays the colour of links. */
function Stars({ n, className = "" }) {
  return (
    <span className={`inline-flex items-center gap-1.5 text-base font-semibold tabular-nums text-bone ${className}`}>
      <Star className="size-[1.125rem] fill-current text-[#f2b632]" aria-hidden="true" />
      <span className="sr-only">GitHub stars: </span>
      {compact.format(n)}
    </span>
  );
}

/** A repository's owner, as their avatar, or their initial when there is no
 *  saved avatar. The avatar fills the tile, so one with its own dark plate
 *  is that plate, cut like every other tile, rather than a box in a box. */
function OwnerMark({ owner }) {
  const src = avatars[owner.toLowerCase()];
  return (
    <span className={`${src ? tileFull : tile} font-display font-semibold uppercase text-dim`} aria-hidden="true">
      {src ? <img src={src} alt="" width="48" height="48" loading="lazy" decoding="async" className="size-full object-cover" /> : owner[0]}
    </span>
  );
}

const tileFull = "chamfer chamfer-sm flex size-10 items-center justify-center overflow-hidden bg-ink-raised sm:size-12";

/** One merged pull request on one line: its number, its words, its kind
 *  (the title's prefix: fix · web, CW-17b) and the day it merged. The lines
 *  share their columns (the list is the grid, each line a subgrid). The
 *  number's column is the same width in every list, room for a six-figure
 *  "#200878", so every title starts at one edge down the whole section; the kind's column is as wide as the
 *  longest kind in its list, its words set to the right, and a phone leaves
 *  it out. The whole line opens the pull request. A title is one line with
 *  an ellipsis where a pointer can show the rest, and up to two lines on a
 *  phone, which has no hover. */
function PullLine({ pull, now }) {
  const parts = splitTitle(pull.title);
  const kind = kindLabel(parts);
  return (
    <li className="col-span-full grid grid-cols-subgrid [&+&]:border-t [&+&]:border-ink-line/70">
      <a
        href={pull.url}
        target="_blank"
        rel="noreferrer"
        title={pull.title}
        aria-label={`${pull.title}, pull request ${pull.number}, merged ${formatDate(pull.merged)}`}
        className="group/pull col-span-full grid min-h-10 grid-cols-subgrid items-center transition-[background-color,box-shadow] duration-150 hover:bg-ink-raised hover:shadow-[-12px_0_#131316,12px_0_#131316] focus-visible:bg-ink-raised active:bg-ink-line/60"
      >
        <span className="text-sm tabular-nums text-dim">#{pull.number}</span>
        <span className="min-w-0 text-[15px] text-muted transition-colors duration-150 group-hover/pull:text-bone group-focus-visible/pull:text-bone max-sm:py-2 max-sm:leading-snug">
          {/* The clamp is on a span of its own: as the grid's item it would
              be made a block and never clamp. */}
          <span className="block max-sm:line-clamp-2 sm:truncate">{parts.text}</span>
        </span>
        {/* Empty, it takes no room, so a list with no kinds gives its titles
            the width. */}
        <span className={`hidden max-w-[10.5rem] truncate text-right text-sm text-dim sm:block ${kind ? "pl-4" : ""}`}>{kind}</span>
        <time dateTime={pull.merged} className="pl-4 text-right text-sm tabular-nums text-dim">
          {shortDate(pull.merged, now)}
        </time>
      </a>
    </li>
  );
}

/** A repository's pull requests, from the name's column, or on a phone from
 *  the row's own edge, so the titles have the width: the newest five, then
 *  all of them on request, and back. "Show all" hands the focus to the first
 *  pull request it brought; "Show fewer" keeps it, and keeps itself in view
 *  as the list shrinks above it. */
function PullList({ id, pulls, hidden }) {
  const [all, setAll] = useState(false);
  const list = useRef(null);
  const more = useRef(null);
  const after = useRef(null);
  const now = new Date();
  const shown = all ? pulls : pulls.slice(0, FIRST);
  useLayoutEffect(() => {
    const what = after.current;
    after.current = null;
    if (what === "all") list.current?.children[FIRST]?.querySelector("a")?.focus();
    else if (what === "fewer") more.current?.scrollIntoView({ block: "nearest" });
  }, [all]);
  const toggle = () => {
    after.current = all ? "fewer" : "all";
    setAll(!all);
  };
  return (
    <div id={id} hidden={hidden} className="pb-5 sm:pl-[4.25rem]">
      <ol ref={list} className="grid grid-cols-[3.75rem_minmax(0,1fr)_auto] sm:grid-cols-[3.75rem_minmax(0,1fr)_auto_auto]">
        {shown.map((pull) => (
          <PullLine key={pull.number} pull={pull} now={now} />
        ))}
      </ol>
      {pulls.length > FIRST && (
        <button
          ref={more}
          type="button"
          onClick={toggle}
          className="-mb-2 inline-flex min-h-11 items-center gap-1.5 text-sm font-medium text-dim transition-colors duration-150 hover:text-volt"
        >
          {all ? "Show fewer" : `Show all ${pulls.length}`}
          <ChevronDown className={`size-3.5 transition-[rotate] duration-150 motion-reduce:transition-none ${all ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

/** One repository: its owner's avatar; its name, the way to it on GitHub;
 *  how many of his pull requests it merged; its stars; and the button that
 *  lists them. A click anywhere else on the row toggles the list too, for a
 *  pointer's sake; the button is the control for a keyboard and a screen
 *  reader. */
function Repo({ group }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const [owner, name] = group.repo.split("/");
  const toggle = (e) => {
    if (!e.target.closest("a, button")) setOpen((o) => !o);
  };
  return (
    <li className="border-b border-ink-line last:border-b-0">
      <div onClick={toggle} className={`group/row -mx-3 cursor-pointer ${row} ${rowHover}`}>
        <OwnerMark owner={owner} />
        <span className="min-w-0">
          <a
            href={group.url}
            target="_blank"
            rel="noreferrer"
            className={`group/name -my-[10px] inline-block break-words py-[10px] ${rowName} hover:text-volt focus-visible:text-volt`}
          >
            <span className="text-dim transition-colors duration-150 group-hover/name:text-volt group-focus-visible/name:text-volt">{owner}/</span>
            {/* A narrow screen wraps after the slash, keeping the repo name intact. */}
            <wbr />
            <span className="whitespace-nowrap">
              {name}
            </span>
          </a>
          <span className="mt-2 block tabular-nums text-muted">{plural(group.merged, "merged pull request", "merged pull requests")}</span>
          <Stars n={group.stars} className="mt-2 sm:hidden" />
        </span>
        <span className="flex items-center gap-2">
          <Stars n={group.stars} className="hidden w-[5.5rem] justify-end sm:inline-flex" />
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            aria-label={`${open ? "Hide" : "Show"} merged pull requests in ${group.repo}`}
            onClick={() => setOpen((o) => !o)}
            className="-my-3 -mr-3.5 flex size-11 items-center justify-center text-dim transition-colors duration-150 hover:text-volt group-hover/row:text-volt"
          >
            <ChevronDown className={`size-4 transition-[rotate] duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
          </button>
        </span>
      </div>
      <PullList id={id} pulls={group.pulls} hidden={!open} />
    </li>
  );
}

const myProjects = [...featuredProjects, ...frontProjects].filter(
  (p) => (p.slug === "eternal-monitor" || p.slug === "clawtrate") && p.github && Number.isInteger(p.stars),
);

function ProjectRepo({ project }) {
  return (
    <li>
      <a href={project.github} target="_blank" rel="noreferrer" className="group block h-full">
        <span className="chamfer grid h-full grid-cols-[3rem_1fr_auto] items-center gap-x-4 gap-y-1.5 bg-ink-raised p-5 transition-colors duration-150 group-hover:bg-ink-line/60">
          <span className="row-span-2">
            <ProjectImage image={project.logo} sizes="48px" alt="" loading="lazy" className="size-12 object-contain" />
          </span>
          <span className="font-display text-lg font-semibold leading-snug group-hover:text-volt group-focus-visible:text-volt">
            {project.title}
          </span>
          <ArrowUpRight aria-hidden="true" className="size-4 text-dim group-hover:text-volt group-focus-visible:text-volt" />
          <span className="col-span-2 flex items-center gap-2">
            <Star aria-hidden="true" className="size-5 shrink-0 fill-current text-[#f2b632]" />
            <span className="work-value tabular-nums">{formatCount(project.stars)}</span>{" "}
            <span className="text-sm text-muted">GitHub {project.stars === 1 ? "star" : "stars"}</span>
          </span>
        </span>
      </a>
    </li>
  );
}

function OpenSource({ groups }) {
  if (!myProjects.length && !groups.length) return null;
  return (
    <section aria-labelledby="open-source" className="relative mt-16 xl:mt-20">
      <SectionLabel id="open-source">Open source</SectionLabel>
      {myProjects.length > 0 && (
        <>
          <h3 className="mt-5 font-sans font-medium tracking-normal text-muted">My projects at Sideband</h3>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2">
            {myProjects.map((project) => <ProjectRepo key={project.slug} project={project} />)}
          </ul>
        </>
      )}
      {groups.length > 0 && (
        <>
          <h3 className="mt-8 font-sans font-medium tracking-normal text-muted">Projects I’ve contributed to</h3>
          <ul>
            {groups.map((group) => <Repo key={group.repo} group={group} />)}
          </ul>
        </>
      )}
    </section>
  );
}

// The console's greeting, once a page load.
let greeted = false;

export default function FrontHome() {
  useTitle(`${profile.name} · Software Engineer`);
  const [shown, setShown] = useState(null);
  const openPhoto = (photo) => setShown(gallery.indexOf(photo));

  useEffect(() => {
    if (greeted) return;
    greeted = true;
    console.log(...hello());
  }, []);

  // The cursor's place in the window, -1 to 1 on each axis, as --px and
  // --py on <main>, for the margin's Floats. Once a frame at most, and only
  // for a mouse or trackpad and a reader who has not asked for less motion.
  const stage = useRef(null);
  useEffect(() => {
    const el = stage.current;
    if (!window.matchMedia("(pointer: fine)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let frame = 0;
    let x = 0;
    let y = 0;
    const apply = () => {
      frame = 0;
      el.style.setProperty("--px", x.toFixed(3));
      el.style.setProperty("--py", y.toFixed(3));
    };
    const move = (e) => {
      x = (e.clientX / window.innerWidth) * 2 - 1;
      y = (e.clientY / window.innerHeight) * 2 - 1;
      if (!frame) frame = requestAnimationFrame(apply);
    };
    window.addEventListener("pointermove", move, { passive: true });
    return () => {
      window.removeEventListener("pointermove", move);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <OpenPhoto.Provider value={openPhoto}>
      <PickupBoard>
        <FrontHeader />

        {/* Focusable from script only, for "Put them back" to hand the focus
            back to when it goes. */}
        <main ref={stage} tabIndex={-1} className={`${COLUMN} pb-24 focus-visible:shadow-none`}>
          <section aria-labelledby="intro" className="profile relative pt-6 sm:pt-8">
            <NightShift />
            <div className="identity relative grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 sm:gap-x-5">
              <button type="button" className="portrait row-span-2 size-[76px] sm:size-[108px]"
                aria-label="Open photos of Ali"
                onClick={(e) => openPhoto(portraitPhotos[e.detail && matchMedia("(hover: hover)").matches ? 1 : 0])}>
                <img src={portrait} alt="" width="108" height="108" className="chamfer size-full object-cover" />
                <img src={driving} alt="" width="108" height="108" className="chamfer absolute inset-0 size-full object-cover" />
              </button>
              <div className="min-w-0 self-end">
                <h1 id="intro" className="font-display text-4xl font-semibold leading-none text-bone text-balance sm:text-5xl">
                  {profile.name}
                </h1>
                {/* The two halves wrap as wholes on a narrow screen. */}
                <p className="mt-1.5 text-sm text-muted sm:text-base">
                  {headline.map((part, i) => (
                    <React.Fragment key={part}>
                      {i > 0 && " "}
                      <span className="inline-block">{part}</span>
                    </React.Fragment>
                  ))}
                </p>
              </div>
              <Cities className="col-start-2 mt-1.5 self-start" />
            </div>

            <p className="prose-lede mt-6 text-pretty">{intro.lede}</p>
            <p className="prose-dark mt-3 text-pretty">{intro.line}</p>

            <div className="socials mt-6 flex flex-wrap items-center gap-5 sm:gap-6">
              <FollowOnX />
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                <a href={links.github} target="_blank" rel="noreferrer" className={textLink}>
                  <BrandIcon name="github" /> GitHub
                </a>
                <a href={links.linkedin} target="_blank" rel="noreferrer" className={textLink}>
                  <BrandIcon name="linkedin" /> LinkedIn
                </a>
                <a href={resume} target="_blank" rel="noreferrer" className={textLink}>
                  <FileText className="size-4" aria-hidden="true" /> Résumé
                </a>
                <a href={links.email} className={textLink}>
                  <Mail className="size-4" aria-hidden="true" /> Email
                </a>
              </div>
            </div>

            <section aria-labelledby="ask" className="ask-area mt-9 sm:mt-10" data-nosnippet="">
              <SectionLabel id="ask">Ask AI</SectionLabel>
              <AskBox api={SITE_API || "/_portfolio"} />
            </section>
            <Scatter items={SCATTER.intro} className="snapshots mt-10" />
          </section>

          <div className="relative mt-14 sm:mt-20">
            <Projects />
            <Scatter items={SCATTER.built} className="snapshots mt-10" />
          </div>

          <section aria-labelledby="writing" className="relative mt-16 xl:mt-20">
            <SectionLabel
              id="writing"
              action={
                <Link to="/blog" className={textLink}>
                  All posts <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              Writing
            </SectionLabel>
            <div className="mt-5">
              <PostList posts={posts.slice(0, LATEST)} />
            </div>
            <Scatter items={SCATTER.writing} className="mt-12" />
          </section>

          <section id="career" aria-labelledby="experience" className="relative mt-16 xl:mt-20">
            <Scatter items={SCATTER.experience} />
            <SectionLabel id="experience">Experience</SectionLabel>
            <Timeline items={timeline} />
          </section>

          <Photo photo={photos.boston} wide className="mt-16" />

          <OpenSource groups={github.contributions} />

          {readCalendar(github.calendar) && <GithubYear calendar={github.calendar} starTotal={github.starTotal} profile={links.github} linkClass={textLink} />}

          {/* The two cars, live, on the page itself (src/front/Garage.jsx).
              The link is to the playground's door, as the header's is: a
              link to its garage would not hold once the city's intro ends. */}
          <section id="bay" aria-labelledby="garage" className="relative mt-16 xl:mt-20">
            <SectionLabel
              id="garage"
              action={
                <Link to={PLAYGROUND} state={{ door: true }} className={textLink}>
                  In the playground <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              }
            >
              Garage
            </SectionLabel>
            <Garage />
            <p className="mt-4 text-sm text-dim">
              My 2013 S4 and S6. <span className="garage-hint">Tap either car to flash its lights. <span className="[@media(pointer:coarse)]:hidden">Drag to turn them.</span>
              <span className="hidden [@media(pointer:coarse)]:inline">Swipe to turn them.</span></span>
            </p>
            <div className="car-notes mt-7 grid gap-6 sm:grid-cols-2">
              <div>
                <h3 className="font-display text-lg font-semibold">S4 <span className="text-dim">B8.5</span></h3>
                <p className="mt-2 text-muted">I tuned the supercharged 3.0 V6 in my daily to 540 whp. That’s an RS4 bumper up front and a set of R8 wheels.</p>
                <button type="button" className="mt-3 text-sm font-medium text-volt" onClick={() => openPhoto(photos.s4Engine)}>See the engine bay</button>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold">S6 <span className="text-dim">C7</span></h3>
                <p className="mt-2 text-muted">My 4.0 twin-turbo V8 sits a little lower thanks to Virtual Link, the suspension module I’m lead engineer on at Pinnatec.</p>
                <Link to="/work/pinnatec-auto" className="mt-3 inline-block text-sm font-medium text-volt">How Virtual Link works</Link>
              </div>
            </div>
          </section>

          <section aria-labelledby="playground" className="relative mt-16 xl:mt-20">
            <Scatter items={SCATTER.playground} className="mb-12" />
            {/* Entering from here requests the full cut on return visits too. */}
            <Link to={PLAYGROUND} state={{ door: true }} className="group block">
              <div className="chamfer overflow-hidden bg-ink-raised">
                {/* The one hazard strip on this page, on the way into the place
                    that has the rest of them. */}
                <div className="hazard h-1.5" aria-hidden="true" />
                <img
                  src={playgroundFrame}
                  alt=""
                  width="1672"
                  height="941"
                  loading="lazy"
                  decoding="async"
                  className="aspect-[2/1] w-full object-cover opacity-90 transition-opacity duration-200 group-hover:opacity-100"
                />
                <div className="p-5 sm:p-7">
                  <p className="text-sm font-medium text-volt">{playgroundCard.label}</p>
                  <h2 id="playground" className="mt-2 font-display text-2xl font-semibold leading-tight text-bone text-balance">
                    {playgroundCard.title}
                  </h2>
                  <p className="mt-2 text-dim">{playgroundCard.body}</p>
                  <span className="mt-6 inline-flex items-center gap-2 font-semibold text-volt">
                    {playgroundCard.cta}
                    <ArrowRight className="size-4 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
                  </span>
                </div>
              </div>
            </Link>
          </section>

          {SITE_API && <StickerSection api={SITE_API} />}
        </main>

        <FrontFooter />
        <Lightbox photos={gallery} index={shown} onChange={setShown} onClose={() => setShown(null)} />
      </PickupBoard>
    </OpenPhoto.Provider>
  );
}
