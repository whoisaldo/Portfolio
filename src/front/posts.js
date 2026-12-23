// src/front/posts.js: every post in src/blog/, newest first.
//
// Adding a post is adding a file. The filename is the address:
// src/blog/zero-touch-secure-boot.md is /blog/zero-touch-secure-boot.
import { parsePost } from "./frontmatter";

const files = import.meta.glob("../blog/*.md", { query: "?raw", import: "default", eager: true });

const all = Object.entries(files)
  .map(([path, source]) => {
    const { meta, body } = parsePost(source);
    return {
      slug: path.split("/").pop().replace(/\.md$/, ""),
      title: meta.title,
      date: meta.date,
      summary: meta.summary,
      // Optional. `layout: magazine` gets the print-style page in
      // ./MagazinePost.jsx, with `rubric` and `section` over its headline
      // and `lead` beside it: an image's or a video's address, described by
      // `leadAlt`, and for a video, `leadPoster`, the frame shown before it
      // plays.
      layout: meta.layout,
      rubric: meta.rubric,
      section: meta.section,
      lead: meta.lead,
      leadAlt: meta.leadAlt,
      leadPoster: meta.leadPoster,
      // The picture a post opens on, when it opens on one: its first
      // figure's image, or its video's poster.
      cover: body.match(/^\s*<figure>\s*<(?:img|video)\b[^>]*?\s(?:poster|src)="([^"]+\.(?:jpe?g|png|webp|avif))"/)?.[1] ?? null,
      // `unlisted: true` keeps a post off the homepage, /blog and its own
      // address until the line is removed. `standalone: true` also serves it
      // at /read/<slug> with nothing of the site around it (ReadPost.jsx), a
      // link to hand out before the post is published and after.
      unlisted: meta.unlisted === "true",
      standalone: meta.standalone === "true",
      body,
      // 230 words a minute, the usual figure for reading on a screen.
      minutes: Math.max(1, Math.round(body.split(/\s+/).length / 230)),
    };
  })
  .sort((a, b) => b.date.localeCompare(a.date));

export const posts = all.filter((p) => !p.unlisted);

// The dev server finds an unlisted post at its address too, so the blog
// version can be looked at before the line comes out.
export const findPost = (slug) =>
  (import.meta.env.DEV ? all : posts).find((p) => p.slug === slug) ?? null;

export const findStandalone = (slug) => all.find((p) => p.slug === slug && p.standalone) ?? null;

// Noon, so no timezone can move the date to the day before.
const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric" });
export const formatDate = (iso) => dateFormat.format(new Date(`${iso}T12:00:00`));
