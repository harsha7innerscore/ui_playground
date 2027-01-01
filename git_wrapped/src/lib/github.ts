import { CONFIG } from "./config";
import { monthRanges, yearRange } from "./dates";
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
query($login: String!, $from: DateTime!, $to: DateTime!) {
  user(login: $login) {
    login name avatarUrl
    contributionsCollection(from: $from, to: $to) {
      totalCommitContributions
      totalPullRequestContributions
      totalPullRequestReviewContributions
      restrictedContributionsCount
      contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } }
      commitContributionsByRepository(maxRepositories: 100) {
        repository { nameWithOwner languages(first: 10, orderBy: { field: SIZE, direction: DESC }) { edges { size node { name color } } } }
        contributions { totalCount }
      }
    }
  }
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
  nodes { pullRequestReview { state } pullRequest { url author { login } repository { nameWithOwner } } }
}`;

interface PageInfo { hasNextPage: boolean; endCursor: string | null }
interface PrNode { pullRequest: { title: string; url: string; state: RawPullRequest["state"]; createdAt: string; mergedAt: string | null; additions: number; deletions: number; repository: { nameWithOwner: string } } }
interface ReviewNode { pullRequestReview: { state: string }; pullRequest: { url: string; author: { login: string } | null; repository: { nameWithOwner: string } } }
interface Collection {
  totalCommitContributions: number;
  totalPullRequestContributions: number;
  totalPullRequestReviewContributions: number;
  restrictedContributionsCount: number;
  contributionCalendar: { totalContributions: number; weeks: { contributionDays: { date: string; contributionCount: number }[] }[] };
  commitContributionsByRepository: { repository: { nameWithOwner: string; languages: { edges: { size: number; node: { name: string; color: string | null } }[] } }; contributions: { totalCount: number } }[];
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

type Range = { from: string; to: string };
type Connection<N> = { pageInfo: PageInfo; nodes: N[] };

async function fetchNodes<N>(
  token: string,
  query: string,
  field: "pullRequestContributions" | "pullRequestReviewContributions",
  login: string,
  range: Range,
): Promise<N[]> {
  const nodes: N[] = [];
  let after: string | null = null;
  do {
    const r: { user: { contributionsCollection: Record<string, Connection<N>> } } = await gql(token, query, { login, ...range, size: CONFIG.pageSize, after });
    const page: Connection<N> = r.user.contributionsCollection[field];
    nodes.push(...page.nodes);
    after = page.pageInfo.hasNextPage ? page.pageInfo.endCursor : null;
  } while (after && nodes.length < CONFIG.maxDetailNodes);
  return nodes;
}

export async function fetchContributions(login: string, year: number, token: string): Promise<RawContributions> {
  const first = await gql<{ user: null | ({ login: string; name: string | null; avatarUrl: string; contributionsCollection: Collection }) }>(
    token,
    SUMMARY_QUERY,
    { login, ...yearRange(year) },
  );
  if (!first.user) throw new GitHubError("not_found", "User not found.");
  const col = first.user.contributionsCollection;

  const months = monthRanges(year);
  const [prNodes, reviewNodes] = await Promise.all([
    Promise.all(months.map((r) => fetchNodes<PrNode>(token, PR_PAGE_QUERY, "pullRequestContributions", login, r))),
    Promise.all(months.map((r) => fetchNodes<ReviewNode>(token, REVIEW_PAGE_QUERY, "pullRequestReviewContributions", login, r))),
  ]);
  const pullRequests = prNodes.flat().map(mapPr);
  // GitHub counts a reviewed PR once per queried window, so a PR reviewed in two months shows up twice.
  // Walking months newest first keeps the latest review, as a whole-year query does.
  const seen = new Set<string>();
  const reviews = [...reviewNodes]
    .reverse()
    .flat()
    .filter((n) => !seen.has(n.pullRequest.url) && seen.add(n.pullRequest.url))
    .map(mapReview);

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
    commitsByRepo: col.commitContributionsByRepository.map((r) => ({
      repo: r.repository.nameWithOwner,
      count: r.contributions.totalCount,
      languages: r.repository.languages.edges.map((e) => ({ name: e.node.name, color: e.node.color, size: e.size })),
    })),
    pullRequests,
    reviews,
  };
}
