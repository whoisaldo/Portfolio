// The city holds its framing from the intro while the portfolio appears.
import React from "react";
import { motion } from "framer-motion";
import { ArrowRight, Github, Linkedin, Mail } from "lucide-react";
import { profile, links } from "../data/profile";
import { portrait } from "../data/life";
import { scrollToSection } from "../lib/scroll";
import { useIntroDone } from "../lib/intro";
import Picture from "./Picture";
import NightCity from "./NightCity";
import { inDrawings } from "../lib/hand";
import DriveButton from "./DriveButton";
import Panel from "./ui/Panel";
import { Torn } from "./ui/Hand";

// Every block below shares this pair and picks its own delay. `animate` is
// held at "initial" until the intro is over, so nothing here spends its
// entrance under an overlay.
const rise = {
  initial: { opacity: 0, y: 22 },
  animate: { opacity: 1, y: 0 },
};

export default function Hero() {
  const pdf = (import.meta.env.BASE_URL || "/") + "resume.pdf";
  const done = useIntroDone();
  const state = done ? "animate" : "initial";

  return (
    <section
      id="hero"
      data-shot="hero"
      className="relative min-h-[100svh] flex flex-col justify-center gutter pt-32 pb-16 overflow-hidden"
    >
      <div className="absolute inset-x-0 top-0 h-[100svh] pointer-events-none" aria-hidden="true">
        {/* The plate. With the live city behind the page (src/world) the
            poster there takes its place, and this one steps aside. */}
        <NightCity className="absolute inset-0 block world-hide" />
        {/* Tuned against the live city in index.css (.hero-fade-*): the
            plate is lighter than the city, so over the city they step
            back a little. */}
        <div className="hero-fade-r absolute inset-0 bg-gradient-to-r from-ink/90 via-ink/65 to-ink/35" />
        <div className="hero-fade-b absolute inset-0 bg-gradient-to-b from-ink/25 via-transparent to-ink" />
      </div>

      <div className="hero-page relative w-full" data-handoff-content="">
        {/* ---- name ------------------------------------------------------- */}
        {/* The chromatic split is driven by the kick while the track plays:
            --bass comes from src/lib/reactive.js and is 0 in silence. */}
        <motion.h1
          variants={rise}
          initial="initial"
          animate={state}
          transition={inDrawings({ duration: 0.9, ease: [0.16, 0.9, 0.25, 1] })}
          className="font-display uppercase text-display-hero text-primary chromatic-aberration"
          style={{ "--burst": "var(--bass, 0)" }}
          data-reactive=""
        >
          {profile.first.toUpperCase()}{" "}
          <span className="text-volt">
            {profile.last.toUpperCase()}
          </span>
        </motion.h1>

        {/* Everything under the name shares a row with the portrait at lg and
            up. The name itself stays full-bleed above it: its size is driven
            by `vw`, not by this container, so putting it in a column would
            only make it overlap the photograph. */}
        <div className="hero-row mt-8 grid gap-10 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end lg:gap-16">
          <div className="hero-left order-2 lg:order-1 min-w-0">
            {/* ---- the line ------------------------------------------------ */}
            <motion.p
              variants={rise}
              initial="initial"
              animate={state}
              transition={inDrawings({ duration: 0.8, delay: 0.12, ease: [0.16, 0.9, 0.25, 1] })}
              className="hero-line on-city font-display font-medium uppercase text-muted max-w-[26ch]"
              style={{ fontSize: "clamp(1.05rem, 1.9vw, 1.6rem)", lineHeight: 1.3, letterSpacing: "0.02em" }}
            >
              {profile.line}
            </motion.p>

            {/* ---- ledger -------------------------------------------------- */}
            {/* Three cells, all checkable against the résumé: what is current,
                what was last, and the degree. The first holds three roles
                because three are running at once, and a card that pretended
                otherwise would be the kind of tidy this site does not do. */}
            {/* On a drawn desktop they are not three cards but one torn strip
                along the foot of the picture (hand.css), as the header is
                along its top and the drive's instruments are. */}
            <motion.div variants={rise} initial="initial" animate={state} transition={inDrawings({ duration: 0.8, delay: 0.2, ease: [0.16, 0.9, 0.25, 1] })} className="hero-foot" aria-hidden="true">
              <Torn className="is-up" />
              <Torn />
            </motion.div>
            <motion.dl
              variants={rise}
              initial="initial"
              animate={state}
              transition={inDrawings({ duration: 0.8, delay: 0.2, ease: [0.16, 0.9, 0.25, 1] })}
              className="hero-facts mt-12 grid gap-2.5 sm:grid-cols-3"
            >
              <Panel glass innerClassName="px-5 py-5">
                <dt className="hand-tag mono-label text-volt mb-2.5 flex items-center gap-2">
                  {/* The one pulsing thing on the page. It belongs to the only
                      row reporting something current, and it is the sole
                      sanctioned border-radius on the site. */}
                  <span className="relative flex h-1.5 w-1.5" aria-hidden="true">
                    <span className="animate-signal-ping absolute inline-flex h-full w-full rounded-full bg-volt" />
                    <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-volt" />
                  </span>
                  Now
                </dt>
                <dd className="text-[0.9375rem] text-muted leading-relaxed">
                  {profile.current.map((r) => (
                    <span key={r.org} className="block">
                      {r.org}
                      <span className="text-dim"> · {r.short}</span>
                    </span>
                  ))}
                </dd>
              </Panel>

              <Panel glass innerClassName="px-5 py-5">
                <dt className="hand-tag mono-label text-dim mb-2.5">Previously</dt>
                <dd className="text-[0.9375rem] text-muted leading-relaxed">
                  {profile.prev.role} at {profile.prev.org}
                  <span className="block text-dim">
                    {profile.prev.period} · {profile.prev.location}
                  </span>
                </dd>
              </Panel>

              <Panel glass innerClassName="px-5 py-5">
                <dt className="hand-tag mono-label text-dim mb-2.5">Studying</dt>
                <dd className="text-[0.9375rem] text-muted leading-relaxed">
                  {profile.degree}
                  <span className="block text-dim">
                    {profile.school} · <span className="whitespace-nowrap">Class of {profile.gradYear}</span>
                  </span>
                </dd>
              </Panel>
            </motion.dl>

            {/* ---- actions ------------------------------------------------- */}
            <motion.div
              variants={rise}
              initial="initial"
              animate={state}
              transition={inDrawings({ duration: 0.8, delay: 0.28, ease: [0.16, 0.9, 0.25, 1] })}
              className="hero-acts mt-10"
            >
              {/* Its own box for the flight's yield: Framer owns the inline
                  opacity of the motion element around it. */}
              <div className="flex flex-wrap items-center gap-x-3 gap-y-4" data-yield="">
                <Panel
                  as="button"
                  type="button"
                  size="sm"
                  onClick={() => scrollToSection("projects")}
                  edge="bg-volt hover:bg-volt-deep transition-colors duration-200"
                  fill="bg-volt"
                  className="hand-btn scan-beam-host group"
                  innerClassName="inline-flex items-center gap-2.5 px-7 py-3.5 mono-ui font-bold text-ink"
                >
                  See the work
                  <ArrowRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
                </Panel>

                <DriveButton />

                <Panel
                  as="a"
                  size="sm"
                  href={pdf}
                  download="Ali_Younes_Resume.pdf"
                  glass="tint"
                  edge="glass-edge group-hover/panel:bg-volt transition-colors duration-200"
                  fill="bg-ink"
                  className="hand-btn is-dark group"
                  innerClassName="inline-flex items-center px-7 py-3.5 mono-ui text-muted transition-colors duration-200 group-hover:text-primary"
                >
                  Résumé
                </Panel>

                <div className="on-city hand-icons flex items-center gap-5 sm:ml-4">
                  <a
                    href={links.github}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="GitHub"
                    className="text-dim hover:text-volt transition-colors"
                  >
                    <Github className="w-4 h-4" />
                  </a>
                  <a
                    href={links.linkedin}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="LinkedIn"
                    className="text-dim hover:text-volt transition-colors"
                  >
                    <Linkedin className="w-4 h-4" />
                  </a>
                  <a
                    href={links.email}
                    aria-label="Email"
                    className="text-dim hover:text-volt transition-colors"
                  >
                    <Mail className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </motion.div>
          </div>

          {/* ---- portrait ------------------------------------------------- */}
          {/* Framed like the rest of the chrome rather than dropped in as a
              round avatar, and held at 82% saturation so it sits in the page
              instead of on top of it. Full colour on hover: the one place an
              image reacts to the cursor, which is affordable precisely because
              nothing else here does.

              The registration ticks sit on the two corners the chamfer does
              NOT cut. A tick drawn over a 45° cut reads as a rendering
              mistake; on the square corners it reads as a mark.

              `xl:mr-16` clears the section index in Chrome.jsx, which is
              `fixed right-6` from xl up. The hero is the only block whose
              content runs flush to the right gutter, so it is the only one
              that has to move out of the way. */}
          <motion.figure
            variants={rise}
            initial="initial"
            animate={state}
            transition={inDrawings({ duration: 0.9, delay: 0.36, ease: [0.16, 0.9, 0.25, 1] })}
            className="hero-photo order-1 lg:order-2 group relative w-40 sm:w-52 lg:w-[17rem] xl:w-[19rem] xl:mr-16 shrink-0"
          >
            {/* `.tick-frame` wraps the plate ONLY, not the whole <figure>. The
                ticks are absolutely positioned against their frame, so with
                the figure as the frame the two bottom marks landed at the
                bottom of the caption instead of the bottom of the photograph,
                reading as stray glyphs in the text rather than as corner
                registration on the image. */}
            <div className="hand-print tick-frame relative" data-yield="">
              <Panel
                edge="bg-ink-line group-hover:bg-volt transition-colors duration-300"
                fill="bg-ink-raised"
                innerClassName="relative overflow-hidden"
              >
                {/* The 20px LQIP, scaled up. The frame is never an empty box,
                    even on a cold load. */}
                <div
                  aria-hidden="true"
                  className="absolute inset-0 bg-cover bg-center"
                  style={{ backgroundImage: `url("${portrait.image.lqip}")` }}
                />
                <Picture
                  sources={portrait.image}
                  alt={portrait.alt}
                  sizes="(min-width: 1280px) 19rem, (min-width: 1024px) 17rem, (min-width: 640px) 13rem, 10rem"
                  fetchPriority="high"
                  className="relative w-full h-auto saturate-[0.82] contrast-[1.04]
                             transition-[filter] duration-500 group-hover:saturate-100"
                />
                <div
                  aria-hidden="true"
                  className="absolute inset-x-0 bottom-0 h-1/3 bg-gradient-to-t from-ink/70 to-transparent"
                />
              </Panel>

              <span className="tick tr" aria-hidden="true" />
              <span className="tick bl" aria-hidden="true" />
            </div>

            {/* No index number here. The Teardown wall numbers its plates
                "01 / 07" because there are seven of them and the reading order
                is non-obvious in a column layout. There is exactly one
                photograph in the hero, so a "01" beside it counts nothing. */}
            <figcaption className="on-city hand-tag mt-3 mono-micro text-dim">
              {portrait.caption}
            </figcaption>
          </motion.figure>
        </div>
      </div>
    </section>
  );
}
