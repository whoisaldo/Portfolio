// Share a small, word-based index between local previews and the static
// fallback. A whole word keeps "S4" apart from "RS4", "AI" from "paid".
const words = (text) => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];
const common = new Set(words("the of his her about me ali aldo you your what which has where when how did do tell was does for are have and who from under"));
const aliases = new Map(Object.entries({ aws: "amazon", erp: "presence", cars: "garage", car: "garage", work: "experience", projects: "built" }));

export function passages(pages, question) {
  const query = new Set(words(question).filter((w) => w.length > 1 && !common.has(w)));
  for (const word of query) if (aliases.has(word)) query.add(aliases.get(word));
  const score = (text) => {
    const tokens = new Set(words(text));
    return [...query].filter((w) => tokens.has(w)).length;
  };
  const hits = pages.map(({ title, url, summary, text }) => {
    const paragraphs = text.split(/\n{2,}/).filter(Boolean);
    const sections = paragraphs.map((p, i) => ({ i, rank: score(p) + 3 * score(p.split("\n")[0]) }));
    const best = sections.sort((a, b) => b.rank - a.rank)[0];
    const about = url === "/" ? score("bio background garage audi s4 s6 cars experience projects") : 0;
    const rank = 5 * (score(title + " " + url) + about) + 2 * score(summary ?? "") + (best?.rank ?? 0);
    // A section's neighbours often explain a term used in its heading.
    const start = best?.rank ? best.i : 0;
    const excerpt = paragraphs.slice(start, start + 3).join("\n");
    const context = [summary, excerpt.slice(0, 1650), start ? text.slice(0, 750) : ""].filter(Boolean).join("\n");
    return { title, url, rank, quote: excerpt.slice(0, 350), context };
  });
  const matches = hits.filter((h) => h.rank > 0).sort((a, b) => b.rank - a.rank);
  return matches.length ? matches.slice(0, 3) : hits.filter((h) => h.url === "/");
}
