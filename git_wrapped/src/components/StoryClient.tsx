"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { totalActivity } from "@/lib/aggregate";
import type { ApiError, WrappedData } from "@/lib/types";
import { Story } from "./Story";

const MESSAGES = ["Counting your commits…", "Reading your pull requests…", "Judging your reviews…", "Finding your persona…"];

type State = { status: "loading" } | { status: "ready"; data: WrappedData } | { status: "error"; error: ApiError["error"]; message: string };

export function StoryClient({ user, year }: { user: string; year: number }) {
  const [state, setState] = useState<State>({ status: "loading" });
  const [msg, setMsg] = useState(0);

  const load = useCallback(async (signal?: AbortSignal) => {
    setState({ status: "loading" });
    try {
      const res = await fetch(`/api/wrapped?user=${encodeURIComponent(user)}&year=${year}`, { signal });
      const body = await res.json();
      if (!res.ok) setState({ status: "error", error: (body as ApiError).error, message: (body as ApiError).message });
      else setState({ status: "ready", data: body as WrappedData });
    } catch (e) {
      if ((e as Error).name !== "AbortError") setState({ status: "error", error: "upstream", message: "Couldn't reach the server." });
    }
  }, [user, year]);

  useEffect(() => {
    const ctrl = new AbortController();
    load(ctrl.signal);
    return () => ctrl.abort();
  }, [load]);

  useEffect(() => {
    if (state.status !== "loading") return;
    const t = setInterval(() => setMsg((m) => (m + 1) % MESSAGES.length), 1400);
    return () => clearInterval(t);
  }, [state.status]);

  if (state.status === "loading") {
    return (
      <Shell>
        <div role="status" aria-live="polite" className="text-center">
          <div aria-hidden className="mx-auto mb-8 h-14 w-14 animate-spin rounded-full border-4 border-white/20 border-t-brand motion-reduce:animate-none" />
          <p className="num text-4xl">{MESSAGES[msg]}</p>
          <p className="mt-3 text-white/60">@{user} · {year}</p>
        </div>
      </Shell>
    );
  }

  if (state.status === "error") {
    const copy = {
      not_found: { title: `We couldn't find @${user}`, body: "Check the spelling. Organizations aren't supported, only user accounts." },
      unsupported: { title: "That account isn't supported", body: "Git Wrapped works for personal GitHub accounts." },
      rate_limited: { title: "GitHub needs a breather", body: "We hit GitHub's rate limit. Try again in a few minutes." },
      upstream: { title: "Something went sideways", body: state.message },
    }[state.error];
    return (
      <Shell>
        <div role="alert" className="max-w-md text-center">
          <h1 className="num text-5xl">{copy.title}</h1>
          <p className="mt-4 text-white/70">{copy.body}</p>
          <div className="mt-8 flex justify-center gap-3">
            {(state.error === "rate_limited" || state.error === "upstream") && <button type="button" onClick={() => load()} className="rounded-2xl bg-brand px-6 py-3 font-bold text-ink">Try again</button>}
            <Link href="/" className="rounded-2xl bg-white/15 px-6 py-3 font-bold">Back home</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const { data } = state;
  if (totalActivity(data) === 0) {
    return (
      <Shell>
        <div className="max-w-md text-center">
          <h1 className="num text-5xl">A quiet {year}.</h1>
          <p className="mt-4 text-white/70">@{user} has no public commits, pull requests or reviews in {year}.</p>
          <div className="mt-8 flex justify-center gap-3">
            {year > 2008 && <Link href={`/u/${encodeURIComponent(user)}?year=${year - 1}`} className="rounded-2xl bg-brand px-6 py-3 font-bold text-ink">Try {year - 1}</Link>}
            <Link href="/" className="rounded-2xl bg-white/15 px-6 py-3 font-bold">Back home</Link>
          </div>
        </div>
      </Shell>
    );
  }

  return <Story data={data} />;
}

function Shell({ children }: { children: React.ReactNode }) {
  return <main className="grid min-h-dvh place-items-center px-6">{children}</main>;
}
