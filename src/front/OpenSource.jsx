// src/front/OpenSource.jsx: the homepage's open source: his own projects
// with their stars, then every repository he has had a pull request merged
// into, each of which opens to list them.
import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronDown, Star } from "lucide-react";
import ProjectImage from "../components/projects/ProjectImage";
import { featuredProjects, frontProjects } from "../data/projects";
import { formatDate } from "./posts";
import { formatCount } from "./github-year";
import { FIRST, kindLabel, shortDate, splitTitle } from "./pull-title";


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

export default function OpenSource({ groups }) {
  return (
    <>
      {myProjects.length > 0 && (
        <>
          <h3 className="td-sub">My projects at Sideband</h3>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {myProjects.map((project) => <ProjectRepo key={project.slug} project={project} />)}
          </ul>
        </>
      )}
      {groups.length > 0 && (
        <>
          <h3 className="td-sub mt-10">Projects I’ve contributed to</h3>
          <ul className="mt-2">
            {groups.map((group) => <Repo key={group.repo} group={group} />)}
          </ul>
        </>
      )}
    </>
  );
}
