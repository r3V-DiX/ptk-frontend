'use client';
// Hook for fetching and caching asset intelligence data.

import { useState, useEffect, useCallback } from 'react';
import { ptkClient } from '@/lib/api/client';
import type { AssetIntelligenceProfile } from './types';

interface State {
    data:    AssetIntelligenceProfile | null;
    loading: boolean;
    error:   string | null;
}

export function useAssetIntelligence(targetId: string) {
    const [state, setState] = useState<State>({ data: null, loading: true, error: null });

    const fetch = useCallback(() => {
        let cancelled = false;
        ptkClient.get(`/api/v1/targets/${targetId}/intelligence`)
            .then(r => {
                if (!cancelled) setState({ data: r.data?.data ?? r.data, loading: false, error: null });
            })
            .catch(() => {
                if (!cancelled) setState({ data: null, loading: false, error: 'Failed to load asset intelligence' });
            });
        return () => { cancelled = true; };
    }, [targetId]);

    useEffect(() => fetch(), [fetch]);

    return { ...state, refetch: fetch };
}
