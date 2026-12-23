// src/front/parts.jsx: the pieces the homepage, the blog and the project
// pages share. The look is teardown.css's; pages.css has what only the pages
// after the homepage use.
import React, { Fragment } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowRight } from "lucide-react";
import { profile, links } from "../data/profile";
import { playgroundCard } from "../data/home";
import { PLAYGROUND } from "../data/site";
import carsWide from "../assets/front/teardown/end-wide.webp";
import carsTall from "../assets/front/teardown/end-tall.webp";
import { formatDate } from "./posts";
import { handle } from "./lib";
import { BrandIcon } from "./icons";
import { piecesOf, sizeOf } from "./letters";
import { AY, TILE } from "./mark";
import "./teardown.css";
import "./pages.css";

export const resume = `${import.meta.env.BASE_URL}resume.pdf`;

export function FrontHeader() {
  return (
    <header className="td-header">
      <Link to="/" aria-label={profile.name} className="td-mark">
        {/* In the ink of the ground it is over, its letters cut through. */}
        <svg viewBox="0 0 512 512" width="36" height="36" aria-hidden="true"><path d={TILE + AY} fill="currentColor" fillRule="evenodd" /></svg>
      </Link>
      <nav aria-label="Main">
        <Link to="/#career">Experience</Link>
        <Link to="/#built">Projects</Link>
        <NavLink to="/blog">Writing</NavLink>
        <a href={resume} target="_blank" rel="noreferrer">Résumé</a>
        <Link to={PLAYGROUND} state={{ door: true }}>Playground</Link>
      </nav>
    </header>
  );
}

/** A page after the homepage: the header on the ground of its first screen,
 *  the page, and the two cars at the end of it. */
export function Page({ ground, children }) {
  return (
    <div className="td pg" data-ground={ground}>
      <FrontHeader />
      <main>{children}</main>
      <PageEnd />
    </div>
  );
}

/**
 * A name set in capitals from one edge of the page to the other, like Ali's
 * on the homepage; on a phone, one word to a line. Its size comes from its
 * letters' own widths (letters.js), so nothing is measured or moved after
 * it is drawn. A short name stops at a fifth of the page's width.
 */
export function GiantName({ as: Tag = "h1", children, className = "", ...rest }) {
  return (
    <Tag className={`pg-name ${className}`} style={sizeOf(children)} {...rest}>
      {piecesOf(children).map(({ text, space }, i) => (
        <Fragment key={i}>{space && " "}<span>{text}</span></Fragment>
      ))}
    </Tag>
  );
}

/** Where to find him, over the end of every page. */
export function Contact() {
  return (
    <div>
      <h2 id="contact" className="td-sub">Get in touch</h2>
      <a href={links.email} className="td-email"><span className="sr-only">Email </span>{links.email.replace("mailto:", "")}</a>
      <div className="td-actions mt-5">
        <a href={links.x} target="_blank" rel="noreferrer" className="td-link">X</a>
        <a href={links.github} target="_blank" rel="noreferrer" className="td-link">GitHub</a>
        <a href={links.linkedin} target="_blank" rel="noreferrer" className="td-link">LinkedIn</a>
        <a href={resume} target="_blank" rel="noreferrer" className="td-link">Résumé</a>
      </div>
    </div>
  );
}

/** The way into the playground. `on` is for the homepage, whose cars answer. */
export function PlaygroundLink(on) {
  return (
    <Link to={PLAYGROUND} state={{ door: true }} className="td-play" {...on}>
      <strong>{playgroundCard.title}</strong>
      <span>{playgroundCard.cta} <ArrowRight className="size-4" aria-hidden="true" /></span>
    </Link>
  );
}

/** The end of every page but the homepage, which ends on the same two cars,
 *  live. Here they are their picture. */
export function PageEnd() {
  return (
    <footer className="td" data-ground="ink">
      <div className="td-chapter pg-end" data-ground="ink">
        <p className="td-name" aria-hidden="true"><span>{profile.first}</span> <span>{profile.last}</span></p>
        <picture>
          <source media="(max-width: 767px)" srcSet={carsTall} width="1170" height="1017" />
          <img src={carsWide} width="2230" height="826" alt="Ali's Audi S4 and S6 at night, headlights on." loading="lazy" decoding="async" />
        </picture>
        <div className="pg-end-words td-wrap">
          <Contact />
          <PlaygroundLink />
        </div>
      </div>
    </footer>
  );
}

/** Under a project that ships under Sideband (`sideband: true` in
 *  projects.js), the same words everywhere: it is his, and it is the
 *  studio's. */
export function StudioLine({ className = "" }) {
  return (
    <p className={`td-small ${className}`}>
      Built by me, shipped under <Link to="/work/sideband" className="td-link">Sideband</Link>, the studio I co-founded.
    </p>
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

/** The way to X. Filled, because it is the one thing on the page to press. */
export function FollowOnX() {
  return (
    <a href={links.x} target="_blank" rel="noreferrer" className="td-button">
      <BrandIcon name="x" className="size-4" /> Follow {handle}
    </a>
  );
}

/** The posts, one to a row, the whole row the link. The private blog lists
 *  its drafts with it too, under its own address. */
export function PostList({ posts, base = "/blog" }) {
  return (
    <ul>
      {posts.map((post) => (
        <li key={post.slug} data-rise="">
          <Link to={`${base}/${post.slug}`}>
            <h3>{post.title}</h3>
            <p className="td-when">
              <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.minutes} min read
            </p>
            <p className="td-body">{post.summary}</p>
          </Link>
        </li>
      ))}
    </ul>
  );
}
