"use client";

import { useState } from "react";
import type { WrappedData } from "@/lib/types";

export function SummaryActions({ data, onReplay }: { data: WrappedData; onReplay: () => void }) {
  const [copied, setCopied] = useState(false);
  const q = `user=${encodeURIComponent(data.user.login)}&year=${data.year}`;
  const shareUrl = () => `${window.location.origin}/u/${encodeURIComponent(data.user.login)}?year=${data.year}`;
  const text = `My ${data.year} on GitHub: ${data.commits.total} commits, ${data.pullRequests.total} PRs, ${data.reviews.total} reviews. I'm ${data.persona.label}.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(shareUrl());
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      window.prompt("Copy this link", shareUrl());
    }
  }

  const btn = "grid h-[12cqw] place-items-center rounded-[3.5cqw] px-[3cqw] text-[3.8cqw] font-extrabold transition active:scale-[0.97]";
  const primary = `${btn} bg-[#a3e635] text-[#0a0a0a]`;
  const secondary = `${btn} bg-white/15 text-white hover:bg-white/25`;

  return (
    <div className="grid gap-[2.5cqw]">
      <a className={primary} href={`/api/card?${q}&format=story&download=1`} download>Download image</a>
      <div className="grid grid-cols-3 gap-[2.5cqw]">
        <button type="button" className={secondary} onClick={copy}>{copied ? "Copied!" : "Copy link"}</button>
        <a className={secondary} target="_blank" rel="noopener noreferrer" href={`https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(typeof window === "undefined" ? "" : shareUrl())}`} onClick={(e) => { e.currentTarget.href = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(shareUrl())}`; }}>Post on X</a>
        <a className={secondary} target="_blank" rel="noopener noreferrer" href="https://www.linkedin.com/sharing/share-offsite/" onClick={(e) => { e.currentTarget.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(shareUrl())}`; }}>LinkedIn</a>
      </div>
      <button type="button" className="text-[3.8cqw] font-bold text-white/80 underline underline-offset-4" onClick={onReplay}>Replay story</button>
    </div>
  );
}
