'use client';
// src/features/targets/components/overview/useElementWidth.ts
// Tracks an element's content width with one ResizeObserver, so charts size from their container.

import { useEffect, useRef, useState, type RefObject } from 'react';

export function useElementWidth<T extends HTMLElement>(): [RefObject<T | null>, number] {
    const ref = useRef<T | null>(null);
    const [width, setWidth] = useState(0);

    useEffect(() => {
        const el = ref.current;
        if (!el) return;
        setWidth(Math.round(el.clientWidth));
        const observer = new ResizeObserver(entries => {
            const next = Math.round(entries[0]?.contentRect.width ?? 0);
            setWidth(prev => (prev === next ? prev : next));
        });
        observer.observe(el);
        return () => observer.disconnect();
    }, []);

    return [ref, width];
}
