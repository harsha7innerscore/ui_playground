import type { Variants } from "framer-motion";

export interface TransitionCtx {
  /** 1 going forward, -1 going back. */
  dir: number;
  /** Card position, which picks the effect so consecutive slides differ. */
  index: number;
}

const EASE = [0.76, 0, 0.24, 1] as const;
const FULL = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

/** How the next card arrives. The old one sinks away underneath. */
const ENTRANCES: ((dir: number) => { from: object; to: object })[] = [
  // Iris: a circle bursts open from the side you tapped.
  (dir) => ({ from: { clipPath: `circle(0% at ${dir > 0 ? 88 : 12}% 60%)` }, to: { clipPath: `circle(150% at ${dir > 0 ? 88 : 12}% 60%)` } }),
  // Slash: a slanted blade wipes across.
  (dir) => ({
    from: { clipPath: dir > 0 ? "polygon(130% 0%, 130% 0%, 100% 100%, 100% 100%)" : "polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)" },
    to: { clipPath: dir > 0 ? "polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)" : "polygon(0% 0%, 130% 0%, 100% 100%, -30% 100%)" },
  }),
  // Flip: the card swings in like a door.
  (dir) => ({ from: { rotateY: dir * 95, x: `${dir * 45}%`, scale: 0.85 }, to: { rotateY: 0, x: "0%", scale: 1 } }),
  // Warp: flies in from deep space, spinning.
  (dir) => ({ from: { scale: 0.1, rotate: dir * 140, borderRadius: "50%" }, to: { scale: 1, rotate: 0, borderRadius: "0%" } }),
  // Diamond: opens from the centre.
  () => ({ from: { clipPath: "polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)" }, to: { clipPath: "polygon(50% -60%, 160% 50%, 50% 160%, -60% 50%)" } }),
];

export const cardVariants: Variants = {
  enter: ({ dir, index }: TransitionCtx) => ({ opacity: 1, zIndex: 1, ...ENTRANCES[index % ENTRANCES.length](dir).from }),
  centre: ({ dir, index }: TransitionCtx) => ({
    opacity: 1,
    zIndex: 1,
    ...ENTRANCES[index % ENTRANCES.length](dir).to,
    transition: { duration: 0.7, ease: EASE },
    // A finished clip would cut off focus rings and shadows.
    transitionEnd: { clipPath: "none" },
  }),
  exit: ({ dir }: TransitionCtx) => ({ zIndex: 0, scale: 0.78, x: `${dir * -18}%`, rotate: dir * -6, opacity: 0, clipPath: FULL, filter: "blur(6px) brightness(0.6)", transition: { duration: 0.65, ease: EASE } }),
};

export const fadeVariants: Variants = {
  enter: { opacity: 0 },
  centre: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};
