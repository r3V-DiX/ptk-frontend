'use client';
// useIntelMotion.ts — tiny presentation-only motion helpers for the Intelligence tab.
// No data fetching. CSS animations/transitions are already collapsed by the global
// prefers-reduced-motion rule (styles/animations.css); these hooks honor it for JS-driven motion.

import { useEffect, useState } from 'react';

function prefersReducedMotion(): boolean {
    return typeof window !== 'undefined'
        && typeof window.matchMedia === 'function'
        && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Counts 0 → `end` once on mount (and again only if `end` changes). Jumps straight to `end` when reduced motion is on. */
export function useCountUp(end: number, duration = 800): number {
    const [value, setValue] = useState(0);

    useEffect(() => {
        const reduce = prefersReducedMotion();
        const start = performance.now();
        let raf = 0;
        const tick = (now: number) => {
            const p = reduce || duration <= 0 ? 1 : Math.min((now - start) / duration, 1);
            setValue(Math.round(end * (1 - Math.pow(1 - p, 3))));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [end, duration]);

    return value;
}

/** `false` on first paint, `true` one frame later — drives width/transform "grow-in" transitions. */
export function useGrowIn(): boolean {
    const [on, setOn] = useState(false);

    useEffect(() => {
        let inner = 0;
        const outer = requestAnimationFrame(() => { inner = requestAnimationFrame(() => setOn(true)); });
        return () => { cancelAnimationFrame(outer); cancelAnimationFrame(inner); };
    }, []);

    return on;
}

/** Reveals `text` character by character (total time capped at `maxMs`). Returns the full text at once when `enabled` is false or reduced motion is on. */
export function useTypewriter(text: string, enabled: boolean, maxMs = 1800): { shown: string; done: boolean } {
    const [count, setCount] = useState(0);
    const instant = !enabled || prefersReducedMotion();

    useEffect(() => {
        if (instant) return;
        const start = performance.now();
        const total = Math.min(maxMs, text.length * 12);
        let raf = 0;
        const tick = (now: number) => {
            const p = Math.min((now - start) / total, 1);
            setCount(Math.ceil(text.length * p));
            if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(raf);
    }, [text, instant, maxMs]);

    if (instant) return { shown: text, done: true };
    return { shown: text.slice(0, count), done: count >= text.length };
}
