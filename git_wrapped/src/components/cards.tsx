"use client";

import { MONTHS, WEEKDAYS } from "@/lib/dates";
import { formatDate, formatHours, nf, pct } from "@/lib/format";
import type { WrappedData } from "@/lib/types";
import { BigNumber, Bars, CardFrame, Chip, Reveal, Stat } from "./primitives";
import { THEMES, type Theme, type ThemeKey } from "./themes";

export interface CardDef {
  id: string;
  title: string;
  theme: ThemeKey;
  render: (ctx: { data: WrappedData; theme: Theme; actions: React.ReactNode }) => React.ReactNode;
}

const VIBE_BLURB: Record<string, string> = {
  "The Gatekeeper": "You send things back when they need it. Nothing sloppy gets past you.",
  "The Rubber Stamp": "Fast approvals, high trust. You keep the team moving.",
  "The Mentor": "Your comments teach as much as they review. People learn from your feedback.",
  "Balanced reviewer": "A healthy mix of approvals, nudges and questions.",
  "Warming up": "Reviews are just getting started. Next year, more eyes on more code.",
};

const short = (repo: string) => repo.split("/")[1] ?? repo;

function PartialNote({ data, theme }: { data: WrappedData; theme: Theme }) {
  if (data.demo || data.privateNotice.restricted === 0) return null;
  return (
    <p className="text-[3.2cqw] font-medium" style={{ color: theme.muted }}>
      Partial count: {nf.format(data.privateNotice.restricted)} private contributions aren&apos;t included.
    </p>
  );
}

function commitsTagline(d: WrappedData): string {
  if (d.commits.total < 10) return "Every big streak starts with a few small steps.";
  return `That's about ${d.commits.perWeek} commits every week.`;
}

export function buildCards(data: WrappedData): CardDef[] {
  const { commits, pullRequests: prs, reviews } = data;
  const cards: CardDef[] = [];

  cards.push({
    id: "intro",
    title: "Intro",
    theme: "intro",
    render: ({ theme, data: d }) => (
      <CardFrame theme={theme} eyebrow="Git Wrapped" title={`${d.user.login}'s ${d.year} in code`}>
        <Reveal delay={0.1}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.user.avatarUrl} alt="" width={120} height={120} className="h-[26cqw] w-[26cqw] rounded-full border-[1cqw] border-black/90 bg-white/60 object-cover" />
        </Reveal>
        <Reveal delay={0.25}>
          <p className="text-[5.4cqw] font-bold">@{d.user.login}</p>
          <p className="num mt-[2cqw] text-[19cqw]">Your {d.year} in code.</p>
          <p className="mt-[3cqw] text-[5cqw] font-extrabold">{nf.format(d.contributions)} contributions</p>
        </Reveal>
        <Reveal delay={0.45}>
          <p className="text-[4.6cqw] font-medium" style={{ color: theme.muted }}>Commits. Pull requests. Reviews. Let&apos;s see how it went.</p>
          {d.demo && <p className="mt-[3cqw] inline-block rounded-full bg-black/90 px-[3.5cqw] py-[1.5cqw] text-[3.4cqw] font-bold text-white">Demo data</p>}
          {!d.demo && d.privateNotice.restricted > 0 && (
            <p className="mt-[3cqw] text-[3.4cqw] font-medium" style={{ color: theme.muted }}>
              {nf.format(d.privateNotice.restricted)} private contributions aren&apos;t broken down here.
            </p>
          )}
        </Reveal>
      </CardFrame>
    ),
  });

  cards.push({
    id: "commits",
    title: "Commits",
    theme: "commits",
    render: ({ theme, data: d }) => (
      <CardFrame theme={theme} eyebrow="Commits" title={`${nf.format(d.commits.total)} commits`}>
        <BigNumber value={d.commits.total} theme={theme} label={`commits in ${d.year}`} />
        <Reveal delay={0.5}><p className="text-[5.2cqw] font-semibold leading-snug">{commitsTagline(d)}</p></Reveal>
        <Reveal delay={0.7}><Chip theme={theme}>{d.commits.vibe}</Chip></Reveal>
        <PartialNote data={d} theme={theme} />
      </CardFrame>
    ),
  });

  if (commits.busiestDay) {
    const bd = commits.busiestDay;
    cards.push({
      id: "rhythm",
      title: "Rhythm",
      theme: "rhythm",
      render: ({ theme, data: d }) => (
        <CardFrame theme={theme} eyebrow="Your rhythm" title="Activity rhythm">
          <Reveal delay={0.1}>
            <p className="text-[4.4cqw] font-semibold" style={{ color: theme.muted }}>Busiest day</p>
            <p className="num mt-[1cqw] text-[15cqw]" style={{ lineHeight: 0.95 }}>{formatDate(bd.date)}</p>
            <p className="mt-[2cqw] text-[4.6cqw] font-semibold">{nf.format(bd.count)} contributions in one day</p>
          </Reveal>
          <div className="grid grid-cols-2 gap-[5cqw]">
            {d.commits.busiestMonth && <Stat theme={theme} delay={0.3} label="Biggest month" value={MONTHS[d.commits.busiestMonth.month]} />}
            <Stat theme={theme} delay={0.4} label="Longest streak" value={`${d.commits.longestStreak} day${d.commits.longestStreak === 1 ? "" : "s"}`} />
          </div>
          <Bars
            theme={theme}
            values={[1, 2, 3, 4, 5, 6, 0].map((i) => d.commits.byWeekday[i])}
            labels={["M", "T", "W", "T", "F", "S", "S"]}
            label={`Contributions by weekday: ${[1, 2, 3, 4, 5, 6, 0].map((i) => `${WEEKDAYS[i]} ${d.commits.byWeekday[i]}`).join(", ")}`}
            highlight={(() => { const v = [1, 2, 3, 4, 5, 6, 0].map((i) => d.commits.byWeekday[i]); return v.indexOf(Math.max(...v)); })()}
          />
        </CardFrame>
      ),
    });
  }

  if (prs.total > 0) {
    cards.push({
      id: "prs",
      title: "Pull requests",
      theme: "prs",
      render: ({ theme, data: d }) => (
        <CardFrame theme={theme} eyebrow="Pull requests" title={`${nf.format(d.pullRequests.total)} pull requests`}>
          <BigNumber value={d.pullRequests.total} theme={theme} label="pull requests opened" />
          <div className="grid grid-cols-2 gap-[5cqw]">
            <Stat theme={theme} delay={0.5} label="Merged" value={pct(d.pullRequests.mergeRate)} />
            <Stat theme={theme} delay={0.6} label="Median time to merge" value={formatHours(d.pullRequests.medianHoursToMerge)} />
          </div>
          <Reveal delay={0.8}><Chip theme={theme}>{d.pullRequests.vibe}</Chip></Reveal>
          <PartialNote data={d} theme={theme} />
          {d.approximate && <p className="text-[3.2cqw] font-medium" style={{ color: theme.muted }}>Details based on a sample of your most recent PRs.</p>}
        </CardFrame>
      ),
    });

    if (prs.largest) {
      const big = prs.largest;
      cards.push({
        id: "biggest",
        title: "Biggest PR",
        theme: "biggest",
        render: ({ theme }) => (
          <CardFrame theme={theme} eyebrow="Biggest pull request" title="Your biggest pull request">
            <BigNumber value={big.lines} theme={theme} label="lines changed" />
            <Reveal delay={0.5}>
              <p className="text-[6cqw] font-extrabold leading-tight tracking-tight">&ldquo;{big.title}&rdquo;</p>
              <p className="mt-[2cqw] text-[4.2cqw] font-semibold" style={{ color: theme.muted }}>{big.repo}</p>
            </Reveal>
          </CardFrame>
        ),
      });
    }
  }

  if (reviews.total > 0) {
    cards.push({
      id: "reviews",
      title: "Reviews",
      theme: "reviews",
      render: ({ theme, data: d }) => {
        const r = d.reviews;
        const parts = [
          { k: "Approved", v: r.approved, o: 1 },
          { k: "Changes requested", v: r.changesRequested, o: 0.6 },
          { k: "Commented", v: r.commented, o: 0.3 },
        ];
        return (
          <CardFrame theme={theme} eyebrow="Reviews" title={`${nf.format(r.total)} reviews`}>
            <BigNumber value={r.total} theme={theme} label="reviews submitted" />
            <Reveal delay={0.5}>
              <div role="img" aria-label={parts.map((p) => `${p.k} ${p.v}`).join(", ")}>
                <div className="flex h-[6cqw] overflow-hidden rounded-full" style={{ background: theme.track }} aria-hidden>
                  {parts.map((p) => <div key={p.k} style={{ width: `${(p.v / Math.max(1, r.total)) * 100}%`, background: theme.bar, opacity: p.o }} />)}
                </div>
                <div className="mt-[3cqw] grid gap-[1.5cqw] text-[4cqw] font-semibold" aria-hidden>
                  {parts.map((p) => (
                    <div key={p.k} className="flex items-center gap-[2.5cqw]">
                      <span className="h-[3cqw] w-[3cqw] rounded-full" style={{ background: theme.bar, opacity: p.o }} />
                      <span className="flex-1">{p.k}</span>
                      <span className="num text-[4.6cqw]">{nf.format(p.v)}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
            <Reveal delay={0.7}><p className="text-[4.6cqw] font-semibold">That&apos;s {r.perPr} review{r.perPr === 1 ? "" : "s"} for every PR you opened.</p></Reveal>
            <PartialNote data={d} theme={theme} />
          </CardFrame>
        );
      },
    });

    cards.push({
      id: "vibe",
      title: "Reviewer vibe",
      theme: "vibe",
      render: ({ theme, data: d }) => (
        <CardFrame theme={theme} eyebrow="Your review style" title={`Reviewer vibe: ${d.reviews.vibe}`}>
          <Reveal delay={0.1}><p className="num text-[21cqw]">{d.reviews.vibe}</p></Reveal>
          <Reveal delay={0.35}><p className="text-[5.2cqw] font-semibold leading-snug">{VIBE_BLURB[d.reviews.vibe] ?? ""}</p></Reveal>
          {d.reviews.topReviewee && (
            <Reveal delay={0.55}>
              <p className="text-[3.8cqw] font-semibold" style={{ color: theme.muted }}>Most reviewed teammate</p>
              <p className="num mt-[1cqw] text-[10cqw]" style={{ lineHeight: 1 }}>@{d.reviews.topReviewee.login}</p>
              <p className="mt-[1.5cqw] text-[4cqw] font-semibold">{d.reviews.topReviewee.count} reviews</p>
            </Reveal>
          )}
        </CardFrame>
      ),
    });
  }

  if (data.topRepos.length > 0) {
    cards.push({
      id: "repos",
      title: "Top repos",
      theme: "repos",
      render: ({ theme, data: d }) => (
        <CardFrame theme={theme} eyebrow="Where you spent your year" title="Top repositories">
          <ol className="grid gap-[5cqw]">
            {d.topRepos.map((r, i) => (
              <Reveal key={r.repo} delay={0.15 + i * 0.15}>
                <li className="flex items-start gap-[4cqw]">
                  <span className="num text-[16cqw]" style={{ lineHeight: 0.85 }}>{i + 1}</span>
                  <div className="min-w-0 pt-[1cqw]">
                    <p className="truncate text-[6.4cqw] font-extrabold tracking-tight">{short(r.repo)}</p>
                    <p className="truncate text-[3.6cqw] font-semibold" style={{ color: theme.muted }}>{r.repo.split("/")[0]}</p>
                    <p className="mt-[1.5cqw] text-[3.8cqw] font-semibold">
                      {nf.format(r.commits)} commits · {nf.format(r.pullRequests)} PRs · {nf.format(r.reviews)} reviews
                    </p>
                  </div>
                </li>
              </Reveal>
            ))}
          </ol>
        </CardFrame>
      ),
    });
  }

  if (data.languages.length > 0) {
    cards.push({
      id: "languages",
      title: "Languages",
      theme: "languages",
      render: ({ theme, data: d }) => (
        <CardFrame theme={theme} eyebrow="Languages" title="Your coding languages">
          <Reveal delay={0.1}>
            <p className="num text-[15cqw]" style={{ lineHeight: 0.95 }}>{d.languages[0].name}</p>
            <p className="mt-[2cqw] text-[4.6cqw] font-semibold" style={{ color: theme.muted }}>was your main language</p>
          </Reveal>
          <ul className="grid gap-[4cqw]">
            {d.languages.map((l, i) => (
              <li key={l.name}>
                <Reveal delay={0.25 + i * 0.1}>
                  <div className="flex items-baseline justify-between text-[4.4cqw] font-bold">
                    <span>{l.name}</span>
                    <span className="num text-[5.4cqw]">{pct(l.share)}</span>
                  </div>
                  <div aria-hidden className="mt-[1.5cqw] h-[3cqw] overflow-hidden rounded-full" style={{ background: theme.track }}>
                    <div className="grow-x h-full rounded-full" style={{ width: `${Math.max(2, l.share * 100)}%`, background: l.color, animationDelay: `${0.35 + i * 0.1}s` }} />
                  </div>
                </Reveal>
              </li>
            ))}
          </ul>
        </CardFrame>
      ),
    });
  }

  cards.push({
    id: "persona",
    title: "Persona",
    theme: "persona",
    render: ({ theme, data: d }) => (
      <CardFrame theme={theme} eyebrow="Your developer persona" title={`Persona: ${d.persona.label}`}>
        <Reveal delay={0.1}><p className="num text-[22cqw]" style={{ color: "#a3e635" }}>{d.persona.label}</p></Reveal>
        <Reveal delay={0.35}><p className="text-[5.2cqw] font-semibold leading-snug">{d.persona.blurb}</p></Reveal>
        <Reveal delay={0.55}>
          <div className="grid grid-cols-3 gap-[3cqw]">
            {[["Commits", d.commits.total], ["PRs", d.pullRequests.total], ["Reviews", d.reviews.total]].map(([k, v]) => (
              <div key={k} className="rounded-[3cqw] bg-white/10 p-[3.5cqw]">
                <p className="text-[3.2cqw] font-semibold" style={{ color: theme.muted }}>{k}</p>
                <p className="num mt-[1cqw] text-[8cqw]" style={{ lineHeight: 1 }}>{nf.format(v as number)}</p>
              </div>
            ))}
          </div>
        </Reveal>
      </CardFrame>
    ),
  });

  cards.push({
    id: "summary",
    title: "Summary",
    theme: "summary",
    render: ({ theme, data: d, actions }) => (
      <CardFrame theme={theme} eyebrow={`Git Wrapped ${d.year}`} title="Summary">
        <Reveal delay={0.1}>
          <div className="flex items-center gap-[4cqw]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={d.user.avatarUrl} alt="" width={96} height={96} className="h-[16cqw] w-[16cqw] rounded-full border-[0.8cqw] border-white/80 object-cover" />
            <div>
              <p className="text-[5.4cqw] font-extrabold">@{d.user.login}</p>
              <p className="text-[4cqw] font-semibold" style={{ color: "#a3e635" }}>{d.persona.label}</p>
              <p className="text-[4cqw] font-semibold">{nf.format(d.contributions)} contributions</p>
            </div>
          </div>
        </Reveal>
        <div className="grid gap-[4cqw]">
          {[["Commits", d.commits.total], ["Pull requests", d.pullRequests.total], ["Reviews", d.reviews.total]].map(([k, v], i) => (
            <Reveal key={k} delay={0.25 + i * 0.12}>
              <div className="flex items-baseline justify-between border-b border-white/15 pb-[3cqw]">
                <span className="text-[4.6cqw] font-semibold" style={{ color: theme.muted }}>{k}</span>
                <span className="num text-[15cqw]" style={{ color: "#a3e635" }}>{nf.format(v as number)}</span>
              </div>
            </Reveal>
          ))}
        </div>
        <PartialNote data={d} theme={theme} />
        <div className="relative z-20">{actions}</div>
      </CardFrame>
    ),
  });

  return cards;
}

export { THEMES };
