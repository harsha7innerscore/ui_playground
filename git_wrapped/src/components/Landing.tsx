"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { isValidUsername } from "@/lib/dates";
import { Sticker, Tape } from "./Stickers";

const PREVIEW = [
  { bg: "linear-gradient(160deg,#fde68a,#fb923c)", label: "Commits", n: "1,423" },
  { bg: "linear-gradient(160deg,#fbcfe8,#f472b6)", label: "Pull requests", n: "188" },
  { bg: "linear-gradient(160deg,#a7f3d0,#22d3ee)", label: "Reviews", n: "304" },
];

export function Landing({ initialYear, maxYear }: { initialYear: number; maxYear: number }) {
  const router = useRouter();
  const [user, setUser] = useState("");
  const [year, setYear] = useState(initialYear);
  const [error, setError] = useState<string | null>(null);
  const years = Array.from({ length: maxYear - 2008 + 1 }, (_, i) => maxYear - i);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const u = user.trim().replace(/^@/, "");
    if (!isValidUsername(u)) {
      setError("Enter a valid GitHub username, like octocat.");
      return;
    }
    router.push(`/u/${encodeURIComponent(u)}?year=${year}`);
  }

  return (
    <main className="relative min-h-dvh overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute -left-32 -top-32 h-[28rem] w-[28rem] rounded-full bg-emerald-400/30 blur-[120px]" />
        <div className="absolute -right-24 top-1/3 h-[26rem] w-[26rem] rounded-full bg-fuchsia-500/25 blur-[120px]" />
        <div className="absolute bottom-[-8rem] left-1/3 h-[24rem] w-[24rem] rounded-full bg-amber-400/20 blur-[120px]" />
      </div>

      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col px-6 py-8 md:px-10">
        <header className="flex items-center gap-2 text-sm font-semibold tracking-tight">
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-lg bg-brand text-ink">▲</span>
          Git Wrapped
        </header>

        <div className="grid flex-1 items-center gap-12 py-12 md:grid-cols-[1.1fr_0.9fr]">
          <div>
            <p className="mb-4 text-sm font-medium uppercase tracking-[0.18em] text-white/70">{initialYear} edition</p>
            <h1 className="num text-[clamp(3.25rem,9vw,7rem)]">
              Your year on GitHub,{" "}
              <span className="bg-gradient-to-r from-emerald-300 via-lime-200 to-amber-300 bg-clip-text text-transparent">wrapped.</span>
            </h1>
            <p className="mt-6 max-w-md text-lg text-white/75">
              Commits, pull requests and reviews, turned into a story you can swipe through and share. Just a username, no sign-in.
            </p>

            <form onSubmit={submit} className="mt-10 max-w-xl" noValidate>
              <div className="flex flex-col gap-3 sm:flex-row">
                <label className="sr-only" htmlFor="username">GitHub username</label>
                <div className="flex flex-1 items-center rounded-2xl bg-white/10 px-4 ring-1 ring-white/20 focus-within:ring-2 focus-within:ring-white">
                  <span aria-hidden className="text-white/60">@</span>
                  <input
                    id="username"
                    value={user}
                    onChange={(e) => { setUser(e.target.value); setError(null); }}
                    placeholder="octocat"
                    autoComplete="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "username-error" : undefined}
                    className="h-14 w-full bg-transparent px-2 text-lg outline-none placeholder:text-white/40 focus-visible:shadow-none"
                  />
                </div>
                <label className="sr-only" htmlFor="year">Year</label>
                <select
                  id="year"
                  value={year}
                  onChange={(e) => setYear(Number(e.target.value))}
                  className="h-14 rounded-2xl bg-white/10 px-4 text-lg ring-1 ring-white/20"
                >
                  {years.map((y) => (
                    <option key={y} value={y} className="text-black">{y}</option>
                  ))}
                </select>
                <button type="submit" className="h-14 rounded-2xl bg-brand px-8 text-lg font-bold text-ink transition hover:brightness-110 active:scale-[0.98]">
                  Unwrap
                </button>
              </div>
              {error && <p id="username-error" role="alert" className="mt-3 text-sm text-rose-300">{error}</p>}
            </form>
            <p className="mt-4 text-sm text-white/60">Private work counts only if this app has access to it. Try <button type="button" className="underline underline-offset-2" onClick={() => setUser("octocat")}>octocat</button>.</p>
          </div>

          <div aria-hidden className="relative mx-auto hidden h-[30rem] w-full max-w-sm md:block">
            {PREVIEW.map((c, i) => (
              <div
                key={c.label}
                className="float absolute inset-x-6 flex h-[24rem] flex-col justify-between rounded-[2rem] p-7 text-ink shadow-2xl"
                style={{ background: c.bg, translate: `${(i - 1) * 34}px ${i * 28}px`, rotate: `${(i - 1) * 5}deg`, zIndex: i, animationDelay: `${i * -1.4}s` }}
              >
                <span className="text-sm font-bold uppercase tracking-widest">{c.label}</span>
                <span className="num text-7xl">{c.n}</span>
              </div>
            ))}
            <Sticker text="Now with sound!" color="#ffd23f" className="-right-2 -top-6 h-32 w-32 text-xl" />
          </div>
        </div>
      </div>
      <Tape words={["commits", "pull requests", "reviews", "your year, remixed"]} className="-inset-x-6 bottom-3 -rotate-1 py-2 text-sm" />
    </main>
  );
}
