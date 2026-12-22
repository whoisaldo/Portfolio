// src/components/Navbar.jsx: the fixed header.
//
// The `[01]`–`[04]` prefixes were removed a while back: they were the first of
// three competing numbering systems on the page and they numbered four links
// any reader can count. The link list comes from src/data/site.js rather than
// a fourth private copy of the same array.
//
// In-page links go through scrollToSection(). The href stays a real `#id` so
// middle-click, copy-link and no-JS still work.
//
// The wordmark is set in the display face at a size the rest of the bar is
// not, because a header with six items all at 11px has no entry point. It is
// his name; it should look like the thing everything else hangs off.
//
// Two things joined the bar in 2026-09. A terminal button, because the
// console grew commands that do things to the page and a control nobody can
// find is not a control (the backtick still works). And the way out to the
// plain version of the site. That was "Recruiters press this", to
// /recruiters; the homepage replaced that page, so it is "The simple version"
// now, to /. On the phone menu both are rows.
//
// And two more in 2026-10, beside the terminal and only while the live city
// is up: an eye that puts the page away to look at the city (Look, H) and a
// clapper that plays the site as a film (Cinema, C; home page only, since
// the film is the home page's flights). See src/world/modes.js.
//
// Opacity modifiers here must come from Tailwind's scale (…/85, /90, /95).
// This bar was written with `bg-ink/92` and the mobile panel with `bg-ink/96`,
// neither of which is a scale step, so Tailwind emitted no rule at all and
// both surfaces rendered fully transparent. It fails silently: no build error,
// no console warning, just a menu you can read the page through.
import React, { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";
import { ArrowUpRight, Clapperboard, Eye, Menu, SquareTerminal, Volume2, VolumeX, X } from "lucide-react";
import { atPlayground, navSections, PLAYGROUND, sections } from "../data/site";
import { profile } from "../data/profile";
import { scrollToSection } from "../lib/scroll";
import { useIntroDone } from "../lib/intro";
import { useSoundToggle } from "../hooks/useSoundToggle";
import { openConsole } from "../lib/console";
import { useStage } from "../world/stage";
import { toggleView } from "../world/modes";
import Panel from "./ui/Panel";
import { Slash, Torn } from "./ui/Hand";
import { useSection } from "../lib/section";

const pdf = (import.meta.env.BASE_URL || "/") + "resume.pdf";

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const { pathname } = useLocation();
  const navigate = useNavigate();
  const onHome = atPlayground(pathname);
  // The bar arrives a beat after the intro's reveal rather than sitting
  // there fully formed the moment the black tears off.
  const done = useIntroDone();
  // Look and Cinema need the live city behind the page.
  const { status } = useStage();
  const city = status === "ready";
  const [sound, toggleSound] = useSoundToggle();
  // The section being read stands on a slash of its colour. One the bar has
  // no link for (Stack) is named beside the wordmark, where there is room.
  const here = useSection();
  const unlisted = onHome ? sections.find((s) => s.id === here && !s.nav && s.id !== "hero") : null;

  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 50);
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // scrollToSection() looks the element up by id and returns silently when it
  // is not there, so from a case study every header link would appear dead.
  // Off the home page, route there and let Home's hash effect do the scrolling.
  const jumpTo = (event, id) => {
    event.preventDefault();
    setIsMobileOpen(false);
    if (onHome) scrollToSection(id);
    else navigate(`${PLAYGROUND}#${id}`);
  };

  return (
    <motion.header
      initial={false}
      animate={done ? { y: 0, opacity: 1 } : { y: -18, opacity: 0 }}
      transition={{ duration: 0.7, delay: done ? 0.3 : 0, ease: [0.16, 0.9, 0.25, 1] }}
      className={`fixed top-0 left-0 right-0 z-50 transition-colors duration-300
                  ${isScrolled ? "bg-ink/95 backdrop-blur-md border-b border-ink-line" : "bg-transparent"}`}
    >
      <Torn />
      <nav data-section={here ?? undefined} className="hand-head gutter py-4 flex items-center justify-between gap-6">
        <a
          href={onHome ? "#hero" : PLAYGROUND}
          onClick={(e) => jumpTo(e, "hero")}
          className="font-display font-bold uppercase tracking-tight text-primary text-lg md:text-xl
                     leading-none transition-colors duration-200 hover:text-volt"
        >
          {profile.name}
        </a>
        {unlisted && (
          <span className="hand-link hand-here mono-label" aria-current="true">
            <Slash wet />
            <span>{unlisted.label}</span>
          </span>
        )}

        <div className="hidden md:flex items-center gap-3 lg:gap-7">
          {navSections.map((section) => (
            <a
              key={section.id}
              href={onHome ? `#${section.id}` : `${PLAYGROUND}#${section.id}`}
              onClick={(e) => jumpTo(e, section.id)}
              className="hand-link mono-label text-dim transition-colors duration-200 hover:text-primary"
              aria-current={here === section.id ? "true" : undefined}
            >
              <Slash wet />
              <span className="ink-underline">{section.label}</span>
            </a>
          ))}

          <Link
            to="/"
            className="group hidden lg:inline-flex items-center gap-1.5 mono-label text-muted transition-colors duration-200 hover:text-volt"
          >
            <span className="ink-underline">The simple version</span>
            <ArrowUpRight className="w-3 h-3 text-faint transition-all group-hover:text-volt group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
          </Link>

          {city && (
            <button
              type="button"
              onClick={() => toggleView("look")}
              aria-label="Put the page away and look at the city"
              title="Look at the city (H)"
              className="p-1.5 text-dim transition-colors duration-200 hover:text-volt focus-visible:text-volt"
            >
              <Eye className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          )}
          {city && onHome && (
            <button
              type="button"
              onClick={() => toggleView("cinema")}
              aria-label="Watch the site as a film"
              title="Watch the film (C)"
              className="p-1.5 text-dim transition-colors duration-200 hover:text-volt focus-visible:text-volt"
            >
              <Clapperboard className="w-[18px] h-[18px]" aria-hidden="true" />
            </button>
          )}

          <button
            type="button"
            onClick={openConsole}
            aria-label="Open the terminal"
            title="Terminal (or press `)"
            className="p-1.5 text-dim transition-colors duration-200 hover:text-volt focus-visible:text-volt"
          >
            <SquareTerminal className="w-[18px] h-[18px]" aria-hidden="true" />
          </button>

          {/* The corner's sound control (Chrome.jsx), until the page has a
              margin wide enough to hold it. */}
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? "Turn sound off" : "Turn sound on"}
            className="xl:hidden p-1.5 text-dim transition-colors duration-200 hover:text-volt focus-visible:text-volt"
          >
            {sound ? <Volume2 className="w-[18px] h-[18px]" aria-hidden="true" /> : <VolumeX className="w-[18px] h-[18px]" aria-hidden="true" />}
          </button>

          {/* The one filled control in the bar. Volt is signage: it marks the
              thing you can act on, and there is exactly one of those here. */}
          <Panel
            as="a"
            size="sm"
            href={pdf}
            download="Ali_Younes_Resume.pdf"
            edge="bg-volt hover:bg-volt-deep transition-colors duration-200"
            fill="bg-volt"
            className="hand-btn is-small scan-beam-host"
            innerClassName="px-5 py-2.5 mono-ui font-bold text-ink"
          >
            Résumé
          </Panel>
        </div>

        <div className="md:hidden flex items-center gap-1">
          {/* The corner's sound control (Chrome.jsx), which a phone has no
              clear corner for. */}
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            aria-label={sound ? "Turn sound off" : "Turn sound on"}
            className="w-10 h-10 flex items-center justify-center text-muted transition-colors duration-200 hover:text-volt"
          >
            {sound ? <Volume2 size={20} /> : <VolumeX size={20} />}
          </button>
          <button
            type="button"
            onClick={() => setIsMobileOpen((open) => !open)}
            aria-expanded={isMobileOpen}
            aria-controls="mobile-nav"
            aria-label={isMobileOpen ? "Close menu" : "Open menu"}
            className="p-2 text-muted transition-colors duration-200 hover:text-volt"
          >
            {isMobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {isMobileOpen && (
          <motion.div
            id="mobile-nav"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="md:hidden bg-ink/95 backdrop-blur-md border-t border-ink-line"
          >
            <div className="gutter py-5 flex flex-col gap-1">
              {navSections.map((section, i) => (
                <motion.a
                  key={section.id}
                  href={onHome ? `#${section.id}` : `${PLAYGROUND}#${section.id}`}
                  onClick={(e) => jumpTo(e, section.id)}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.04 }}
                  className="mono-ui text-dim py-3 transition-colors duration-200 hover:text-primary"
                >
                  {section.label}
                </motion.a>
              ))}

              <motion.button
                type="button"
                onClick={() => { setIsMobileOpen(false); openConsole(); }}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: navSections.length * 0.04 }}
                className="mono-ui text-dim py-3 text-left inline-flex items-center gap-2.5 transition-colors duration-200 hover:text-primary"
              >
                <SquareTerminal className="w-4 h-4" aria-hidden="true" />
                Terminal
              </motion.button>

              {city && (
                <motion.button
                  type="button"
                  onClick={() => { setIsMobileOpen(false); toggleView("look"); }}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: navSections.length * 0.04 }}
                  className="mono-ui text-dim py-3 text-left inline-flex items-center gap-2.5 transition-colors duration-200 hover:text-primary"
                >
                  <Eye className="w-4 h-4" aria-hidden="true" />
                  Look at the city
                </motion.button>
              )}
              {city && onHome && (
                <motion.button
                  type="button"
                  onClick={() => { setIsMobileOpen(false); toggleView("cinema"); }}
                  initial={{ opacity: 0, x: -8 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: navSections.length * 0.04 }}
                  className="mono-ui text-dim py-3 text-left inline-flex items-center gap-2.5 transition-colors duration-200 hover:text-primary"
                >
                  <Clapperboard className="w-4 h-4" aria-hidden="true" />
                  Watch the film
                </motion.button>
              )}

              <motion.div
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: (navSections.length + 1) * 0.04 }}
              >
                <Link
                  to="/"
                  onClick={() => setIsMobileOpen(false)}
                  className="mono-ui text-volt py-3 inline-flex items-center gap-2 transition-colors duration-200 hover:text-primary"
                >
                  The simple version
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </Link>
              </motion.div>

              <motion.a
                href={pdf}
                download="Ali_Younes_Resume.pdf"
                onClick={() => setIsMobileOpen(false)}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: (navSections.length + 2) * 0.04 }}
                className="chamfer chamfer-sm bg-volt mono-ui font-bold text-ink text-center px-5 py-3 mt-3"
              >
                Résumé
              </motion.a>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  );
}
