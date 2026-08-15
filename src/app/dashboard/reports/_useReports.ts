'use client';

import { useState, useEffect, useCallback } from 'react';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import type { Scan, BulkScan } from './shared';

const SCAN_LIMIT = 100;
const BULK_LIMIT = 50;

export interface UseReportsReturn {
    scans: Scan[];
    bulkScans: BulkScan[];
    loading: boolean;
    loadingMore: boolean;
    refreshing: boolean;
    hasMore: boolean;
    error: boolean;
    refresh: () => Promise<void>;
    loadMore: () => Promise<void>;
    toastMsg: { msg: string; type: 'success' | 'error' } | null;
    clearToast: () => void;
}

export function useReports(): UseReportsReturn {
    const [scans, setScans]           = useState<Scan[]>([]);
    const [bulkScans, setBulkScans]   = useState<BulkScan[]>([]);
    const [loading, setLoading]       = useState(true);
    const [loadingMore, setLoadingMore] = useState(false);
    const [refreshing, setRefreshing] = useState(false);
    const [scanOffset, setScanOffset] = useState(0);
    const [bulkOffset, setBulkOffset] = useState(0);
    const [hasMoreScans, setHasMoreScans] = useState(false);
    const [hasMoreBulk, setHasMoreBulk]   = useState(false);
    const [error, setError] = useState(false);
    const [toastMsg, setToastMsg] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);

    const { user, hasFeature } = useAuth();
    // bulk_scans is a gated feature — only fetch/merge bulk reports when enabled.
    const canBulk = user?.role === 'ADMIN' || hasFeature('bulk_scans');

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToastMsg({ msg, type });
        setTimeout(() => setToastMsg(null), 3200);
    };

    const fetchAll = useCallback(async () => {
        try {
            // bulk-scans 403s when the feature is disabled — catch it so it
            // never takes down the whole reports list, and skip the call entirely
            // when the user doesn't have the feature.
            const bulkReq = canBulk
                ? ptkClient.get('/api/v1/bulk-scans', { params: { limit: BULK_LIMIT, offset: 0 } }).catch(() => null)
                : Promise.resolve(null);
            const [scansRes, bulkRes] = await Promise.all([
                ptkClient.get('/api/v2/scans', { params: { limit: SCAN_LIMIT, offset: 0, status: 'completed' } }),
                bulkReq,
            ]);

            const scanData = scansRes.data;
            const scanList: Scan[] = Array.isArray(scanData?.data) ? scanData.data : Array.isArray(scanData) ? scanData : scanData?.items ?? scanData?.scans ?? [];
            const scanTotal: number = scanData?.meta?.pagination?.total ?? scanData?.total ?? scanList.length;
            setScans(scanList.filter((s: Scan) => s.status?.toLowerCase() === 'completed'));
            setScanOffset(SCAN_LIMIT);
            setHasMoreScans(scanTotal > SCAN_LIMIT);

            if (bulkRes) {
                const bulkData = bulkRes.data;
                const bulkList: BulkScan[] = Array.isArray(bulkData) ? bulkData : bulkData?.items ?? bulkData?.bulk_scans ?? [];
                const bulkTotal: number = bulkData?.total ?? bulkList.length;
                setBulkScans(bulkList.filter((b: BulkScan) => b.status?.toLowerCase() === 'completed'));
                setBulkOffset(BULK_LIMIT);
                setHasMoreBulk(bulkTotal > BULK_LIMIT);
            } else {
                setBulkScans([]);
                setBulkOffset(BULK_LIMIT);
                setHasMoreBulk(false);
            }
        } catch {
            setError(true);
            showToast('Failed to load reports', 'error');
        } finally {
            setLoading(false);
        }
    }, [canBulk]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const refresh = async () => {
        setRefreshing(true);
        setLoading(true);
        setError(false);
        await fetchAll();
        setRefreshing(false);
    };

    const loadMore = async () => {
        setLoadingMore(true);
        try {
            const reqs: Promise<unknown>[] = [];
            if (hasMoreScans) reqs.push(ptkClient.get('/api/v2/scans', { params: { limit: SCAN_LIMIT, offset: scanOffset, status: 'completed' } }));
            if (canBulk && hasMoreBulk) reqs.push(ptkClient.get('/api/v1/bulk-scans', { params: { limit: BULK_LIMIT, offset: bulkOffset } }));
            const results = await Promise.all(reqs);
            let ri = 0;
            if (hasMoreScans) {
                const r = results[ri++] as { data: Record<string, unknown> };
                const d = r.data;
                const list: Scan[] = Array.isArray(d?.data) ? d.data as Scan[] : Array.isArray(d) ? d as Scan[] : (d?.items ?? d?.scans ?? []) as Scan[];
                const total: number = ((d?.meta as any)?.pagination?.total as number) ?? (d?.total as number) ?? 0;
                setScans(prev => [...prev, ...list.filter((s: Scan) => s.status?.toLowerCase() === 'completed')]);
                setScanOffset(o => o + SCAN_LIMIT);
                setHasMoreScans(scanOffset + SCAN_LIMIT < total);
            }
            if (canBulk && hasMoreBulk) {
                const r = results[ri++] as { data: Record<string, unknown> };
                const d = r.data;
                const list: BulkScan[] = Array.isArray(d) ? d as BulkScan[] : (d?.items ?? d?.bulk_scans ?? []) as BulkScan[];
                const total: number = (d?.total as number) ?? 0;
                setBulkScans(prev => [...prev, ...list.filter((b: BulkScan) => b.status?.toLowerCase() === 'completed')]);
                setBulkOffset(o => o + BULK_LIMIT);
                setHasMoreBulk(bulkOffset + BULK_LIMIT < total);
            }
        } catch {
            showToast('Failed to load more', 'error');
        } finally {
            setLoadingMore(false);
        }
    };

    return {
        scans, bulkScans, loading, loadingMore, refreshing,
        hasMore: hasMoreScans || hasMoreBulk,
        error,
        refresh, loadMore,
        toastMsg, clearToast: () => setToastMsg(null),
    };
}
