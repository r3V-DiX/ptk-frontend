'use client';
// Hook for fetching and caching asset intelligence data (FE-V2-TARGETS-1).

import { useState, useEffect, useCallback } from 'react';
import { targetsAPI } from '../services/targets.service';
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
        targetsAPI.getIntelligence(targetId)
            .then(data => {
                if (!cancelled) setState({ data, loading: false, error: null });
            })
            .catch(() => {
                if (!cancelled) setState({ data: null, loading: false, error: 'Failed to load asset intelligence' });
            });
        return () => { cancelled = true; };
    }, [targetId]);

    useEffect(() => fetch(), [fetch]);

    return { ...state, refetch: fetch };
}
