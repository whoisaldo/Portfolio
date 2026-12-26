// src/Root.jsx: which site a path belongs to, decided before either one loads.
//
// "/", "/blog" and "/work" are the homepage, the writing and a page for each
// project and role (src/front/), and "/privateblog" is the drafts Ali shows a
// few people first. Every other path is the playground, and App.jsx splits
// that between the cinematic and the braindance. Both halves are lazy, so the
// homepage never downloads the city's code, and a reader sent straight to
// /playground never downloads the blog's.
//
// Two kinds of old address are kept working. aliyounes.dev/#garage and the
// like pointed at a section of the cinematic, and a hash that names one of
// its sections is forwarded to the playground with the hash intact.
// /recruiters, the plain version the homepage replaced, is on the résumé, so
// it and everything under it forward to the homepage. So does /work with no
// project named, which has no page of its own. The query string goes along,
// because a tracked link (stats.aliyounes.dev, ?s=) carries its code there.
import React, { Suspense, useLayoutEffect } from "react";
import { preload } from "react-dom";
import { Navigate, useLocation } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary";
import { PLAYGROUND, atPlayground } from "./data/site";
import { currentCoverAvif } from "./components/intro/cover";
import { removeStaticCopy } from "./lib/static-copy";
import { App, Front, isFront, isOldLink } from "./shells";

const isRecruiters = (pathname) => pathname === "/recruiters" || pathname.startsWith("/recruiters/");
const isWorkIndex = (pathname) => pathname.replace(/\/+$/, "") === "/work";

export default function Root() {
  const { pathname, search, hash, key } = useLocation();
  const front = isFront(pathname);
  // Start the painting before the lazy shell can request the 3D city.
  if (atPlayground(pathname) && typeof window !== "undefined") {
    preload(currentCoverAvif(), { as: "image", type: "image/avif", fetchPriority: "high" });
  }

  // An old link opens the homepage's file, with its copy of itself, on the way
  // to the playground. (The front's pages each take theirs away.)
  useLayoutEffect(() => {
    if (front) return;
    removeStaticCopy();
    document.body.classList.remove("front");
  }, [front]);

  if (isRecruiters(pathname) || isWorkIndex(pathname)) {
    return <Navigate to={`/${search}`} replace />;
  }
  if (isOldLink({ pathname, hash })) {
    return <Navigate to={PLAYGROUND + hash} replace />;
  }

  return (
    // A fault here lets go when the person goes somewhere else.
    <ErrorBoundary resetKey={key}>
      <Suspense fallback={null}>{front ? <Front /> : <App />}</Suspense>
    </ErrorBoundary>
  );
}
