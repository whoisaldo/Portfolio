// src/front/Stars.jsx: GitHub stars, counted large. A product's own count is
// in its chapter, on its page and at the top of Open source; the studio's is
// the sum of its repositories', shown added up. The counts are the
// snapshot's (src/data/github.json), as new as the last deploy. How they look
// is in teardown.css.
import React from "react";
import { formatCount } from "./github-year";

/** The star itself, filled, its points as sharp as the numbers beside it. */
export function StarMark() {
  return (
    <svg className="td-star" viewBox="0 0 100 95.1" aria-hidden="true">
      <path fill="currentColor" d="M50 0L63.9 33.4L100 36.3L72.5 59.9L80.9 95.1L50 76.2L19.1 95.1L27.5 59.9L0 36.3L36.1 33.4Z" />
    </svg>
  );
}

/** The star, the number, and what it counts at its foot. */
export function Count({ stars, children }) {
  return (
    <>
      <StarMark />
      <b>{formatCount(stars)}</b> <span>{children ?? `GitHub ${stars === 1 ? "star" : "stars"}`}</span>
    </>
  );
}

/** A product's stars, the whole of it the way to its repository. Its name is
 *  what it says and then whose it is: "284 GitHub stars, Eternal Monitor". */
export function StarCount({ stars, name, href }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="td-count">
      <Count stars={stars} />
      <span className="sr-only">, {name}</span>
    </a>
  );
}

// How many repositories the sum shows one by one, on a phone and anywhere
// else. The ones after them are one number, so it still adds up; that number
// stays out of the page's plain text, which has every line.
const SHOWN = [["td-sum-phone", 3], ["td-sum-wide", 5]];

/** The studio's stars (`studio` on Sideband's entry in projects.js): the sum,
 *  and what it is the sum of, each a link to its repository. */
export function StudioStars({ studio }) {
  const { total, repositories, repos } = studio;
  return (
    <div className="td-sum">
      <p className="td-count">
        <Count stars={total}>GitHub stars across {formatCount(repositories)} public projects</Count>
      </p>
      <ul aria-label="Stars by project">
        {repos.slice(0, SHOWN[1][1]).map((r) => (
          <li key={r.url}>
            <a href={r.url} target="_blank" rel="noreferrer"><b>{formatCount(r.stars)}</b> {r.name}</a>
          </li>
        ))}
        {SHOWN.map(([where, n]) => {
          const rest = repos.slice(n).reduce((sum, r) => sum + r.stars, 0);
          return rest > 0 && <li key={where} className={where} data-nosnippet=""><span><b>{formatCount(rest)}</b> more</span></li>;
        })}
      </ul>
    </div>
  );
}
