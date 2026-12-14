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
import React, { useId, useState } from "react";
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
import Clip from "./Clip";
import WifiFigure from "./WifiFigure";
import { cropsOnly, wideShots } from "./shot-rows";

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
      <p className="text-sm">
        <a href={latest.url} target="_blank" rel="noreferrer" className="text-dim transition-colors duration-150 hover:text-volt active:text-bone">
          {latest.prerelease ? `Build ${latest.label}, ${when}` : `${latest.label}, released ${when}`}
        </a>
      </p>
      <ul className="prose-dark list-[square] space-y-[0.45em] pl-5 marker:text-bone/40">
        {shown.map((c) => (
          <li key={c.text} className="text-pretty">
            {c.text}
            {/* The date wraps as a whole, with its dot. */}
            {dated && (
              <>
                {" "}
                <span className="whitespace-nowrap text-dim">· {formatDay(c.date)}</span>
              </>
            )}
          </li>
        ))}
      </ul>
      <div>
        <a href={all} target="_blank" rel="noreferrer" className={quietLink}>
          All releases
        </a>
        <p className="mt-2 text-xs text-dim">From the release notes on GitHub, refreshed when the site deploys.</p>
      </div>
    </Part>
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

/**
 * Which facts take a whole row. A value with a run of more than eleven
 * characters it cannot break inside (a domain, a version) does not fit half
 * a phone's column, so it takes the row; so does a long one. A fact that
 * would then be left alone in its row takes the row too, so the grid never
 * has a hole in it. Everything else sits two to a row and, if it must,
 * wraps at its own spaces.
 */
function factSpans(items) {
  const wide = items.map((m) => {
    const v = String(m.value);
    return v.length > 18 || Math.max(...v.split(/\s+/).map((t) => t.length)) > 11;
  });
  const spans = [];
  let open = false; // a narrow fact is waiting for a partner in its row
  items.forEach((_, i) => {
    if (wide[i]) {
      spans.push(true);
      open = false;
    } else if (open) {
      spans.push(false);
      open = false;
    } else {
      const alone = i === items.length - 1 || wide[i + 1];
      spans.push(alone);
      open = !alone;
    }
  });
  return spans;
}

/** The numbers that matter, value over label, two to a row. */
function Facts({ items, className = "" }) {
  const spans = factSpans(items);
  return (
    <dl className={`grid grid-cols-2 gap-x-6 gap-y-7 ${className}`}>
      {items.map((m, i) => (
        <div key={m.label} className={`flex min-w-0 flex-col-reverse justify-end border-t border-ink-line pt-4 ${spans[i] ? "col-span-2" : ""}`}>
          <dt className="mt-2 text-pretty text-sm leading-snug text-dim">{m.label}</dt>
          {/* A value longer than a word or two steps down a size. break-words
              is the last resort: it breaks a value only when nothing else
              keeps it inside its cell. */}
          <dd className={`${String(m.value).length > 14 ? "work-h3" : "work-value"} break-words tabular-nums`}>{m.value}</dd>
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
 * A screen, on a flat mat with the site's cut corner, at its own shape and
 * never wider than its own pixels (`maxWidth`), so nothing is drawn soft.
 * A landscape screen sits in a 16:10 box from sm up, so screens side by side
 * line up and the box is there before a byte of the picture arrives; on a
 * phone it takes the column's width at its own shape. A wide strip or a tall
 * capture keeps its own shape at every width, a tall one up to 44rem high,
 * so a phone or an iPad screen is shown large enough to read instead of as
 * a stamp in a landscape box. Pressed, it opens full size in the homepage's
 * viewer. The cut is on the mat, not the button, so the button's focus ring
 * is not clipped away.
 */
function Screen({ shot, alt, name, onOpen, eager = false, sizes, frame, crop = false }) {
  const shape = shapeOf(shot.image);
  const box = shape === "screen";
  if (crop) return <CropScreen shot={shot} alt={alt} name={name} onOpen={onOpen} sizes={sizes} />;
  return (
    <OpenButton alt={alt} name={name} onOpen={onOpen}>
      <span
        style={frame ? { aspectRatio: frame } : undefined}
        className={`chamfer flex w-full items-center justify-center bg-ink-raised p-2.5 transition-colors duration-200 group-hover:bg-ink-line/70 sm:p-5 lg:p-7 [&>picture]:contents ${box ? "sm:aspect-[16/10]" : ""}`}
      >
        <ProjectImage
          image={shot.image}
          alt=""
          loading={eager ? "eager" : "lazy"}
          fetchPriority={eager ? "high" : undefined}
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
      <span className="chamfer flex size-full items-center justify-center bg-ink-raised p-2.5 transition-colors duration-200 group-hover:bg-ink-line/70 sm:p-5 lg:p-7 [&>picture]:contents">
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
      <div className="text-pretty text-sm">
        <p className="font-medium text-muted">{shot.title}</p>
        {shot.caption && <p className="mt-1 text-dim">{shot.caption}</p>}
      </div>
    );
  }
  return shot.label ? <p className="text-pretty text-sm text-dim">{shot.label}</p> : null;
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
const host = (url) => url.replace(/^https?:\/\//, "").replace(/\/$/, "");

// A stat that only repeats the site's address is left out: the page already
// links to the site twice.
function factsOf(entry, role) {
  if (entry.metrics?.length) return entry.metrics;
  if (role || !entry.stats) return [];
  const site = entry.live ? host(entry.live).toLowerCase() : null;
  return Object.entries(entry.stats)
    .filter(([key, value]) => STAT_LABELS[key] && String(value).toLowerCase() !== site)
    .map(([key, value]) => ({ label: STAT_LABELS[key], value }));
}

/** A page's title, a size down when it is long, so a role's title takes two
 *  lines on a phone instead of four. */
function Title({ children, className = "" }) {
  return <h1 className={`work-title ${String(children).length > 24 ? "work-title-long" : ""} ${className}`}>{children}</h1>;
}

function ProjectHero({ entry }) {
  const lede = entry.pitch ?? entry.description;
  return (
    <>
      {(entry.logo || entry.badge) && (
        <div className="flex items-center gap-5">
          {entry.logo && (
            <span className="chamfer chamfer-sm flex size-12 shrink-0 items-center justify-center bg-ink-raised p-1 sm:size-14 lg:size-16 lg:p-1" aria-hidden="true">
              <Picture sources={entry.logo} alt="" loading="eager" sizes="64px" className="size-full object-contain" />
            </span>
          )}
          {entry.badge && <Badge>{entry.badge}</Badge>}
        </div>
      )}
      <Title className={entry.logo || entry.badge ? "mt-5 sm:mt-6" : ""}>{entry.title}</Title>
      <p className="work-lede mt-4 max-w-[34rem] text-balance sm:mt-5">{lede}</p>
      {entry.sideband && <StudioLine className="mt-3" />}
      {(entry.live || entry.github || entry.moreSource) && (
        <div className="mt-6 flex flex-wrap items-center gap-x-7 gap-y-4 sm:mt-8">
          {/* Short on a phone, so both fit on one row. */}
          {entry.live && (
            <Primary href={entry.live}>
              <span className="sm:hidden">Website</span>
              <span className="hidden sm:inline">Visit {host(entry.live)}</span>
            </Primary>
          )}
          {entry.github && (
            <a href={entry.github} target="_blank" rel="noreferrer" className={quietLink}>
              <BrandIcon name="github" />
              <span className="sm:hidden">Source</span>
              <span className="hidden sm:inline">Source on GitHub</span>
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
      <Title className="mt-5 sm:mt-6">{entry.title}</Title>
      <p className="mt-5 text-sm tabular-nums text-muted">
        {entry.period}
        {entry.location && ` · ${entry.location}`}
      </p>
      {entry.subtitle && <p className="mt-1.5 max-w-[34rem] text-pretty text-sm text-dim">{entry.subtitle}</p>}
      {entry.github && (
        <a href={entry.github} target="_blank" rel="noreferrer" className={`${quietLink} mt-4`}>
          <BrandIcon name="github" className="size-3.5" /> {entry.github.replace(/^https:\/\/github\.com\//, "github.com/")}
        </a>
      )}
      {/* Public pages about the role's work, such as AWS's own launch post. */}
      {entry.links && (
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-2">
          {entry.links.map((l) => (
            <a key={l.href} href={l.href} target="_blank" rel="noreferrer" className={quietLink}>
              {l.label} <ArrowUpRight className="size-3.5" aria-hidden="true" />
            </a>
          ))}
        </div>
      )}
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
      <span className="work-h3 mt-1.5 block break-words text-balance transition-colors duration-150 group-hover:text-volt">{name}</span>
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
  const links = !role && (entry.live || entry.github);

  return (
    <>
      <FrontHeader wide />
      <main className={`${WIDE} pb-24`}>
        <article>
          <div className="pt-6 sm:pt-9" data-nosnippet="">
            <Link to={role ? "/#career" : "/#built"} className={backLink}>
              <ArrowLeft className="size-3.5" aria-hidden="true" /> {role ? "Experience" : "Projects"}
            </Link>
          </div>

          {/* The first screen: who or what, the way in, the numbers and the
              thing itself. From lg up the numbers sit beside the title and
              the picture under both; below that the picture comes straight
              after the way in, so a phone shows the product on its first
              screen, and the numbers follow it. */}
          <div className="mt-6 flex flex-col sm:mt-8 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-12">
            <header className="order-1 lg:order-none lg:col-span-7">{role ? <RoleHero entry={entry} /> : <ProjectHero entry={entry} />}</header>
            {facts.length > 0 && <Facts items={facts} className="order-3 mt-10 lg:order-none lg:col-span-5 lg:mt-0" />}
            {film && (
              <div data-product={slug} className="case-media order-2 mt-8 lg:order-none lg:col-span-12 lg:mt-12">
                {/* Keyed by the page and its file, so a loop never carries
                    its video, its pause or its failure to the next page. */}
                <Clip key={`${slug}:${keyOf({ video: film })}`} video={film} alt={film.alt} title={film.title} crop={film.crop} eager sizes="(min-width: 1152px) 1064px, (min-width: 640px) 92vw, 110vw">
                  <ShotCaption shot={film} />
                </Clip>
              </div>
            )}
            {lead && (
              <figure className="order-2 mt-8 lg:order-none lg:col-span-12 lg:mt-16">
                <Screen shot={lead} alt={altOf(lead, 0)} name={nameOfShot(lead, 0)} eager onOpen={() => setShown(0)} sizes="(min-width: 1152px) 1064px, 92vw" />
                {lead.label && <figcaption className="mt-3 text-pretty text-sm text-dim">{lead.label}</figcaption>}
              </figure>
            )}
          </div>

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
              {!role && entry.releaseNotes && <LatestChanges notes={entry.releaseNotes} />}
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
                              {host(entry.live)}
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

          {entry.breakTheWifi && <WifiFigure key={slug} />}

          {(rest.length > 0 || tall.length > 0) && (
            <section aria-labelledby="screens" className="mt-24 lg:mt-32">
              <h2 id="screens" className="work-h2">
                More screens
              </h2>
              {(tallFirst ? ["tall", "rest"] : ["rest", "tall"]).map((group, g) =>
                group === "rest"
                  ? rest.length > 0 && (
                      <ul key={group} className={`grid gap-x-8 gap-y-10 sm:grid-cols-2 ${g && tall.length ? "mt-10" : "mt-8"}`}>
                        {/* A still and its loop share a row, and where an odd
                            run would leave a hole its first one takes the whole
                            row instead. Crops share their row's two tracks, the
                            mats' and the captions', so they line up. */}
                        {rest.map((shot) => (
                          <li key={keyOf(shot)} className={[wide.has(shot) && "sm:col-span-2", crops && "sm:row-span-2 sm:grid sm:grid-rows-subgrid sm:gap-y-3"].filter(Boolean).join(" ")}>
                            <Shot shot={shot} alt={altOf(shot, shots.indexOf(shot))} name={nameOfShot(shot, shots.indexOf(shot))} onOpen={open(shot)} crop={crops} sizes={wide.has(shot) ? "(min-width: 1152px) 1064px, 92vw" : "(min-width: 1152px) 520px, (min-width: 640px) 46vw, 92vw"} />
                          </li>
                        ))}
                      </ul>
                    )
                  : tall.length > 0 && (
                      // Phones three to a row from lg, anything else upright
                      // two; one alone takes the row, at up to 44rem high.
                      <ul key={group} className={`grid gap-x-8 gap-y-10 ${g && rest.length ? "mt-10" : "mt-8"} ${tall.length === 1 ? "" : "sm:grid-cols-2"} ${tall.length >= 3 && tall.every((s) => s.image.height > 1.6 * s.image.width) ? "lg:grid-cols-3" : ""}`}>
                        {tall.map((shot) => (
                          <li key={keyOf(shot)}>
                            <Shot shot={shot} alt={altOf(shot, shots.indexOf(shot))} name={nameOfShot(shot, shots.indexOf(shot))} onOpen={open(shot)} frame={tallFrame} sizes="(min-width: 1152px) 520px, (min-width: 640px) 46vw, 92vw" />
                          </li>
                        ))}
                      </ul>
                    ),
              )}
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
            project to another project; the homepage's three products in the
            homepage's order. Stacked on a phone, where one long name would
            not fit half the width. */}
        <nav aria-label="More work" className="mt-24 grid gap-6 border-t border-ink-line pt-8 sm:grid-cols-2 lg:mt-32">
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
