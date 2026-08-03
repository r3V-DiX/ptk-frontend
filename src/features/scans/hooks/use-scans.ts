// Path: src/features/scans/hooks/use-scans.ts
// Moved from src/lib/hooks/useScans.ts
// CHANGE: imports named functions from features service (not scansAPI object)

'use client';

import { useState, useCallback } from 'react';
import {
    createScan,
    getScan,
    listScans,
    deleteScan,
    Scan,
    CreateScanRequest,
    PaginatedScans,
} from '@/features/scans/services/scans.service';
import { extractApiError } from '@/lib/utils/api-error';

export function useScans() {
    const [scans, setScans] = useState<Scan[]>([]);
    const [selectedScan, setSelectedScan] = useState<Scan | null>(null);
    const [total, setTotal] = useState(0);
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchScans = useCallback(async (page = 0, size = 20) => {
        setIsLoading(true);
        setError(null);
        try {
            // FIX: ensure correct page/size parameters
            const offset = page * size;

            const data: PaginatedScans = await listScans({
                offset,
                limit: size
            });
            const items = (data as any).scans ?? (data as any).items ?? [];
            setScans(Array.isArray(items) ? items : []);
            setTotal((data as any).total ?? 0);
            return data;
        } catch (err: unknown) {
            const msg = extractApiError(err, 'Failed to fetch scans');
            setError(msg);
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const fetchScan = useCallback(async (scanId: string) => {
        setIsLoading(true);
        setError(null);
        try {
            const scan = await getScan(scanId);
            setSelectedScan(scan);
            return scan;
        } catch (err: unknown) {
            setError(extractApiError(err, 'Failed to fetch scan'));
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleCreateScan = useCallback(async (data: CreateScanRequest) => {
        setIsLoading(true);
        setError(null);
        try {
            const scan = await createScan(data);
            setScans(prev => [scan, ...prev]);
            return scan;
        } catch (err: unknown) {
            setError(extractApiError(err, 'Failed to create scan'));
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, []);

    const handleDeleteScan = useCallback(async (scanId: string) => {
        setIsLoading(true);
        setError(null);
        try {
            await deleteScan(scanId);
            // FIX: remove scan_id fallback
            setScans(prev => prev.filter(s => s.id !== scanId));
            setTotal(prev => prev - 1);
        } catch (err: unknown) {
            setError(extractApiError(err, 'Failed to delete scan'));
            throw err;
        } finally {
            setIsLoading(false);
        }
    }, []);

    return {
        scans,
        selectedScan,
        total,
        isLoading,
        error,
        setError,
        fetchScans,
        fetchScan,
        createScan: handleCreateScan,
        deleteScan: handleDeleteScan,
    };
}