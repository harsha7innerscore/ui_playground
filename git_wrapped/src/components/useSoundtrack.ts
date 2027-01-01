"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Soundtrack } from "@/lib/soundtrack";

const KEY = "git-wrapped:sound";

/** Sound is on by default, off for reduced-motion users, and the last choice is remembered. */
export function useSoundtrack(track: number) {
  const ref = useRef<Soundtrack | null>(null);
  const [on, setOn] = useState(false);

  useEffect(() => {
    ref.current = new Soundtrack();
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch { /* storage blocked */ }
    setOn(saved ? saved === "on" : !window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    return () => ref.current?.close();
  }, []);

  useEffect(() => {
    if (!on) { ref.current?.stop(); return; }
    const start = () => ref.current?.start();
    start();
    window.addEventListener("pointerdown", start);
    window.addEventListener("keydown", start);
    return () => {
      window.removeEventListener("pointerdown", start);
      window.removeEventListener("keydown", start);
    };
  }, [on]);

  useEffect(() => {
    if (!ref.current) return;
    ref.current.track = track;
    ref.current.whoosh();
    // Browsers reject vibration until the page has been tapped.
    if (navigator.userActivation?.hasBeenActive) navigator.vibrate?.(12);
  }, [track]);

  const toggle = useCallback(() => {
    setOn((v) => {
      try { localStorage.setItem(KEY, v ? "off" : "on"); } catch { /* storage blocked */ }
      return !v;
    });
  }, []);

  const ding = useCallback((delay?: number) => ref.current?.ding(delay), []);

  return { on, toggle, ding };
}
