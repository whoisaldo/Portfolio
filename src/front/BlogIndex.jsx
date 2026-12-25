// src/front/BlogIndex.jsx: /blog, every post.
import React from "react";
import { profile } from "../data/profile";
import partsWide from "../assets/front/teardown/parts-wide.webp";
import partsTall from "../assets/front/teardown/parts-tall.webp";
import { posts } from "./posts";
import { useStaticCopyGone, useTitle } from "./lib";
import { FollowOnX, GiantName, Page, PostList } from "./parts";

export default function BlogIndex() {
  useTitle(`Writing · ${profile.name}`);
  useStaticCopyGone();
  return (
    <Page ground="volt">
      <section data-ground="volt" className="td-chapter pg-writing">
        <div className="td-wrap pg-fit">
          <GiantName className="pg-sink">Writing</GiantName>
          <picture className="pg-writing-car">
            <source media="(max-width: 767px)" srcSet={partsTall} width="1357" height="987" />
            <img src={partsWide} width="2281" height="1150" alt="Ali's Audi S4 with every panel, wheel and engine part lifted away from it." fetchPriority="high" decoding="async" />
          </picture>
          <div className="pg-writing-words">
            <p className="td-statement">
              Long write-ups of things I built, mostly the parts that went wrong first.
              New posts go out on X.
            </p>
            <FollowOnX />
          </div>
        </div>
      </section>
      <section data-ground="bone" aria-labelledby="posts" className="td-chapter td-writing pg-posts">
        <div className="td-wrap">
          <h2 id="posts" className="sr-only">Posts</h2>
          <PostList posts={posts} />
        </div>
      </section>
    </Page>
  );
}
