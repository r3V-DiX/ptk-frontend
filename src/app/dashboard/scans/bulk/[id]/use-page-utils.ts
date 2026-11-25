'use client';
// src/app/dashboard/scans/bulk/[id]/use-page-utils.ts
// Small browser hooks for this page: a 1s clock, row visibility, progress smoothing, width fit, and the hover spotlight.

import { useCallback, useEffect, useRef, useState, type PointerEvent } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

/** Current time, refreshed once a second while `enabled`. */
export function useNow(enabled: boolean): number {
    const [now, setNow] = useState(() => Date.now());
    useEffect(() => {
        if (!enabled) return;
        const timer = window.setInterval(() => setNow(Date.now()), 1000);
        return () => window.clearInterval(timer);
    }, [enabled]);
    return now;
}

/**
 * Tracks which registered rows are in (or near) the viewport. `register` is stable: call it from an effect with the
 * row's element and id, and return its cleanup.
 */
export function useVisibleIds(): {
    visibleIds: ReadonlySet<string>;
    register: (el: HTMLElement, id: string) => () => void;
} {
    const [visibleIds, setVisibleIds] = useState<ReadonlySet<string>>(new Set());
    const observer = useRef<IntersectionObserver | null>(null);

    const register = useCallback((el: HTMLElement, id: string) => {
        if (!observer.current) {
            observer.current = new IntersectionObserver(
                entries =>
                    setVisibleIds(previous => {
                        const next = new Set(previous);
                        for (const entry of entries) {
                            const rowId = (entry.target as HTMLElement).dataset.visibleId;
                            if (!rowId) continue;
                            if (entry.isIntersecting) next.add(rowId);
                            else next.delete(rowId);
                        }
                        return next;
                    }),
                { rootMargin: '200px 0px' },
            );
        }
        const io = observer.current;
        el.dataset.visibleId = id;
        io.observe(el);
        return () => {
            io.unobserve(el);
            setVisibleIds(previous => {
                if (!previous.has(id)) return previous;
                const next = new Set(previous);
                next.delete(id);
                return next;
            });
        };
    }, []);

    useEffect(() => () => observer.current?.disconnect(), []);

    return { visibleIds, register };
}

/** Pointer handler that feeds `--mx` / `--my` to the nearest `[data-spot]` element for the hover glow. */
export function onSpotlightMove(event: PointerEvent<HTMLElement>): void {
    const target = event.target instanceof Element ? event.target.closest<HTMLElement>('[data-spot]') : null;
    if (!target) return;
    const box = target.getBoundingClientRect();
    target.style.setProperty('--mx', `${event.clientX - box.left}px`);
    target.style.setProperty('--my', `${event.clientY - box.top}px`);
}

const easeOut = (x: number): number => 1 - Math.pow(1 - x, 3);

/** Never returns less than the highest value seen so far, so a progress figure cannot move backwards. */
export function useMonotonic(value: number): number {
    const [peak, setPeak] = useState(value);
    if (value > peak) setPeak(value);
    return Math.max(value, peak);
}

/**
 * Eases toward `target`. A new target retargets from the value on screen, so polling that repeats the same number
 * does nothing and a changed number never jumps. Reduced-motion users get the target directly.
 */
export function useTween(target: number, durationMs: number): number {
    const reduce = useReducedMotion();
    const [value, setValue] = useState(target);
    const shown = useRef(target);

    useEffect(() => {
        if (reduce || shown.current === target) return;
        const from = shown.current;
        const start = performance.now();
        let raf = 0;
        const step = (now: number) => {
            const p = Math.min(1, (now - start) / durationMs);
            shown.current = from + (target - from) * easeOut(p);
            setValue(shown.current);
            if (p < 1) raf = requestAnimationFrame(step);
        };
        raf = requestAnimationFrame(step);
        return () => cancelAnimationFrame(raf);
    }, [target, durationMs, reduce]);

    return reduce ? target : value;
}

/** True while the element is at least `minWidth` wide. Starts false until the first measurement. */
export function useFitsWidth(element: HTMLElement | null, minWidth: number): boolean {
    const [fits, setFits] = useState(false);
    useEffect(() => {
        if (!element) return;
        const observer = new ResizeObserver(([entry]) => setFits(entry.contentRect.width >= minWidth));
        observer.observe(element);
        return () => observer.disconnect();
    }, [element, minWidth]);
    return fits;
}
