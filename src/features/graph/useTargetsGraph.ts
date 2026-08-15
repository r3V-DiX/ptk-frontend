'use client';
// useTargetsGraph.ts — fetches the flat target list for the graph target picker (FE-V2-TARGETS-1)

import { useState, useEffect } from 'react';
import { targetsAPI } from '@/features/targets/services/targets.service';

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
        targetsAPI.list({ limit: 200 })
            .then(res => {
                if (cancelled) return;
                const items = (res.items || []) as unknown as TargetSummary[];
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
