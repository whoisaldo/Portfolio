// src/front/OpenSource.jsx: the homepage's open source: his own two products
// with their stars across the top, then every repository he has had a pull
// request merged into, each of which opens to list them.
import React, { useId, useLayoutEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { ChevronDown } from "lucide-react";
import { featuredProjects, frontProjects } from "../data/projects";
import { formatDate } from "./posts";
import { FIRST, kindLabel, shortDate, splitTitle } from "./pull-title";
import { Count, StarMark } from "./Stars";
import { CHAPTERS } from "./story";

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

/** A repository's owner, as their avatar, or their initial when there is no
 *  saved avatar. */
function OwnerMark({ owner }) {
  const src = avatars[owner.toLowerCase()];
  return (
    <span className="td-owner" aria-hidden="true">
      {src ? <img src={src} alt="" width="56" height="56" loading="lazy" decoding="async" /> : owner[0]}
    </span>
  );
}

/** One merged pull request on one line: its number, its words, its kind
 *  (the title's prefix: fix · web, CW-17b) and the day it merged. The lines
 *  share their columns (the list is the grid, each line a subgrid). The
 *  number's column is as wide as its longest; the kind's is too, its words set
 *  to the right, and a phone leaves it out. The whole line opens the pull
 *  request. A title is one line with an ellipsis where a pointer can show the
 *  rest, and up to two lines on a phone, which has no hover. */
function PullLine({ pull, now }) {
  const parts = splitTitle(pull.title);
  const kind = kindLabel(parts);
  return (
    <li>
      <a
        href={pull.url}
        target="_blank"
        rel="noreferrer"
        title={pull.title}
        aria-label={`${pull.title}, pull request ${pull.number}, merged ${formatDate(pull.merged)}`}
      >
        <span className="td-pull-soft">#{pull.number}</span>
        <span className="min-w-0">
          {/* The clamp is on a span of its own: as the grid's item it would
              be made a block and never clamp. */}
          <span className="block max-sm:line-clamp-2 sm:truncate">{parts.text}</span>
        </span>
        {/* Empty, it takes no room, so a list with no kinds gives its titles
            the width. */}
        <span className={`td-pull-soft hidden max-w-[10.5rem] truncate text-right sm:block ${kind ? "pl-4" : ""}`}>{kind}</span>
        <time dateTime={pull.merged} className="td-pull-soft pl-4 text-right">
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
    <div id={id} hidden={hidden} className="td-pulls">
      <ol ref={list}>
        {shown.map((pull) => (
          <PullLine key={pull.number} pull={pull} now={now} />
        ))}
      </ol>
      {pulls.length > FIRST && (
        <button
          ref={more}
          type="button"
          onClick={toggle}
          className="td-link min-h-11"
        >
          {all ? "Show fewer" : `Show all ${pulls.length}`}
          <ChevronDown className={`size-4 transition-[rotate] duration-150 motion-reduce:transition-none ${all ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

// What he was to a project beyond its pull requests, and where that is told.
const NOTES = {
  "pawtograder/platform": {
    text: "I was a backend engineer on its grading server from August to December 2026, and I still contribute.",
    to: "/work/pawtograder",
    link: "What I built there",
  },
};

/** One repository: its owner's avatar; its name, the way to it on GitHub;
 *  what he was there, if he was more than a contributor; how many of his
 *  pull requests it merged; its stars; and the button that lists them. A
 *  click anywhere else on the row toggles the list too, for a pointer's
 *  sake; the button is the control for a keyboard and a screen reader. */
function Repo({ group }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const [owner, name] = group.repo.split("/");
  const note = NOTES[group.repo.toLowerCase()];
  const toggle = (e) => {
    if (!e.target.closest("a, button")) setOpen((o) => !o);
  };
  return (
    <li>
      <div onClick={toggle} className="td-repo">
        <OwnerMark owner={owner} />
        <div className="td-repo-words">
          <a href={group.url} target="_blank" rel="noreferrer" className="td-repo-name">
            <span>{owner}/</span>
            {/* A narrow screen wraps after the slash, keeping the repo name intact. */}
            <wbr />
            <span className="whitespace-nowrap">{name}</span>
          </a>
          {note && (
            <p className="td-body">
              {note.text} <Link to={note.to} className="td-link">{note.link}</Link>
            </p>
          )}
          <p className="td-small">{plural(group.merged, "merged pull request", "merged pull requests")}</p>
        </div>
        <p className="td-repo-stars">
          <StarMark />
          <span className="sr-only">GitHub stars: </span>
          {compact.format(group.stars)}
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          aria-label={`${open ? "Hide" : "Show"} merged pull requests in ${group.repo}`}
          onClick={() => setOpen((o) => !o)}
        >
          <ChevronDown className={`size-6 transition-[rotate] duration-150 motion-reduce:transition-none ${open ? "rotate-180" : ""}`} aria-hidden="true" />
        </button>
      </div>
      <PullList id={id} pulls={group.pulls} hidden={!open} />
    </li>
  );
}

const mine = ["eternal-monitor", "clawtrate"]
  .map((slug) => [...featuredProjects, ...frontProjects].find((p) => p.slug === slug))
  .filter((p) => p.github && Number.isInteger(p.stars));

/** His own two, each a flat field of its chapter's colour, the count first
 *  and the whole of it the way to the repository. */
export function MyProjects() {
  if (!mine.length) return null;
  return (
    <ul className="td-mine" aria-label="My projects at Sideband">
      {mine.map((p) => (
        <li key={p.slug} data-rise="">
          <a href={p.github} target="_blank" rel="noreferrer" data-field={CHAPTERS[p.slug].ground}>
            <span className="td-count"><Count stars={p.stars} /><span className="sr-only">,</span></span>{" "}
            <strong>{p.title}</strong>
          </a>
        </li>
      ))}
    </ul>
  );
}

// The one he worked on comes first; the rest are in the snapshot's order,
// most merged first.
const first = (group) => (NOTES[group.repo.toLowerCase()] ? 0 : 1);

export default function OpenSource({ groups }) {
  if (!groups.length) return null;
  return (
    <>
      <h3 className="td-sub">Projects I’ve contributed to</h3>
      <ul className="td-repos">
        {[...groups].sort((a, b) => first(a) - first(b)).map((group) => <Repo key={group.repo} group={group} />)}
      </ul>
    </>
  );
}
