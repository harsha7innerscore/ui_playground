import { describe, expect, it } from "vitest";
import { aggregate, longestStreak, totalActivity } from "@/lib/aggregate";
import { topLanguages } from "@/lib/languages";
import { THEMES } from "@/components/themes";
import { ENTRANCES } from "@/components/transitions";
import { pickPersona } from "@/lib/personas";
import { defaultYear, monthRanges, isValidUsername, parseYear } from "@/lib/dates";
import { mockContributions } from "@/lib/mock";
import type { RawContributions } from "@/lib/types";

const day = (date: string, count: number) => ({ date, count });

function base(over: Partial<RawContributions> = {}): RawContributions {
  return {
    user: { login: "octo", name: null, avatarUrl: "" },
    year: 2025,
    totals: { contributions: 15, commits: 10, pullRequests: 2, reviews: 3, restricted: 0 },
    calendar: [day("2025-01-01", 3), day("2025-01-02", 4), day("2025-01-04", 3)],
    commitsByRepo: [{ repo: "a/b", count: 7 }, { repo: "a/c", count: 3 }],
    pullRequests: [
      { title: "small", url: "u1", repo: "a/b", state: "MERGED", createdAt: "2025-01-01T00:00:00Z", mergedAt: "2025-01-01T04:00:00Z", additions: 10, deletions: 2 },
      { title: "big", url: "u2", repo: "a/b", state: "CLOSED", createdAt: "2025-01-02T00:00:00Z", mergedAt: null, additions: 900, deletions: 100 },
    ],
    reviews: [
      { state: "APPROVED", repo: "a/b", prAuthor: "friend" },
      { state: "APPROVED", repo: "a/b", prAuthor: "friend" },
      { state: "CHANGES_REQUESTED", repo: "a/c", prAuthor: "other" },
    ],
    ...over,
  };
}

describe("longestStreak", () => {
  it("counts consecutive active days only", () => {
    expect(longestStreak([day("2025-01-01", 1), day("2025-01-02", 1), day("2025-01-03", 0), day("2025-01-04", 1)])).toBe(2);
  });
  it("is zero for empty", () => expect(longestStreak([])).toBe(0));
});

describe("aggregate", () => {
  const d = aggregate(base());
  it("uses API totals", () => {
    expect(d.contributions).toBe(15);
    expect(d.activeDays).toBe(3);
    expect(d.commits.total).toBe(10);
    expect(d.pullRequests.total).toBe(2);
    expect(d.reviews.total).toBe(3);
  });
  it("finds busiest day, streak, weekday split", () => {
    expect(d.commits.busiestDay).toEqual({ date: "2025-01-02", count: 4 });
    expect(d.commits.longestStreak).toBe(2);
    expect(d.commits.byWeekday.reduce((a, b) => a + b, 0)).toBe(10);
  });
  it("computes PR merge stats and largest", () => {
    expect(d.pullRequests.mergeRate).toBe(0.5);
    expect(d.pullRequests.medianHoursToMerge).toBe(4);
    expect(d.pullRequests.largest?.title).toBe("big");
    expect(d.pullRequests.largest?.lines).toBe(1000);
  });
  it("splits reviews and ignores self as reviewee", () => {
    expect(d.reviews.approved).toBe(2);
    expect(d.reviews.changesRequested).toBe(1);
    expect(d.reviews.commented).toBe(0);
    expect(d.reviews.topReviewee).toEqual({ login: "friend", count: 2 });
  });
  it("ranks top repos by combined activity", () => {
    expect(d.topRepos[0].repo).toBe("a/b");
  });
  it("flags approximate when detail is truncated", () => {
    expect(aggregate(base({ totals: { contributions: 15, commits: 10, pullRequests: 900, reviews: 3, restricted: 0 } })).approximate).toBe(true);
  });
  it("handles zero activity", () => {
    const z = aggregate(base({ totals: { contributions: 0, commits: 0, pullRequests: 0, reviews: 0, restricted: 0 }, calendar: [], commitsByRepo: [], pullRequests: [], reviews: [] }));
    expect(z.commits.busiestDay).toBeNull();
    expect(z.pullRequests.largest).toBeNull();
    expect(z.persona.id).toBe("steady-builder");
  });
});

describe("totalActivity", () => {
  it("is non-zero when all activity is private", () => {
    const d = aggregate(base({ totals: { contributions: 40, commits: 0, pullRequests: 0, reviews: 0, restricted: 40 }, commitsByRepo: [], pullRequests: [], reviews: [] }));
    expect(totalActivity(d)).toBe(40);
  });
});

describe("topLanguages", () => {
  const lang = (name: string, size: number) => ({ name, size, color: null });
  it("weights by commits, not repository size, and skips markup", () => {
    const out = topLanguages([
      { repo: "a/huge", count: 1, languages: [lang("Python", 1_000_000)] },
      { repo: "a/daily", count: 9, languages: [lang("TypeScript", 10), lang("CSS", 500)] },
    ]);
    expect(out.map((l) => l.name)).toEqual(["TypeScript", "Python"]);
    expect(out[0].share).toBeCloseTo(0.9);
  });
  it("is empty without language data", () => expect(topLanguages([{ repo: "a/b", count: 3 }])).toEqual([]));
});

describe("card themes", () => {
  it("never reuses a background pattern", () => {
    const arts = Object.values(THEMES).map((t) => t.art);
    expect(new Set(arts).size).toBe(arts.length);
  });
});

describe("card transitions", () => {
  it("has a different entrance for every card", () => {
    const ids = Object.keys(THEMES);
    expect(Object.keys(ENTRANCES).sort()).toEqual([...ids].sort());
    expect(new Set(ids.map((id) => JSON.stringify(ENTRANCES[id](1)))).size).toBe(ids.length);
  });
});

describe("pickPersona", () => {
  const mk = (o: Record<string, unknown>) => {
    const d = aggregate(base());
    return pickPersona({
      commits: { ...d.commits, ...(o.commits as object) },
      pullRequests: { ...d.pullRequests, ...(o.pullRequests as object) },
      reviews: { ...d.reviews, ...(o.reviews as object) },
    });
  };
  it("reviewer when reviews dominate", () => expect(mk({ commits: { total: 100 }, reviews: { total: 80 } }).id).toBe("reviewer"));
  it("shipper on high merge rate and volume", () => expect(mk({ pullRequests: { total: 120, mergeRate: 0.95 } }).id).toBe("shipper"));
  it("marathoner on long streak", () => expect(mk({ commits: { longestStreak: 75 } }).id).toBe("marathoner"));
  it("weekend warrior", () => expect(mk({ commits: { byWeekday: [60, 5, 5, 5, 5, 5, 60], weekendShare: 0.8 } }).id).toBe("weekend-warrior"));
  it("sprinter", () => expect(mk({ commits: { total: 300, byMonth: [150, 120, 5, 5, 5, 5, 5, 5, 0, 0, 0, 0] } }).id).toBe("sprinter"));
});

describe("dates", () => {
  it("defaults to previous year in Jan/Feb", () => {
    expect(defaultYear(new Date("2026-01-15T00:00:00Z"))).toBe(2025);
    expect(defaultYear(new Date("2026-12-28T00:00:00Z"))).toBe(2026);
  });
  it("splits a year into months that stop at today", () => {
    const full = monthRanges(2025, new Date("2026-06-01T00:00:00Z"));
    expect(full).toHaveLength(12);
    expect(full[0]).toEqual({ from: "2025-01-01T00:00:00.000Z", to: "2025-01-31T23:59:59.000Z" });
    expect(full[11].to).toBe("2025-12-31T23:59:59.000Z");
    const partial = monthRanges(2026, new Date("2026-03-10T12:00:00Z"));
    expect(partial).toHaveLength(3);
    expect(partial[2].to).toBe("2026-03-10T12:00:00.000Z");
  });
  it("validates usernames", () => {
    expect(isValidUsername("octocat")).toBe(true);
    expect(isValidUsername("-bad")).toBe(false);
    expect(isValidUsername("a b")).toBe(false);
  });
  it("parses years", () => {
    expect(parseYear("1999")).toBeNull();
    expect(parseYear("abc")).toBeNull();
    expect(parseYear("2024")).toBe(2024);
  });
});

describe("mock", () => {
  it("is deterministic per user/year", () => {
    expect(mockContributions("x", 2024).totals).toEqual(mockContributions("x", 2024).totals);
    expect(mockContributions("x", 2024).totals).not.toEqual(mockContributions("y", 2024).totals);
  });
});
