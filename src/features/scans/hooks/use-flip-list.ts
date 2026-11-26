'use client';
// src/features/scans/hooks/use-flip-list.ts
// FLIP reorder for a list: rows that move because others were inserted glide to their new place.
// Only `transform` is animated. Rows must carry `data-flip-id`; the container must be `position: relative`.

import { useLayoutEffect, useRef, type RefObject } from 'react';
import { useReducedMotion } from '@/hooks/use-reduced-motion';

const FLIP_MS = 600;
const FLIP_EASING = 'cubic-bezier(0.16, 1, 0.3, 1)';
/** Rows beyond this are never animated, so a burst of updates cannot thrash layout. */
const MAX_ANIMATED_ROWS = 24;

export function useFlipList<T extends HTMLElement>(orderKey: string): RefObject<T | null> {
    const containerRef = useRef<T>(null);
    const previousTops = useRef<Map<string, number>>(new Map());
    const reduce = useReducedMotion();

    useLayoutEffect(() => {
        const container = containerRef.current;
        if (!container) return;
        const rows = Array.from(container.querySelectorAll<HTMLElement>('[data-flip-id]'));
        const tops = new Map<string, number>();
        rows.forEach((row, index) => {
            const id = row.dataset.flipId;
            if (!id) return;
            const top = row.offsetTop;
            tops.set(id, top);
            const before = previousTops.current.get(id);
            if (reduce || before === undefined || index >= MAX_ANIMATED_ROWS || Math.abs(before - top) < 1) return;
            row.animate(
                [{ transform: `translateY(${before - top}px)` }, { transform: 'none' }],
                { duration: FLIP_MS, easing: FLIP_EASING },
            );
        });
        previousTops.current = tops;
    }, [orderKey, reduce]);

    return containerRef;
}
