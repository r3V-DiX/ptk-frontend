'use client';
// src/features/scans/hooks/use-new-finding-ids.ts
// Ids of findings that arrived while the user was watching. The first loaded list is the baseline,
// so opening a scan that already has findings never marks them all "NEW".

import { useEffect, useRef, useState } from 'react';
import type { Finding } from '@/features/findings/services/findings.service';

const NEW_BADGE_MS = 6000;

export function useNewFindingIds(findings: readonly Finding[], baselineReady: boolean): ReadonlySet<string> {
    const seen = useRef<Set<string> | null>(null);
    const timers = useRef<Set<number>>(new Set());
    const [fresh, setFresh] = useState<ReadonlySet<string>>(new Set());

    useEffect(() => {
        if (!baselineReady) return;
        if (seen.current === null) {
            seen.current = new Set(findings.map(finding => finding.id));
            return;
        }
        const arrived = findings.filter(finding => !seen.current?.has(finding.id)).map(finding => finding.id);
        if (arrived.length === 0) return;
        arrived.forEach(id => seen.current?.add(id));
        setFresh(previous => new Set([...previous, ...arrived]));
        const timer = window.setTimeout(() => {
            timers.current.delete(timer);
            setFresh(previous => {
                const next = new Set(previous);
                arrived.forEach(id => next.delete(id));
                return next;
            });
        }, NEW_BADGE_MS);
        timers.current.add(timer);
    }, [findings, baselineReady]);

    useEffect(() => {
        const pending = timers.current;
        return () => pending.forEach(timer => window.clearTimeout(timer));
    }, []);

    return fresh;
}
