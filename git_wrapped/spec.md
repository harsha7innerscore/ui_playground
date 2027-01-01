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

## 11. Milestones (v1)

| M | Scope | Status | Done when |
|---|---|---|---|
| M0 | Project scaffold, `claude.md`, Node 18 verified | Done | `npm run dev` serves landing page |
| M1 | GitHub data layer: totals for commits, PRs, reviews | Done (verified on demo data only) | API route returns valid JSON for a known user |
| M2 | Aggregation: streaks, splits, merge rate, personas | Done | Unit tests pass on fixtures |
| M3 | Story UI: landing + cards 1-9 | Done | Full flow works at 1440px and 390px |
| M4 | Summary card + share image + link unfurl | Done (share image uses regular-weight font) | OG image renders, PNG download works |
| M5 | Edge cases, a11y pass, design review | Partial: edge-case states done; Lighthouse run, Playwright test, design-review agent pending | design-review agent signs off |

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

---

## 14. Roadmap (post-v1)

Legend: `[x]` done, `[ ]` not done. Goals are ordered by priority.

### Goal 1: Include organization repositories `[ ]`

**Problem.** Only repositories the user owns show up in the totals and breakdowns. Commits, PRs and reviews in organization repositories are missing.

**Likely causes** (hypotheses, not yet confirmed because no real token has been tested):
- Fine-grained token with the user as resource owner cannot see organization repositories. The token must be owned by, or granted access to, each organization.
- Organization enforces SAML SSO and the token is not authorized for it. GitHub then silently omits that organization's data.
- Organization has a third-party/OAuth app access policy that blocks the token.
- `contributionsCollection` only counts commits on the default branch (or `gh-pages`) made with an email linked to the account. This is a GitHub rule and cannot be worked around via GraphQL.
- `commitContributionsByRepository(maxRepositories: 100)` truncates users active in many repos.

**Plan.**
- [ ] Reproduce with a real token on an account that belongs to an organization. Record which of the causes above applies.
- [ ] Document the required token type. Candidate: classic token with `read:user` and `read:org` (add `repo` only if private organization repositories are wanted), SSO-authorized per organization.
- [ ] Add OAuth sign-in (GitHub App or OAuth App) so each visitor grants access to their own organizations. This replaces the shared server token for anyone who signs in. Needed for organization and private data. Supersedes open question 2.
- [ ] Query `user.organizations` and surface which organizations are included. Show an "Organizations" breakdown: commits, PRs, reviews per organization.
- [ ] Remove the 100-repo cap: paginate or split by date window when `commitContributionsByRepository` hits the limit.
- [ ] Add a UI notice when an organization is hidden by SSO or policy, with a link to authorize it.
- [ ] Tests: aggregation across personal plus organization repos using fixtures.

**Acceptance.** For a user with organization activity, totals match the GitHub profile contribution counts for the same year, and the top-repos card includes organization repositories.

### Goal 2: Funkier, more playful UI with music and animation `[ ]` (partly done)

- [x] Visual refresh: bolder type, stickers/emoji accents, sticker-style badges, wobbly shapes, per-card illustration. (wobbly badges; sticker bursts and tape were tried and removed; no per-card illustration)
- [x] Richer animation: confetti on key numbers, number roll/slot-machine counters, parallax backgrounds, animated transitions between cards, auto-advance mode (opt-in). (confetti, rolling numbers, drifting colour, card transitions, opt-in auto-play)
- [x] Background music with a mute toggle. Muted by default until the user interacts (browser autoplay rules); remembers choice in `localStorage`. Use royalty-free or self-generated tracks (Web Audio) so licensing is clean. Per-card sound cues (whoosh, ding on count-up end). (synthesised in `src/lib/soundtrack.ts`; on by default, starts at first tap or key)
- [x] Haptics on mobile where supported.
- [x] Respect `prefers-reduced-motion` and keep audio off for users who prefer reduced motion.
- [ ] Bundle a bold font for the share image so it matches the in-app look.
- [ ] Design-review agent pass at 1440px, 768px, 390px.

### Goal 3: Month-wise data and deeper insights `[ ]`

- [ ] Month-by-month view: commits, PRs, reviews per month (stacked chart), best and quietest month.
- [ ] Heatmap of the full contribution calendar (GitHub-style), animated reveal.
- [ ] Time-of-day and day-of-week insights. Needs commit timestamps via REST `/commits` sampling (open question 1).
- [ ] Languages used (from repository `languages`), top language per month.
- [ ] Lines added/deleted, files touched, net code change.
- [ ] Collaboration: most frequent collaborators, co-authored commits, review turnaround time.
- [ ] Issues opened/closed, stars received, repos created.
- [ ] Streaks: current streak, longest streak with dates, longest gap.
- [ ] Year-over-year comparison when the previous year is available.
- [ ] Fun facts card: "your busiest hour", "your longest PR", "commits per working day".

### Goal 4: Developer profiles and tiers `[ ]`

Internal profile system that names a user's level from their numbers. Tiers are config-driven (one file, like persona thresholds).

- [ ] Tier ladder by yearly commits (draft, all tunable):

| Tier | Yearly commits |
|---|---|
| Seedling | < 100 |
| Contributor | 100 to 499 |
| Builder | 500 to 1,499 |
| God Mode | 1,500 or more |

- [ ] Extend tiers with PR and review volume (a composite score) so reviewers and shippers can also reach top tiers.
- [ ] Tier card in the story: badge art, tier name, "next tier in N commits" progress bar.
- [ ] Tier shown on summary card and share image.
- [ ] Keep the existing persona (style of work) separate from the tier (volume of work). Both appear.
- [ ] Tests for tier boundaries.
- [ ] Decide: tiers are fun labels, not a measure of skill. Copy must make that clear.

### Cross-cutting
- [ ] Playwright flow test.
- [ ] Lighthouse a11y score of 95 or higher.
- [ ] Production cache (KV) in place of in-memory.
- [ ] Verify all numbers against real GitHub profile counts.
