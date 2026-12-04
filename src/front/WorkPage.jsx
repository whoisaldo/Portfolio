// src/front/WorkPage.jsx: /work/:slug, one project or one role on a page of
// its own.
//
// The homepage gives each of them a line. This is where a reader who wants
// more goes. It reads like a product page, in this order: what the thing is
// in one sentence, the thing itself, large, one way to get it and one way to
// read its source, the few numbers that matter, and then the reading, in
// short titled sections with the stack and the links beside them, and the
// rest of the pictures after.
//
// One component draws every page, the three products on the homepage, the
// other projects and every role, from whatever each entry has: a part with
// nothing to show is left out, so a short entry makes a short page that still
// looks meant. Its own chunk, like BlogPost, because experience.js is mostly
// case-study prose and the homepage would otherwise download all of it. It
// owns no words: projects.js and experience.js do, and src/data/work.js gives
// every entry its address.
import React, { useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight } from "lucide-react";
import { profile } from "../data/profile";
import { findWork, nameOf, neighbours, RENAMED_SLUGS } from "../data/work";
import { workPhotos } from "../data/life";
import Picture from "../components/Picture";
import ProjectImage from "../components/projects/ProjectImage";
import { WIDE, useTitle } from "./lib";
import { BrandIcon } from "./icons";
import { FrontFooter, FrontHeader, StudioLine } from "./parts";
import Lightbox from "./Lightbox";

const backLink =
  "inline-flex items-center gap-1.5 text-sm font-medium text-dim transition-colors duration-150 hover:text-volt active:text-bone";
const quietLink =
  "inline-flex items-center gap-2 text-sm font-medium text-muted transition-colors duration-150 hover:text-volt active:text-bone";

// The page's measure for reading: about 70 characters of Barlow at its size.
const MEASURE = "max-w-[38rem]";

/** "\n\n"-separated paragraphs. */
function Paragraphs({ text }) {
  return String(text)
    .split("\n\n")
    .filter(Boolean)
    .map((para, i) => (
      <p key={i} className="prose-dark text-pretty">
        {para}
      </p>
    ));
}

/**
 * A long description as titled sections. A paragraph that opens with a short
 * label and a colon ("Where it stands: ...") starts a section under that
 * label; paragraphs before the first label go under "In detail". So the
 * entries written as one long text read as short parts without their words
 * changing.
 */
function sectionsOf(text) {
  const out = [];
  for (const para of String(text).split("\n\n").filter(Boolean)) {
    const m = para.match(/^([A-Z][A-Za-z']*(?: [A-Za-z']+){0,3}):\s+([\s\S]+)$/);
    if (m) {
      out.push({ title: m[1], body: m[2].charAt(0).toUpperCase() + m[2].slice(1) });
    } else if (out.length) {
      out[out.length - 1].body += `\n\n${para}`;
    } else {
      out.push({ title: "In detail", body: para });
    }
  }
  return out;
}

/** A titled part of the reading column. */
function Part({ title, children }) {
  return (
    <section className="mt-16 first:mt-0 lg:mt-20">
      <h2 className="work-h2">{title}</h2>
      <div className="mt-5 space-y-5">{children}</div>
    </section>
  );
}

/** A list that scans: one line each, a rule between, a volt tick in front. */
function Ticks({ items }) {
  return (
    <ul className="border-t border-ink-line">
      {items.map((item) => (
        <li key={item} className="flex gap-4 border-b border-ink-line py-3.5">
          <span className="mt-[0.6em] size-1.5 shrink-0 bg-volt" aria-hidden="true" />
          <span className="prose-dark text-pretty">{item}</span>
        </li>
      ))}
    </ul>
  );
}

function Chips({ items }) {
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((t) => (
        <li key={t} className="chamfer chamfer-sm bg-ink-raised px-3 py-1.5 text-sm text-muted">
          {t}
        </li>
      ))}
    </ul>
  );
}

/** The numbers that matter, value over label, two to a row. */
function Facts({ items, className = "" }) {
  return (
    <dl className={`grid grid-cols-2 gap-x-6 gap-y-7 ${className}`}>
      {items.map((m) => (
        <div key={m.label} className="flex min-w-0 flex-col-reverse justify-end border-t border-ink-line pt-4">
          <dt className="mt-2 text-pretty text-sm leading-snug text-dim">{m.label}</dt>
          {/* A value longer than a word or two steps down a size, so it does
              not break at its own hyphen. */}
          <dd className={`${String(m.value).length > 14 ? "work-h3" : "work-value"} tabular-nums`}>{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/**
 * A screen, on a flat mat with the site's cut corner, at its own shape and
 * never past its own size. From sm up the mat is a 16:10 box, so screens side
 * by side line up and the box is there before a byte of the picture arrives.
 * On a phone the picture takes the column's width at its own shape (its
 * width and height are set, so the space is held there too), because a tall
 * iPad screen in a 16:10 box would be a stamp. Pressed, it opens full size in
 * the homepage's viewer. The cut is on the mat, not the button, so the
 * button's focus ring is not clipped away.
 */
function Screen({ shot, alt, onOpen, eager = false, sizes }) {
  return (
    <button type="button" onClick={onOpen} className="group block w-full cursor-zoom-in">
      <span className="chamfer flex w-full items-center justify-center bg-ink-raised p-2.5 transition-colors duration-200 group-hover:bg-ink-line/70 sm:aspect-[16/10] sm:p-5 lg:p-7 [&>picture]:contents">
        <ProjectImage
          image={shot.image}
          alt={alt}
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
          sizes={sizes}
          className="h-auto w-full max-w-full object-contain sm:max-h-full sm:w-auto"
        />
      </span>
    </button>
  );
}

function Badge({ children }) {
  return (
    <span className="inline-flex items-center gap-2 text-sm font-semibold text-volt">
      <span className="size-1.5 bg-volt" aria-hidden="true" />
      {children}
    </span>
  );
}

/** The primary action: filled, the one volt thing on the page. The cut is on
 *  the inner span so the link's focus ring is not clipped. */
function Primary({ href, children }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="group inline-flex">
      <span className="chamfer chamfer-sm inline-flex items-center gap-2 bg-volt px-5 py-3 text-sm font-semibold text-ink transition-colors duration-150 group-hover:bg-bone group-active:bg-volt-deep">
        {children}
      </span>
    </a>
  );
}

// The playground's short stats (`stats` in projects.js), named for a reader.
// A project without `metrics` shows these in their place, so its first
// screen is not half empty.
const STAT_LABELS = {
  role: "Role",
  since: "Since",
  founders: "Founders",
  web: "Web",
  ios: "iOS",
  api: "API",
  code: "Code",
  content: "Content",
  target: "Runs on",
  live: "Live at",
  auth: "Sign-in",
  source: "Source",
  engine: "Engine",
  privacy: "Privacy",
  faces: "Faces",
  stack: "Stack",
  deploy: "Hosting",
  booking: "Booking",
};
function factsOf(entry, role) {
  if (entry.metrics?.length) return entry.metrics;
  if (role || !entry.stats) return [];
  return Object.entries(entry.stats)
    .filter(([key]) => STAT_LABELS[key])
    .map(([key, value]) => ({ label: STAT_LABELS[key], value }));
}

const host = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

function ProjectHero({ entry }) {
  const lede = entry.pitch ?? entry.description;
  return (
    <>
      {(entry.logo || entry.badge) && (
        <div className="flex items-center gap-5">
          {entry.logo && (
            <span className="chamfer chamfer-sm flex size-14 shrink-0 items-center justify-center bg-ink-raised p-1.5 lg:size-16 lg:p-2" aria-hidden="true">
              <Picture sources={entry.logo} alt="" loading="eager" sizes="64px" className="size-full object-contain" />
            </span>
          )}
          {entry.badge && <Badge>{entry.badge}</Badge>}
        </div>
      )}
      <h1 className={`work-title ${entry.logo || entry.badge ? "mt-6" : ""}`}>{entry.title}</h1>
      <p className="work-lede mt-5 max-w-[34rem] text-balance">{lede}</p>
      {entry.sideband && <StudioLine className="mt-3" />}
      {(entry.live || entry.github || entry.moreSource) && (
        <div className="mt-8 flex flex-wrap items-center gap-x-7 gap-y-4">
          {entry.live && (
            <Primary href={entry.live}>
              Visit {host(entry.live)} <ArrowUpRight className="size-4" aria-hidden="true" />
            </Primary>
          )}
          {entry.github && (
            <a href={entry.github} target="_blank" rel="noreferrer" className={quietLink}>
              <BrandIcon name="github" /> Source on GitHub
            </a>
          )}
          {entry.moreSource?.map((s) => (
            <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className={quietLink}>
              <BrandIcon name="github" /> {s.label}
            </a>
          ))}
        </div>
      )}
    </>
  );
}

function RoleHero({ entry }) {
  return (
    <>
      <div className="flex items-center gap-4">
        <div className="chamfer chamfer-sm flex size-14 shrink-0 items-center justify-center bg-ink-raised p-2.5 lg:size-16">
          <img src={entry.logo} alt="" className="size-full object-contain" />
        </div>
        <div className="min-w-0">
          <p className="font-medium text-bone">{entry.company}</p>
          {entry.badge && <Badge>{entry.badge}</Badge>}
        </div>
      </div>
      <h1 className="work-title mt-6">{entry.title}</h1>
      <p className="mt-5 text-sm tabular-nums text-muted">
        {entry.period}
        {entry.location && ` · ${entry.location}`}
      </p>
      {entry.subtitle && <p className="mt-1.5 max-w-[34rem] text-pretty text-sm text-dim">{entry.subtitle}</p>}
    </>
  );
}

/** Philips's case study, in the order it is written, at full length. */
function CaseStudy({ cs }) {
  return (
    <>
      {cs.tagline && (
        <Part title="In one line">
          <p className="work-lede text-pretty">{cs.tagline}</p>
        </Part>
      )}
      {cs.problem && (
        <Part title="The problem">
          <Paragraphs text={cs.problem} />
        </Part>
      )}
      {cs.attempts && (
        <Part title="How it went">
          <ol className="space-y-4">
            {cs.attempts.map((a, i) => (
              <li key={a.title} className="chamfer bg-ink-raised p-5 sm:p-6">
                <p className="text-sm font-semibold text-volt">{a.label ?? `Attempt ${i + 1}`}</p>
                <h3 className="work-h3 mt-1.5">{a.title}</h3>
                <p className="prose-dark mt-3 text-pretty">{a.body}</p>
              </li>
            ))}
          </ol>
        </Part>
      )}
      {cs.deepDives && (
        <Part title="Deep dives">
          {cs.deepDives.map((d) => (
            <div key={d.title}>
              <h3 className="work-h3">{d.title}</h3>
              <p className="prose-dark mt-2 text-pretty">{d.body}</p>
            </div>
          ))}
        </Part>
      )}
      {cs.pullQuote && (
        <blockquote className="work-h3 mt-16 border-l-2 border-volt pl-5 text-balance lg:mt-20">{cs.pullQuote}</blockquote>
      )}
      {cs.outcome && (
        <Part title="Outcome">
          <Ticks items={cs.outcome} />
        </Part>
      )}
      {cs.contributor && (
        <Part title="Also">
          <Paragraphs text={cs.contributor} />
        </Part>
      )}
    </>
  );
}

function NotFound() {
  return (
    <>
      <FrontHeader wide />
      <main className={`${WIDE} pb-24 pt-16 sm:pt-24`}>
        <h1 className="work-title">Nothing at this address</h1>
        <p className="prose-dark mt-4">It may have been renamed. Every project and role is on the homepage:</p>
        <Link to="/" className={`${backLink} mt-6`}>
          <ArrowLeft className="size-3.5" aria-hidden="true" /> Home
        </Link>
      </main>
      <FrontFooter wide />
    </>
  );
}

function Neighbour({ to, label, name, align }) {
  const right = align === "right";
  return (
    <Link to={to} className={`group block min-w-0 py-2 ${right ? "text-right" : ""}`}>
      <span className={`flex items-center gap-1.5 text-sm text-dim ${right ? "justify-end" : ""}`}>
        {!right && <ArrowLeft className="size-3.5 transition-transform duration-150 group-hover:-translate-x-0.5" aria-hidden="true" />}
        {label}
        {right && <ArrowRight className="size-3.5 transition-transform duration-150 group-hover:translate-x-0.5" aria-hidden="true" />}
      </span>
      <span className="work-h3 mt-1.5 block text-balance transition-colors duration-150 group-hover:text-volt">{name}</span>
    </Link>
  );
}

export default function WorkPage() {
  const { slug } = useParams();
  const hit = findWork(slug);
  const [shown, setShown] = useState(null);
  useTitle(hit ? `${nameOf(hit.kind, hit.entry)} · ${profile.name}` : `Not found · ${profile.name}`);

  // A renamed entry forwards to its new address; see RENAMED_SLUGS.
  if (!hit && RENAMED_SLUGS[slug]) return <Navigate to={`/work/${RENAMED_SLUGS[slug]}`} replace />;
  if (!hit) return <NotFound />;

  const { kind, entry } = hit;
  const role = kind === "role";
  const { prev, next } = neighbours(slug);
  const shots = role ? [] : entry.shots ?? [];
  const [lead, ...rest] = shots;
  const photos = role ? workPhotos[entry.company] ?? [] : [];
  const altOf = (shot, i) => shot.alt ?? `${entry.title}, ${shot.label ?? `screen ${i + 1}`}`;

  // Everything that opens full size, in page order, for the viewer to step
  // through: a project's screens, a role's photos.
  const gallery = role
    ? photos.map((p) => ({ src: p.image.src, alt: p.alt }))
    : shots.map((shot, i) => ({ src: shot.image.src, alt: altOf(shot, i) }));

  const facts = factsOf(entry, role);
  const sections = entry.sections ?? (entry.longDescription ? sectionsOf(entry.longDescription) : []);
  const stack = entry.tech ?? entry.skills;
  const links = !role && (entry.live || entry.github);

  return (
    <>
      <FrontHeader wide />
      <main className={`${WIDE} pb-24`}>
        <article>
          <div className="pt-10 sm:pt-14">
            <Link to="/" className={backLink}>
              <ArrowLeft className="size-3.5" aria-hidden="true" /> Home
            </Link>
          </div>

          {/* The first screen: who or what, the way in, and the numbers. */}
          <header className="mt-10 lg:mt-14 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <div className="lg:col-span-7">{role ? <RoleHero entry={entry} /> : <ProjectHero entry={entry} />}</div>
            {facts.length > 0 && <Facts items={facts} className="mt-12 lg:col-span-5 lg:mt-0" />}
          </header>

          {lead && (
            <figure className="mt-12 lg:mt-16">
              <Screen shot={lead} alt={altOf(lead, 0)} eager onOpen={() => setShown(0)} sizes="(min-width: 1152px) 1064px, 92vw" />
              {lead.label && <figcaption className="mt-3 text-pretty text-sm text-dim">{lead.label}</figcaption>}
            </figure>
          )}

          {/* The reading, in one column, with the links and the stack in a
              rail beside it from lg up, and after it on a phone. */}
          <div className="mt-20 lg:mt-28 lg:grid lg:grid-cols-12 lg:gap-x-12">
            <div className={`lg:col-span-8 ${MEASURE}`}>
              {role && entry.description && (
                <p className={`${entry.description.length > 420 ? "prose-dark" : "work-lede"} mb-16 text-pretty lg:mb-20`}>{entry.description}</p>
              )}
              {!role && entry.why && (
                <Part title="Why I built it">
                  <p className="work-lede text-pretty">{entry.why}</p>
                </Part>
              )}
              {sections.map((s) => (
                <Part key={s.title} title={s.title}>
                  {s.body && <Paragraphs text={s.body} />}
                  {s.list && <Ticks items={s.list} />}
                </Part>
              ))}
              {entry.caseStudy && <CaseStudy cs={entry.caseStudy} />}
              {entry.highlights && (
                <Part title="Highlights">
                  {entry.highlights.map((h) => (
                    <div key={h.title}>
                      <h3 className="work-h3">{h.title}</h3>
                      <p className="prose-dark mt-2 text-pretty">{h.description}</p>
                    </div>
                  ))}
                </Part>
              )}
              {entry.features && (
                <Part title={entry.featuresTitle ?? "What it does"}>
                  <Ticks items={entry.features} />
                </Part>
              )}
              {entry.coursework && (
                <Part title="Coursework">
                  <Chips items={entry.coursework} />
                </Part>
              )}
            </div>

            {(links || stack) && (
              <aside aria-label="Details" className="mt-16 lg:col-span-4 lg:mt-0">
                <div className="space-y-10 lg:sticky lg:top-10">
                  {links && (
                    <div>
                      <h2 className="text-sm font-semibold text-bone">Links</h2>
                      <ul className="mt-3 space-y-2.5">
                        {entry.live && (
                          <li>
                            <a href={entry.live} target="_blank" rel="noreferrer" className={quietLink}>
                              {host(entry.live)} <ArrowUpRight className="size-3.5" aria-hidden="true" />
                            </a>
                          </li>
                        )}
                        {entry.github && (
                          <li>
                            <a href={entry.github} target="_blank" rel="noreferrer" className={quietLink}>
                              <BrandIcon name="github" className="size-3.5" /> {entry.github.replace(/^https:\/\/github\.com\//, "")}
                            </a>
                          </li>
                        )}
                        {entry.moreSource?.map((s) => (
                          <li key={s.href}>
                            <a href={s.href} target="_blank" rel="noreferrer" className={quietLink}>
                              <BrandIcon name="github" className="size-3.5" /> {s.label}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                  {stack && (
                    <div>
                      <h2 className="text-sm font-semibold text-bone">{entry.tech ? "Stack" : "Skills"}</h2>
                      <div className="mt-3">
                        <Chips items={stack} />
                      </div>
                    </div>
                  )}
                </div>
              </aside>
            )}
          </div>

          {rest.length > 0 && (
            <section aria-labelledby="screens" className="mt-24 lg:mt-32">
              <h2 id="screens" className="work-h2">
                More screens
              </h2>
              <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2">
                {/* An odd number leaves a hole at the end of a two-up grid, so
                    the first one takes the whole row instead. */}
                {rest.map((shot, i) => (
                  <li key={shot.image.src} className={rest.length % 2 === 1 && i === 0 ? "sm:col-span-2" : ""}>
                    <figure>
                      <Screen shot={shot} alt={altOf(shot, i + 1)} onOpen={() => setShown(i + 1)} sizes={rest.length % 2 === 1 && i === 0 ? "(min-width: 1152px) 1064px, 92vw" : "(min-width: 1152px) 520px, (min-width: 640px) 46vw, 92vw"} />
                      {shot.label && <figcaption className="mt-3 text-pretty text-sm text-dim">{shot.label}</figcaption>}
                    </figure>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {photos.length > 0 && (
            <section aria-labelledby="photos" className="mt-24 lg:mt-32">
              <h2 id="photos" className="work-h2">
                Photos
              </h2>
              <ul className="mt-8 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {photos.map((p, i) => (
                  <li key={p.caption}>
                    <button type="button" onClick={() => setShown(i)} className="group block w-full cursor-zoom-in">
                      <span className="chamfer block overflow-hidden bg-ink-raised">
                        <Picture
                          sources={p.image}
                          alt={p.alt}
                          loading="lazy"
                          sizes="(min-width: 1024px) 340px, (min-width: 640px) 46vw, 92vw"
                          className="block h-auto w-full transition-opacity duration-200 group-hover:opacity-90"
                        />
                      </span>
                    </button>
                    <p className="mt-3 text-sm text-muted">{p.caption}</p>
                    {p.note && <p className="mt-1 text-pretty text-sm text-dim">{p.note}</p>}
                  </li>
                ))}
              </ul>
            </section>
          )}
        </article>

        {/* Within the same kind, so a role leads to another role and a
            project to another project. */}
        <nav aria-label="More work" className="mt-24 grid grid-cols-2 gap-6 border-t border-ink-line pt-8 lg:mt-32">
          {prev ? <Neighbour to={`/work/${prev.slug}`} label="Previous" name={prev.company ?? prev.title} /> : <span />}
          {next ? (
            <Neighbour to={`/work/${next.slug}`} label="Next" name={next.company ?? next.title} align="right" />
          ) : (
            <Neighbour to="/" label="Back" name="Home" align="right" />
          )}
        </nav>
      </main>
      <FrontFooter wide />
      <Lightbox photos={gallery} index={shown} onChange={setShown} onClose={() => setShown(null)} />
    </>
  );
}
