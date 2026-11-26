'use client';
// src/features/scans/hooks/use-element-width.ts
// Rendered width of an element, kept current through a ResizeObserver (zoom, rotation, layout changes).

import { useCallback, useState } from 'react';

export function useElementWidth<T extends HTMLElement>(): [(element: T | null) => void | (() => void), number] {
    const [width, setWidth] = useState(0);

    const ref = useCallback((element: T | null) => {
        if (!element) return;
        const update = (next: number) => setWidth(current => (current === next ? current : next));
        update(Math.round(element.getBoundingClientRect().width));
        const observer = new ResizeObserver(entries => {
            const entry = entries[entries.length - 1];
            if (entry) update(Math.round(entry.contentRect.width));
        });
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    return [ref, width];
}
