// src/front/GithubYear.jsx: the homepage's "On GitHub" section. Three
// numbers for the twelve months the calendar covers, the stars on his projects and Sideband's when
// the snapshot has them, and the year itself as GitHub draws it, a square a
// day, a column a week, from the calendar in src/data/github.json.
//
// The squares are one inline SVG at whole pixels, so each is sharp and the
// same size at every width; src/front/github-year.js works out where they go.
// The column is measured before the first paint, and the height depends only
// on the square size, so nothing moves once it is drawn. To a screen reader
// the calendar is one image with a sentence for its alternative; the three
// numbers above it say the same in words, so nothing rests on colour.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { ArrowUpRight, Star } from "lucide-react";
import { SectionLabel } from "./parts";
import { ROW_GAP, calendarLayout, describe, formatCount, monthLabels, period, readCalendar, weeksOf, yearStats } from "./github-year";

// No contributions, then GitHub's four levels: volt at four strengths on the
// carbon ground, evenly spaced in lightness (CIE L* about 10, 29, 53, 75,
// 93), so each step reads apart from the next and the empty square from the
// page.
const FILLS = ["#1c1c21", "#4a4608", "#8a8209", "#c9bd0a", "#fcee0a"];
// The month names' row: 16px of text and 6px to the squares.
const MONTHS_ROW = 22;

function Fact({ value, label, className = "" }) {
  return (
    <div className={`flex min-w-0 flex-col-reverse justify-end border-t border-ink-line pt-4 ${className}`}>
      <dt className="mt-2 text-pretty text-sm leading-snug text-dim">{label}</dt>
      <dd className="work-value tabular-nums">{value}</dd>
    </div>
  );
}

export default function GithubYear({ calendar, starTotal, profile, linkClass }) {
  const stars = Number.isInteger(starTotal?.total) && starTotal.total >= 0 ? starTotal.total : null;
  const { weeks, stats } = useMemo(() => {
    const days = readCalendar(calendar);
    return { weeks: weeksOf(days), stats: yearStats(days) };
  }, [calendar]);

  const box = useRef(null);
  const [width, setWidth] = useState(0);
  useLayoutEffect(() => {
    const el = box.current;
    const measure = () => setWidth(el.getBoundingClientRect().width);
    measure();
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  const layout = calendarLayout(width, weeks.length);
  const shown = weeks.slice(weeks.length - layout.shown);
  const marks = monthLabels(shown, layout.x, layout.width);
  const handle = profile.replace(/^https:\/\/github\.com\//, "");

  return (
    <section aria-labelledby="on-github" className="relative mt-16 xl:mt-20">
      <SectionLabel
        id="on-github"
        action={
          <a href={profile} target="_blank" rel="noreferrer" className={linkClass}>
            @{handle} <ArrowUpRight className="size-3.5" aria-hidden="true" />
          </a>
        }
      >
        On GitHub
      </SectionLabel>
      {/* What the numbers cover, said once here so each label below is a
          word or two and all four sit on one line. The period ends on the
          calendar's own last day: a saved calendar can be older than today. */}
      <p className="mt-5 text-pretty text-dim">
        {period(calendar.to)}
        {stars !== null && " Stars are across my projects and Sideband’s."}
      </p>

      {/* Four across, two by two on a phone; without the star total, the
          three as they were. */}
      <dl className={`mt-6 grid grid-cols-2 gap-x-6 gap-y-7 ${stars === null ? "sm:grid-cols-3" : "sm:grid-cols-4"}`}>
        <Fact value={formatCount(stats.total)} label="Contributions" className={stars === null ? "col-span-2 sm:col-span-1" : ""} />
        <Fact value={formatCount(stats.active)} label="Active days" />
        <Fact value={formatCount(stats.longest)} label="Longest streak" />
        {stars !== null && (
          <Fact
            value={
              <>
                {/* The filled gold star, as on the star counts in the rows above. */}
                <Star className="mr-2 inline size-[0.75em] fill-current align-[-0.06em] text-[#f2b632]" aria-hidden="true" />
                {formatCount(stars)}
              </>
            }
            label="Stars"
          />
        )}
      </dl>

      <div ref={box} className="mt-9" style={{ height: MONTHS_ROW + layout.height }}>
        <div className="relative h-4 text-xs leading-4 text-dim" style={{ width: layout.width }} aria-hidden="true">
          {marks.map((m) => (
            <span key={m.x} className="absolute top-0" style={m.end ? { right: 0 } : { left: m.x }}>
              {m.label}
            </span>
          ))}
        </div>
        <svg
          role="img"
          aria-label={describe(stats, calendar.to)}
          width={layout.width}
          height={layout.height}
          viewBox={`0 0 ${layout.width} ${layout.height}`}
          shapeRendering="crispEdges"
          className="mt-1.5 block"
        >
          {shown.map((week, w) =>
            week.map((day, d) => (
              <rect
                key={day.date}
                x={layout.x[w]}
                y={d * (layout.cell + ROW_GAP)}
                width={layout.cell}
                height={layout.cell}
                fill={FILLS[day.level]}
              />
            )),
          )}
        </svg>
      </div>

      <div className="mt-4 flex items-center justify-between gap-4 text-sm text-dim" aria-hidden="true">
        <span>{layout.shown < weeks.length ? `Last ${layout.shown} weeks` : ""}</span>
        <span className="flex items-center gap-[3px]">
          <span className="mr-1.5">Less</span>
          {FILLS.map((fill) => (
            <span key={fill} className="size-2.5" style={{ background: fill }} />
          ))}
          <span className="ml-1.5">More</span>
        </span>
      </div>
    </section>
  );
}
