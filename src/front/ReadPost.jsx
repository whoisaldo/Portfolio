// src/front/ReadPost.jsx: /read/:slug, a post with nothing of the site around
// it, for a link handed to people who should get the piece and not the rest
// (`standalone: true` in its header; see ./posts.js). It works whether or
// not the post is listed on the blog. scripts/static-pages.mjs gives each one
// a page that asks not to be indexed.
import React from "react";
import { useParams } from "react-router-dom";
import { profile } from "../data/profile";
import { findStandalone } from "./posts";
import { useTitle } from "./lib";
import MagazinePost from "./MagazinePost";

export default function ReadPost() {
  const { slug } = useParams();
  const post = findStandalone(slug);
  useTitle(post ? `${post.title} · ${profile.name}` : profile.name);

  if (!post) {
    return (
      <main className="mx-auto max-w-2xl px-5 py-24">
        <h1 className="font-display text-3xl font-semibold text-bone">Nothing at this address</h1>
      </main>
    );
  }
  return <MagazinePost post={post} bare />;
}
