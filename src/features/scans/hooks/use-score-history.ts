'use client';
// src/features/scans/hooks/use-score-history.ts
// Previous completed scans of the same target, as scored history entries. Reuses the existing
// scans list endpoint; each score comes from the report's own formula (computeScore).

import { useCallback, useEffect, useState } from 'react';
import { listScans } from '@/features/scans/services/scans.service';
import { computeScore } from '@/features/scans/lib/scan-metrics';
import { toHistoryEntry, type HistoryEntry } from '@/features/scans/lib/score-history';

/** Newest completed scans requested; leaves room for failed or unscorable ones to be skipped. */
const FETCH_LIMIT = 40;

export type ScoreHistoryState =
    | { status: 'loading' }
    | { status: 'error' }
    | { status: 'ready'; entries: HistoryEntry[] };

interface Options {
    targetId?: string | null;
    target: string;
    enabled: boolean;
}

export function useScoreHistory({ targetId, target, enabled }: Options): { state: ScoreHistoryState; retry: () => void } {
    const [attempt, setAttempt] = useState(0);
    // The result is tagged with the request it answers, so a changed target or a retry reads as loading.
    const [settled, setSettled] = useState<{ key: string; state: ScoreHistoryState } | null>(null);
    const key = `${targetId ?? ''}|${target}|${attempt}`;

    const retry = useCallback(() => setAttempt(n => n + 1), []);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;

        // Without a target id the server matches by substring, so keep exact host matches only.
        const sameTarget = (scanTarget: string) => !!targetId || scanTarget.toLowerCase() === target.toLowerCase();

        listScans({
            ...(targetId ? { target_id: targetId } : { target }),
            status: 'completed',
            sort_by: 'completed_at',
            sort_order: 'desc',
            limit: FETCH_LIMIT,
        })
            .then(({ items }) => {
                if (cancelled) return;
                const entries = items
                    .filter(scan => sameTarget(scan.target))
                    .map(scan => toHistoryEntry(scan, computeScore))
                    .filter((entry): entry is HistoryEntry => entry !== null);
                setSettled({ key, state: { status: 'ready', entries } });
            })
            .catch(() => {
                if (!cancelled) setSettled({ key, state: { status: 'error' } });
            });

        return () => {
            cancelled = true;
        };
    }, [key, targetId, target, enabled]);

    return { state: settled?.key === key ? settled.state : { status: 'loading' }, retry };
}
