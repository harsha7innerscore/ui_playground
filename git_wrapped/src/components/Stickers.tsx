"use client";

import { motion, useReducedMotion } from "framer-motion";

const BURST = Array.from({ length: 32 }, (_, i) => {
  const a = (i / 32) * Math.PI * 2;
  const r = i % 2 ? 40 : 49;
  return `${(50 + Math.cos(a) * r).toFixed(2)},${(50 + Math.sin(a) * r).toFixed(2)}`;
}).join(" ");

export interface StickerDef {
  text: string;
  color: string;
}

/** A starburst price-tag that slaps onto the card and then bops on the beat. */
export function Sticker({ text, color, className }: StickerDef & { className: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      aria-hidden
      className={`pointer-events-none absolute z-10 ${className}`}
      initial={reduce ? false : { scale: 3, rotate: -50, opacity: 0 }}
      animate={{ scale: 1, rotate: 12, opacity: 1 }}
      transition={{ type: "spring", stiffness: 240, damping: 13, delay: 0.7 }}
    >
      <div className="bop relative grid h-full w-full place-items-center">
        <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full drop-shadow-lg">
          <polygon points={BURST} fill={color} stroke="#0a0a0a" strokeWidth="2" strokeLinejoin="round" />
        </svg>
        <span className="num relative max-w-[76%] text-center text-[1em] text-[#0a0a0a]" style={{ lineHeight: 1 }}>{text}</span>
      </div>
    </motion.div>
  );
}

/** A strip of sticky tape with text scrolling along it. */
export function Tape({ words, className }: { words: string[]; className: string }) {
  const run = `${words.join("  ✦  ")}  ✦  `;
  return (
    <div aria-hidden className={`pointer-events-none absolute z-10 overflow-hidden whitespace-nowrap bg-[#0a0a0a] font-extrabold text-[#fafaf7] ${className}`}>
      <div className="marquee inline-block">
        <span className="whitespace-pre">{run.repeat(3)}</span>
        <span className="whitespace-pre">{run.repeat(3)}</span>
      </div>
    </div>
  );
}
