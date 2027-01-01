import type { RawContributions, RawPullRequest, RawReview } from "./types";

function hash(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

function rng(seed: number) {
  let a = seed || 1;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const REPO_NAMES = ["web-app", "api-gateway", "design-system", "infra", "docs", "mobile", "data-pipeline", "cli-tools"];
const PR_TITLES = ["Add retry logic to uploader", "Refactor auth middleware", "Introduce dark mode tokens", "Fix flaky checkout test", "Migrate to new build pipeline", "Speed up dashboard queries", "Add onboarding checklist", "Upgrade dependencies"];
const FRIENDS = ["maya-codes", "devon", "priya-r", "sam-w", "lee-dev"];

export function mockContributions(login: string, year: number): RawContributions {
  const r = rng(hash(`${login.toLowerCase()}:${year}`));
  const pick = <T,>(arr: T[]) => arr[Math.floor(r() * arr.length)];
  const repos = REPO_NAMES.map((n) => `${login}/${n}`).concat(["acme/platform", "acme/frontend"]);

  const calendar: { date: string; count: number }[] = [];
  const now = new Date();
  const end = year === now.getUTCFullYear() ? now : new Date(Date.UTC(year, 11, 31));
  const intensity = 0.4 + r() * 0.5;
  const sprintMonths = [Math.floor(r() * 12), Math.floor(r() * 12)];
  for (let d = new Date(Date.UTC(year, 0, 1)); d <= end; d = new Date(d.getTime() + 86_400_000)) {
    const dow = d.getUTCDay();
    const weekend = dow === 0 || dow === 6;
    const sprint = sprintMonths.includes(d.getUTCMonth()) ? 1.8 : 1;
    const active = r() < (weekend ? intensity * 0.35 : intensity) * (sprint > 1 ? 1.15 : 1);
    calendar.push({ date: d.toISOString().slice(0, 10), count: active ? Math.max(1, Math.round(r() * 9 * sprint)) : 0 });
  }
  const activity = calendar.reduce((a, c) => a + c.count, 0);

  const commits = Math.round(activity * 0.72);
  const prTotal = Math.round(activity * 0.09);
  const reviewTotal = Math.round(activity * (0.05 + r() * 0.12));

  const stack = [
    { name: "TypeScript", color: "#3178c6" },
    { name: "JavaScript", color: "#f1e05a" },
    { name: "Python", color: "#3572A5" },
    { name: "Go", color: "#00ADD8" },
  ];
  const commitsByRepo = repos
    .map((repo) => ({ repo, count: Math.round(r() * r() * commits * 0.6), languages: [{ ...pick(stack), size: 7 }, { ...pick(stack), size: 3 }] }))
    .filter((c) => c.count > 0);

  const pullRequests: RawPullRequest[] = Array.from({ length: Math.min(prTotal, 500) }, () => {
    const created = new Date(Date.UTC(year, 0, 1) + r() * (end.getTime() - Date.UTC(year, 0, 1)));
    const merged = r() < 0.88;
    const hours = Math.exp(r() * 5) * 0.8;
    return {
      title: pick(PR_TITLES),
      url: `https://github.com/${login}/web-app/pull/${Math.floor(r() * 900) + 1}`,
      repo: pick(repos),
      state: merged ? "MERGED" : "CLOSED",
      createdAt: created.toISOString(),
      mergedAt: merged ? new Date(created.getTime() + hours * 3_600_000).toISOString() : null,
      additions: Math.round(Math.exp(r() * 7)),
      deletions: Math.round(Math.exp(r() * 6)),
    };
  });

  const reviews: RawReview[] = Array.from({ length: Math.min(reviewTotal, 500) }, () => {
    const x = r();
    return { state: x < 0.68 ? "APPROVED" : x < 0.8 ? "CHANGES_REQUESTED" : "COMMENTED", repo: pick(repos), prAuthor: pick(FRIENDS) };
  });

  return {
    user: { login, name: null, avatarUrl: `https://github.com/${encodeURIComponent(login)}.png?size=240` },
    year,
    totals: { contributions: activity, commits, pullRequests: prTotal, reviews: reviewTotal, restricted: Math.round(r() * 300) },
    calendar,
    commitsByRepo,
    pullRequests,
    reviews,
  };
}
