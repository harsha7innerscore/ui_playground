export type ReviewState = "APPROVED" | "CHANGES_REQUESTED" | "COMMENTED" | "OTHER";

export interface RawPullRequest {
  title: string;
  url: string;
  repo: string;
  state: "OPEN" | "CLOSED" | "MERGED";
  createdAt: string;
  mergedAt: string | null;
  additions: number;
  deletions: number;
}

export interface RawReview {
  state: ReviewState;
  repo: string;
  prAuthor: string | null;
}

export interface RawRepoCommits {
  repo: string;
  count: number;
  languages?: { name: string; color: string | null; size: number }[];
}

export interface Language {
  name: string;
  color: string;
  /** Fraction of coding activity, 0 to 1. */
  share: number;
}

export interface RawContributions {
  user: { login: string; name: string | null; avatarUrl: string };
  year: number;
  totals: { contributions: number; commits: number; pullRequests: number; reviews: number; restricted: number };
  calendar: { date: string; count: number }[];
  commitsByRepo: RawRepoCommits[];
  pullRequests: RawPullRequest[];
  reviews: RawReview[];
}

export type PersonaId =
  | "reviewer"
  | "shipper"
  | "marathoner"
  | "weekend-warrior"
  | "sprinter"
  | "steady-builder";

export interface Persona {
  id: PersonaId;
  label: string;
  blurb: string;
}

export interface TopRepo {
  repo: string;
  commits: number;
  pullRequests: number;
  reviews: number;
}

export interface WrappedData {
  user: { login: string; name: string | null; avatarUrl: string };
  year: number;
  demo: boolean;
  approximate: boolean;
  /** Same total as the GitHub profile graph, including private activity the user has chosen to show. */
  contributions: number;
  /** Days in the year with at least one contribution. */
  activeDays: number;
  commits: {
    total: number;
    perWeek: number;
    busiestDay: { date: string; count: number } | null;
    busiestMonth: { month: number; count: number } | null;
    longestStreak: number;
    byWeekday: number[];
    byMonth: number[];
    weekendShare: number;
    topRepos: { repo: string; count: number }[];
    vibe: string;
  };
  pullRequests: {
    total: number;
    merged: number;
    mergeRate: number;
    medianHoursToMerge: number | null;
    largest: { title: string; repo: string; url: string; lines: number } | null;
    topRepo: { repo: string; count: number } | null;
    vibe: string;
  };
  reviews: {
    total: number;
    approved: number;
    changesRequested: number;
    commented: number;
    topReviewee: { login: string; count: number } | null;
    perPr: number;
    vibe: string;
  };
  topRepos: TopRepo[];
  languages: Language[];
  persona: Persona;
  privateNotice: { restricted: number };
}

export type ApiError = { error: "not_found" | "unsupported" | "rate_limited" | "upstream"; message: string };
