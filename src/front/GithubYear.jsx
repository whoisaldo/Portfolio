// src/front/GithubYear.jsx: the homepage's "On GitHub" section. Three
// numbers for the twelve months the calendar covers, the stars on his
// projects and Sideband's when the snapshot has them, and the year itself as
// GitHub draws it, a square a day, a column a week, from the calendar in
// src/data/github.json.
//
// The squares are one inline SVG at whole pixels, so each is sharp and the
// same size at every width; src/front/github-year.js works out where they go.
// The column is measured before the first paint, and the height depends only
// on the square size, so nothing moves once it is drawn. To a screen reader
// the calendar is one image with a sentence for its alternative; the three
// numbers above it say the same in words, so nothing rests on colour.
import React, { useEffect, useMemo, useRef, useState } from "react";
import { SectionLabel } from "./parts";
import { StarMark } from "./Stars";
import { ROW_GAP, calendarLayout, describe, formatCount, monthLabels, readCalendar, weeksOf, yearStats } from "./github-year";

// No contributions, then GitHub's four levels: volt at four strengths on the
// carbon ground, evenly spaced in lightness (CIE L* about 10, 29, 53, 75,
// 93), so each step reads apart from the next and the empty square from the
// page.
const FILLS = ["#1c1c21", "#4a4608", "#8a8209", "#c9bd0a", "#fcee0a"];
// The month names' row: 20px of text and 8px to the squares.
const MONTHS_ROW = 28;

function Fact({ value, label }) {
  return (
    <div>
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

export default function GithubYear({ calendar, starTotal, profile }) {
  const stars = Number.isInteger(starTotal?.total) && starTotal.total >= 0 ? starTotal.total : null;
  const { weeks, stats } = useMemo(() => {
    const days = readCalendar(calendar);
    return { weeks: weeksOf(days), stats: yearStats(days) };
  }, [calendar]);

  const box = useRef(null);
  const [width, setWidth] = useState(0);
  // Told its width once the page is laid out. Asked for it here, the browser
  // would lay the whole homepage out twice over before it could show any.
  useEffect(() => {
    const watch = new ResizeObserver(([{ contentRect }]) => setWidth(contentRect.width));
    watch.observe(box.current);
    return () => watch.disconnect();
  }, []);

  const layout = calendarLayout(width, weeks.length);
  const shown = weeks.slice(weeks.length - layout.shown);
  const marks = monthLabels(shown, layout.x, layout.width);
  const handle = profile.replace(/^https:\/\/github\.com\//, "");

  return (
    <section aria-labelledby="on-github" className="td-year">
      <SectionLabel
        id="on-github"
        action={
          <a href={profile} target="_blank" rel="noreferrer" className="td-link">
            @{handle}
          </a>
        }
      >
        On GitHub
      </SectionLabel>
      <dl>
        <Fact value={formatCount(stats.total)} label="Contributions" />
        <Fact value={formatCount(stats.active)} label="Active days" />
        <Fact value={formatCount(stats.longest)} label="Longest streak" />
        {stars !== null && <Fact value={<><StarMark /> {formatCount(stars)}</>} label="Stars, all repositories" />}
      </dl>

      <div ref={box} className="mt-9" style={{ height: MONTHS_ROW + layout.height }}>
        <div className="td-year-soft relative h-5 text-[.9375rem] leading-5" style={{ width: layout.width }} aria-hidden="true">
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
          className="mt-2 block"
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

      <div className="td-year-soft mt-4 flex items-center justify-between gap-4" aria-hidden="true">
        <span>{layout.shown < weeks.length ? `Last ${layout.shown} weeks` : ""}</span>
        <span className="flex items-center gap-[3px]">
          <span className="mr-1.5">Less</span>
          {FILLS.map((fill) => (
            <span key={fill} className="size-3" style={{ background: fill }} />
          ))}
          <span className="ml-1.5">More</span>
        </span>
      </div>
    </section>
  );
}
