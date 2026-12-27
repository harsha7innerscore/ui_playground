# Git Wrapped — Product Spec

Spotify Wrapped, for GitHub. User enters a GitHub username, gets a swipeable, shareable story of their year in code.

Status: **v0.2: v1 implemented. See section 13 for deviations from this spec.**

---

## 1. Goals

- Turn raw GitHub activity into a fun, personal, shareable story.
- Zero friction: username in, story out. No login for public data.
- Visual polish on par with Spotify Wrapped: bold type, motion, one idea per screen.

### Non-goals (v1)
- Private repo analytics (needs OAuth, deferred).
- Team/org wrapped.
- Historical comparison across multiple years.
- Storing user data server-side beyond a short cache.

---

## 2. Core Metrics (v1 focus)

Three headline numbers. Everything else in v1 is derived from them.

### 2.1 Commits
| Item | Detail |
|---|---|
| Headline | Total commits in the selected year |
| Source | GraphQL `contributionsCollection.totalCommitContributions` |
| Derived | Busiest day, busiest month, longest streak, commits by weekday, commits by hour (if timestamps available), top 3 repos by commits |
| Persona hooks | Night owl (>40% commits 22:00-04:00), Early bird, Weekend warrior, Consistent (long streak) |

### 2.2 Pull Requests
| Item | Detail |
|---|---|
| Headline | Total PRs opened in the selected year |
| Source | GraphQL `contributionsCollection.totalPullRequestContributions` |
| Derived | Merged count + merge rate, median time-to-merge, largest PR (lines changed), top repo by PRs |
| Persona hooks | Merge machine (high merge rate), Big-bang shipper (large PRs), Small-batch pro (many small PRs) |

### 2.3 Reviews
| Item | Detail |
|---|---|
| Headline | Total PR reviews submitted in the selected year |
| Source | GraphQL `contributionsCollection.totalPullRequestReviewContributions` |
| Derived | Approvals vs changes-requested vs comments split, most-reviewed teammate, review-to-PR ratio |
| Persona hooks | Gatekeeper (many changes-requested), Rubber stamp (mostly approvals, fast), The Mentor (long comments) |

### Later (post-v1)
Issues opened, languages used, stars received, repos created, contribution calendar heatmap, collaborators.

---

## 3. User Flow

1. **Landing** — username input, year selector (default: current year; Dec shows current, Jan-Feb defaults to previous).
2. **Loading** — playful progress states while data is fetched.
3. **Story** — full-screen swipeable cards (tap/arrow/swipe to advance, progress bar on top).
4. **Summary card** — single shareable recap image.
5. **Share** — download PNG, copy link, share to X/LinkedIn.

### Story cards (order)
| # | Card | Content |
|---|---|---|
| 1 | Intro | Avatar, `@username`, "Your 2026 in code" |
| 2 | Commits | Big animated count-up number, rank-style tagline |
| 3 | Commit rhythm | Busiest day/month, weekday bar chart, streak |
| 4 | Pull requests | Count, merge rate, median time-to-merge |
| 5 | Biggest PR | Title, repo, lines changed |
| 6 | Reviews | Count, approval/changes/comment split |
| 7 | Reviewer vibe | Persona label from review behavior |
| 8 | Top repos | Top 3 by combined activity |
| 9 | Persona | Overall archetype combining all three metrics |
| 10 | Summary | Shareable recap card |

---

## 4. Personas (Overall Archetype)

Computed from the ratio of commits : PRs : reviews plus timing signals. First match wins.

| Persona | Rule (draft) |
|---|---|
| The Reviewer | reviews > commits * 0.5 |
| The Shipper | PR merge rate > 85% and PRs > 50 |
| The Marathoner | longest streak >= 60 days |
| The Night Owl | >40% commits between 22:00-04:00 |
| The Sprinter | >50% of commits in 2 months |
| The Steady Builder | fallback |

Thresholds are tunable constants in one config file.

---

## 5. Data & API

### Source
GitHub GraphQL API v4, `user(login) { contributionsCollection(from, to) { ... } }`.

### Queries needed
- Totals: `totalCommitContributions`, `totalPullRequestContributions`, `totalPullRequestReviewContributions`, `restrictedContributionsCount`.
- Calendar: `contributionCalendar { weeks { contributionDays { date contributionCount } } }` for streaks and busiest days.
- PR detail: `pullRequestContributions(first: 100)` with `state`, `mergedAt`, `createdAt`, `additions`, `deletions`, `repository`.
- Review detail: `pullRequestReviewContributions(first: 100)` with `pullRequestReview { state }`, `pullRequest { author }`.
- Commit-by-repo: `commitContributionsByRepository { repository, contributions { totalCount } }`.

### Constraints
- `contributionsCollection` max window is 1 year per call.
- Without a token only public contributions are visible. Show a notice: "Private contributions not included" using `restrictedContributionsCount` when available.
- Rate limit: 5,000 points/hour for an authenticated token. A server-side token proxies all requests; the client never sees it.
- Commit hour-of-day is not in the contribution API. v1 either skips hour-based personas or samples via REST commits endpoint (open question, see section 10).

### Caching
- Cache per `(username, year)` for 24h (edge/KV).
- Serve stale on rate-limit errors.

---

## 6. Architecture (proposed)

```
Browser (SPA/SSR)
   |  GET /api/wrapped?user=&year=
   v
Server route (thin proxy + aggregator)
   |  GraphQL (server-side token)
   v
GitHub API          Cache (24h)
```

- Aggregation (streaks, personas, splits) runs server-side; client receives one compact JSON payload.
- Share image generated server-side (OG image route) so links unfurl with the summary card.

### Response shape (draft)
```json
{
  "user": { "login": "octocat", "name": "The Octocat", "avatarUrl": "..." },
  "year": 2026,
  "commits": { "total": 1423, "busiestDay": "2026-03-14", "longestStreak": 41, "byWeekday": [..], "topRepos": [..] },
  "pullRequests": { "total": 188, "merged": 171, "mergeRate": 0.91, "medianHoursToMerge": 6.4, "largest": { "title": "...", "repo": "...", "lines": 2210 } },
  "reviews": { "total": 304, "approved": 220, "changesRequested": 31, "commented": 53, "topReviewee": "..." },
  "persona": { "id": "shipper", "label": "The Shipper" },
  "privateNotice": { "restricted": 214 }
}
```

---

## 7. Tech Stack (proposed)

| Layer | Choice | Note |
|---|---|---|
| Runtime | Node.js 18.20.4 | Workspace constraint, all deps must support 18 |
| Framework | Next.js 14 (App Router) | Last line fully supporting Node 18; SSR + OG image route |
| Language | TypeScript | Strict mode |
| Styling | Tailwind CSS 3 | Design tokens in config |
| Motion | Framer Motion | Card transitions, count-ups |
| Charts | Hand-rolled SVG | Few simple charts, no heavy lib |
| Data | `@octokit/graphql` | Server only |
| Share image | `next/og` (Satori) | Summary card PNG |
| Cache | In-memory (dev), Vercel KV or equivalent (prod) | 24h TTL |
| Tests | Vitest (aggregation logic), Playwright (story flow) | |

All versions to be verified against Node 18 before install.

---

## 8. Design Direction

- **Vibe**: Bold, high-contrast, playful. One idea per card.
- **Type**: Oversized numerals (clamp 96-240px), tight tracking; a display face for numbers, neutral sans for labels.
- **Color**: Each card has its own saturated gradient background; dark ink text. GitHub-green nods allowed but not mandatory.
- **Motion**: Count-up numbers, staggered reveals, 300-500ms transitions, respects `prefers-reduced-motion`.
- **Layout**: Mobile-first 9:16 story frame; on desktop, centered phone-ratio frame with ambient background.
- **Principles**: Follow `.claude/design-principles.md` (Stripe/Airbnb/Linear bar for polish).

### Accessibility
- WCAG AA contrast on every gradient.
- Keyboard: left/right arrows, space to advance, Esc to exit.
- Each card has a text-equivalent (numbers readable by screen readers, charts have `aria-label` summaries).
- Auto-advance off by default.

---

## 9. States & Edge Cases

| Case | Behavior |
|---|---|
| User not found | Inline error on landing, suggest checking spelling |
| Zero activity in year | Friendly empty state, offer previous year |
| Very low counts (<10 in a metric) | Skip that card's rank-style copy, show gentle copy |
| Mostly private activity | Show restricted-contribution notice, still render story |
| Rate limited | Serve cached/stale if present, else retry-later screen |
| Org-heavy users (100+ PRs) | Paginate PR/review detail up to a cap (e.g. 500), flag "approximate" |
| Bots/org accounts | Detect `__typename: Organization`, show not-supported message |

---

## 10. Open Questions

1. Per-hour commit timing: skip in v1, or sample REST `/commits` for top repos?
2. Authenticated mode (OAuth) in v1 to include private contributions, or public-only first?
3. Hosted where: Vercel, or self-host? Affects cache choice.
4. Year selector: current year only, or any year since account creation?
5. Brand name/visual identity: keep "Git Wrapped" working title?

---

## 11. Milestones

| M | Scope | Done when |
|---|---|---|
| M0 | Project scaffold, `claude.md`, Node 18 verified | `npm run dev` serves landing page |
| M1 | GitHub data layer: totals for commits, PRs, reviews | API route returns valid JSON for a known user |
| M2 | Aggregation: streaks, splits, merge rate, personas | Unit tests pass on fixtures |
| M3 | Story UI: landing + cards 1-9 | Full flow works at 1440px and 390px |
| M4 | Summary card + share image + link unfurl | OG image renders, PNG download works |
| M5 | Edge cases, a11y pass, design review | design-review agent signs off |

---

## 12. Success Criteria (v1)

- Username to full story in under 5 seconds on a cache miss for a typical user.
- Lighthouse a11y score >= 95 on landing and story views.
- Correct totals: commits, PRs, reviews match the GitHub profile contribution counts for the same year.
- Share image renders correctly in X and LinkedIn previews.

---

## 13. Implementation Notes (v1 build)

Deviations and decisions made while building:

| Topic | Decision |
|---|---|
| Framework | Next.js 14.2 App Router, runs in the browser; works on Node 18.17+ (`.nvmrc` pins 18.20.4) |
| GitHub client | Plain `fetch` to GraphQL instead of `@octokit/graphql` (fewer deps) |
| Hour-of-day (Q1) | Skipped. Night Owl persona replaced by **Weekend Warrior** (from contribution calendar) |
| Rhythm chart | Weekday/month charts use total contribution calendar counts (includes PRs, reviews, issues), labelled "contributions" |
| Auth (Q2) | Public-only. Server-side `GITHUB_TOKEN`; no OAuth |
| Demo mode | With no `GITHUB_TOKEN`, deterministic generated data is returned and flagged "Demo data" |
| Cache | In-memory 24h with stale-on-rate-limit. Swap for KV in production (serverless instances do not share memory) |
| Routes | `/` landing, `/u/[user]?year=` story, `/api/wrapped`, `/api/card?format=story|og` |
| Share image | `next/og`; default font only (regular weight). Bundle a bold font to match the in-app look |
| Not yet done | Playwright flow test, Lighthouse run, share-image bold font, production cache |
