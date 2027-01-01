import type { Transition, Variants } from "framer-motion";

export interface TransitionCtx {
  /** 1 going forward, -1 going back. */
  dir: number;
  /** The card being shown; each one has its own entrance. */
  id: string;
}

interface Entrance {
  from: object;
  to: object;
  transition?: Transition;
}

const EASE = [0.76, 0, 0.24, 1] as const;
const FULL = "polygon(0% 0%, 100% 0%, 100% 100%, 0% 100%)";

/** A staircase edge: five steps that start off to one side and arrive one behind another. */
const stairs = (edges: number[]) =>
  `polygon(0% 0%, ${edges.map((x, i) => `${x}% ${i * 20}%, ${x}% ${(i + 1) * 20}%`).join(", ")}, 0% 100%)`;

export const ENTRANCES: Record<string, (dir: number) => Entrance> = {
  // Zoom: rushes forward out of the distance.
  intro: () => ({ from: { scale: 0.3, filter: "blur(14px)" }, to: { scale: 1, filter: "blur(0px)" } }),
  // Slash: a slanted blade wipes across.
  commits: (dir) => ({
    from: { clipPath: dir > 0 ? "polygon(130% 0%, 130% 0%, 100% 100%, 100% 100%)" : "polygon(0% 0%, 0% 0%, -30% 100%, -30% 100%)" },
    to: { clipPath: "polygon(-30% 0%, 130% 0%, 130% 100%, -30% 100%)" },
  }),
  // Iris: a circle bursts open from the side you tapped.
  rhythm: (dir) => ({ from: { clipPath: `circle(0% at ${dir > 0 ? 88 : 12}% 60%)` }, to: { clipPath: `circle(150% at ${dir > 0 ? 88 : 12}% 60%)` } }),
  // Door: swings in around the vertical axis.
  prs: (dir) => ({ from: { rotateY: dir * 95, x: `${dir * 45}%`, scale: 0.85 }, to: { rotateY: 0, x: "0%", scale: 1 } }),
  // Drop: falls from above and bounces.
  biggest: () => ({ from: { y: "-105%" }, to: { y: "0%" }, transition: { type: "spring", stiffness: 230, damping: 15 } }),
  // Curtains: opens outwards from a centre line.
  reviews: () => ({ from: { clipPath: "polygon(50% 0%, 50% 0%, 50% 100%, 50% 100%)" }, to: { clipPath: FULL } }),
  // Pendulum: swings down from the top corner.
  vibe: (dir) => ({
    from: { rotate: dir * -95, originX: dir > 0 ? 0 : 1, originY: 0 },
    to: { rotate: 0, originX: dir > 0 ? 0 : 1, originY: 0 },
    transition: { type: "spring", stiffness: 120, damping: 14 },
  }),
  // Staircase: slides in as stepped bars.
  repos: () => ({ from: { clipPath: stairs([0, 0, 0, 0, 0]) }, to: { clipPath: stairs([100, 100, 100, 100, 100]) }, transition: { duration: 0.8, ease: [0.34, 1.3, 0.64, 1] } }),
  // Tilt: rolls up from below like a page on a drum.
  languages: () => ({ from: { rotateX: -90, y: "60%", originY: 1 }, to: { rotateX: 0, y: "0%", originY: 1 } }),
  // Warp: flies in from deep space, spinning.
  persona: (dir) => ({ from: { scale: 0.05, rotate: dir * 200, borderRadius: "50%" }, to: { scale: 1, rotate: 0, borderRadius: "0%" } }),
  // Diamond: opens from the centre.
  summary: () => ({ from: { clipPath: "polygon(50% 50%, 50% 50%, 50% 50%, 50% 50%)" }, to: { clipPath: "polygon(50% -60%, 160% 50%, 50% 160%, -60% 50%)" } }),
};

const entrance = ({ dir, id }: TransitionCtx) => (ENTRANCES[id] ?? ENTRANCES.intro)(dir);

export const cardVariants: Variants = {
  enter: (ctx: TransitionCtx) => ({ opacity: 1, zIndex: 1, ...entrance(ctx).from }),
  centre: (ctx: TransitionCtx) => {
    const { to, transition } = entrance(ctx);
    // A finished clip would cut off focus rings and shadows.
    return { opacity: 1, zIndex: 1, ...to, transition: transition ?? { duration: 0.7, ease: EASE }, transitionEnd: { clipPath: "none", filter: "none" } };
  },
  exit: ({ dir }: TransitionCtx) => ({ zIndex: 0, scale: 0.78, x: `${dir * -18}%`, rotate: dir * -6, opacity: 0, filter: "blur(6px) brightness(0.6)", transition: { duration: 0.65, ease: EASE } }),
};

export const fadeVariants: Variants = {
  enter: { opacity: 0 },
  centre: { opacity: 1, transition: { duration: 0.2 } },
  exit: { opacity: 0, transition: { duration: 0.2 } },
};
