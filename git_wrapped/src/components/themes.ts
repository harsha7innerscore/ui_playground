import type { Art } from "./Backdrop";

export interface Theme {
  bg: string;
  ink: string;
  muted: string;
  chip: string;
  track: string;
  bar: string;
  glow: string;
  art: Art;
}

const light = (bg: string, glow: string, art: Art): Theme => ({ art, bg, ink: "#0a0a0a", muted: "rgba(10,10,10,0.72)", chip: "rgba(10,10,10,0.9)", track: "rgba(10,10,10,0.14)", bar: "#0a0a0a", glow });
const dark = (bg: string, glow: string, art: Art): Theme => ({ art, bg, ink: "#fafaf7", muted: "rgba(250,250,247,0.75)", chip: "#a3e635", track: "rgba(255,255,255,0.16)", bar: "#a3e635", glow });

export const THEMES = {
  intro: light("linear-gradient(165deg,#d4ff3f 0%,#2ee66b 100%)", "#00f5a0", "sunburst"),
  commits: light("linear-gradient(165deg,#ffe438 0%,#ff7a1a 100%)", "#ff4d00", "stripes"),
  rhythm: light("linear-gradient(165deg,#7de8ff 0%,#8b7bff 100%)", "#5b4bff", "waves"),
  prs: light("linear-gradient(165deg,#ffb3e1 0%,#ff4fa3 100%)", "#ff1f8f", "rings"),
  biggest: light("linear-gradient(165deg,#e4c9ff 0%,#a56bff 100%)", "#7c2dff", "checker"),
  reviews: light("linear-gradient(165deg,#8dffd6 0%,#17cfff 100%)", "#00a8ff", "dots"),
  vibe: light("linear-gradient(165deg,#ffc2a8 0%,#ff5a5f 100%)", "#ff2d55", "zigzag"),
  repos: light("linear-gradient(165deg,#fff53d 0%,#9be21a 100%)", "#6fd000", "grid"),
  languages: dark("linear-gradient(165deg,#0b1026 0%,#0a6c74 100%)", "#2dd4bf", "bubbles"),
  persona: dark("linear-gradient(165deg,#1a0b4d 0%,#7a0f8c 100%)", "#e23cff", "spiral"),
  summary: dark("linear-gradient(165deg,#0b0b0f 0%,#052e1a 100%)", "#22c55e", "triangles"),
} satisfies Record<string, Theme>;

export type ThemeKey = keyof typeof THEMES;
