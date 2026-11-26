'use client';
// src/features/scans/hooks/use-elapsed.ts
// Elapsed scan time from the real `started_at`, so a refresh or an old running scan shows the true clock.

import { useEffect, useState } from 'react';

interface Options {
    startedAt: string | null | undefined;
    endedAt?: string | null;
    durationSeconds?: number | null;
    /** Only a genuinely running scan ticks. */
    live: boolean;
}

const toMs = (value: string | null | undefined): number | null => {
    if (!value) return null;
    const ms = Date.parse(value);
    return Number.isNaN(ms) ? null : ms;
};

/** Whole seconds since the scan started, or null when it has not started yet. */
export function useElapsedSeconds({ startedAt, endedAt, durationSeconds, live }: Options): number | null {
    const startMs = toMs(startedAt);
    const [now, setNow] = useState(() => Date.now());

    useEffect(() => {
        if (!live || startMs === null) return;
        let timer = 0;
        // Re-arm on the next whole second of the scan clock so the display never skips or doubles a tick.
        const arm = () => {
            const t = Date.now();
            setNow(t);
            const intoSecond = (((t - startMs) % 1000) + 1000) % 1000;
            timer = window.setTimeout(arm, 1000 - intoSecond + 20);
        };
        const onVisible = () => {
            if (document.visibilityState !== 'visible') return;
            window.clearTimeout(timer);
            arm();
        };
        timer = window.setTimeout(arm, 0);
        document.addEventListener('visibilitychange', onVisible);
        return () => {
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisible);
        };
    }, [live, startMs]);

    if (startMs === null) return null;
    if (live) return Math.max(0, Math.floor((now - startMs) / 1000));
    const endMs = toMs(endedAt);
    if (endMs !== null) return Math.max(0, Math.round((endMs - startMs) / 1000));
    return durationSeconds && durationSeconds > 0 ? Math.round(durationSeconds) : 0;
}
