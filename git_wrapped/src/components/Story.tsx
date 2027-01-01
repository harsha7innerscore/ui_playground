"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { WrappedData } from "@/lib/types";
import { buildCards } from "./cards";
import { SummaryActions } from "./SummaryActions";
import { THEMES } from "./themes";
import { useSoundtrack } from "./useSoundtrack";

const AUTO_PLAY_MS = 6000;

export function Story({ data }: { data: WrappedData }) {
  const router = useRouter();
  const reduce = useReducedMotion();
  const cards = useMemo(() => buildCards(data), [data]);
  const [[index, dir], setPos] = useState<[number, number]>([0, 1]);
  const last = cards.length - 1;
  const frameRef = useRef<HTMLDivElement>(null);
  const [autoPlay, setAutoPlay] = useState(false);

  const { on: soundOn, toggle: toggleSound, ding } = useSoundtrack(index);

  const go = useCallback((delta: number) => {
    setPos(([i]) => {
      const n = Math.min(last, Math.max(0, i + delta));
      return [n, delta >= 0 ? 1 : -1];
    });
  }, [last]);

  const jump = (n: number) => setPos(([i]) => [n, n >= i ? 1 : -1]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      const interactive = tag === "BUTTON" || tag === "A" || tag === "INPUT" || tag === "SELECT";
      if (e.key === "ArrowRight") go(1);
      else if (e.key === "ArrowLeft") go(-1);
      else if ((e.key === " " || e.key === "Enter") && !interactive) { e.preventDefault(); go(1); }
      else if (e.key === "Escape") router.push("/");
      else if (e.key.toLowerCase() === "m") toggleSound();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, router, toggleSound]);

  const card = cards[index];

  // Opt-in only: stops itself on the last card.
  useEffect(() => {
    if (!autoPlay) return;
    if (index === last) { setAutoPlay(false); return; }
    const t = setTimeout(() => go(1), AUTO_PLAY_MS);
    return () => clearTimeout(t);
  }, [autoPlay, index, last, go]);

  // Chime as the big number on a card finishes counting.
  useEffect(() => {
    if (["commits", "prs", "biggest", "reviews", "persona"].includes(card.id)) ding(1.4);
  }, [card.id, ding]);
  const theme = THEMES[card.theme];
  const isLast = index === last;

  return (
    <main className="relative grid min-h-dvh place-items-center overflow-hidden">
      <div aria-hidden className="absolute inset-0 transition-[background] duration-700" style={{ background: theme.bg }} />
      <div aria-hidden className="absolute inset-0 bg-black/60 backdrop-blur-3xl" />

      <div className="relative flex items-center gap-6">
        <button type="button" onClick={() => go(-1)} disabled={index === 0} aria-label="Previous card" className="hidden h-12 w-12 place-items-center rounded-full bg-white/15 text-xl backdrop-blur transition hover:bg-white/25 disabled:opacity-30 md:grid">←</button>

        <div ref={frameRef} className="story-frame" style={{ background: theme.bg }}>
          <ol className="absolute inset-x-0 top-0 z-30 flex gap-[1.2cqw] px-[4cqw] pt-[4cqw]" aria-label="Progress">
            {cards.map((c, i) => (
              <li key={c.id} className="flex-1">
                <button type="button" onClick={() => jump(i)} aria-label={`Go to ${c.title}, card ${i + 1} of ${cards.length}`} aria-current={i === index ? "step" : undefined} className="block h-[5cqw] w-full">
                  <span className="block h-[1.1cqw] w-full overflow-hidden rounded-full" style={{ background: theme.track }}>
                    <span className="block h-full rounded-full transition-[width] duration-300" style={{ width: i <= index ? "100%" : "0%", background: theme.ink }} />
                  </span>
                </button>
              </li>
            ))}
          </ol>

          <Link href="/" aria-label="Close story" className="absolute right-[4cqw] top-[10cqw] z-30 grid h-[9cqw] w-[9cqw] place-items-center rounded-full text-[4.5cqw] font-bold" style={{ color: theme.ink, background: theme.track }}>✕</Link>

          <button type="button" onClick={toggleSound} aria-pressed={soundOn} aria-label="Music" title="Music (M)" className="absolute right-[15cqw] top-[10cqw] z-30 flex h-[9cqw] w-[9cqw] items-center justify-center gap-[0.7cqw] rounded-full" style={{ color: theme.ink, background: theme.track }}>
            {[0, 1, 2].map((i) => (
              <span key={i} aria-hidden className={soundOn ? "eq-bar" : "h-[0.8cqw]"} style={{ width: "1cqw", background: "currentColor", animationDelay: `${i * -0.21}s` }} />
            ))}
          </button>

          <button type="button" onClick={() => setAutoPlay((v) => !v)} aria-pressed={autoPlay} aria-label="Auto-play" title="Auto-play" disabled={isLast} className="absolute right-[26cqw] top-[10cqw] z-30 grid h-[9cqw] w-[9cqw] place-items-center rounded-full text-[3.6cqw] disabled:opacity-30" style={{ color: theme.ink, background: theme.track }}>
            <span aria-hidden>{autoPlay ? "❚❚" : "▶"}</span>
          </button>

          <div aria-live="polite" className="absolute inset-0">
            <AnimatePresence initial={false} custom={dir} mode="popLayout">
              <motion.div
                key={card.id}
                custom={dir}
                className="absolute inset-0"
                initial={reduce ? { opacity: 0 } : { opacity: 0, x: `${dir * 100}%`, rotate: dir * 12, scale: 0.8 }}
                animate={{ opacity: 1, x: "0%", rotate: 0, scale: 1 }}
                exit={reduce ? { opacity: 0 } : { opacity: 0, x: `${dir * -60}%`, rotate: dir * -8, scale: 0.85 }}
                transition={reduce ? { duration: 0.2 } : { type: "spring", stiffness: 260, damping: 24 }}
              >
                {card.render({ data, theme, actions: <SummaryActions data={data} onReplay={() => jump(0)} /> })}
              </motion.div>
            </AnimatePresence>
          </div>

          <div aria-hidden className="absolute inset-x-0 z-20 flex" style={{ top: "12cqw", bottom: isLast ? "58cqw" : "0" }}>
            <button type="button" tabIndex={-1} className="h-full w-1/3 cursor-w-resize" onClick={() => go(-1)} />
            <button type="button" tabIndex={-1} className="h-full w-2/3 cursor-e-resize" onClick={() => go(1)} />
          </div>
        </div>

        <button type="button" onClick={() => go(1)} disabled={isLast} aria-label="Next card" className="hidden h-12 w-12 place-items-center rounded-full bg-white/15 text-xl backdrop-blur transition hover:bg-white/25 disabled:opacity-30 md:grid">→</button>
      </div>
    </main>
  );
}
