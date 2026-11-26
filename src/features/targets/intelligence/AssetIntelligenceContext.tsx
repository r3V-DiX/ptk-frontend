'use client';
// AssetIntelligenceContext.tsx
// Page-level store for data that several Target Details tabs read:
//   • the /intelligence profile (Overview, Attack Surface, Intelligence, Scans & Timeline)
//   • the on-demand AI Summary (generated once, kept while the user switches tabs)
//
// Mount <AssetIntelligenceProvider key={targetId}> once on the page. Consumers use
// useAssetIntelligence / useAssetAISummary exactly as before; without a provider they
// fall back to their own local fetch/state, so the components still work standalone.

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { targetsAPI } from '../services/targets.service';
import { extractApiError } from '@/lib/utils/api-error';
import type { AssetIntelligenceProfile, AssetAISummary } from './types';

// ── Public state shapes ───────────────────────────────────────────────────────

export interface IntelligenceState {
    data:    AssetIntelligenceProfile | null;
    loading: boolean;
    error:   string | null;
    refetch: () => void;
}

export interface AISummaryState {
    data:       AssetAISummary | null;
    loading:    boolean;
    error:      string | null;
    generate:   () => void;
    regenerate: () => void;
}

// ── Error mapper (AI Summary) ─────────────────────────────────────────────────

export function mapAISummaryError(e: unknown): string {
    // ptkClient normalizes errors: status at err.error.status_code, detail at err.error.detail
    const ax = e as {
        error?:    { status_code?: number; detail?: string };
        response?: { status?: number; data?: { detail?: string } };
    } | null;
    const status = ax?.error?.status_code ?? ax?.response?.status ?? 0;
    const detail = ax?.error?.detail ?? ax?.response?.data?.detail ?? '';
    if (status === 403) return 'AI summary is not available on your plan. Contact your admin to enable it.';
    if (status === 429 || detail?.toLowerCase().includes('quota')) return 'Daily AI quota reached. Try again tomorrow.';
    if (status === 503) return 'AI service timed out. Please try again.';
    if (detail) return detail;
    return extractApiError(e, 'Failed to generate. Please try again.');
}

// ── Underlying state hooks ────────────────────────────────────────────────────

function useIntelligenceFetch(targetId: string, enabled: boolean): IntelligenceState {
    const [state, setState] = useState<Pick<IntelligenceState, 'data' | 'loading' | 'error'>>({
        data: null, loading: enabled, error: null,
    });
    const [nonce, setNonce] = useState(0);

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;
        targetsAPI.getIntelligence(targetId)
            .then(data => {
                if (!cancelled) setState({ data, loading: false, error: null });
            })
            .catch(() => {
                if (!cancelled) setState({ data: null, loading: false, error: 'Failed to load asset intelligence' });
            });
        return () => { cancelled = true; };
    }, [targetId, enabled, nonce]);

    const refetch = useCallback(() => {
        setState(prev => ({ ...prev, loading: true, error: null }));
        setNonce(n => n + 1);
    }, []);

    return useMemo(() => ({ ...state, refetch }), [state, refetch]);
}

function useAISummaryState(targetId: string): AISummaryState {
    const [data,    setData]    = useState<AssetAISummary | null>(null);
    const [loading, setLoading] = useState(false);
    const [error,   setError]   = useState<string | null>(null);

    const generate = useCallback(async () => {
        setLoading(true);
        setError(null);
        try {
            const payload = await targetsAPI.getAISummary(targetId);
            setData(payload as AssetAISummary);
        } catch (e) {
            setError(mapAISummaryError(e));
        } finally {
            setLoading(false);
        }
    }, [targetId]);

    const regenerate = useCallback(() => { setData(null); void generate(); }, [generate]);

    const generateVoid = useCallback(() => { void generate(); }, [generate]);

    return useMemo(
        () => ({ data, loading, error, generate: generateVoid, regenerate }),
        [data, loading, error, generateVoid, regenerate],
    );
}

// ── Context + provider ────────────────────────────────────────────────────────

interface ContextValue {
    targetId:  string;
    intel:     IntelligenceState;
    aiSummary: AISummaryState;
}

const AssetIntelligenceCtx = createContext<ContextValue | null>(null);

export function AssetIntelligenceProvider({ targetId, children }: { targetId: string; children: React.ReactNode }) {
    const intel     = useIntelligenceFetch(targetId, true);
    const aiSummary = useAISummaryState(targetId);
    const value = useMemo<ContextValue>(
        () => ({ targetId, intel, aiSummary }),
        [targetId, intel, aiSummary],
    );
    return <AssetIntelligenceCtx.Provider value={value}>{children}</AssetIntelligenceCtx.Provider>;
}

// ── Consumer hooks ────────────────────────────────────────────────────────────

/** Shared /intelligence profile. One request per page when a provider is mounted. */
export function useAssetIntelligence(targetId: string): IntelligenceState {
    const ctx = useContext(AssetIntelligenceCtx);
    const local = useIntelligenceFetch(targetId, !(ctx !== null && ctx.targetId === targetId));
    return ctx !== null && ctx.targetId === targetId ? ctx.intel : local;
}

/** Shared AI Summary state. Survives tab switches when a provider is mounted. */
export function useAssetAISummary(targetId: string): AISummaryState {
    const ctx = useContext(AssetIntelligenceCtx);
    const local = useAISummaryState(targetId);
    return ctx !== null && ctx.targetId === targetId ? ctx.aiSummary : local;
}
