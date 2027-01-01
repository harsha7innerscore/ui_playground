"use client";

import { MONTHS } from "@/lib/dates";
import { formatDate, nf, pct } from "@/lib/format";
import type { WrappedData } from "@/lib/types";
import { Backdrop } from "./Backdrop";
import { Reveal } from "./primitives";
import type { Theme } from "./themes";

function Block({ color, delay, className = "", children }: { color: string; delay: number; className?: string; children: React.ReactNode }) {
  return (
    <Reveal delay={delay} className={`relative min-w-0 ${className}`}>
      <div className="h-full rounded-[3.5cqw] px-[3.2cqw] py-[2.4cqw] text-[#0a0a0a]" style={{ background: color }}>{children}</div>
    </Reveal>
  );
}

function Figure({ value, label, size = "8.5cqw" }: { value: string; label: string; size?: string }) {
  return (
    <>
      <p className="num whitespace-nowrap" style={{ fontSize: size, lineHeight: 1 }}>{value}</p>
      <p className="mt-[0.6cqw] truncate text-[3cqw] font-bold">{label}</p>
    </>
  );
}

/** The whole year on one screen. */
export function SummaryCard({ data: d, theme, actions }: { data: WrappedData; theme: Theme; actions: React.ReactNode }) {
  const maxMonth = Math.max(1, ...d.commits.byMonth);
  const days = new Date(Date.UTC(d.year, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
  const top = d.topRepos[0];
  return (
    <section aria-label={`Your ${d.year} summary`} className="relative flex h-full w-full flex-col gap-[2.2cqw] overflow-hidden px-[5cqw] pb-[3cqw] pt-[21cqw]" style={{ background: theme.bg, color: theme.ink }}>
      <Backdrop art={theme.art} color={theme.ink} />
      <h2 className="sr-only">{`Your ${d.year} summary`}</h2>

      <Reveal delay={0.05} className="relative">
        <div className="flex items-center gap-[3cqw]">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={d.user.avatarUrl} alt="" width={96} height={96} className="h-[12cqw] w-[12cqw] rounded-full border-[0.6cqw] border-white/80 object-cover" />
          <div className="min-w-0">
            <p className="truncate text-[4.8cqw] font-extrabold">@{d.user.login}</p>
            <p className="text-[3.6cqw] font-bold" style={{ color: "#a3e635" }}>{d.persona.label}, {d.year}</p>
          </div>
        </div>
      </Reveal>

      <Block color="#a3e635" delay={0.15}>
        <div className="flex items-end justify-between gap-[3cqw]">
          <div>
            <p className="num text-[17cqw]" style={{ lineHeight: 0.95 }}>{d.activeDays}</p>
            <p className="text-[3.4cqw] font-bold">active days of {days}</p>
          </div>
          <div className="text-right">
            <p className="num text-[8cqw]" style={{ lineHeight: 1 }}>{nf.format(d.contributions)}</p>
            <p className="text-[3cqw] font-bold">contributions</p>
          </div>
        </div>
        <div role="img" aria-label={`Contributions by month: ${d.commits.byMonth.map((v, i) => `${MONTHS[i]} ${v}`).join(", ")}`} className="mt-[1.6cqw] flex h-[7cqw] items-end gap-[0.9cqw]">
          {d.commits.byMonth.map((v, i) => (
            <span key={i} className="flex-1 rounded-t-[0.6cqw] bg-[#0a0a0a]" style={{ height: `${Math.max(6, (v / maxMonth) * 100)}%` }} />
          ))}
        </div>
      </Block>

      <div className="relative grid grid-cols-3 gap-[2.2cqw]">
        <Block color="#fde047" delay={0.25}><Figure value={nf.format(d.commits.total)} label="Commits" /></Block>
        <Block color="#f9a8d4" delay={0.3}><Figure value={nf.format(d.pullRequests.total)} label="Pull requests" /></Block>
        <Block color="#67e8f9" delay={0.35}><Figure value={nf.format(d.reviews.total)} label="Reviews" /></Block>
        <Block color="#fdba74" delay={0.4}><Figure size="6.4cqw" value={`${d.commits.longestStreak} days`} label="Longest streak" /></Block>
        <Block color="#c4b5fd" delay={0.45}><Figure size="6.4cqw" value={pct(d.pullRequests.mergeRate)} label="PRs merged" /></Block>
        <Block color="#fafaf7" delay={0.5}>
          <Figure size="6.4cqw" value={d.commits.busiestDay ? formatDate(d.commits.busiestDay.date).replace(/^(\w{3})\w*/, "$1") : "None"} label="Busiest day" />
        </Block>
      </div>

      {d.languages.length > 0 && (
        <Reveal delay={0.55} className="relative">
          <div aria-hidden className="flex h-[3cqw] gap-[0.5cqw] overflow-hidden rounded-full">
            {d.languages.map((l) => <span key={l.name} style={{ flexGrow: l.share, background: l.color }} />)}
          </div>
          <ul className="mt-[1.4cqw] flex flex-wrap gap-x-[3cqw] text-[3cqw] font-bold">
            {d.languages.slice(0, 3).map((l) => (
              <li key={l.name} className="flex items-center gap-[1cqw]">
                <span aria-hidden className="h-[2cqw] w-[2cqw] rounded-full" style={{ background: l.color }} />
                {l.name} {pct(l.share)}
              </li>
            ))}
          </ul>
        </Reveal>
      )}

      {top && (
        <Reveal delay={0.6} className="relative">
          <p className="truncate text-[3.2cqw] font-semibold" style={{ color: theme.muted }}>
            Top repository: <span className="font-extrabold text-white">{top.repo.split("/")[1] ?? top.repo}</span>
          </p>
        </Reveal>
      )}

      {!d.demo && d.privateNotice.restricted > 0 && (
        <p className="text-[2.8cqw] font-medium" style={{ color: theme.muted }}>Partial counts: {nf.format(d.privateNotice.restricted)} private contributions not included.</p>
      )}

      <div className="relative z-20 mt-auto">{actions}</div>
    </section>
  );
}
