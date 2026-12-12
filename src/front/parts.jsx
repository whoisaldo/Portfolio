// src/front/parts.jsx: the pieces the homepage and the blog share.
import React from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight, Mail } from "lucide-react";
import { profile, links } from "../data/profile";
import { PLAYGROUND } from "../data/site";
import { formatDate } from "./posts";
import { COLUMN, WIDE, handle } from "./lib";
import { BrandIcon } from "./icons";

// One face for everything that is not a heading: Barlow, the body face, in
// sentence case. No spaced-out uppercase mono anywhere in this shell: it
// read as generated, and Ali asked for it gone. Code in a post is the one
// place mono stays.
const navLink = "text-sm font-medium text-dim transition-colors duration-150 hover:text-volt";

/** `wide` sets it to the project pages' frame instead of the reading
 *  column, so the name lines up with everything under it. */
export function FrontHeader({ wide = false }) {
  return (
    <header className={`${wide ? WIDE : COLUMN} flex items-center justify-between gap-3 pt-5 sm:pt-7`}>
      <Link to="/" aria-label={profile.name} className="flex items-center gap-3 font-display font-semibold text-bone transition-colors duration-150 hover:text-volt">
        <img src="/favicon.svg?v=4" alt="" width="32" height="32" />
        <span className="hidden sm:inline">{profile.name}</span>
      </Link>
      <nav aria-label="Main" className="flex items-center gap-3.5 min-[380px]:gap-5 sm:gap-7">
        <Link to="/#built" className={navLink}>Projects</Link>
        <Link to="/#career" className={`${navLink} hidden sm:inline`}>Experience</Link>
        <NavLink to="/blog" className={({ isActive }) => `${navLink} ${isActive ? "text-bone" : ""}`}>
          Writing
        </NavLink>
        <Link to="/#bay" className={navLink}>Garage</Link>
        <Link to={PLAYGROUND} state={{ door: true }} className="inline-flex items-center gap-1 text-sm font-medium text-volt transition-colors duration-150 hover:text-bone">
          Playground
        </Link>
      </nav>
    </header>
  );
}

export function FrontFooter({ wide = false }) {
  return (
    <footer className={`${wide ? WIDE : COLUMN} pb-10`}>
      <div className="flex flex-col-reverse gap-4 border-t border-ink-line pt-8 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-dim">
          {profile.name} · {new Date().getFullYear()}
        </p>
        <nav aria-label="Footer" className="flex items-center gap-5">
          <a href={links.x} target="_blank" rel="noreferrer" aria-label="X" className={navLink}>
            <BrandIcon name="x" />
          </a>
          <a href={links.github} target="_blank" rel="noreferrer" aria-label="GitHub" className={navLink}>
            <BrandIcon name="github" />
          </a>
          <a href={links.linkedin} target="_blank" rel="noreferrer" aria-label="LinkedIn" className={navLink}>
            <BrandIcon name="linkedin" />
          </a>
          <a href={links.email} aria-label="Email" className={navLink}>
            <Mail className="size-4" aria-hidden="true" />
          </a>
        </nav>
      </div>
    </footer>
  );
}

/** A section's name, a hairline out to the column's edge, and an optional
 *  link at the end of it. */
export function SectionLabel({ id, children, action }) {
  return (
    <div className="flex items-center gap-4">
      <h2 id={id} className="font-display text-lg font-semibold text-bone">
        {children}
      </h2>
      <span className="h-px flex-1 bg-ink-line" aria-hidden="true" />
      {action}
    </div>
  );
}

/** Under a project that ships under Sideband (`sideband: true` in
 *  projects.js), the same words everywhere: it is his, and it is the
 *  studio's. */
export function StudioLine({ className = "" }) {
  return (
    <p className={`text-pretty text-sm text-dim ${className}`}>
      Built by me, shipped under{" "}
      <Link to="/work/sideband" className="font-medium text-muted transition-colors duration-150 hover:text-volt">
        Sideband
      </Link>, the studio I co-founded.
    </p>
  );
}

/** The way to X. Filled, because it is the one thing on the page to press.
 *  The cut is on the inner span: on the link it clipped away the link's own
 *  focus ring, so a keyboard reader could not see it was focused. */
export function FollowOnX({ label = "Follow" }) {
  return (
    <a href={links.x} target="_blank" rel="noreferrer" className="group inline-flex">
      <span className="chamfer chamfer-sm inline-flex items-center gap-2.5 bg-volt px-4 py-2.5 text-sm font-semibold text-ink transition-colors duration-150 group-hover:bg-bone">
        <BrandIcon name="x" className="size-3.5" />
        <span>
          {label} <span className="font-medium text-ink/70">{handle}</span>
        </span>
      </span>
    </a>
  );
}

/** Each post a panel of its own. As a plain list the writing read like one
 *  more section of rows between Experience and the projects, and it was the
 *  part of the page that was easiest to miss. The private blog lists its
 *  drafts with it too, under its own address. */
export function PostList({ posts, base = "/blog" }) {
  return (
    <ul className="space-y-3">
      {posts.map((post) => (
        <li key={post.slug}>
          {/* The panel inside the link carries the cut, so the link's focus
              ring is not clipped away. */}
          <Link to={`${base}/${post.slug}`} className="group block">
            <div className="chamfer bg-ink-raised p-5 transition-colors duration-150 group-hover:bg-ink-line/60 sm:p-6">
              {post.slug === "night-city-final" && base === "/blog" && (
                <div className="-mx-5 -mt-5 mb-5 overflow-hidden sm:-mx-6 sm:-mt-6">
                  <img className="aspect-[3/1] w-full object-cover transition-transform duration-500 motion-safe:group-hover:scale-105"
                    alt="" src="/blog/night-city-final/poster.jpg" loading="lazy" />
                </div>
              )}
              <h3 className="font-display text-xl font-semibold leading-snug text-bone text-balance transition-colors duration-150 group-hover:text-volt">
                {post.title}
              </h3>
              <p className="mt-1.5 text-sm tabular-nums text-dim">
                <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.minutes} min read
              </p>
              <p className="mt-3 text-pretty text-muted">{post.summary}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-semibold text-volt" data-nosnippet="">
                Read
                <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />
              </span>
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}
