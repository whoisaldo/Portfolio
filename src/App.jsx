// src/App.jsx: the shell and the router.
//
// This used to be the whole page. It is now the frame around the scrolling
// page at /playground and the braindance.
//
// GitHub Pages has no server-side routing, so the deploy workflow copies
// index.html to 404.html and every unknown path falls through to Root.jsx,
// which then matches the route on the client. That works for a reader, with
// one caveat worth knowing: the fallback is served with an HTTP 404 status.
// So every address that gets shared has a real index.html written for it at
// deploy time (scripts/static-pages.mjs, and /braindance in the workflow).
//
// The homepage at /, the blog and the work pages are not in here at all:
// Root.jsx sends them to src/front/ before this module loads. The work pages
// were this shell's until a reader sent to one from the homepage or a post
// kept landing on the door; the playground's links to them leave it now, as
// its links to the homepage do. So did /recruiters, the plain
// version of this site, until the homepage made it redundant; its address
// forwards to / now.
//
// Two shells, not one. Everything but the braindance is the cinematic, with
// its scrolling page at /playground: the door, the intro, the reticle, the
// console, the music-reactive chrome. The split is made here, above both, so
// that nothing from one can leak into the other by accident.
import React, { lazy, Suspense, useCallback, useEffect, useState } from "react";
import { useLocation } from "react-router-dom";
import IntroCinematic from "./components/IntroCinematic";
import EntryGate from "./components/EntryGate";
import ErrorBoundary from "./components/ErrorBoundary";
import Cursor from "./components/Cursor";
import GpuNotice from "./components/GpuNotice";
import { stopAmbient } from "./lib/ambient";
import { LEAVE_SECONDS } from "./lib/cues";
import { initBeacon, pageview } from "./lib/beacon";
import { attachUiSfx } from "./lib/ui-sfx";
import { startReactive } from "./lib/reactive";
import { initEnv, LOW_POWER, setSessionEnv } from "./lib/env";
import { useIntroDone } from "./lib/intro";
import { hasGpuAcceleration } from "./lib/gpu";
import WorldMount from "./world/WorldMount";

// The other way in, the braindance: the city with no page in front of it.
// Its own chunk and its own shell.
const Braindance = lazy(() => import("./braindance/Braindance"));
// Portfolio sections, framer-motion, navbar, console, and view modes: kept
// off the initial Playground bundle until the intro is ready to hand off.
const loadPageShell = () => import("./components/PageShell");
const PageShell = lazy(loadPageShell);

const isBraindance = (pathname) => pathname === "/braindance" || pathname.startsWith("/braindance/");

export default function App() {
  const { pathname, search } = useLocation();

  useEffect(() => {
    if (typeof window !== "undefined") {
      window.history.scrollRestoration = "manual";
    }
  }, []);

  // Analytics. Its own effect so it cannot interfere with anything a page does
  // on mount, and it returns its own teardown so a hot reload does not leave a
  // second set of listeners attached. Every shell counts.
  useEffect(() => initBeacon(), []);
  // One view per route. Declared after initBeacon so, on the first render,
  // the beacon is listening before the first view is reported.
  useEffect(() => pageview(), [pathname]);

  // The music belongs to the cinematic. Leaving for the homepage, the blog or
  // a work page unmounts this whole module, but the AudioContext is module
  // state and would keep the track playing over a page with no volume
  // control on it.
  // Also invalidate any start still waiting for a download or decode.
  useEffect(() => () => stopAmbient({ fade: LEAVE_SECONDS }), []);

  if (isBraindance(pathname)) {
    return (
      <ErrorBoundary>
        {/* (Straight to the car, its orange sheet is there from the click.) */}
        <Suspense fallback={new URLSearchParams(search).has("drive") ? <div style={{ position: "fixed", inset: 0, background: "#ff8a1e" }} /> : null}>
          <Braindance />
        </Suspense>
      </ErrorBoundary>
    );
  }

  return <Cinematic />;
}

/** The site as designed: the door, the intro, and the page. */
function Cinematic() {
  // The interface blips and the music-reactive CSS variables. Both are
  // document-level listeners that return their own teardown. The environment
  // switches are mirrored onto <html> once so the CSS sees them from the
  // first frame.
  useEffect(() => attachUiSfx(), []);
  useEffect(() => startReactive(), []);
  useEffect(() => { initEnv(); }, []);

  // A browser drawing on the CPU gets the city turned down for this visit,
  // and is told so. The probe is one WebGL request, answered once per load
  // (src/lib/gpu.js). The switches it flips are the console's own, held in
  // a session layer that never reaches storage (src/lib/env.js), so
  // `fx reset` puts everything back for a reader who wants it regardless.
  // Only this shell: the plain version has nothing on it that needs a GPU.
  const [lowPower] = useState(() => !hasGpuAcceleration());
  useEffect(() => {
    if (lowPower) setSessionEnv(LOW_POWER);
  }, [lowPower]);

  // Keep the portfolio DOM and its chunk off the network while the opaque
  // title screen and the opening half of a full intro own the screen, so
  // framer-motion, Home, and eager page images never fight the intro.
  const introDone = useIntroDone();
  const [gated, setGated] = useState(true);
  const [pageReady, setPageReady] = useState(() => {
    if (typeof window === "undefined") return false;
    return Boolean(window.location.hash) || window.location.pathname.replace(/\/+$/, "") === "/console";
  });
  const onGateChange = useCallback(({ open, mountPageNow }) => {
    setGated(open);
    if (mountPageNow) {
      void loadPageShell();
      setPageReady(true);
    }
  }, []);
  useEffect(() => {
    if (introDone) {
      void loadPageShell();
      setPageReady(true);
    }
  }, [introDone]);
  useEffect(() => {
    const ready = () => {
      void loadPageShell();
      setPageReady(true);
    };
    window.addEventListener("aly:prepare-page", ready);
    return () => window.removeEventListener("aly:prepare-page", ready);
  }, []);

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-ink text-bone font-mono" data-shell="">
        {/* The city behind every page of this shell: a still plate first,
            the live world over it once it has loaded, and a scrim that
            steps it back behind anything being read. First in the tree,
            so everything after it paints on top. */}
        <WorldMount gated={gated} />

        {/* Deep links share the same title screen. A return visit
            in this tab gets the shorter chase. */}
        <EntryGate onGateChange={onGateChange} />
        <IntroCinematic />

        <Cursor />
        <GpuNotice show={lowPower} />

        {pageReady && (
          <Suspense fallback={null}>
            <PageShell />
          </Suspense>
        )}
      </div>
    </ErrorBoundary>
  );
}
