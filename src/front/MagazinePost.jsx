// src/front/MagazinePost.jsx: a post laid out like a WIRED story, for a post
// whose header says `layout: magazine` (BlogPost.jsx).
//
// Its own masthead stands in for the site's header: the name, the
// same links, and a light/dark switch. Under it, WIRED's article header: the
// author in a black box beside the rubric, section and date, a condensed
// headline and the summary as a bold deck. A post that names a lead (a
// picture, or a video that plays like a GIF) gets WIRED's split header, the
// words on the left and the lead on the right, stacked on a phone. The body
// is a serif column that opens on its first words in capitals, with a share
// button to its left and the other posts to its right. The note under every
// post and the site's footer follow on the dark ground, the way WIRED ends
// on black.
//
// The switch is remembered per reader in localStorage. Without a stored
// choice the page is dark. Its Markdown comes out of marked
// like any post's and is styled by element in ./magazine.css.
//
// `bare` is the copy at /read/<slug> (ReadPost.jsx): the name and the switch
// stay, and every link out to the rest of the site goes, with the share
// button, the other posts, the note and the footer.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import { ArrowUpRight, Moon, Sun } from "lucide-react";
import { marked } from "marked";
import { profile, links } from "../data/profile";
import { PLAYGROUND } from "../data/site";
import { BrandIcon } from "./icons";
import { formatDate, posts } from "./posts";
import { COLUMN } from "./lib";
import { FrontFooter } from "./parts";
import "@fontsource/barlow/latin-700.css";
import "@fontsource/barlow-condensed/latin-600.css";
import "@fontsource/source-serif-4/latin-400.css";
import "@fontsource/source-serif-4/latin-400-italic.css";
import "@fontsource/source-serif-4/latin-700.css";
import "./magazine.css";

// Dark until the reader presses the switch, and only that press is saved,
// so a reader who never chose follows the page's default.
const THEME = "mag:theme-choice";

function storedTheme() {
  try {
    return localStorage.getItem(THEME) === "light" ? "light" : "dark";
  } catch {
    return "dark";
  }
}

// WIRED opens a story on its first few words in capitals. Three words of the
// first paragraph, so long as no tag falls among them.
const leadIn = (html) => html.replace(/^<p>((?:[^\s<]+\s+){2}[^\s<]+)/, '<p><span class="mag-lead">$1</span>');

const VIDEO = /\.(mp4|webm)$/i;

// A video lead loops without sound, like a GIF. A reader who asks for less
// motion gets its poster frame instead.
function LeadVideo({ src, poster, label }) {
  const ref = useRef(null);
  useEffect(() => {
    const video = ref.current;
    // Browsers start a video on their own only when it is muted.
    video.muted = true;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) video.play().catch(() => {});
  }, []);
  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      loop
      muted
      playsInline
      preload="auto"
      role="img"
      aria-label={label}
      className="mag-lead-media"
    />
  );
}

export default function MagazinePost({ post, share, outro, bare = false }) {
  const html = useMemo(() => ({ __html: leadIn(marked.parse(post.body)) }), [post]);
  const [theme, setTheme] = useState(storedTheme);
  const dark = theme === "dark";
  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 4);

  const switchTheme = () => {
    const next = dark ? "light" : "dark";
    setTheme(next);
    try {
      localStorage.setItem(THEME, next);
    } catch {
      // Private windows and blocked storage: the switch still works for this visit.
    }
  };

  return (
    <div className="mag" data-theme={theme}>
      <header className="mag-nav">
        <div className="mag-wrap mag-nav-row">
          {bare ? (
            <span className="mag-wordmark">{profile.name}</span>
          ) : (
            <Link to="/" className="mag-wordmark">
              {profile.name}
            </Link>
          )}
          <nav aria-label="Main" className="mag-nav-links">
            {!bare && (
              <>
                <NavLink to="/blog" className="mag-nav-link">
                  Writing
                </NavLink>
                <Link to={PLAYGROUND} state={{ door: true }} className="mag-nav-link">
                  Playground <ArrowUpRight className="size-3" aria-hidden="true" />
                </Link>
                <a href={links.x} target="_blank" rel="noreferrer" aria-label="X" className="mag-nav-link">
                  <BrandIcon name="x" className="size-3.5" />
                </a>
              </>
            )}
            {/* Names the mode it switches to; the label is hidden on a phone,
                so the button's name comes from aria-label. */}
            <button
              type="button"
              className="mag-theme"
              aria-label={dark ? "Light mode" : "Dark mode"}
              onClick={switchTheme}
            >
              {dark ? <Sun className="size-3.5" aria-hidden="true" /> : <Moon className="size-3.5" aria-hidden="true" />}
              <span className="mag-theme-label" aria-hidden="true">
                {dark ? "Light mode" : "Dark mode"}
              </span>
            </button>
          </nav>
        </div>
      </header>

      <main className="mag-paper">
        <article className="mag-wrap">
          <div className={post.lead ? "mag-top mag-split" : "mag-top"}>
            <header className="mag-head">
              <p className="mag-meta">
                {bare ? (
                  <span className="mag-author">{profile.name}</span>
                ) : (
                  <Link to="/" className="mag-author">
                    {profile.name}
                  </Link>
                )}
                <span className="mag-rubric">{post.rubric}</span>
                {post.section && <span>{post.section}</span>}
                <time dateTime={post.date}>{formatDate(post.date)}</time>
              </p>
              <h1 className="mag-title">{post.title}</h1>
              <p className="mag-deck">{post.summary}</p>
            </header>

            {post.lead && (
              <figure className="mag-lead-art">
                {VIDEO.test(post.lead) ? (
                  <LeadVideo src={post.lead} poster={post.leadPoster} label={post.leadAlt} />
                ) : (
                  <img src={post.lead} alt={post.leadAlt ?? ""} decoding="async" className="mag-lead-media" />
                )}
              </figure>
            )}
          </div>

          <div className="mag-grid">
            {!bare && (
              <div className="mag-tools">
                <a href={share} target="_blank" rel="noreferrer" className="mag-share" aria-label="Share on X">
                  <BrandIcon name="x" className="size-4" />
                </a>
              </div>
            )}
            <div className="mag-body" dangerouslySetInnerHTML={html} />
            {!bare && more.length > 0 && (
              <aside className="mag-rail" aria-labelledby="mag-more">
                <h2 id="mag-more" className="mag-rail-title">
                  More from {profile.name}
                </h2>
                <ul>
                  {more.map((p) => (
                    <li key={p.slug}>
                      <Link to={`/blog/${p.slug}`} className="mag-rail-item">
                        <span className="mag-rail-date">{formatDate(p.date)}</span>
                        <span className="mag-rail-head">{p.title}</span>
                        <span className="mag-rail-date">{p.minutes} min read</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </aside>
            )}
          </div>
        </article>
      </main>

      {!bare && (
        <>
          <div className={`${COLUMN} pb-24`}>
            {outro}
          </div>
          <FrontFooter />
        </>
      )}
    </div>
  );
}
