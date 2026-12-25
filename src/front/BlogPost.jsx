// src/front/BlogPost.jsx: /blog/:slug.
//
// Its own chunk, so the Markdown renderer loads with the first article a
// reader opens and not with the homepage. The posts are files in this repo,
// written by Ali, so their HTML goes in as it comes out of marked.
//
// Markdown cannot run code, so a post that needs something live carries a
// placeholder, <div data-embed="name"></div>, and the component registered
// under that name in ./embeds is portalled into it once the HTML is in. The
// components are lazy, so a post without one never fetches them.
//
// Posts take no comments. The public comment section was taken out so no
// one can post under them; comments on a draft live in the private blog.
//
// The page itself is PostPage. The private blog draws its drafts with the
// same text, in a column of their own (DraftPage).
import React, { Suspense, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Link, useParams } from "react-router-dom";
import { ArrowLeft } from "lucide-react";
import { marked } from "marked";
import { profile, links } from "../data/profile";
import drive from "../assets/front/teardown/drive.webp";
import { findPost, formatDate, posts } from "./posts";
import { COLUMN, useStaticCopyGone, useTitle } from "./lib";
import { keepStaticMedia } from "../lib/static-copy";
import { FollowOnX, FrontHeader, Page, PageEnd, PostList } from "./parts";
import { embeds } from "./embeds";
import MagazinePost from "./MagazinePost";

export default function BlogPost() {
  const { slug } = useParams();
  const post = findPost(slug);
  useTitle(post ? `${post.title} · ${profile.name}` : `Writing · ${profile.name}`);
  useStaticCopyGone();

  if (!post) {
    return (
      <Page ground="volt">
        <section data-ground="volt" className="td-chapter pg-missing">
          <div className="td-wrap">
            <h1 className="pg-headline">No post at this address</h1>
            <p className="td-statement mt-8">It may have been renamed. Everything that is published is listed here:</p>
            <Link to="/blog" className="td-button mt-8">All writing</Link>
          </div>
        </section>
      </Page>
    );
  }

  // The address the static page for this post is served from, trailing slash
  // and all (scripts/static-pages.mjs), so a shared link needs no redirect.
  const url = `${links.site}blog/${post.slug}/`;
  const share = `https://x.com/intent/post?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(url)}`;

  if (post.layout === "magazine") {
    return <MagazinePost post={post} share={share} outro={<Outro share={share} />} />;
  }

  return <PostPage post={post} share={share} />;
}

/** A post: its title on yellow, its text on black, then the other posts. */
function PostPage({ post, share }) {
  const more = posts.filter((p) => p.slug !== post.slug).slice(0, 3);
  return (
    <Page ground="volt">
      <article>
        <div data-ground="volt" className="td-chapter pg-post-top">
          <div className="td-wrap">
            <h1 className={`pg-headline ${post.title.length > 60 ? "pg-headline-long" : ""}`}>{post.title}</h1>
            <p className="td-statement mt-8 tabular-nums">
              <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.minutes} min read
            </p>
          </div>
        </div>
        <div data-ground="ink" className="td-chapter pg-read">
          <div className="td-wrap pg-split">
            <Rail share={share} />
            <div>
              <PostBody post={post} />
              <Outro share={share} />
            </div>
          </div>
        </div>
      </article>
      {more.length > 0 && (
        <nav aria-label="More writing" data-ground="bone" className="td-chapter td-writing">
          <div className="td-wrap">
            <h2 className="td-title">More writing</h2>
            <PostList posts={more} lead={false} />
          </div>
        </nav>
      )}
    </Page>
  );
}

/** Beside the text from a laptop's width up, and in the window all the way
 *  down it: the S6, which drives across as the page is read (pages.css). */
function Rail({ share }) {
  return (
    <div className="pg-rail" data-nosnippet="">
      <div className="pg-rail-stay">
        <div className="td-actions">
          <Link to="/blog" className="td-link">All writing</Link>
          <a href={share} target="_blank" rel="noreferrer" className="td-link">Share</a>
        </div>
        <div className="pg-road" aria-hidden="true">
          <img src={drive} alt="" width="480" height="140" decoding="async" />
        </div>
      </div>
    </div>
  );
}

/**
 * A draft as the private blog (./private/) shows it: the text drawn as the
 * published post's is, in one column with room beside it for comments.
 *
 *   back    {to, label} for the link above the title
 *   marker  shown above the title
 *   rewrite (html) => html, applied to the rendered Markdown once
 *   inside  (body) => what else goes in the <article>, after the text
 *   editing {head, title, body}, only while the private blog's editor is
 *           open: what goes under the marker, what takes the place of the
 *           title and date, and what takes the place of the text
 *
 * `body` is a ref to the element holding the post's text.
 */
export function DraftPage({ post, back, marker, rewrite, inside, editing }) {
  const body = useRef(null);
  return (
    <>
      <div className="td pg" data-ground="ink"><FrontHeader /></div>
      <main className={`${COLUMN} pb-24 pt-10 sm:pt-14`}>
        <article className="relative">
          <Link to={back.to} className="inline-flex items-center gap-1.5 text-sm font-medium text-dim transition-colors duration-150 hover:text-volt" data-nosnippet="">
            <ArrowLeft className="size-3.5" aria-hidden="true" /> {back.label}
          </Link>
          {marker}
          {editing?.head}
          {editing ? (
            editing.title
          ) : (
            <>
              <h1 className="mt-8 font-display text-3xl font-semibold leading-tight text-bone text-balance sm:text-4xl">{post.title}</h1>
              <p className="mt-4 text-sm tabular-nums text-dim">
                <time dateTime={post.date}>{formatDate(post.date)}</time>, {post.minutes} min read
              </p>
            </>
          )}
          {editing ? editing.body : <PostBody post={post} body={body} rewrite={rewrite} className="mt-10" />}
          {inside?.(body)}
        </article>
        <Outro />
      </main>
      <PageEnd />
    </>
  );
}

/** A post's text, as marked draws it, with its embeds put in. */
function PostBody({ post, body: given, rewrite, className = "" }) {
  // One object for the life of the post: React re-sets innerHTML whenever
  // this prop is a new object, which would throw away the embeds' slots.
  const html = useMemo(() => {
    const out = marked.parse(post.body);
    return { __html: rewrite ? rewrite(out) : out };
  }, [post, rewrite]);
  const own = useRef(null);
  const body = given ?? own;
  const [slots, setSlots] = useState([]);
  // Before paint, so an embed never flashes in after the text around it.
  // Again when the text comes back after editing, which mounts this anew.
  //
  // A video or audio the served copy holds takes the place of React's here,
  // so one the reader started plays on (src/lib/static-copy.js). This runs
  // before BlogPost's useStaticCopyGone takes the copy away, in the same
  // commit: a child's layout effects run before its parent's.
  useLayoutEffect(() => {
    keepStaticMedia(body.current);
    setSlots([...body.current.querySelectorAll("[data-embed]")]);
  }, [body, html]);

  return (
    <>
      <div ref={body} className={`post-body ${className}`} dangerouslySetInnerHTML={html} />
      {slots.map((slot, i) => {
        const Embed = embeds[slot.dataset.embed];
        return Embed
          ? createPortal(
              <Suspense fallback={null}>
                <Embed />
              </Suspense>,
              slot,
              `${slot.dataset.embed}-${i}`,
            )
          : null;
      })}
    </>
  );
}

/** The note under every post, with the "Share this post" link when given one. */
function Outro({ share }) {
  return (
    <aside className="td td-chapter pg-outro" data-ground="ink">
      <p className="td-statement">Thanks for reading. I post shorter notes, and every new write-up, on X.</p>
      <div className="td-actions mt-6">
        <FollowOnX />
        {share && <a href={share} target="_blank" rel="noreferrer" className="td-link">Share this post</a>}
      </div>
    </aside>
  );
}
