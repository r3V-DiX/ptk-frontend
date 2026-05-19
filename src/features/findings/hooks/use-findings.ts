'use client';
// src/features/findings/hooks/use-findings.ts

import { useState, useCallback, useEffect, useRef } from 'react';
import {
    findingsAPI,
    FindingsFilters,
    UpdateFindingPayload,
} from '@/features/findings/services/findings.service';
import type { Finding, PaginatedFindings } from '@/lib/types';

const PAGE_SIZE = 25;

export function useFindings(initialFilters?: FindingsFilters) {
    const [findings,  setFindings]  = useState<Finding[]>([]);
    const [loading,   setLoading]   = useState(false);
    const [error,     setError]     = useState<string | null>(null);
    const [total,     setTotal]     = useState(0);
    const [filters,   setFilters]   = useState<FindingsFilters>(initialFilters || {});
    const [page,      setPage]      = useState(0);

    // ── Bug 1 fix ─────────────────────────────────────────────────────────────
    // Store initialFilters in a ref so the mount effect always has the original
    // value, regardless of what state survived a Next.js soft navigation.
    const initialFiltersRef = useRef<FindingsFilters>(initialFilters || {});

    const fetchFindings = useCallback(async (
        overrideFilters?: FindingsFilters,
        overridePage?:    number,
    ): Promise<PaginatedFindings | null> => {
        setLoading(true);
        setError(null);
        try {
            const activeFilters = overrideFilters ?? filters;
            const activePage    = overridePage    ?? page;
            const data = await findingsAPI.list({
                ...activeFilters,
                offset: activePage * PAGE_SIZE,
                limit:  PAGE_SIZE,
            });
            // ptkClient interceptor already flattened { success, data, meta } → { items, total, ... }
            setFindings(data.items ?? []);
            setTotal(data.total ?? 0);
            return data;
        } catch (err: any) {
            const msg = err?.error?.message || err?.message || 'Failed to fetch findings';
            setError(msg);
            setFindings([]);
            return null;
        } finally {
            setLoading(false);
        }
    }, [filters, page]);

    const fetchByScan = useCallback(async (scanId: string) => {
        setLoading(true);
        setError(null);
        try {
            const list = await findingsAPI.getByScan(scanId);
            setFindings(list);
            setTotal(list.length);
            return list;
        } catch (err: any) {
            setError(err?.error?.message || err?.message || 'Failed to fetch findings');
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    // ── Bug 2 fix ─────────────────────────────────────────────────────────────
    // updateFinding patches the finding in local state immediately so it stays
    // visible with the updated status badge. It does NOT re-fetch or re-filter.
    // The finding only leaves the list on the next explicit filter change or refresh.
    const updateFinding = useCallback(async (
        id:      string,
        payload: UpdateFindingPayload,
    ) => {
        try {
            const updated = await findingsAPI.update(id, payload);
            // Patch in place — keep the row visible, just update its data
            setFindings(prev => prev.map(f =>
                String(f.id) === String(updated.id) ? { ...f, ...updated } : f
            ));
            return { success: true, finding: updated };
        } catch (err: any) {
            return {
                success: false,
                error: err?.error?.message || err?.message || 'Failed to update finding',
            };
        }
    }, []);

    const applyFilters = useCallback((newFilters: FindingsFilters) => {
        setFilters(newFilters);
        setPage(0);
        fetchFindings(newFilters, 0);
    }, [fetchFindings]);

    const clearFilters = useCallback(() => {
        setFilters({});
        setPage(0);
        fetchFindings({}, 0);
    }, [fetchFindings]);

    const goToPage = useCallback((newPage: number) => {
        setPage(newPage);
        fetchFindings(undefined, newPage);
    }, [fetchFindings]);

    // ── Bug 1 fix ─────────────────────────────────────────────────────────────
    // Always fetch with the original initialFilters on mount — never rely on
    // whatever filters/page state survived from a previous page via soft nav.
    useEffect(() => {
        const clean = initialFiltersRef.current;
        setFilters(clean);
        setPage(0);
        fetchFindings(clean, 0);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const patchLocalFinding = useCallback((id: string, patch: Partial<Finding>) => {
        setFindings(prev => prev.map(f => String(f.id) === String(id) ? { ...f, ...patch } : f));
    }, []);

    return {
        findings,
        loading,
        error,
        total,
        filters,
        fetchFindings,
        fetchByScan,
        updateFinding,
        patchLocalFinding,
        applyFilters,
        clearFilters,
        page,
        totalPages: Math.ceil(total / PAGE_SIZE),
        pageSize:   PAGE_SIZE,
        goToPage,
        setError,
    };
}