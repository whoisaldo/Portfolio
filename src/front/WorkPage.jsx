// src/front/WorkPage.jsx: /work/:slug, one project or one role on a page of
// its own.
//
// The homepage gives each of them a line, and three products a chapter. This
// is where a reader who wants more goes. It opens on the colour its chapter
// had, its name across the window and the thing itself in front of the name,
// the way the cars stand in front of Ali's: what it is in one sentence, one
// way to get it, one way to read its source, and the few numbers that matter.
// Then the reading, in short titled sections, the rest of the pictures, and
// the next page's name on the next page's colour.
//
// One component draws every page, the three products on the homepage, the
// other projects and every role, from whatever each entry has: a part with
// nothing to show is left out, so a short entry makes a short page that still
// looks meant. Its own chunk, like BlogPost, because experience.js is mostly
// case-study prose and the homepage would otherwise download all of it. It
// owns no words: projects.js and experience.js do, and src/data/work.js gives
// every entry its address.
import React, { useId, useState } from "react";
import { Link, Navigate, useParams } from "react-router-dom";
import { ArrowUpRight, BookOpen, Globe } from "lucide-react";
import { profile } from "../data/profile";
import { findWork, nameOf, neighbours, RENAMED_SLUGS } from "../data/work";
import { workPhotos } from "../data/life";
import s6Wide from "../assets/front/teardown/link-wide.webp";
import s6Tall from "../assets/front/teardown/link-tall.webp";
import Picture from "../components/Picture";
import ProjectImage from "../components/projects/ProjectImage";
import { useStaticCopyGone, useTitle } from "./lib";
import { GiantName, Page, StudioLine } from "./parts";
import { BrandIcon } from "./icons";
import { StarCount, StudioStars } from "./Stars";
import { sizeOf } from "./letters";
import Lightbox from "./Lightbox";
import Clip from "./Clip";
import WifiFigure from "./WifiFigure";
import { CHAPTERS } from "./story";
import { cropsOnly, wideShots } from "./shot-rows";

// The colour a page opens on: a product's is its chapter's on the homepage,
// a role's is the list of roles', and the suspension he works on is the S6's
// chapter, so its page has the S6.
const RIDE = "pinnatec-auto";
const groundOf = (kind, slug) => (kind === "role" ? (slug === RIDE ? "volt" : "bone") : CHAPTERS[slug]?.ground ?? "volt");

const WHY = "Why I built it";

/** "\n\n"-separated paragraphs. */
function Paragraphs({ text }) {
  return String(text)
    .split("\n\n")
    .filter(Boolean)
    .map((para, i) => <p key={i}>{para}</p>);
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

/** A titled part of the reading. */
function Part({ title, children }) {
  return (
    <section className="pg-split pg-part">
      <h2>{title}</h2>
      <div className="pg-text">{children}</div>
    </section>
  );
}

// The site's date, as Nov 25, 2026, for a YYYY-MM-DD day.
const dayFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
const formatDay = (iso) => dayFormat.format(new Date(`${iso}T00:00:00Z`));

/**
 * The newest changes from a product's release notes (`releaseNotes` in
 * projects.js, from the snapshot the deploy takes): the release they start
 * from, up to five changes, and the way to every release. A change ends with
 * its date only when the ones shown span more than one day: the first line
 * already gives the day.
 */
function LatestChanges({ notes }) {
  const { latest, changes, all } = notes;
  const shown = changes.slice(0, 5);
  const dated = new Set(shown.map((c) => c.date)).size > 1;
  const when = formatDay(latest.date);
  return (
    <Part title="Latest changes">
      <p className="td-body">
        <a href={latest.url} target="_blank" rel="noreferrer" className="td-link">
          {latest.prerelease ? `Build ${latest.label}, ${when}` : `${latest.label}, released ${when}`}
        </a>
      </p>
      <ul className="pg-list">
        {shown.map((c) => (
          <li key={c.text}>
            {c.text}
            {/* The date wraps as a whole. */}
            {dated && <>{" "}<span className="td-small whitespace-nowrap">{formatDay(c.date)}</span></>}
          </li>
        ))}
      </ul>
      <div>
        <a href={all} target="_blank" rel="noreferrer" className="td-link">All releases</a>
        <p className="td-small mt-2">From the release notes on GitHub, refreshed when the site deploys.</p>
      </div>
    </Part>
  );
}

const List = ({ items }) => <ul className="pg-list">{items.map((item) => <li key={item}>{item}</li>)}</ul>;

/** The tools a thing is made with, by name. */
const Stack = ({ items }) => <ul className="pg-stack">{items.map((t) => <li key={t}>{t}</li>)}</ul>;

/** The numbers that matter, value over label. A value longer than a word or
 *  two steps down a size. */
function Facts({ items, large = false }) {
  return (
    <dl className={`pg-facts ${large ? "is-large" : ""}`}>
      {items.map((m) => (
        <div key={m.label}>
          <dt>{m.label}</dt>
          <dd className={String(m.value).length > 11 ? "is-long" : undefined}>{m.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** A capture's shape: "screen" for a landscape screen that sits well in a
 *  16:10 box, "wide" for a strip much wider than that, "tall" for anything
 *  square or upright (a phone, a portrait iPad). A loop has a shape too. */
function shapeOf(image) {
  const ratio = image?.width && image?.height ? image.width / image.height : 1.6;
  if (ratio > 2.2) return "wide";
  if (ratio < 1.3) return "tall";
  return "screen";
}

/**
 * A screen, on a flat mat, at its own shape and never wider than its own
 * pixels (`maxWidth`), so nothing is drawn soft. A landscape screen sits in a
 * 16:10 box from sm up, so screens side by side line up and the box is there
 * before a byte of the picture arrives; on a phone it takes the column's
 * width at its own shape. A wide strip or a tall capture keeps its own shape
 * at every width, a tall one up to 44rem high, so a phone or an iPad screen
 * is shown large enough to read instead of as a stamp in a landscape box.
 * Pressed, it opens full size in the homepage's viewer.
 */
function Screen({ shot, alt, name, onOpen, sizes, frame, crop = false }) {
  const shape = shapeOf(shot.image);
  const box = shape === "screen";
  if (crop) return <CropScreen shot={shot} alt={alt} name={name} onOpen={onOpen} sizes={sizes} />;
  return (
    <OpenButton alt={alt} name={name} onOpen={onOpen}>
      <span style={frame ? { aspectRatio: frame } : undefined} className={`pg-mat [&>picture]:contents ${box ? "sm:aspect-[16/10]" : ""}`}>
        <ProjectImage
          image={shot.image}
          alt=""
          loading="lazy"
          sizes={sizes}
          style={{ maxWidth: shot.image?.width ? `min(100%, ${shot.image.width}px)` : "100%" }}
          className={
            box
              ? "h-auto w-full object-contain sm:max-h-full sm:w-auto"
              : frame
                ? "h-auto max-h-full w-auto object-contain"
                : shape === "tall"
                  ? "h-auto max-h-[44rem] w-auto object-contain"
                  : "h-auto w-full object-contain"
          }
        />
      </span>
    </OpenButton>
  );
}

/**
 * The button a screen is drawn in. It is named for what it does, "Open full
 * image" and the screen's title (`name`), and described by the picture's alt
 * text, which a screen reader then reads once, as the description: the
 * picture inside it has an empty alt.
 */
function OpenButton({ alt, name, onOpen, children }) {
  const id = useId();
  return (
    <button type="button" onClick={onOpen} aria-label={`Open full image: ${name}`} aria-describedby={id} className="group block w-full cursor-zoom-in">
      {children}
      <span id={id} hidden>
        {alt}
      </span>
    </button>
  );
}

/**
 * A crop of a screen, cut for the page from a 2x capture with no scaling,
 * whose whole picture the viewer opens (`full`). It is drawn at most at half
 * its pixels, the size the app itself draws it, so it is never enlarged on a
 * 2x screen, and a narrow one sits centred on its mat at that size. The mat
 * takes its row's height (see the crop grid in WorkPage), so mats side by
 * side line up whatever the crops' shapes.
 */
function CropScreen({ shot, alt, name, onOpen, sizes }) {
  const { width } = shot.image;
  return (
    <OpenButton alt={alt} name={name} onOpen={onOpen}>
      <span className="pg-mat h-full [&>picture]:contents">
        <ProjectImage
          image={shot.image}
          alt=""
          loading="lazy"
          sizes={sizes}
          style={{ maxWidth: `min(100%, ${width / 2}px)` }}
          className="h-auto w-full object-contain"
        />
      </span>
    </OpenButton>
  );
}

/** Under a screen: its title and a sentence, or the one line older entries
 *  have (`label`). */
function ShotCaption({ shot }) {
  if (shot.title) {
    return (
      <div className="pg-caption">
        <p><b>{shot.title}</b></p>
        {shot.caption && <p className="td-small">{shot.caption}</p>}
      </div>
    );
  }
  return shot.label ? <p className="pg-caption">{shot.label}</p> : null;
}

/** A screen or a loop, with what it says under it. */
function Shot({ shot, alt, name, onOpen, sizes, frame, crop = false }) {
  if (shot.video) {
    return (
      <Clip video={shot.video} alt={alt} title={shot.title} crop={shot.video.crop} sizes={sizes}>
        <ShotCaption shot={shot} />
      </Clip>
    );
  }
  // In the crop grid the figure is the mat's row and the caption's, shared
  // with the other screens in its row (a subgrid), so mats and captions
  // line up.
  return (
    <figure className={crop ? "sm:row-span-2 sm:grid sm:grid-rows-subgrid sm:gap-y-3" : undefined}>
      <Screen shot={shot} alt={alt} name={name} onOpen={onOpen} frame={frame} sizes={sizes} crop={crop} />
      {(shot.title || shot.label) && (
        <figcaption className={crop ? "mt-3 sm:mt-0" : "mt-3"}>
          <ShotCaption shot={shot} />
        </figcaption>
      )}
    </figure>
  );
}

// The playground's short stats (`stats` in projects.js), named for a reader.
// A project without `metrics` shows these in their place, so its first
// screen is not half empty.
const STAT_LABELS = {
  role: "Role",
  since: "Since",
  people: "People",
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
const host = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// A stat that only repeats the site's address is left out: the page already
// links to the site twice.
function factsOf(entry, role) {
  // Its stars are counted large beside its name.
  if (entry.metrics?.length) return entry.metrics.filter((m) => m.label !== "GitHub stars");
  if (role || !entry.stats) return [];
  const site = entry.live ? host(entry.live).toLowerCase() : null;
  return Object.entries(entry.stats)
    .filter(([key, value]) => STAT_LABELS[key] && String(value).toLowerCase() !== site)
    .map(([key, value]) => ({ label: STAT_LABELS[key], value }));
}

/** Where a project can be had and read. */
function ProjectWords({ entry }) {
  return (
    <div className="pg-hero-words">
      {entry.logo && <Picture sources={entry.logo} alt="" loading="eager" sizes="64px" className="td-logo" />}
      <p className="td-statement">{entry.pitch ?? entry.description}</p>
      {entry.sideband && <StudioLine className="mt-3" />}
      {entry.stars != null && <StarCount stars={entry.stars} name={entry.title} href={entry.github} />}
      {entry.studio && <StudioStars studio={entry.studio} />}
      {(entry.live || entry.github || entry.moreSource) && (
        <div className="td-actions mt-7">
          {entry.live && <a href={entry.live} target="_blank" rel="noreferrer" className="td-button"><Globe aria-hidden="true" /> Visit {host(entry.live)}</a>}
          {entry.github && <a href={entry.github} target="_blank" rel="noreferrer" className="td-link"><BrandIcon name="github" /> Source on GitHub</a>}
          {entry.moreSource?.map((s) => (
            <a key={s.href} href={s.href} target="_blank" rel="noreferrer" className="td-link">{s.label}</a>
          ))}
        </div>
      )}
    </div>
  );
}

/** What the role was, when and where. */
function RoleWords({ entry }) {
  return (
    <div className="pg-hero-words">
      <h1 className="td-title pg-role">{entry.title}</h1>
      <p className="td-statement mt-5">{entry.period}{entry.location && `, ${entry.location}`}</p>
      {entry.subtitle && <p className="td-small mt-2">{entry.subtitle}</p>}
      {(entry.github || entry.links) && (
        <div className="td-actions mt-5">
          {entry.github && <a href={entry.github} target="_blank" rel="noreferrer" className="td-link"><BrandIcon name="github" /> {host(entry.github)}</a>}
          {/* Public pages about the role's work, such as AWS's own launch post. */}
          {entry.links?.map((l, i) => <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={i === 0 ? "td-button" : "td-link"}>{i === 0 ? <ArrowUpRight aria-hidden="true" /> : <BookOpen aria-hidden="true" />} {l.label}</a>)}
        </div>
      )}
    </div>
  );
}

/** Philips's case study, in the order it is written, at full length. */
function CaseStudy({ cs }) {
  const titled = (list) =>
    list.map((d) => (
      <div key={d.title}>
        <h3>{d.title}</h3>
        <p>{d.body}</p>
      </div>
    ));
  return (
    <>
      {cs.tagline && (
        <Part title="In one line">
          <p className="td-statement">{cs.tagline}</p>
        </Part>
      )}
      {cs.problem && (
        <Part title="The problem">
          <Paragraphs text={cs.problem} />
        </Part>
      )}
      {cs.attempts && (
        <Part title="How it went">
          <ol>
            {cs.attempts.map((a, i) => (
              <li key={a.title} className="mt-9 first:mt-0">
                <h3>{a.label ?? `Attempt ${i + 1}`}: {a.title}</h3>
                <p>{a.body}</p>
              </li>
            ))}
          </ol>
        </Part>
      )}
      {cs.deepDives && <Part title="Deep dives">{titled(cs.deepDives)}</Part>}
      {cs.outcome && (
        <Part title="Outcome">
          {cs.pullQuote && <blockquote className="mb-4">{cs.pullQuote}</blockquote>}
          <List items={cs.outcome} />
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
    <Page ground="volt">
      <section data-ground="volt" className="td-chapter pg-missing">
        <div className="td-wrap">
          <h1 className="pg-headline">Nothing at this address</h1>
          <p className="td-statement mt-8">It may have been renamed. Every project and role is on the homepage:</p>
          <Link to="/" className="td-button mt-8">Home</Link>
        </div>
      </section>
    </Page>
  );
}

/** The next page, begun: its name as it will be there, on its colour. */
function Next({ kind, from, prev, next }) {
  const name = (entry) => entry.company ?? entry.title;
  if (!next && !prev) return null;
  const to = next ?? prev;
  const word = kind === "role" ? "role" : "project";
  return (
    <nav aria-label="More work" data-ground={groundOf(kind, to.slug)} className="td-chapter pg-next">
      <div className="td-wrap">
        <Link to={`/work/${to.slug}`} className="pg-fit">
          <span className="td-statement">{next ? "Next" : "Previous"} {word}</span>
          <GiantName as="span" className="block">{name(to)}</GiantName>
        </Link>
        <div className="td-actions pg-back">
          {next && prev && <Link to={`/work/${prev.slug}`} className="td-link">Previous: {name(prev)}</Link>}
          {from === "pawtograder" ? (
            // Left the work history, and still being contributed to.
            <Link to="/#open-source" className="td-link">My open source</Link>
          ) : (
            <Link to={kind === "role" ? "/#career" : "/#built"} className="td-link">All {word}s</Link>
          )}
        </div>
      </div>
    </nav>
  );
}

export default function WorkPage() {
  const { slug } = useParams();
  const hit = findWork(slug);
  const [shown, setShown] = useState(null);
  useStaticCopyGone();
  useTitle(hit ? `${nameOf(hit.kind, hit.entry)} · ${profile.name}` : `Not found · ${profile.name}`);

  // A renamed entry forwards to its new address; see RENAMED_SLUGS.
  if (!hit && RENAMED_SLUGS[slug]) return <Navigate to={`/work/${RENAMED_SLUGS[slug]}`} replace />;
  if (!hit) return <NotFound />;

  const { kind, entry } = hit;
  const role = kind === "role";
  const { prev, next } = neighbours(slug);
  const all = role ? [] : entry.shots ?? [];
  // A page with a loop (`film`) leads with it, and every shot follows it.
  const film = role ? null : entry.film;
  const lead = film ? null : all[0];
  const others = film ? all : all.slice(1);
  const shapeOfShot = (s) => shapeOf(s.image ?? s.video);
  // Screens that are crops cut for the page, each naming the whole picture
  // the viewer opens (`full`), have no device shape to group them by: they
  // stay in the manifest's order in one two-up grid, whatever their shapes.
  const crops = !role && cropsOnly(others);
  // After the lead, landscape screens two to a row, and the tall ones in a
  // row of their own, at their own shape; the two groups in the order their
  // first shot comes in.
  const rest = crops ? others : others.filter((s) => shapeOfShot(s) !== "tall");
  const tall = crops ? [] : others.filter((s) => shapeOfShot(s) === "tall");
  const tallFirst = tall.length > 0 && others[0] === tall[0];
  const shots = [...(lead ? [lead] : []), ...(tallFirst ? [...tall, ...rest] : [...rest, ...tall])];
  // Tall captures side by side share one frame, the shape of the tallest, so
  // their mats and captions line up.
  const tallFrame = tall.length > 1 ? String(Math.min(...tall.map((s) => s.image.width / s.image.height))) : undefined;
  const photos = role ? workPhotos[entry.company] ?? [] : [];
  const altOf = (shot, i) => shot.alt ?? `${entry.title}, ${shot.label ?? `screen ${i + 1}`}`;
  // What a screen is called: its title, or the one line older entries have.
  const nameOfShot = (shot, i) => shot.title ?? shot.label ?? `${entry.title}, screen ${i + 1}`;
  const keyOf = (shot) => shot.image?.src ?? shot.video.webm ?? shot.video.mp4;
  // A still and its loop share a row; see shot-rows.js.
  const wide = wideShots(rest);

  // Everything that opens full size, in page order, for the viewer to step
  // through: a project's screens, a role's photos. A loop does not open. A
  // screen that names a whole picture (`full`) opens that one, with its own
  // alt text; the page shows its crop. A screen's title and caption go with
  // it, so the viewer says what the page says about it.
  const stills = shots.filter((s) => s.image);
  const gallery = role
    ? photos.map((p) => ({ src: p.image.src, alt: p.alt }))
    : stills.map((shot) => {
        const i = shots.indexOf(shot);
        const words = { title: shot.title, caption: shot.title ? shot.caption : shot.label };
        return shot.full ? { src: shot.full.image.src, alt: shot.full.alt, ...words } : { src: shot.image.src, alt: altOf(shot, i), ...words };
      });
  const open = (shot) => () => setShown(stills.indexOf(shot));

  const facts = factsOf(entry, role);
  const sections = entry.sections ?? (entry.longDescription ? sectionsOf(entry.longDescription) : []);
  const stack = entry.tech ?? entry.skills;
  // An entry with a reason and a section of the same name has them as one.
  const why = role ? null : entry.why;
  const whyMore = why ? sections.find((s) => s.title === WHY) : null;

  // What stands in front of the name: the product's loop or its first
  // screen, a role's photographs, the S6 for the suspension under it, or
  // else the role's own numbers, large.
  const ground = groundOf(kind, slug);
  const reading = ground === "ink" ? "bone" : "ink";
  const screens = reading === "ink" ? "bone" : "ink";
  const picture = film || lead || photos.length > 0 || slug === RIDE;
  const giant = role ? entry.company : entry.title;

  return (
    <Page ground={ground}>
      <article>
        <div data-ground={ground} className="td-chapter pg-hero">
          <div className="td-wrap">
            <div className="pg-fit" style={sizeOf(giant)}>
              <GiantName as={role ? "p" : "h1"} className="pg-sink">{giant}</GiantName>
              <div className="pg-hero-grid pg-front">
                {role ? <RoleWords entry={entry} /> : <ProjectWords entry={entry} />}
                {film && (
                  <div className="td-screen">
                    {/* Keyed by the page and its file, so a loop never carries
                        its video, its pause or its failure to the next page. */}
                    <Clip key={`${slug}:${keyOf({ video: film })}`} video={film} alt={film.alt} title={film.title} eager sizes="(max-width: 767px) 100vw, 64vw">
                      <ShotCaption shot={film} />
                    </Clip>
                  </div>
                )}
                {lead && (
                  <figure className="pg-lead-shot">
                    <OpenButton alt={altOf(lead, 0)} name={nameOfShot(lead, 0)} onOpen={() => setShown(0)}>
                      <ProjectImage image={lead.image} alt="" loading="eager" fetchPriority="high" sizes="(max-width: 767px) 100vw, 64vw" className="block h-auto w-full" />
                    </OpenButton>
                  </figure>
                )}
                {photos.length > 0 && (
                  <div className="pg-photos">
                    {photos.map((p, i) => (
                      <figure key={p.image.src} style={{ "--ratio": p.image.width / p.image.height }}>
                        <button type="button" onClick={() => setShown(i)}>
                          <Picture sources={p.image} alt={p.alt} loading="eager" sizes="(max-width: 767px) 50vw, 32vw" />
                        </button>
                        {p.caption && <figcaption className="pg-caption mt-3">{p.caption}</figcaption>}
                      </figure>
                    ))}
                  </div>
                )}
                {slug === RIDE && (
                  <picture className="pg-ride">
                    <source media="(max-width: 767px)" srcSet={s6Tall} width="1170" height="861" />
                    <img src={s6Wide} width="2178" height="939" alt="Ali's grey Audi S6 from the side, sitting low." fetchPriority="high" decoding="async" />
                  </picture>
                )}
                {!picture && facts.length > 0 && <Facts items={facts} large />}
              </div>
            </div>
            {picture && facts.length > 0 && <Facts items={facts} />}
          </div>
        </div>

        <div data-ground={reading} className="td-chapter pg-reading">
          <div className="td-wrap pg-parts">
            {role && entry.description && (
              <Part title={entry.type === "education" ? "The degree" : "What I did"}>
                <p className={entry.description.length > 420 ? undefined : "td-statement"}>{entry.description}</p>
              </Part>
            )}
            {why && (
              <Part title={WHY}>
                <p className="td-statement">{why}</p>
                {whyMore && <Paragraphs text={whyMore.body} />}
              </Part>
            )}
            {sections.filter((s) => s !== whyMore).map((s) => (
              <Part key={s.title} title={s.title}>
                {s.body && <Paragraphs text={s.body} />}
                {s.list && <List items={s.list} />}
              </Part>
            ))}
            {entry.caseStudy && <CaseStudy cs={entry.caseStudy} />}
            {entry.highlights && (
              <Part title="Highlights">
                {entry.highlights.map((h) => (
                  <div key={h.title}>
                    <h3>{h.title}</h3>
                    <p>{h.description}</p>
                  </div>
                ))}
              </Part>
            )}
            {entry.features && (
              <Part title={entry.featuresTitle ?? "What it does"}>
                <List items={entry.features} />
              </Part>
            )}
            {entry.coursework && (
              <Part title="Coursework">
                <List items={entry.coursework} />
              </Part>
            )}
            {!role && (entry.live || entry.github) && (
              <Part title="Links">
                <ul className="pg-stack">
                  {[
                    entry.live && [entry.live, host(entry.live)],
                    entry.github && [entry.github, entry.github.replace(/^https:\/\/github\.com\//, "")],
                    ...(entry.moreSource ?? []).map((s) => [s.href, s.label]),
                  ].filter(Boolean).map(([href, label]) => (
                    <li key={href}><a href={href} target="_blank" rel="noreferrer">{label}</a></li>
                  ))}
                </ul>
              </Part>
            )}
            {stack && (
              <Part title={entry.tech ? "Stack" : "Skills"}>
                <Stack items={stack} />
              </Part>
            )}
            {!role && entry.releaseNotes && <LatestChanges notes={entry.releaseNotes} />}
          </div>
          {entry.breakTheWifi && (
            <div className="td-wrap">
              <WifiFigure key={slug} />
            </div>
          )}
        </div>

        {(rest.length > 0 || tall.length > 0) && (
          <section aria-labelledby="screens" data-ground={screens} className="td-chapter pg-screens">
            <div className="td-wrap">
              <h2 id="screens" className="td-title">More screens</h2>
              {(tallFirst ? ["tall", "rest"] : ["rest", "tall"]).map((group) =>
                group === "rest"
                  ? rest.length > 0 && (
                      <ul key={group} className="grid gap-x-8 gap-y-12 sm:grid-cols-2">
                        {/* A still and its loop share a row, and where an odd
                            run would leave a hole its first one takes the whole
                            row instead. Crops share their row's two tracks, the
                            mats' and the captions', so they line up. */}
                        {rest.map((shot) => (
                          <li key={keyOf(shot)} className={[wide.has(shot) && "sm:col-span-2", crops && "sm:row-span-2 sm:grid sm:grid-rows-subgrid sm:gap-y-3"].filter(Boolean).join(" ")}>
                            <Shot shot={shot} alt={altOf(shot, shots.indexOf(shot))} name={nameOfShot(shot, shots.indexOf(shot))} onOpen={open(shot)} crop={crops} sizes={wide.has(shot) ? "92vw" : "(min-width: 640px) 46vw, 92vw"} />
                          </li>
                        ))}
                      </ul>
                    )
                  : tall.length > 0 && (
                      // Phones three to a row from lg, anything else upright
                      // two; one alone takes the row, at up to 44rem high.
                      <ul key={group} className={`grid gap-x-8 gap-y-12 ${tall.length === 1 ? "" : "sm:grid-cols-2"} ${tall.length >= 3 && tall.every((s) => s.image.height > 1.6 * s.image.width) ? "lg:grid-cols-3" : ""}`}>
                        {tall.map((shot) => (
                          <li key={keyOf(shot)}>
                            <Shot shot={shot} alt={altOf(shot, shots.indexOf(shot))} name={nameOfShot(shot, shots.indexOf(shot))} onOpen={open(shot)} frame={tallFrame} sizes="(min-width: 640px) 46vw, 92vw" />
                          </li>
                        ))}
                      </ul>
                    ),
              )}
            </div>
          </section>
        )}
      </article>

      {/* Within the same kind, so a role leads to another role and a project
          to another project; the homepage's three products in the homepage's
          order. */}
      <Next kind={kind} from={slug} prev={prev} next={next} />
      <Lightbox photos={gallery} index={shown} onChange={setShown} onClose={() => setShown(null)} />
    </Page>
  );
}
