'use client';
// src/features/dashboard/components/dashboard-motion.ts
// Small motion helpers shared by dashboard cards. No dependencies.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type RefObject } from 'react';

const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';

/** html attribute set while the intro splash session is running; value = end timestamp (ms). */
export const INTRO_ATTR = 'data-db-intro';

function subscribeReduced(cb: () => void) {
  const mq = window.matchMedia(REDUCED_QUERY);
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

/** Live `prefers-reduced-motion: reduce` value (false during SSR). */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReduced,
    () => window.matchMedia(REDUCED_QUERY).matches,
    () => false,
  );
}

/** Milliseconds until the intro splash has wiped away (0 when it is not running). */
export function introRemainingMs(): number {
  const end = Number(document.documentElement.getAttribute(INTRO_ATTR));
  return end > 0 ? Math.max(0, end - Date.now()) : 0;
}

/** Stagger index for CSS `calc(var(--i) * …)` delays. */
export const stagger = (i: number): CSSProperties => ({ '--i': i }) as CSSProperties;

/** Fires once when `ref` first scrolls into view. */
function useSeenOnce(ref: RefObject<Element | null>): boolean {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (!('IntersectionObserver' in window)) {
      const t = setTimeout(() => setSeen(true), 0);
      return () => clearTimeout(t);
    }
    const io = new IntersectionObserver(([entry]) => {
      if (entry?.isIntersecting) {
        setSeen(true);
        io.disconnect();
      }
    });
    io.observe(el);
    return () => io.disconnect();
  }, [ref]);
  return seen;
}

/**
 * Types `text` out character by character once `ref` is on screen. Returns
 * the visible slice and whether typing is still in progress. Reduced motion
 * shows the full text.
 */
export function useTypewriter(text: string, ref: RefObject<Element | null>): { shown: string; typing: boolean } {
  const reduced = useReducedMotion();
  const seen = useSeenOnce(ref);
  const [prog, setProg] = useState({ text: '', n: 0 });

  useEffect(() => {
    if (reduced || !text || !seen) return;
    let n = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        n += 2;
        setProg({ text, n });
        if (n >= text.length && timer) clearInterval(timer);
      }, 16);
    }, introRemainingMs() + 900);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [text, reduced, seen]);

  if (reduced) return { shown: text, typing: false };
  const current = prog.text === text ? prog.n : 0;
  return { shown: text.slice(0, current), typing: current < text.length };
}

const DECODE_GLYPHS = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&*';
const DECODE_FRAMES = 28;

/** Scrambled-letters "decode" reveal of `text`; settles on the real text. */
export function useDecode(text: string): string {
  const reduced = useReducedMotion();
  const [frame, setFrame] = useState<{ text: string; out: string } | null>(null);

  useEffect(() => {
    if (reduced || !text) return;
    let f = 0;
    let timer: ReturnType<typeof setInterval> | undefined;
    const start = setTimeout(() => {
      timer = setInterval(() => {
        f += 1;
        const out = [...text]
          .map((c, i) => (c === ' ' || i < (f * text.length) / DECODE_FRAMES ? c : DECODE_GLYPHS[Math.floor(Math.random() * DECODE_GLYPHS.length)]))
          .join('');
        setFrame({ text, out });
        if (f >= DECODE_FRAMES && timer) clearInterval(timer);
      }, 30);
    }, introRemainingMs() + 500);
    return () => {
      clearTimeout(start);
      if (timer) clearInterval(timer);
    };
  }, [text, reduced]);

  return frame && frame.text === text && !reduced ? frame.out : text;
}

/**
 * Tweens a numeric value toward `target` with an ease-in-out curve.
 * `animate(to)` jumps immediately under reduced motion.
 */
export function useTween(initial: number) {
  const reduced = useReducedMotion();
  const [value, setValue] = useState(initial);
  const valueRef = useRef(initial);
  const rafRef = useRef(0);

  useEffect(() => () => cancelAnimationFrame(rafRef.current), []);

  const animate = useCallback((to: number, durationMs = 850) => {
    cancelAnimationFrame(rafRef.current);
    if (reduced) {
      valueRef.current = to;
      setValue(to);
      return;
    }
    const from = valueRef.current;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, (t - t0) / durationMs);
      const k = p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
      valueRef.current = from + (to - from) * k;
      setValue(valueRef.current);
      if (p < 1) rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
  }, [reduced]);

  return [value, animate] as const;
}
