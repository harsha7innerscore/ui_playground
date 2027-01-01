import type { Language, RawRepoCommits } from "./types";

/** Markup, styling and build files are not what people mean by "the languages I code in". */
const NOT_CODE = new Set(["HTML", "CSS", "SCSS", "Less", "Dockerfile", "Makefile", "Procfile", "Batchfile"]);

const OTHER_COLOR = "#a1a1aa";

/**
 * Each repository's commits are split across its languages by code size, then added up,
 * so a large repository you barely touched does not dominate.
 */
export function topLanguages(repos: RawRepoCommits[], limit = 5): Language[] {
  const totals = new Map<string, { weight: number; color: string }>();
  for (const repo of repos) {
    const code = (repo.languages ?? []).filter((l) => !NOT_CODE.has(l.name));
    const size = code.reduce((a, l) => a + l.size, 0);
    if (!size) continue;
    for (const l of code) {
      const entry = totals.get(l.name) ?? { weight: 0, color: l.color ?? OTHER_COLOR };
      entry.weight += repo.count * (l.size / size);
      totals.set(l.name, entry);
    }
  }
  const all = [...totals.values()].reduce((a, t) => a + t.weight, 0);
  if (!all) return [];
  return [...totals.entries()]
    .map(([name, t]) => ({ name, color: t.color, share: t.weight / all }))
    .filter((l) => l.share >= 0.005)
    .sort((a, b) => b.share - a.share || a.name.localeCompare(b.name))
    .slice(0, limit);
}
