export interface Theme {
  bg: string;
  ink: string;
  muted: string;
  chip: string;
  track: string;
  bar: string;
  glow: string;
}

const light = (bg: string, glow: string): Theme => ({ bg, ink: "#0a0a0a", muted: "rgba(10,10,10,0.72)", chip: "rgba(10,10,10,0.9)", track: "rgba(10,10,10,0.14)", bar: "#0a0a0a", glow });
const dark = (bg: string, glow: string): Theme => ({ bg, ink: "#fafaf7", muted: "rgba(250,250,247,0.75)", chip: "#a3e635", track: "rgba(255,255,255,0.16)", bar: "#a3e635", glow });

export const THEMES = {
  intro: light("linear-gradient(165deg,#d9f99d 0%,#4ade80 100%)", "#4ade80"),
  commits: light("linear-gradient(165deg,#fde68a 0%,#fb923c 100%)", "#fb923c"),
  rhythm: light("linear-gradient(165deg,#bae6fd 0%,#818cf8 100%)", "#818cf8"),
  prs: light("linear-gradient(165deg,#fbcfe8 0%,#f472b6 100%)", "#f472b6"),
  biggest: light("linear-gradient(165deg,#ddd6fe 0%,#a78bfa 100%)", "#a78bfa"),
  reviews: light("linear-gradient(165deg,#a7f3d0 0%,#22d3ee 100%)", "#22d3ee"),
  vibe: light("linear-gradient(165deg,#fecaca 0%,#f87171 100%)", "#f87171"),
  repos: light("linear-gradient(165deg,#fef08a 0%,#a3e635 100%)", "#a3e635"),
  languages: dark("linear-gradient(165deg,#111827 0%,#0f766e 100%)", "#2dd4bf"),
  persona: dark("linear-gradient(165deg,#1e1b4b 0%,#581c87 100%)", "#a855f7"),
  summary: dark("linear-gradient(165deg,#0b0b0f 0%,#052e1a 100%)", "#22c55e"),
} satisfies Record<string, Theme>;

export type ThemeKey = keyof typeof THEMES;
