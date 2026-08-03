'use client';
// useTargetsGraph.ts — fetches the flat target list for the graph target picker

import { useState, useEffect } from 'react';
import { ptkClient } from '@/lib/api/client';

export interface TargetSummary {
    id:   string;
    host: string;
    name: string | null;
    stats?: { score: number; open_findings: number };
}

export function useAllTargetsGraph() {
    const [targets, setTargets] = useState<TargetSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [error,   setError]   = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;
        ptkClient.get('/api/v1/targets/', { params: { limit: 200 } })
            .then(r => {
                if (cancelled) return;
                const items: TargetSummary[] = r.data?.items ?? r.data ?? [];
                setTargets(items);
                setLoading(false);
            })
            .catch(() => {
                if (!cancelled) { setError('Failed to load targets'); setLoading(false); }
            });
        return () => { cancelled = true; };
    }, []);

    return { targets, loading, error };
}
