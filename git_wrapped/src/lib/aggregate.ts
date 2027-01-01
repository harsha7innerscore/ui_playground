import { topLanguages } from "./languages";
import { commitVibe, pickPersona, prVibe, reviewVibe } from "./personas";
import type { RawContributions, TopRepo, WrappedData } from "./types";

function median(values: number[]): number | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function countBy<T>(items: T[], key: (i: T) => string | null): [string, number][] {
  const m = new Map<string, number>();
  for (const i of items) {
    const k = key(i);
    if (k) m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}

export function longestStreak(calendar: { date: string; count: number }[]): number {
  const days = [...calendar].sort((a, b) => a.date.localeCompare(b.date));
  let best = 0;
  let run = 0;
  let prev: number | null = null;
  for (const d of days) {
    const t = Date.parse(`${d.date}T00:00:00Z`);
    if (d.count > 0) {
      run = prev !== null && t - prev === 86_400_000 && run > 0 ? run + 1 : 1;
      best = Math.max(best, run);
    } else run = 0;
    prev = t;
  }
  return best;
}

export function aggregate(raw: RawContributions, opts: { demo?: boolean } = {}): WrappedData {
  const { totals } = raw;

  const byWeekday = Array<number>(7).fill(0);
  const byMonth = Array<number>(12).fill(0);
  let busiestDay: { date: string; count: number } | null = null;
  for (const d of raw.calendar) {
    if (d.count <= 0) continue;
    const dt = new Date(`${d.date}T00:00:00Z`);
    byWeekday[dt.getUTCDay()] += d.count;
    byMonth[dt.getUTCMonth()] += d.count;
    if (!busiestDay || d.count > busiestDay.count) busiestDay = { date: d.date, count: d.count };
  }
  const activity = byWeekday.reduce((a, b) => a + b, 0);
  const weekendShare = activity ? (byWeekday[0] + byWeekday[6]) / activity : 0;
  const maxMonth = Math.max(...byMonth);
  const busiestMonth = maxMonth > 0 ? { month: byMonth.indexOf(maxMonth), count: maxMonth } : null;
  const streak = longestStreak(raw.calendar);

  const topCommitRepos = [...raw.commitsByRepo].sort((a, b) => b.count - a.count).slice(0, 3);

  const prs = raw.pullRequests;
  const mergedPrs = prs.filter((p) => p.mergedAt);
  const mergeRate = prs.length ? mergedPrs.length / prs.length : 0;
  const hoursToMerge = mergedPrs.map((p) => (Date.parse(p.mergedAt as string) - Date.parse(p.createdAt)) / 3_600_000).filter((h) => h >= 0);
  const medianHoursToMerge = median(hoursToMerge);
  const sizes = prs.map((p) => p.additions + p.deletions);
  const largestPr = prs.reduce<(typeof prs)[number] | null>((best, p) => (!best || p.additions + p.deletions > best.additions + best.deletions ? p : best), null);
  const topPrRepo = countBy(prs, (p) => p.repo)[0];

  const rv = raw.reviews;
  const approved = rv.filter((r) => r.state === "APPROVED").length;
  const changesRequested = rv.filter((r) => r.state === "CHANGES_REQUESTED").length;
  const commented = rv.length - approved - changesRequested;
  const topReviewee = countBy(rv, (r) => (r.prAuthor && r.prAuthor.toLowerCase() !== raw.user.login.toLowerCase() ? r.prAuthor : null))[0];

  const reviewTotal = Math.max(totals.reviews, rv.length);
  const scale = rv.length && reviewTotal > rv.length ? reviewTotal / rv.length : 1;
  const split = {
    approved: Math.round(approved * scale),
    changesRequested: Math.round(changesRequested * scale),
  };
  const commentedScaled = Math.max(0, reviewTotal - split.approved - split.changesRequested);

  const repoMap = new Map<string, TopRepo>();
  const bump = (repo: string, k: "commits" | "pullRequests" | "reviews", n: number) => {
    const r = repoMap.get(repo) ?? { repo, commits: 0, pullRequests: 0, reviews: 0 };
    r[k] += n;
    repoMap.set(repo, r);
  };
  raw.commitsByRepo.forEach((r) => bump(r.repo, "commits", r.count));
  prs.forEach((p) => bump(p.repo, "pullRequests", 1));
  rv.forEach((r) => bump(r.repo, "reviews", 1));
  const topRepos = [...repoMap.values()]
    .sort((a, b) => b.commits + b.pullRequests * 3 + b.reviews * 2 - (a.commits + a.pullRequests * 3 + a.reviews * 2) || a.repo.localeCompare(b.repo))
    .slice(0, 3);

  const weeks = Math.max(1, new Set(raw.calendar.map((d) => d.date.slice(0, 7))).size * 4.345);
  const data: Omit<WrappedData, "persona"> = {
    user: raw.user,
    year: raw.year,
    demo: Boolean(opts.demo),
    approximate: prs.length < totals.pullRequests || rv.length < totals.reviews,
    contributions: totals.contributions,
    activeDays: raw.calendar.filter((d) => d.count > 0 && d.date.startsWith(`${raw.year}-`)).length,
    commits: {
      total: totals.commits,
      perWeek: Math.round((totals.commits / weeks) * 10) / 10,
      busiestDay,
      busiestMonth,
      longestStreak: streak,
      byWeekday,
      byMonth,
      weekendShare,
      topRepos: topCommitRepos,
      vibe: commitVibe(streak, totals.commits),
    },
    pullRequests: {
      total: totals.pullRequests,
      merged: Math.round(mergeRate * totals.pullRequests),
      mergeRate,
      medianHoursToMerge,
      largest: largestPr
        ? { title: largestPr.title, repo: largestPr.repo, url: largestPr.url, lines: largestPr.additions + largestPr.deletions }
        : null,
      topRepo: topPrRepo ? { repo: topPrRepo[0], count: topPrRepo[1] } : null,
      vibe: prVibe(totals.pullRequests, mergeRate, median(sizes)),
    },
    reviews: {
      total: reviewTotal,
      approved: split.approved,
      changesRequested: split.changesRequested,
      commented: commentedScaled,
      topReviewee: topReviewee ? { login: topReviewee[0], count: topReviewee[1] } : null,
      perPr: Math.round((reviewTotal / Math.max(1, totals.pullRequests)) * 10) / 10,
      vibe: reviewVibe(reviewTotal, split.approved, split.changesRequested, commentedScaled),
    },
    topRepos,
    languages: topLanguages(raw.commitsByRepo),
    privateNotice: { restricted: totals.restricted },
  };
  return { ...data, persona: pickPersona(data) };
}

export function totalActivity(d: WrappedData): number {
  // Private-only users have zero visible commits but still a non-zero profile total.
  return Math.max(d.contributions, d.commits.total + d.pullRequests.total + d.reviews.total);
}
