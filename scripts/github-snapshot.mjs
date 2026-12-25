// scripts/github-snapshot.mjs: refresh src/data/github.json from the GitHub API.
//
// Six things on the site are counts that change on their own: the pull
// requests Ali has had merged into other people's projects, Eternal
// Monitor's stars, forks, releases and downloads, the stars of each product
// on the homepage, his contribution calendar for the last year, the stars on
// his projects and Sideband's all together, and the stars on Sideband's
// alone, repository by repository. This
// asks GitHub for all of them and writes them to one JSON file that the site
// imports. The file is committed, so a local
// build, a fork or a build during a GitHub outage uses the last snapshot.
//
// It also saves the avatar of each contributed repository's owner into
// src/assets/front/avatars/, so the homepage can show it without asking
// another host. Those files are committed too. A download that fails, or
// that does not decode whole, keeps the copy already there, and a missing
// one only means a row shows no picture.
//
// The calendar is counts and dates only: how many contributions each day,
// and GitHub's own level for it. It names no repository. GitHub fills it in
// for whoever asks, and asked with Ali's own token it can count his private
// and internal contributions too, and so can anyone's for their own. So the
// same query asks whose token it is and how many of his contributions the
// asker cannot see, and a calendar is used only when all three hold: this
// runs inside GitHub Actions (GITHUB_ACTIONS is "true"); the token's login
// is exactly "github-actions[bot]", the deploy's own token, which sees the
// year as anyone else does, and no other bot's or app's; and GitHub counts
// no restricted contributions in it (restrictedContributionsCount is 0,
// which it is unless his profile shares his private counts). Run by hand,
// with his token or anyone else's, this keeps the saved calendar.
//
// The calendar asked for is the year ending today, with its dates given, and
// it is taken only if it starts and ends where that year does.
//
// It never fails a build. On any error it leaves the file as it is, prints a
// warning and exits 0. An answer that leaves out one of the products, or
// Eternal Monitor's latest release, is an error like any other: the file is
// replaced only by a snapshot with everything in it. deploy.yml runs it
// before `npm run build`, on every push and once a day.
//
// The calendar, the star total and the studio's stars are the exceptions.
// Each is asked for separately and feeds one part of the site, so one that
// cannot be read, or does not hang together, does not hold back the rest:
// everything else is written as usual, with the one the saved file already
// has, or none if it has none, and a warning written in this file.
//
// The star total counts every public repository, not a fork and not
// archived, owned by his account or by the studio's, each once: both lists
// are read to the end. Only the sum and how many repositories it covers go
// into the file; no name from those lists is kept or printed.
//
// The studio's stars (`studioStars`) are the same count over the studio's own
// list, by the same rules and refused for the same reasons: the sum, how many
// repositories it covers, and each of those repositories with its stars, most
// first. A name goes in only from an entry the API reports public that counts
// toward the sum, and only as a plain repository name under the studio's
// account. The page adds the repositories up in front of the reader, so a
// sum that is not theirs is refused, saved or new.
//
// Clawtrate's and Eternal Monitor's release notes are a third exception, one
// for each product. Each product in the file carries its latest release
// (`latest`) and up to eight changes from the notes (`changes`), for the
// "Latest changes" part of its page. A product whose releases cannot be read
// whole keeps the `latest` and `changes` the saved file has, or none, with a
// warning, and the rest is written as usual. Eternal Monitor's come from its
// latest stable release, the one its numbers already read: the items under
// "## What's new in <version>", up to "### Known issues". Clawtrate ships
// only betas, several a day, so its come from every page of its releases,
// newest first: the items under a line reading "What's new:", without their
// pull request number, each text once. Only an item that reads as plain text
// goes in (plainItem): no address, no email address, no control character,
// nothing over 260 characters. Every address the page links is built here
// from the repository's name and a plain tag, never taken from an answer.
//
// Only public repositories go in. The search asks for `is:public`, and every
// repository it names is looked up again and dropped unless the API says it
// is public. The file, this script's output and its warnings never name a
// repository that did not pass that check: a warning prints only a message
// written in this file, never an error's own text, which can quote an answer
// that has not been checked. A repository renamed or moved since a pull
// request merged is judged again under the name GitHub gives it today.
//
//   GH_TOKEN=... node scripts/github-snapshot.mjs
import { mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { calendarProblem } from "../src/front/github-year.js";

export const AUTHOR = "whoisaldo";
// Owners whose repositories are his own or his studio's, so not "other
// people's projects".
export const OWN_USER = "whoisaldo";
export const OWN_ORG = "sidebandstudio";
export const OWN_OWNERS = [OWN_USER, OWN_ORG];
export const MONITOR_REPO = "sidebandstudio/EternalMonitor";
export const CLAWTRATE_REPO = "sidebandstudio/clawtrate";
// Repositories left out of the homepage's contribution list.
export const SKIP_REPOS = [
  // Adds his own site to a list of portfolios.
  "emmabostian/developer-portfolios",
  // Belongs to Ali Tleis, who co-founded Sideband with him, so it is not
  // really someone else's project.
  "Alitleis123/neu-academic-calendar-ics",
  "rishidil/notchy",
];
// The products on the homepage, whose stars it shows, in its order.
export const PRODUCT_REPOS = [CLAWTRATE_REPO, MONITOR_REPO, "sidebandstudio/Eternal-Rich-Presence"];

const OUT = fileURLToPath(new URL("../src/data/github.json", import.meta.url));
const AVATARS = fileURLToPath(new URL("../src/assets/front/avatars/", import.meta.url));
const API = "https://api.github.com";

/** An error whose message was written in this file, so it is safe to print. */
export class SnapshotError extends Error {}

const day = (iso) => (typeof iso === "string" ? iso.slice(0, 10) : null);
const ownerOf = (fullName) => fullName.split("/")[0].toLowerCase();
const repoFromUrl = (url) => url.replace(/^https:\/\/api\.github\.com\/repos\//, "");

/** True only for a repository the API reports as public. Anything missing or
 *  unclear counts as not public. */
export function isPublic(repo) {
  return Boolean(repo) && repo.private === false && (repo.visibility === undefined || repo.visibility === "public");
}

/**
 * The contributions block, from search results and repository lookups.
 * `items` are /search/issues results; `repos` maps "owner/name" to the
 * /repos/{owner}/{name} response, or null when the lookup failed. Grouped by
 * repository, most merged first, then most stars; each group's pull
 * requests newest first. Repositories named in `skip` are left out.
 */
export function summarize(items, repos, skip = SKIP_REPOS) {
  const skipped = new Set(skip.map((s) => s.toLowerCase()));
  const groups = new Map();
  for (const item of items) {
    if (!item?.pull_request?.merged_at || !item.repository_url) continue;
    const name = repoFromUrl(item.repository_url);
    if (OWN_OWNERS.includes(ownerOf(name))) continue;
    if (skipped.has(name.toLowerCase())) continue;
    if (item.user && item.user.login?.toLowerCase() !== AUTHOR) continue;
    const repo = repos[name];
    if (!isPublic(repo) || typeof repo.full_name !== "string" || !repo.full_name.includes("/")) continue;
    // The search names a repository as it was when the pull request merged.
    // GitHub answers the lookup under its name today, so a repository that
    // was renamed or moved since is checked again under that name: one that
    // moved to his own account or the studio's, or onto the skip list, is
    // left out like any other.
    const canonical = repo.full_name;
    if (OWN_OWNERS.includes(ownerOf(canonical))) continue;
    if (skipped.has(canonical.toLowerCase())) continue;
    const key = canonical.toLowerCase();
    if (!groups.has(key)) {
      groups.set(key, {
        repo: repo.full_name,
        url: repo.html_url,
        stars: repo.stargazers_count,
        pulls: [],
      });
    }
    groups.get(key).pulls.push({
      number: item.number,
      title: item.title,
      url: item.html_url,
      merged: day(item.pull_request.merged_at),
    });
  }
  return [...groups.values()]
    .map((g) => ({
      ...g,
      merged: g.pulls.length,
      pulls: g.pulls.sort((a, b) => (a.merged < b.merged ? 1 : a.merged > b.merged ? -1 : b.number - a.number)),
    }))
    .sort((a, b) => b.merged - a.merged || b.stars - a.stars || a.repo.localeCompare(b.repo))
    .map(({ repo, url, stars, merged, pulls }) => ({ repo, url, stars, merged, pulls }));
}

const count = (v) => Number.isInteger(v) && v >= 0;

/** True only for a release with everything the totals read: an id or a tag,
 *  and a list of assets that each say how often they were downloaded. A
 *  missing number is not a zero. */
const wholeRelease = (r) =>
  Boolean(r) &&
  typeof r === "object" &&
  (Number.isInteger(r.id) || (typeof r.tag_name === "string" && r.tag_name !== "")) &&
  Array.isArray(r.assets) &&
  r.assets.every((a) => Boolean(a) && typeof a === "object" && count(a.download_count));

/** Eternal Monitor's numbers, from its repository, every release and the
 *  latest release. Refused unless the repository is public, every release is
 *  whole and listed once, and the release GitHub reports as latest is in the
 *  list: a list without it was cut short or answered for something else, and
 *  its totals would be wrong. */
export function monitorStats(repo, releases, latest) {
  if (!isPublic(repo)) throw new SnapshotError("Eternal Monitor repository: not a public answer");
  if (!Array.isArray(releases) || !releases.every(wholeRelease)) {
    throw new SnapshotError("Eternal Monitor releases: incomplete answer");
  }
  // Pages that shift while they are read can repeat a release, and a repeat
  // counts its downloads twice.
  const keys = new Set(releases.map((r) => (Number.isInteger(r.id) ? `id ${r.id}` : `tag ${r.tag_name}`)));
  if (keys.size !== releases.length) throw new SnapshotError("Eternal Monitor releases: the same release listed twice");
  if (!latest || typeof latest.tag_name !== "string" || !latest.tag_name) {
    throw new SnapshotError("Eternal Monitor latest release: incomplete answer");
  }
  const published = releases.filter((r) => !r.draft);
  const listed = published.some((r) => r.tag_name === latest.tag_name && (latest.id === undefined || r.id === latest.id));
  if (!listed) throw new SnapshotError("Eternal Monitor releases: the latest release is not in the list");
  return {
    repo: repo.full_name,
    url: repo.html_url,
    stars: repo.stargazers_count,
    forks: repo.forks_count,
    releases: published.length,
    downloads: published.reduce((sum, r) => sum + r.assets.reduce((s, a) => s + a.download_count, 0), 0),
    latest: { tag: latest.tag_name, date: day(latest.published_at), url: latest.html_url },
  };
}

/** A product's stars, from its repository, or null when the API does not
 *  report it public. */
export function productStats(repo) {
  if (!isPublic(repo)) return null;
  return { repo: repo.full_name, url: repo.html_url, stars: repo.stargazers_count };
}

/** Every product's stars, one for each of PRODUCT_REPOS and in its order,
 *  from `answers` (each repository's lookup, in the same order). One answer
 *  that is missing, not public, short of a number or for another repository
 *  than the one asked for refuses them all, so a run never writes a file with
 *  a product dropped or listed twice, and nothing from a private answer is
 *  kept. */
export function allProducts(answers) {
  if (!Array.isArray(answers) || answers.length !== PRODUCT_REPOS.length) {
    throw new SnapshotError("product repositories: incomplete answers");
  }
  return answers.map((answer, i) => {
    const stats = productStats(answer);
    if (!stats || typeof stats.repo !== "string" || typeof stats.url !== "string" || !Number.isInteger(stats.stars) || stats.stars < 0) {
      throw new SnapshotError("product repository: not a complete public answer");
    }
    // Each answer must name the repository asked for, in any case. The names
    // asked for differ, so this also takes three different products.
    if (stats.repo.toLowerCase() !== PRODUCT_REPOS[i].toLowerCase()) {
      throw new SnapshotError("product repository: not the repository asked for");
    }
    return stats;
  });
}

/** Refuses a snapshot with anything missing, so a half-answered run cannot
 *  replace a good file. */
export function validate(snapshot) {
  const n = (v) => Number.isInteger(v) && v >= 0;
  const m = snapshot.eternalMonitor;
  if (!m || ![m.stars, m.forks, m.releases, m.downloads].every(n) || !m.latest?.tag || !m.latest?.date) {
    throw new SnapshotError("incomplete Eternal Monitor numbers");
  }
  if (!Array.isArray(snapshot.products) || snapshot.products.length !== PRODUCT_REPOS.length) {
    throw new SnapshotError("incomplete product numbers");
  }
  for (const p of snapshot.products) {
    if (!p?.repo || !p.url || !n(p.stars)) throw new SnapshotError("incomplete product numbers");
  }
  for (const g of snapshot.contributions) {
    if (!g.repo || !g.url || !n(g.stars) || g.merged !== g.pulls.length) throw new SnapshotError("incomplete contribution group");
    for (const p of g.pulls) if (!n(p.number) || !p.title || !p.url || !p.merged) throw new SnapshotError("incomplete pull request");
  }
  return snapshot;
}

/**
 * Every result of a search, or an error. `page(n)` answers page n of
 * /search/issues at 100 a page. A page that comes back empty before the
 * reported total is reached, or a total past the 1,000 results the API pages
 * through, is not a full answer and must not replace a good file.
 */
export async function searchAll(page) {
  // Keyed by address: results that shift between pages can repeat one, and a
  // repeat must not stand in for the one it pushed out.
  const items = new Map();
  for (let n = 1; n <= 10; n++) {
    const res = await page(n);
    if (!res || res.incomplete_results || !Array.isArray(res.items) || !Number.isInteger(res.total_count)) {
      throw new SnapshotError("pull request search: incomplete results");
    }
    if (res.total_count > 1000) throw new SnapshotError("pull request search: more results than the API returns");
    for (const item of res.items) items.set(item?.html_url ?? item, item);
    if (items.size >= res.total_count) return [...items.values()];
    if (res.items.length === 0) break;
  }
  throw new SnapshotError("pull request search: fewer results than it reported");
}

/**
 * Every release Eternal Monitor lists, or an error. `page(n)` answers page n
 * of its releases at 100 a page. The listing is whole only once a page comes
 * back short of 100. A page that fails, or a full tenth page with more
 * unread, leaves releases out, and totals without them would be wrong.
 */
export async function releasesAll(page) {
  const releases = [];
  for (let n = 1; n <= 10; n++) {
    const batch = await page(n);
    if (!Array.isArray(batch)) throw new SnapshotError("Eternal Monitor releases: incomplete answer");
    releases.push(...batch);
    if (batch.length < 100) return releases;
  }
  throw new SnapshotError("Eternal Monitor releases: more pages than it reads");
}

/** Refuses a snapshot that lists no contributions when the file it would
 *  replace lists some. Merged pull requests do not all disappear at once; a
 *  search that answered nothing does. */
export function refuseEmptied(snapshot, previous) {
  if (snapshot.contributions.length === 0 && previous?.contributions?.length > 0) {
    throw new SnapshotError("pull request search: came back empty");
  }
  return snapshot;
}

// GitHub's levels for a day, weakest first. A day's place in this list is
// the digit the snapshot keeps for it.
export const LEVELS = ["NONE", "FIRST_QUARTILE", "SECOND_QUARTILE", "THIRD_QUARTILE", "FOURTH_QUARTILE"];

// `viewer` is whoever the token belongs to, and the restricted count is how
// many of his contributions that viewer may not see: see the top.
export const DEPLOY_LOGIN = "github-actions[bot]";
export const CALENDAR_QUERY =
  "query($login: String!, $from: DateTime!, $to: DateTime!) { viewer { login } user(login: $login) { " +
  "contributionsCollection(from: $from, to: $to) { restrictedContributionsCount contributionCalendar { " +
  "totalContributions weeks { contributionDays { date contributionCount contributionLevel } } } } } }";

const DAY_MS = 86_400_000;
const dateOf = (t) => new Date(t).toISOString().slice(0, 10);
/** Midnight UTC of a YYYY-MM-DD date, or NaN for anything that is not a real
 *  day written that way (2026-02-30 included). */
function dayTime(date) {
  if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return NaN;
  const t = Date.parse(`${date}T00:00:00Z`);
  return Number.isNaN(t) || dateOf(t) !== date ? NaN : t;
}

/**
 * The year to ask for, ending at `now`: `from` and `to` as GitHub's API
 * takes them (a year apart to the second, as its own default is), and the
 * first and last day of the calendar it answers with. The last is today;
 * the first is the Sunday of the week `from` falls in, since GitHub fills
 * in that week from its Sunday.
 */
export function calendarRange(now) {
  const to = new Date(now);
  const from = new Date(to);
  from.setUTCFullYear(from.getUTCFullYear() - 1);
  const fromDay = dayTime(dateOf(from.getTime()));
  return {
    from: from.toISOString(),
    to: to.toISOString(),
    first: dateOf(fromDay - new Date(fromDay).getUTCDay() * DAY_MS),
    last: dateOf(to.getTime()),
  };
}

/**
 * The contribution calendar, from the GraphQL answer, in the snapshot's
 * form: the first and last date, the total, each day's count joined by
 * commas and each day's level as one digit, day by day from the first.
 * Commas, not spaces: a run of counts must never read as a phone number to
 * scripts/check-sensitive.py.
 *
 * Refused unless it was asked for by the deploy and is the public year:
 * `env` (the environment) says this runs inside GitHub Actions, the token's
 * login is the deploy's own, and the answer counts no restricted
 * contributions (see the top). Then refused unless it is a whole year as
 * GitHub draws one: weeks of seven days from a
 * Sunday, only the last allowed fewer, days that follow each other with no
 * gap or repeat, each count a whole number of zero or more and each level
 * one GitHub names; then the check every saved calendar passes too
 * (calendarProblem in src/front/github-year.js); and last, the first and
 * last day of `range`, the year that was asked for.
 */
export function calendarFrom(answer, range, env = {}) {
  const refuse = (why) => new SnapshotError(`contribution calendar: ${why}`);
  if (!answer || typeof answer !== "object" || answer.errors) throw refuse("incomplete answer");
  const viewer = answer.data?.viewer?.login;
  if (typeof viewer !== "string" || viewer === "") throw refuse("incomplete answer");
  if (env.GITHUB_ACTIONS !== "true" || viewer !== DEPLOY_LOGIN) throw refuse("refreshed only by the deploy's own token");
  const collection = answer.data?.user?.contributionsCollection;
  const restricted = collection?.restrictedContributionsCount;
  if (!Number.isInteger(restricted) || restricted < 0) throw refuse("incomplete answer");
  if (restricted !== 0) throw refuse("it counts contributions that are not public");
  const cal = collection.contributionCalendar;
  if (!cal || typeof cal !== "object") throw refuse("incomplete answer");
  const { weeks } = cal;
  if (!Array.isArray(weeks) || weeks.length < 53 || weeks.length > 54) throw refuse("not a year of weeks");
  const days = [];
  weeks.forEach((week, i) => {
    const list = week?.contributionDays;
    const full = i < weeks.length - 1;
    if (!Array.isArray(list) || list.length < 1 || list.length > 7 || (full && list.length !== 7)) {
      throw refuse("not a year of weeks");
    }
    days.push(...list);
  });
  const counts = [];
  const levels = [];
  let previous = NaN;
  for (const day of days) {
    const t = dayTime(day?.date);
    if (Number.isNaN(t)) throw refuse("a date that is not a day");
    if (counts.length === 0 ? new Date(t).getUTCDay() !== 0 : t - previous !== DAY_MS) {
      throw refuse("dates out of order");
    }
    previous = t;
    if (!count(day.contributionCount)) throw refuse("a count that is not a whole number");
    const level = LEVELS.indexOf(day.contributionLevel);
    if (level < 0) throw refuse("an unknown level");
    counts.push(day.contributionCount);
    levels.push(level);
  }
  const calendar = {
    from: days[0].date,
    to: days.at(-1).date,
    total: cal.totalContributions,
    counts: counts.join(","),
    levels: levels.join(""),
  };
  const problem = calendarProblem(calendar);
  if (problem) throw refuse(problem);
  if (calendar.from !== range?.first || calendar.to !== range?.last) throw refuse("not the year asked for");
  return calendar;
}

/** The calendar a saved snapshot holds, to write again when a new one
 *  cannot be had, or undefined when it holds none that passes the same
 *  check a new one does (calendarProblem). It may end before today: it is
 *  the year to the day it was taken. Only the calendar's own five fields
 *  are kept, so nothing else from an old file rides along. */
export function keptCalendar(previous) {
  const cal = previous?.calendar;
  if (calendarProblem(cal) !== null) return undefined;
  const { from, to, total, counts, levels } = cal;
  return { from, to, total, counts, levels };
}

/**
 * The next page's address from a response's Link header, or null when it
 * names none: GitHub lists the pages of a list there, and the last page is
 * the one without rel="next". Its rel is read quoted or not, in any case. A
 * header that mentions next but gives no address this can read for it is
 * refused: taken for the last page, it would end the list early.
 */
export function nextLink(header) {
  if (typeof header !== "string") return null;
  for (const part of header.split(",")) {
    const m = /^\s*<([^>]+)>(.*)$/.exec(part);
    const rel = m && /;\s*rel\s*=\s*(?:"([^"]*)"|([^\s;",]+))/i.exec(m[2]);
    if (rel && (rel[1] ?? rel[2]).toLowerCase().split(/\s+/).includes("next")) return m[1];
  }
  if (/\bnext\b/i.test(header)) throw new SnapshotError("a next page that cannot be read");
  return null;
}

// More pages than any real list of repositories has: a list still going
// after this many is answering in a loop.
const MAX_PAGES = 1000;

/**
 * Every repository an owner lists, or an error. `page(url)` answers one page
 * as { body, next }: the page's JSON and the address of the next page from
 * its Link header, or null. Every page is read until one names no next, so
 * a short page is not taken for the end, nor a full one for more. A page
 * that fails or is not a list, a next page on another host than the API's,
 * or a list that comes back to a page already read leaves repositories out
 * or never ends, and a total without them would be wrong.
 */
export async function reposAll(first, page) {
  return listAll(first, page, "star total");
}

/** Every entry of a list read by its Link header, as reposAll reads one,
 *  with `label` naming the list in an error. */
export async function listAll(first, page, label) {
  const entries = [];
  const seen = new Set();
  for (let url = first; url; ) {
    if (!url.startsWith(`${API}/`)) throw new SnapshotError(`${label}: a next page somewhere else`);
    if (seen.has(url) || seen.size >= MAX_PAGES) throw new SnapshotError(`${label}: a list that does not end`);
    seen.add(url);
    const { body, next } = await page(url);
    if (!Array.isArray(body)) throw new SnapshotError(`${label}: incomplete answer`);
    entries.push(...body);
    url = next;
  }
  return entries;
}

// The visibilities GitHub gives a repository. Anything else, an empty one
// included, is an answer with something missing.
const VISIBILITIES = ["public", "private", "internal"];

/**
 * The stars on his projects and the studio's, from each owner's list of
 * repositories ({ owner: [repository, ...] }), as { total, repositories }.
 * Forks, archived repositories and anything the API does not report public
 * are left out. Refused when an entry is not a whole answer (an id, an owner
 * that is the one asked about, yes-or-no answers for fork, archived and
 * private, a visibility GitHub uses that agrees with private, a star count
 * of zero or more), when one repository is listed twice, or when nothing at
 * all is left to count. An entry that does not say plainly whether it is
 * public is not skipped as private: it is an answer with something missing,
 * and a total without it would be short.
 */
export function starTotalFrom(lists) {
  const refuse = (why) => new SnapshotError(`star total: ${why}`);
  const seen = new Set();
  const counted = Object.entries(lists).flatMap(([owner, repos]) => countedRepos(owner, repos, seen, refuse));
  if (counted.length === 0) throw refuse("no repositories");
  return { total: counted.reduce((sum, r) => sum + r.stargazers_count, 0), repositories: counted.length };
}

/** The repositories of `owner`'s list that count: public, not a fork and not
 *  archived. Throws what `refuse` makes for an entry that is not a whole
 *  answer, or for an id already in `seen`, which it adds each one's to. */
function countedRepos(owner, repos, seen, refuse) {
  if (!Array.isArray(repos)) throw refuse("incomplete answer");
  const counted = [];
  for (const r of repos) {
    if (
      !r ||
      typeof r !== "object" ||
      !Number.isInteger(r.id) ||
      typeof r.fork !== "boolean" ||
      typeof r.archived !== "boolean" ||
      typeof r.private !== "boolean" ||
      !VISIBILITIES.includes(r.visibility) ||
      (r.visibility === "public") === r.private
    ) {
      throw refuse("incomplete answer");
    }
    if (typeof r.owner?.login !== "string" || r.owner.login.toLowerCase() !== owner.toLowerCase()) throw refuse("a repository of another owner");
    if (seen.has(r.id)) throw refuse("the same repository listed twice");
    seen.add(r.id);
    if (r.fork || r.archived || !isPublic(r)) continue;
    if (!count(r.stargazers_count)) throw refuse("a count that is not a whole number");
    counted.push(r);
  }
  return counted;
}

// A repository of the studio's, by the name the page links: letters, digits,
// dot, underscore and hyphen under its account, and not a bare "." or "..".
const STUDIO_REPO = new RegExp(`^${OWN_ORG}/(?!\\.{1,2}$)[A-Za-z0-9._-]+$`, "i");

/** What is wrong with the studio's stars, new or saved, or null. The sum and
 *  the number of repositories must be the list's own, each repository named
 *  once and the list in its order: most stars first, then by name. */
function studioProblem(s) {
  if (!s || typeof s !== "object" || !count(s.total) || !Array.isArray(s.repos) || s.repos.length === 0) return "incomplete answer";
  if (!s.repos.every((r) => r && typeof r === "object" && typeof r.repo === "string" && STUDIO_REPO.test(r.repo) && count(r.stars))) return "incomplete answer";
  if (new Set(s.repos.map((r) => r.repo.toLowerCase())).size !== s.repos.length) return "the same repository listed twice";
  if (s.repos.some((r, i) => i > 0 && byStars(s.repos[i - 1], r) > 0)) return "out of order";
  if (s.repositories !== s.repos.length || s.total !== s.repos.reduce((sum, r) => sum + r.stars, 0)) return "a sum that is not its repositories'";
  return null;
}
const byStars = (a, b) => b.stars - a.stars || (a.repo.toLowerCase() < b.repo.toLowerCase() ? -1 : 1);

/** The stars on the studio's own repositories, from its list, as { total,
 *  repositories, repos: [{ repo, stars }] }: the ones the star total counts
 *  there, refused for the same reasons, and when a name is not one the page
 *  can link. */
export function studioStarsFrom(repos) {
  const refuse = (why) => new SnapshotError(`studio stars: ${why}`);
  const counted = countedRepos(OWN_ORG, repos, new Set(), refuse).map((r) => ({ repo: r.full_name, stars: r.stargazers_count }));
  if (counted.length === 0) throw refuse("no repositories");
  if (!counted.every((r) => typeof r.repo === "string")) throw refuse("incomplete answer");
  counted.sort(byStars);
  const stars = { total: counted.reduce((sum, r) => sum + r.stars, 0), repositories: counted.length, repos: counted };
  const problem = studioProblem(stars);
  if (problem) throw refuse(problem);
  return stars;
}

/** The studio's stars a saved snapshot holds, to write again when new ones
 *  cannot be had, or undefined when it holds none that pass the check new
 *  ones do. Kept whole or not at all, and only their own fields. */
export function keptStudioStars(previous) {
  const s = previous?.studioStars;
  if (studioProblem(s) !== null) return undefined;
  return { total: s.total, repositories: s.repositories, repos: s.repos.map(({ repo, stars }) => ({ repo, stars })) };
}

/** The star total a saved snapshot holds, to write again when a new one
 *  cannot be had, or undefined when it holds none in the snapshot's form.
 *  The sum and the count are kept together or not at all, so a file never
 *  pairs a new number with an old one. */
export function keptStarTotal(previous) {
  const t = previous?.starTotal;
  if (!t || typeof t !== "object" || !count(t.total) || !Number.isInteger(t.repositories) || t.repositories < 1) return undefined;
  return { total: t.total, repositories: t.repositories };
}

// How many changes a product keeps, and how long one may be.
export const MAX_CHANGES = 8;
const MAX_ITEM = 260;
// What leaves an item out, wherever it is in the item as the notes give it:
// an address with any scheme, one that starts with // and a host, with a dot
// or without (//localhost), one that starts with www., an email address, or
// any control character, a tab included.
const CONTROL = /[\0-\x1f\x7f-\x9f]/;
const UNSAFE = /[a-z][a-z0-9+.-]*:\/\/|(?<![\w/])\/\/[^\s/]|\bwww\.\S|[^\s@]+@[^\s@]+\.[^\s@]+|[\0-\x1f\x7f-\x9f]/i;
// A pull request number at the end of a Clawtrate item, " (#1848)".
const PULL_REF = /\s*\(#\d+\)\s*$/;

/** One pass of the clean-up: a link becomes its words, backticks and the
 *  marks of emphasis go, runs of space become one. */
const cleanOnce = (text) =>
  text
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1")
    .replace(/`+/g, "")
    .replace(/(^|[^\w*])(\*{1,3}|_{1,3})(?=\S)/g, "$1")
    .replace(/(?<=\S)(\*{1,3}|_{1,3})(?=$|[^\w*])/g, "")
    .replace(/\s+/g, " ")
    .trim();

/** True for text in a saved change's shape: what plainItem gives. */
const savedText = (text) =>
  typeof text === "string" && text.length <= MAX_ITEM && /[\p{L}\p{N}]/u.test(text) && !UNSAFE.test(text);

/**
 * One list item of a note as plain text, or null when it does not read as
 * plain text. The item is judged first, as the notes give it, before anything
 * is taken out of it: one with an address, an email address or a control
 * character anywhere in it is left out (UNSAFE). Then, with `pullRef`, the
 * pull request number at its end goes, and it is cleaned (cleanOnce) until
 * cleaning changes nothing, so cleaning its own result gives it back. Last,
 * one over 260 characters, or with no letter or digit, is left out, not cut
 * short. An underscore inside a word, as in h264_nvenc, stays.
 */
export function plainItem(raw, { pullRef = false } = {}) {
  // null: an item listItems has already left out.
  if (typeof raw !== "string" || UNSAFE.test(raw)) return null;
  let text = pullRef ? raw.replace(PULL_REF, "") : raw;
  for (let before = null; before !== text; ) {
    before = text;
    text = cleanOnce(text);
  }
  return savedText(text) ? text : null;
}

const ITEM = /^\s*(?:[-*+]|\d{1,3}[.)])\s+(\S.*)$/;

/** A note's lines, with every line of a fenced code block, its fences
 *  included, replaced by one that is neither an item nor a continuation. */
function linesOf(body) {
  let fenced = false;
  return String(body ?? "")
    .split(/\r?\n/)
    .map((line) => {
      if (/^\s*(```|~~~)/.test(line)) {
        fenced = !fenced;
        return "```";
      }
      return fenced ? "```" : line;
    });
}

/** The list items among `lines`, each with the indented lines that continue
 *  it. Any other line ends an item. An item with a control character on any
 *  of its lines, as the notes give them, is null, so it is left out: the
 *  check runs before the mark, the indent and the line ends are taken away,
 *  which could take the character with them. */
function listItems(lines) {
  const items = [];
  let open = false;
  for (const line of lines) {
    const m = ITEM.exec(line);
    if (m) {
      items.push(CONTROL.test(line) ? null : m[1]);
      open = true;
    } else if (open && /^\s+\S/.test(line)) {
      const i = items.length - 1;
      items[i] = items[i] === null || CONTROL.test(line) ? null : `${items[i]} ${line.trim()}`;
    } else {
      open = false;
    }
  }
  return items;
}

/** Eternal Monitor's notes: the items under "## What's new in <version>", in
 *  order, up to a "### Known issues" heading, the next heading of that level
 *  or above, or the end. None without that heading. */
export function monitorItems(body) {
  const lines = linesOf(body);
  const start = lines.findIndex((l) => /^##\s+What['’]s new in\s/i.test(l.trimStart()));
  if (start < 0) return [];
  const section = [];
  for (const line of lines.slice(start + 1)) {
    const l = line.trimStart();
    if (/^#{1,2}\s/.test(l) || /^###\s+Known issues\s*#*\s*$/i.test(l)) break;
    section.push(line);
  }
  return listItems(section);
}

/** Clawtrate's notes: the list after a line reading exactly "What's new:",
 *  each item as the notes give it, its pull request number still on (see
 *  plainItem). None without that line. */
export function clawtrateItems(body) {
  const lines = linesOf(body);
  const start = lines.findIndex((l) => l.trim() === "What's new:");
  if (start < 0) return [];
  const list = [];
  for (const line of lines.slice(start + 1)) {
    if (line.trim() !== "" && !ITEM.test(line) && !(list.length && /^\s+\S/.test(line))) break;
    list.push(line);
  }
  return listItems(list);
}

/** True only for a day written YYYY-MM-DD that is a real day: a saved date,
 *  which the page formats as it is. */
const isDay = (date) => !Number.isNaN(dayTime(date));
/** True only for a whole ISO time in UTC, as GitHub writes one, on a real day
 *  and at a real time: 2026-12-05T12:00:00Z, with or without fractions of a
 *  second. Its first ten characters are then its day. */
const isTime = (iso) =>
  typeof iso === "string" &&
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z$/.test(iso) &&
  isDay(iso.slice(0, 10)) &&
  !Number.isNaN(Date.parse(iso));
// A tag the page may name and link: letters, digits, dot, underscore, hyphen
// and plus, and not a bare "." or "..".
const PLAIN_TAG = /^(?!\.{1,2}$)[A-Za-z0-9._+-]+$/;

/** Every release of `repo` on GitHub. Built from the name this file holds,
 *  never from an address in an answer. */
export const releasesUrl = (repo) => `https://github.com/${repo}/releases`;
/** One release of `repo`, by a tag that passed PLAIN_TAG. */
export const releaseUrl = (repo, tag) => `${releasesUrl(repo)}/tag/${encodeURIComponent(tag)}`;

/** True only for a release with everything its notes are read from: a plain
 *  tag, yes-or-no answers for draft and prerelease, a whole ISO time when it
 *  is published, and notes, or null for none. */
const wholeNoteRelease = (r) =>
  Boolean(r) &&
  typeof r === "object" &&
  typeof r.tag_name === "string" &&
  PLAIN_TAG.test(r.tag_name) &&
  typeof r.draft === "boolean" &&
  typeof r.prerelease === "boolean" &&
  (r.draft || isTime(r.published_at)) &&
  (typeof r.body === "string" || r.body === null);

const latestOf = (repo, r, label) => ({ tag: r.tag_name, label, date: day(r.published_at), url: releaseUrl(repo, r.tag_name), prerelease: r.prerelease });

/** Changes from [release, its items] pairs, newest release first: each item
 *  that reads as plain text, each text once, at most MAX_CHANGES. */
function changesOf(repo, pairs, options) {
  const changes = [];
  const seen = new Set();
  for (const [r, items] of pairs) {
    for (const item of items) {
      const text = plainItem(item, options);
      if (!text || seen.has(text)) continue;
      seen.add(text);
      changes.push({ text, date: day(r.published_at), tag: r.tag_name, url: releaseUrl(repo, r.tag_name) });
      if (changes.length === MAX_CHANGES) return changes;
    }
  }
  return changes;
}

/** Eternal Monitor's latest stable release and its changes, from the answer
 *  monitorStats has already checked is in its list. */
export function monitorNotes(latest) {
  if (!wholeNoteRelease(latest) || latest.draft || latest.prerelease) {
    throw new SnapshotError("Eternal Monitor release notes: incomplete answer");
  }
  return { latest: latestOf(MONITOR_REPO, latest, latest.tag_name), changes: changesOf(MONITOR_REPO, [[latest, monitorItems(latest.body)]]) };
}

/** Clawtrate's newest release and the changes in its newest releases, from
 *  every page of its releases. Refused unless every release is whole and
 *  listed once, by its tag and by its id, and one is published. An id, where
 *  the answer gives one, must be a whole number. Ordered by the time
 *  each was published, not by the list's own order, which is not that. Its
 *  label is the tag without a leading "v". */
export function clawtrateNotes(releases) {
  if (!Array.isArray(releases) || !releases.every((r) => wholeNoteRelease(r) && (r.id === undefined || Number.isInteger(r.id)))) {
    throw new SnapshotError("Clawtrate releases: incomplete answer");
  }
  // Pages that shift while they are read can repeat a release, under its own
  // tag or, renamed in between, under another.
  const ids = releases.filter((r) => r.id !== undefined).map((r) => r.id);
  if (new Set(releases.map((r) => r.tag_name)).size !== releases.length || new Set(ids).size !== ids.length) {
    throw new SnapshotError("Clawtrate releases: the same release listed twice");
  }
  const published = releases.filter((r) => !r.draft).sort((a, b) => Date.parse(b.published_at) - Date.parse(a.published_at));
  if (published.length === 0) throw new SnapshotError("Clawtrate releases: no published release");
  return {
    latest: latestOf(CLAWTRATE_REPO, published[0], published[0].tag_name.replace(/^v/, "")),
    changes: changesOf(CLAWTRATE_REPO, published.map((r) => [r, clawtrateItems(r.body)]), { pullRef: true }),
  };
}

/** The latest release and changes a saved snapshot holds for `repo`, to
 *  write again when new ones cannot be had, or undefined when its latest
 *  release is not in the snapshot's form. Each change is judged on its own:
 *  one in that form is kept, one that is not (by today's rules) is left out,
 *  as is a text met before, and the rest stay, up to MAX_CHANGES. They are
 *  checked for that form only and kept as they were saved, never cleaned
 *  again; only their own fields are kept. A date must be a real day written
 *  YYYY-MM-DD, as the page reads it. */
export function keptNotes(previous, repo) {
  const saved = Array.isArray(previous?.products) ? previous.products.find((p) => typeof p?.repo === "string" && p.repo.toLowerCase() === repo.toLowerCase()) : null;
  const l = saved?.latest;
  const c = saved?.changes;
  const tagged = (x, tag) => typeof tag === "string" && PLAIN_TAG.test(tag) && x.url === releaseUrl(repo, tag);
  const whole = l && typeof l === "object" && tagged(l, l.tag) && typeof l.label === "string" && isDay(l.date) && typeof l.prerelease === "boolean";
  if (!whole) return undefined;
  const texts = new Set();
  const kept = (Array.isArray(c) ? c : []).filter(
    (x) => x && typeof x === "object" && savedText(x.text) && isDay(x.date) && tagged(x, x.tag) && !texts.has(x.text) && texts.add(x.text),
  );
  return {
    latest: { tag: l.tag, label: l.label, date: l.date, url: l.url, prerelease: l.prerelease },
    changes: kept.slice(0, MAX_CHANGES).map(({ text, date, tag, url }) => ({ text, date, tag, url })),
  };
}

/** Writes the file whole or not at all: to a neighbour first, then renamed
 *  over the old one, so a write that fails partway leaves the old file. */
export function writeSnapshot(file, snapshot) {
  const tmp = `${file}.tmp`;
  try {
    writeFileSync(tmp, `${JSON.stringify(snapshot, null, 2)}\n`);
    renameSync(tmp, file);
  } catch {
    try {
      rmSync(tmp, { force: true });
    } catch {
      // Nothing of ours to clear away.
    }
    throw new SnapshotError("could not write the snapshot");
  }
}

/** "png" or "jpg" from a file's first bytes, or null for anything else. */
export function imageType(bytes) {
  if (bytes?.length > 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) return "png";
  if (bytes?.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "jpg";
  return null;
}

/** Each contributed repository's owner, with the avatar address the API gave
 *  for it. Only owners of repositories that passed the public check, since
 *  those are the only ones `contributions` names. */
export function avatarOwners(contributions, repos) {
  const owners = new Map();
  // `contributions` names each repository as its lookup did, which is not
  // always the name the search gave it.
  const byName = new Map(Object.values(repos).filter((r) => typeof r?.full_name === "string").map((r) => [r.full_name.toLowerCase(), r]));
  for (const g of contributions) {
    const login = g.repo.split("/")[0];
    const url = (repos[g.repo] ?? byName.get(g.repo.toLowerCase()))?.owner?.avatar_url;
    if (!owners.has(login.toLowerCase())) owners.set(login.toLowerCase(), { login: login.toLowerCase(), url });
  }
  return [...owners.values()];
}

const AVATAR_HOST = /^https:\/\/avatars\.githubusercontent\.com\//;
const LOGIN = /^[a-z0-9-]+$/;

// How each kind of file ends: PNG's IEND chunk, JPEG's end-of-image marker.
const ENDS = {
  png: [0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82],
  jpg: [0xff, 0xd9],
};

/**
 * True only for a whole PNG or JPEG of `type` that decodes to the last
 * pixel. The first bytes alone say what a file claims to be: an answer cut
 * off after them, or a stub, starts the same way. It must end the way its
 * kind ends, and sharp, which the image pipeline already uses, must decode
 * every pixel without a warning, which is how libvips reports a file that
 * ends early.
 */
export async function isWholeImage(bytes, type) {
  const end = ENDS[type];
  if (!end || !bytes || bytes.length < end.length || imageType(bytes) !== type) return false;
  if (!end.every((b, i) => bytes[bytes.length - end.length + i] === b)) return false;
  let sharp;
  try {
    ({ default: sharp } = await import("sharp"));
  } catch {
    // Without a decoder nothing can be checked, so nothing is saved.
    return false;
  }
  try {
    const { info } = await sharp(bytes, { failOn: "warning", limitInputPixels: 4096 * 4096 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const meta = await sharp(bytes).metadata();
    const format = meta.format === "jpeg" ? "jpg" : meta.format;
    return format === type && info.width > 0 && info.height > 0;
  } catch {
    return false;
  }
}

/**
 * Saves each owner's avatar as <login>.png or <login>.jpg in `dir`, and
 * removes the avatars of owners no longer listed. `download(url)` answers the
 * file's bytes or throws. Never throws itself: an avatar that cannot be
 * fetched, is not a whole PNG or JPEG, or cannot be written keeps whatever
 * copy is already there. Answers how many it saved.
 */
export async function saveAvatars(dir, owners, download) {
  let saved = 0;
  const wanted = new Set();
  for (const { login, url } of owners) {
    if (!LOGIN.test(login)) continue;
    wanted.add(login);
    if (typeof url !== "string" || !AVATAR_HOST.test(url)) continue;
    let bytes;
    try {
      bytes = await download(`${url}${url.includes("?") ? "&" : "?"}s=96`);
    } catch {
      continue;
    }
    const type = imageType(bytes);
    if (!type || bytes.length > 200_000) continue;
    if (!(await isWholeImage(bytes, type))) continue;
    const file = join(dir, `${login}.${type}`);
    try {
      mkdirSync(dir, { recursive: true });
      writeFileSync(`${file}.tmp`, bytes);
      renameSync(`${file}.tmp`, file);
      rmSync(join(dir, `${login}.${type === "png" ? "jpg" : "png"}`), { force: true });
      saved++;
    } catch {
      try {
        rmSync(`${file}.tmp`, { force: true });
      } catch {
        // Nothing of ours to clear away.
      }
    }
  }
  try {
    for (const name of readdirSync(dir)) {
      const m = name.match(/^([a-z0-9-]+)\.(png|jpg)$/);
      if (m && !wanted.has(m[1])) rmSync(join(dir, name), { force: true });
    }
  } catch {
    // No folder yet, or one that cannot be read: nothing to tidy.
  }
  return saved;
}

export async function downloadAvatar(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(20000) });
  if (!res.ok) throw new SnapshotError("avatar: HTTP error");
  return new Uint8Array(await res.arrayBuffer());
}

function readPrevious(file) {
  try {
    return JSON.parse(readFileSync(file, "utf8"));
  } catch {
    return null;
  }
}

// `label` never carries a contributed repository's name, and neither a
// network error's text nor a parser's is passed on; see the top. With
// `body`, a POST of it as JSON, which is how GraphQL is asked. `path` is a
// path on the API, or a whole address on it (a Link header's next page).
async function request(path, token, label, body) {
  let res;
  try {
    res = await fetch(path.startsWith(`${API}/`) ? path : `${API}${path}`, {
      ...(body ? { method: "POST", body: JSON.stringify(body) } : {}),
      headers: {
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
        "User-Agent": "portfolio-github-snapshot",
        ...(body ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      signal: AbortSignal.timeout(20000),
    });
  } catch {
    throw new SnapshotError(`${label}: no answer`);
  }
  if (!res.ok) throw Object.assign(new SnapshotError(`${label}: HTTP ${res.status}`), { status: res.status });
  let json;
  try {
    json = await res.json();
  } catch {
    throw new SnapshotError(`${label}: unreadable answer`);
  }
  return { json, link: res.headers?.get?.("link") ?? null };
}

async function get(path, token, label, body) {
  return (await request(path, token, label, body)).json;
}

/** One page of a list, and the address of the next from its Link header. */
async function getPage(url, token, label) {
  const { json, link } = await request(url, token, label);
  try {
    return { body: json, next: nextLink(link) };
  } catch (err) {
    throw new SnapshotError(`${label}: ${err.message}`);
  }
}

async function fetchSnapshot(token, previous, now, env) {
  const q = encodeURIComponent(`author:${AUTHOR} type:pr is:merged is:public -user:${OWN_USER} -org:${OWN_ORG}`);
  const items = await searchAll((page) => get(`/search/issues?q=${q}&per_page=100&page=${page}`, token, "pull request search"));

  const repos = {};
  for (const name of new Set(items.map((i) => repoFromUrl(i.repository_url)))) {
    if (OWN_OWNERS.includes(ownerOf(name))) continue;
    try {
      repos[name] = await get(`/repos/${name}`, token, "repository lookup");
    } catch (err) {
      // Not found means not visible to this token, so not public to anyone
      // either: leave it out. Anything else is a real failure.
      if (err.status === 404) repos[name] = null;
      else throw err;
    }
  }

  // Its visibility first: nothing is asked about a repository that is not
  // public, and nothing from it is kept.
  const monitor = await get(`/repos/${MONITOR_REPO}`, token, "Eternal Monitor repository");
  if (!isPublic(monitor)) throw new SnapshotError("Eternal Monitor repository: not a public answer");
  const releases = await releasesAll((page) =>
    get(`/repos/${MONITOR_REPO}/releases?per_page=100&page=${page}`, token, "Eternal Monitor releases"),
  );
  const latest = await get(`/repos/${MONITOR_REPO}/releases/latest`, token, "Eternal Monitor latest release");
  const eternalMonitor = monitorStats(monitor, releases, latest);

  const answers = [];
  for (const name of PRODUCT_REPOS) {
    answers.push(name === MONITOR_REPO ? monitor : await get(`/repos/${name}`, token, "product repository"));
  }
  // Each product's release notes, each on its own: see the top.
  const notes = {};
  const notesWarnings = [];
  for (const [name, read] of [
    [
      CLAWTRATE_REPO,
      async () =>
        clawtrateNotes(await listAll(`${API}/repos/${CLAWTRATE_REPO}/releases?per_page=100`, (url) => getPage(url, token, "Clawtrate releases"), "Clawtrate releases")),
    ],
    [MONITOR_REPO, async () => monitorNotes(latest)],
  ]) {
    try {
      notes[name] = await read();
    } catch (err) {
      notesWarnings.push({ name, why: err instanceof SnapshotError ? err.message : "release notes: unexpected error" });
      notes[name] = keptNotes(previous, name);
    }
  }
  // allProducts answers in PRODUCT_REPOS's order.
  const products = allProducts(answers).map((p, i) => ({ ...p, ...notes[PRODUCT_REPOS[i]] }));

  // Last, and on its own: see the top.
  let calendar;
  let calendarWarning = null;
  try {
    const range = calendarRange(now);
    const variables = { login: AUTHOR, from: range.from, to: range.to };
    calendar = calendarFrom(await get("/graphql", token, "contribution calendar", { query: CALENDAR_QUERY, variables }), range, env);
  } catch (err) {
    calendarWarning = err instanceof SnapshotError ? err.message : "contribution calendar: unexpected error";
    calendar = keptCalendar(previous);
  }

  // On its own too, for the same reason.
  let starTotal;
  let starWarning = null;
  try {
    const lists = {};
    for (const [owner, path] of [
      [OWN_USER, `/users/${OWN_USER}/repos?type=owner`],
      [OWN_ORG, `/orgs/${OWN_ORG}/repos?type=public`],
    ]) {
      lists[owner] = await reposAll(`${API}${path}&per_page=100`, (url) => getPage(url, token, "star total"));
    }
    starTotal = starTotalFrom(lists);
  } catch (err) {
    starWarning = err instanceof SnapshotError ? err.message : "star total: unexpected error";
    starTotal = keptStarTotal(previous);
  }

  // The studio's list again, by itself, so his own account's list failing
  // does not hold these back.
  let studioStars;
  let studioWarning = null;
  try {
    studioStars = studioStarsFrom(
      await listAll(`${API}/orgs/${OWN_ORG}/repos?type=public&per_page=100`, (url) => getPage(url, token, "studio stars"), "studio stars"),
    );
  } catch (err) {
    studioWarning = err instanceof SnapshotError ? err.message : "studio stars: unexpected error";
    studioStars = keptStudioStars(previous);
  }

  const contributions = summarize(items, repos);
  const snapshot = validate({
    updated: now.toISOString().slice(0, 10),
    author: AUTHOR,
    contributions,
    eternalMonitor,
    products,
    ...(calendar ? { calendar } : {}),
    ...(starTotal ? { starTotal } : {}),
    ...(studioStars ? { studioStars } : {}),
  });
  return { snapshot, owners: avatarOwners(contributions, repos), calendarWarning, starWarning, studioWarning, notesWarnings };
}

export async function main(file = OUT, avatars = AVATARS, now = new Date(), env = process.env) {
  const token = env.GH_TOKEN || env.GITHUB_TOKEN || "";
  try {
    const previous = readPrevious(file);
    const { snapshot, owners, calendarWarning, starWarning, studioWarning, notesWarnings } = await fetchSnapshot(token, previous, now, env);
    refuseEmptied(snapshot, previous);
    writeSnapshot(file, snapshot);
    const pictures = await saveAvatars(avatars, owners, downloadAvatar);
    const prs = snapshot.contributions.reduce((s, g) => s + g.merged, 0);
    const m = snapshot.eternalMonitor;
    console.log(
      `github-snapshot: ${prs} merged pull requests in ${snapshot.contributions.length} repositories; ` +
        `Eternal Monitor ${m.stars} stars, ${m.releases} releases, ${m.downloads} downloads; ` +
        `${snapshot.products.length} products; ` +
        `${snapshot.calendar ? `${snapshot.calendar.total} contributions in the last year` : "no calendar"}; ` +
        `${snapshot.starTotal ? `${snapshot.starTotal.total} stars on ${snapshot.starTotal.repositories} repositories` : "no star total"}; ` +
        `${snapshot.studioStars ? `${snapshot.studioStars.total} of them on the studio's ${snapshot.studioStars.repositories}` : "no studio stars"}; ` +
        `${snapshot.products.reduce((s, p) => s + (p.changes?.length ?? 0), 0)} changes from release notes; ` +
        `${pictures} of ${owners.length} avatars saved`,
    );
    for (const { name, why } of notesWarnings) {
      const kept = snapshot.products.find((p) => p.repo.toLowerCase() === name.toLowerCase())?.latest
        ? "kept the last release notes in src/data/github.json"
        : "wrote no release notes, since the last snapshot had none";
      console.warn(`github-snapshot: warning: ${why}; ${kept}`);
    }
    if (calendarWarning) {
      const kept = snapshot.calendar ? "kept the last calendar in src/data/github.json" : "wrote no calendar, since the last snapshot had none";
      console.warn(`github-snapshot: warning: ${calendarWarning}; ${kept}`);
    }
    if (starWarning) {
      const kept = snapshot.starTotal ? "kept the last star total in src/data/github.json" : "wrote no star total, since the last snapshot had none";
      console.warn(`github-snapshot: warning: ${starWarning}; ${kept}`);
    }
    if (studioWarning) {
      const kept = snapshot.studioStars ? "kept the last studio stars in src/data/github.json" : "wrote no studio stars, since the last snapshot had none";
      console.warn(`github-snapshot: warning: ${studioWarning}; ${kept}`);
    }
  } catch (err) {
    const why = err instanceof SnapshotError ? err.message : "unexpected error";
    console.warn(`github-snapshot: warning: ${why}; kept the last snapshot in src/data/github.json`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await main();
