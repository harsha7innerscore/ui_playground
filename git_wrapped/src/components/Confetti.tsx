"use client";

import { motion, useReducedMotion } from "framer-motion";

const COLORS = ["#ff3d8b", "#ffd23f", "#3dd6ff", "#7cff6b", "#ffffff", "#0a0a0a"];

/** One burst of paper. Positions come from the index, so server and client render alike. */
export function Confetti({ delay = 0 }: { delay?: number }) {
  if (useReducedMotion()) return null;
  return (
    <div aria-hidden className="pointer-events-none absolute left-1/2 top-1/2 z-10">
      {Array.from({ length: 44 }, (_, i) => {
        const angle = (i * 137.5 * Math.PI) / 180;
        const reach = 22 + ((i * 29) % 38);
        const x = Math.cos(angle) * reach;
        const y = Math.sin(angle) * reach;
        return (
          <motion.span
            key={i}
            className="absolute block"
            style={{ width: i % 3 ? "1.8cqw" : "2.6cqw", height: i % 3 ? "3.4cqw" : "2.6cqw", borderRadius: i % 3 ? "0.3cqw" : "99px", background: COLORS[i % COLORS.length] }}
            initial={{ x: 0, y: 0, opacity: 0, rotate: 0 }}
            animate={{ x: [0, `${x}cqw`, `${x * 1.15}cqw`], y: [0, `${y}cqw`, `${y + 45}cqw`], opacity: [0, 1, 0], rotate: (i % 2 ? 1 : -1) * 540 }}
            transition={{ duration: 1.8, delay, times: [0, 0.4, 1], ease: "easeOut" }}
          />
        );
      })}
    </div>
  );
}
