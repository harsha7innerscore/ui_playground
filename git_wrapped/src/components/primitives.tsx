"use client";

import { motion, useReducedMotion } from "framer-motion";
import { nf } from "@/lib/format";
import { Confetti } from "./Confetti";
import { Sticker, Tape, type StickerDef } from "./Stickers";
import type { Theme } from "./themes";

export function Reveal({ delay = 0, children, className }: { delay?: number; children: React.ReactNode; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 28 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, delay, ease: [0.2, 0.8, 0.2, 1] }}
    >
      {children}
    </motion.div>
  );
}

export function CardFrame({ theme, eyebrow, title, sticker, tape, children }: { theme: Theme; eyebrow: string; title: string; sticker?: StickerDef; tape?: string[]; children: React.ReactNode }) {
  return (
    <section
      aria-label={title}
      className={`relative flex h-full w-full flex-col justify-between overflow-hidden px-[8cqw] pt-[20cqw] ${tape ? "pb-[18cqw]" : "pb-[9cqw]"}`}
      style={{ background: theme.bg, color: theme.ink }}
    >
      <div aria-hidden className="drift pointer-events-none absolute -right-[30cqw] -top-[20cqw] h-[90cqw] w-[90cqw] rounded-full opacity-40 blur-[8cqw]" style={{ background: theme.glow }} />
      <div aria-hidden className="drift pointer-events-none absolute -bottom-[25cqw] -left-[30cqw] h-[75cqw] w-[75cqw] rounded-full opacity-50 blur-[10cqw]" style={{ background: theme.glow, animationDirection: "alternate-reverse" }} />
      <Reveal className={`relative ${sticker ? "pr-[22cqw]" : ""}`}>
        <p className="text-[3.6cqw] font-bold uppercase tracking-[0.22em]" style={{ color: theme.muted }}>{eyebrow}</p>
        <h2 className="sr-only">{title}</h2>
      </Reveal>
      <div className="relative flex flex-1 flex-col justify-center gap-[6cqw]">{children}</div>
      {sticker && <Sticker {...sticker} className="right-[5cqw] top-[21cqw] h-[22cqw] w-[22cqw] text-[4.2cqw]" />}
      {tape && <Tape words={tape} className="-inset-x-[6cqw] bottom-[5cqw] -rotate-3 py-[2cqw] text-[4cqw]" />}
    </section>
  );
}

/** A slot-machine reel: spins past two full turns before stopping on its digit. */
function Reel({ digit, order, spin }: { digit: number; order: number; spin: boolean }) {
  const stop = 20 + digit;
  return (
    <span className="inline-block h-[1em] overflow-hidden align-top">
      <motion.span
        className="flex flex-col"
        initial={spin ? { y: "0em" } : false}
        animate={{ y: `-${stop}em` }}
        transition={{ duration: 0.9 + order * 0.16, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
      >
        {Array.from({ length: stop + 1 }, (_, i) => (
          <span key={i} className="block h-[1em] leading-[1em]">{i % 10}</span>
        ))}
      </motion.span>
    </span>
  );
}

export function BigNumber({ value, theme, label }: { value: number; theme: Theme; label: string }) {
  const reduce = useReducedMotion();
  const text = nf.format(value);
  const size = `${Math.min(38, 84 / (text.length * 0.6))}cqw`;
  return (
    <div className="relative">
      <span className="sr-only">{`${text} ${label}`}</span>
      <div aria-hidden className="num whitespace-nowrap" style={{ fontSize: size, color: theme.ink, lineHeight: 1 }}>
        {Array.from(text).map((ch, i) =>
          /\d/.test(ch) ? <Reel key={i} digit={Number(ch)} order={i} spin={!reduce} /> : <span key={i} className="inline-block h-[1em] align-top leading-[1em]">{ch}</span>,
        )}
      </div>
      <p aria-hidden className="mt-[3cqw] text-[6.2cqw] font-bold leading-tight tracking-tight">{label}</p>
      <Confetti delay={1.3} />
    </div>
  );
}

export function Chip({ theme, children }: { theme: Theme; children: React.ReactNode }) {
  const lightText = theme.ink === "#0a0a0a";
  return (
    <span
      className="wobble inline-block self-start rounded-full px-[4cqw] py-[2cqw] text-[4cqw] font-extrabold"
      style={{ background: theme.chip, color: lightText ? "#fafaf7" : "#0a0a0a" }}
    >
      {children}
    </span>
  );
}

export function Stat({ label, value, theme, delay = 0 }: { label: string; value: string; theme: Theme; delay?: number }) {
  return (
    <Reveal delay={delay}>
      <p className="text-[3.6cqw] font-semibold" style={{ color: theme.muted }}>{label}</p>
      <p className="num mt-[1cqw] text-[9cqw]" style={{ lineHeight: 1 }}>{value}</p>
    </Reveal>
  );
}

export function Bars({ values, labels, theme, label, highlight }: { values: number[]; labels: string[]; theme: Theme; label: string; highlight?: number }) {
  const max = Math.max(1, ...values);
  const reduce = useReducedMotion();
  return (
    <div role="img" aria-label={label}>
      <div className="flex h-[34cqw] items-end gap-[2cqw]" aria-hidden>
        {values.map((v, i) => (
          <motion.div
            key={i}
            className="flex-1 rounded-t-[1.6cqw]"
            style={{ background: theme.bar, opacity: highlight === undefined || highlight === i ? 1 : 0.4, originY: 1, height: `${Math.max(3, (v / max) * 100)}%` }}
            initial={reduce ? false : { scaleY: 0 }}
            animate={{ scaleY: 1 }}
            transition={{ duration: 0.6, delay: 0.25 + i * 0.05, ease: [0.2, 0.8, 0.2, 1] }}
          />
        ))}
      </div>
      <div className="mt-[2cqw] flex gap-[2cqw]" aria-hidden>
        {labels.map((l, i) => (
          <span key={i} className="flex-1 text-center text-[3.2cqw] font-semibold" style={{ color: theme.muted }}>{l}</span>
        ))}
      </div>
    </div>
  );
}
