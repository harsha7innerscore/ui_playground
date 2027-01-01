import { CONFIG } from "./config";
import { yearRange } from "./dates";
import type { RawContributions, RawPullRequest, RawReview, ReviewState } from "./types";

const ENDPOINT = "https://api.github.com/graphql";

export class GitHubError extends Error {
  constructor(public kind: "not_found" | "unsupported" | "rate_limited" | "upstream", message: string) {
    super(message);
  }
}

async function gql<T>(token: string, query: string, variables: Record<string, unknown>): Promise<T> {
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", "User-Agent": "git-wrapped" },
    body: JSON.stringify({ query, variables }),
    cache: "no-store",
  });
  if (res.status === 403 || res.status === 429) throw new GitHubError("rate_limited", "GitHub rate limit reached.");
  if (!res.ok) throw new GitHubError("upstream", `GitHub responded with ${res.status}.`);
  const json = (await res.json()) as { data?: T; errors?: { type?: string; message: string }[] };
  if (json.errors?.length) {
    const first = json.errors[0];
    if (first.type === "NOT_FOUND") throw new GitHubError("not_found", "User not found.");
    if (first.type === "RATE_LIMITED") throw new GitHubError("rate_limited", "GitHub rate limit reached.");
    if (!json.data) throw new GitHubError("upstream", first.message);
  }
  return json.data as T;
}

const SUMMARY_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!, $size: Int!) {
  user(login: $login) {
    login name avatarUrl
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner }
        contributions { totalCount }
      }
      pullRequestContributions(first: $size) { ...PrPage }
      pullRequestReviewContributions(first: $size) { ...ReviewPage }
    }
  }
}
fragment PrPage on CreatedPullRequestContributionConnection {
  pageInfo { hasNextPage endCursor }
  nodes { pullRequest { title url state createdAt mergedAt additions deletions repository { nameWithOwner } } }
}
fragment ReviewPage on CreatedPullRequestReviewContributionConnection {
  pageInfo { hasNextPage endCursor }
  nodes { pullRequestReview { state } pullRequest { author { login } repository { nameWithOwner } } }
}`;

const PR_PAGE_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!, $size: Int!, $after: String) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) {
    pullRequestContributions(first: $size, after: $after) { ...PrPage }
  } }
}
fragment PrPage on CreatedPullRequestContributionConnection {
  pageInfo { hasNextPage endCursor }
  nodes { pullRequest { title url state createdAt mergedAt additions deletions repository { nameWithOwner } } }
}`;

const REVIEW_PAGE_QUERY = `
query($login: String!, $from: DateTime!, $to: DateTime!, $size: Int!, $after: String) {
  user(login: $login) { contributionsCollection(from: $from, to: $to) {
    pullRequestReviewContributions(first: $size, after: $after) { ...ReviewPage }
  } }
}
fragment ReviewPage on CreatedPullRequestReviewContributionConnection {
  pageInfo { hasNextPage endCursor }
  nodes { pullRequestReview { state } pullRequest { author { login } repository { nameWithOwner } } }
}`;

interface PageInfo { hasNextPage: boolean; endCursor: string | null }
interface PrNode { pullRequest: { title: string; url: string; state: RawPullRequest["state"]; createdAt: string; mergedAt: string | null; additions: number; deletions: number; repository: { nameWithOwner: string } } }
interface ReviewNode { pullRequestReview: { state: string }; pullRequest: { author: { login: string } | null; repository: { nameWithOwner: string } } }
interface Collection {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  restrictedContributionsCount: number;
  contributionCalendar: { totalContributions: number; weeks: { contributionDays: { date: string; contributionCount: number }[] }[] };
  commitContributionsByRepository: { repository: { nameWithOwner: string }; contributions: { totalCount: number } }[];
  pullRequestContributions: { pageInfo: PageInfo; nodes: PrNode[] };
  pullRequestReviewContributions: { pageInfo: PageInfo; nodes: ReviewNode[] };
}

const mapPr = (n: PrNode): RawPullRequest => ({
  title: n.pullRequest.title,
  url: n.pullRequest.url,
  repo: n.pullRequest.repository.nameWithOwner,
  state: n.pullRequest.state,
  createdAt: n.pullRequest.createdAt,
  mergedAt: n.pullRequest.mergedAt,
  additions: n.pullRequest.additions,
  deletions: n.pullRequest.deletions,
});

const mapReview = (n: ReviewNode): RawReview => {
  const s = n.pullRequestReview.state;
  const state: ReviewState = s === "APPROVED" || s === "CHANGES_REQUESTED" || s === "COMMENTED" ? s : "OTHER";
  return { state, repo: n.pullRequest.repository.nameWithOwner, prAuthor: n.pullRequest.author?.login ?? null };
};

export async function fetchContributions(login: string, year: number, token: string): Promise<RawContributions> {
  const { from, to } = yearRange(year);
  const base = { login, from, to, size: CONFIG.pageSize };

  const first = await gql<{ user: null | ({ login: string; name: string | null; avatarUrl: string; __typename?: string; contributionsCollection: Collection }) }>(
    token,
    SUMMARY_QUERY,
    base,
  );
  if (!first.user) throw new GitHubError("not_found", "User not found.");
  const col = first.user.contributionsCollection;

  const pullRequests = col.pullRequestContributions.nodes.map(mapPr);
  const reviews = col.pullRequestReviewContributions.nodes.map(mapReview);

  let prPage = col.pullRequestContributions.pageInfo;
  while (prPage.hasNextPage && pullRequests.length < CONFIG.maxDetailNodes) {
    const r = await gql<{ user: { contributionsCollection: { pullRequestContributions: { pageInfo: PageInfo; nodes: PrNode[] } } } }>(token, PR_PAGE_QUERY, { ...base, after: prPage.endCursor });
    const page = r.user.contributionsCollection.pullRequestContributions;
    pullRequests.push(...page.nodes.map(mapPr));
    prPage = page.pageInfo;
  }

  let rvPage = col.pullRequestReviewContributions.pageInfo;
  while (rvPage.hasNextPage && reviews.length < CONFIG.maxDetailNodes) {
    const r = await gql<{ user: { contributionsCollection: { pullRequestReviewContributions: { pageInfo: PageInfo; nodes: ReviewNode[] } } } }>(token, REVIEW_PAGE_QUERY, { ...base, after: rvPage.endCursor });
    const page = r.user.contributionsCollection.pullRequestReviewContributions;
    reviews.push(...page.nodes.map(mapReview));
    rvPage = page.pageInfo;
  }

  return {
    user: { login: first.user.login, name: first.user.name, avatarUrl: first.user.avatarUrl },
    year,
    totals: {
      contributions: col.contributionCalendar.totalContributions,
      commits: col.totalCommitContributions,
      pullRequests: col.totalPullRequestContributions,
      reviews: col.totalPullRequestReviewContributions,
      restricted: col.restrictedContributionsCount,
    },
    calendar: col.contributionCalendar.weeks.flatMap((w) => w.contributionDays.map((d) => ({ date: d.date, count: d.contributionCount }))),
    commitsByRepo: col.commitContributionsByRepository.map((r) => ({ repo: r.repository.nameWithOwner, count: r.contributions.totalCount })),
    pullRequests,
    reviews,
  };
}
