// src/sections/Footer.jsx: extracted from App.jsx.
//
// Two things did not survive that move and have not come back:
//   - `v05.10.26`. The page carried a version string in three inconsistent
//     forms and nothing on the site is versioned, so it was decoration
//     pretending to be metadata.
//   - `▮ system_idle` and its pinging dot. It reported no state.
//
// Both are exactly the sort of thing a cyberpunk theme wants to reinstate.
// Neither did. What is left is what a footer is for: whose site this is, and
// where else to find him.
import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { profile, links } from "../data/profile";
import { useReturnToDoor } from "../lib/intro";
import { Torn } from "../components/ui/Hand";
import sidebandMark from "../assets/Sideband/SidebandMark.png";

const footerLinks = [
  { label: "X", href: links.x, external: true },
  { label: "GitHub", href: links.github, external: true },
  { label: "LinkedIn", href: links.linkedin, external: true },
  { label: "Email", href: links.email, external: false },
];

export default function Footer() {
  const returnToDoor = useReturnToDoor();

  return (
    <motion.footer
      initial={{ opacity: 0 }}
      whileInView={{ opacity: 1 }}
      viewport={{ once: true }}
      transition={{ duration: 0.8 }}
      data-glass="none"
      className="relative border-t border-ink-line bg-ink world-clear"
    >
      {/* One of the two hazard strips on the site. The other closes the Work
          section. Two is the budget. A page striped in yellow everywhere is
          the failure mode this design is built to avoid. Both brighten with
          the kick while the track plays; see src/lib/reactive.js. */}
      <Torn className="is-up" />
      <div className="hazard hazard-live h-1.5" data-reactive="" aria-hidden="true" />

      <div className="gutter py-10 flex flex-col gap-8 md:flex-row md:items-center md:justify-between">
        <div className="flex items-center gap-5">
          <a
            href={links.studio}
            target="_blank"
            rel="noreferrer"
            aria-label="Sideband"
            className="shrink-0 opacity-55 transition-opacity duration-200 hover:opacity-100"
          >
            <img
              src={sidebandMark}
              alt="Sideband"
              width={50}
              height={32}
              loading="lazy"
              decoding="async"
              className="h-8 w-auto"
            />
          </a>
          <div>
            <p className="mono-label text-dim">
              {profile.name} · {new Date().getFullYear()}
            </p>
            {/* True of src/lib/beacon.js, and the reason it is allowed to exist. */}
            <p className="mono-label text-faint mt-1">Visits are logged · no cookies</p>
            {/* What the licence of the recording asks for (src/lib/engine-grains.js). */}
            <p className="mono-label text-faint mt-1">
              Engine recorded by{" "}
              <a className="ink-underline hover:text-volt" href="https://www.youtube.com/watch?v=JZkM1eOLEFA" target="_blank" rel="noreferrer">FiExhaust</a>
              , <a className="ink-underline hover:text-volt" href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noreferrer">CC BY 3.0</a>, edited
            </p>
          </div>
        </div>

        <nav aria-label="Footer" className="flex flex-wrap items-center gap-x-8 gap-y-3">
          {footerLinks.map((link) => (
            <a
              key={link.label}
              href={link.href}
              {...(link.external
                ? { target: "_blank", rel: "noreferrer" }
                : null)}
              className="mono-label text-dim transition-colors duration-200 hover:text-volt"
            >
              <span className="ink-underline">{link.label}</span>
            </a>
          ))}
          {/* Out of the playground, to the homepage's other half. */}
          <Link
            to="/blog"
            className="mono-label text-dim transition-colors duration-200 hover:text-volt"
          >
            <span className="ink-underline">Writing</span>
          </Link>
          {/* The plain version, the homepage. The header carries this link
              from lg up and the door carries it on arrival; the footer
              carries it for everyone else. */}
          <Link
            to="/"
            className="mono-label text-dim transition-colors duration-200 hover:text-volt"
          >
            <span className="ink-underline">The simple version</span>
          </Link>
          {/* The way back to the front: the door, with both ways in offered
              again, and the full intro behind whichever one is chosen. */}
          <button
            type="button"
            onClick={() => returnToDoor()}
            className="mono-label text-dim transition-colors duration-200 hover:text-volt"
          >
            <span className="ink-underline">Back to the entrance</span>
          </button>
        </nav>
      </div>
    </motion.footer>
  );
}
