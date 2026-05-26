// Path: src/features/scans/hooks/use-scan-polling.ts
// Moved from src/lib/hooks/useScanPolling.ts
// CHANGE: import ptkClient (replaces apiClient — same PTK backend)

import { useState, useEffect, useRef, useCallback } from 'react';
import { ptkClient as apiClient } from '@/lib/api/client';

export type ScanStatus = 'queued' | 'running' | 'completed' | 'failed' | 'cancelled';

export type ToolStatus = 'done' | 'running' | 'pending' | 'failed' | 'timed_out';

export interface ScanProgress {
    current_tool?: string;
    completed_tools?: number;
    total_tools?: number;
    percent?: number;
    tool_statuses?: Record<string, ToolStatus>;
}

export interface ScanStatusResponse {
    scan_id: string;
    status: ScanStatus;
    target: string;
    tools_used: string[];
    started_at: string;
    completed_at?: string;
    duration_seconds?: number;
    findings_count?: number;
    progress?: number | ScanProgress | null;
    scan_mode?: string | null;
    current_phase?: number | null;
    phases?: any[] | null;
}

export function resolveProgress(progress: ScanStatusResponse['progress']): number | undefined {
    if (progress === null || progress === undefined) return undefined;
    if (typeof progress === 'number') return progress;
    if (typeof progress === 'object') {
        if (typeof progress.percent === 'number') return progress.percent;
        if (
            typeof progress.completed_tools === 'number' &&
            typeof progress.total_tools === 'number' &&
            progress.total_tools > 0
        ) {
            return Math.round((progress.completed_tools / progress.total_tools) * 100);
        }
    }
    return undefined;
}

export function getCurrentTool(progress: ScanStatusResponse['progress']): string | undefined {
    if (progress && typeof progress === 'object') {
        return (progress as ScanProgress).current_tool ?? undefined;
    }
    return undefined;
}

export function getToolStatuses(progress: ScanStatusResponse['progress']): Record<string, ToolStatus> | undefined {
    if (progress && typeof progress === 'object') {
        return (progress as ScanProgress).tool_statuses ?? undefined;
    }
    return undefined;
}

interface UseScanPollingOptions {
    scanId: string | null;
    intervalMs?: number;
    onComplete?: (scan: ScanStatusResponse) => void;
    onFailed?: (scan: ScanStatusResponse) => void;
}

export function useScanPolling({
    scanId,
    intervalMs = 3000,
    onComplete,
    onFailed,
}: UseScanPollingOptions) {
    const [status, setStatus] = useState<ScanStatus | null>(null);
    const [scanData, setScanData] = useState<ScanStatusResponse | null>(null);
    const [error, setError] = useState<string | null>(null);

    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const activeRef = useRef(false);
    const onCompleteRef = useRef(onComplete);
    const onFailedRef = useRef(onFailed);

    useEffect(() => { onCompleteRef.current = onComplete; }, [onComplete]);
    useEffect(() => { onFailedRef.current = onFailed; }, [onFailed]);

    const stopPolling = useCallback(() => {
        if (intervalRef.current) {
            clearInterval(intervalRef.current);
            intervalRef.current = null;
        }
        activeRef.current = false;
    }, []);

    const fetchStatus = useCallback(async () => {
        if (!scanId) return;
        try {
            const res = await apiClient.get(`/api/v1/scans/${scanId}/status`);
            const raw: ScanStatusResponse = res.data;
            // Normalize — backend returns uppercase COMPLETED/RUNNING/QUEUED
            const data = {
                ...raw,
                status: (raw.status as string).toLowerCase() as ScanStatus,
            };
            setStatus(data.status);
            setScanData(data);
            setError(null);

            if (data.status === 'completed') {
                stopPolling();
                setTimeout(() => onCompleteRef.current?.(data), 800);
            } else if (data.status === 'failed' || data.status === 'cancelled') {
                stopPolling();
                setTimeout(() => onFailedRef.current?.(data), 200);
            }
        } catch (err: unknown) {
            setError(err instanceof Error ? err.message : 'Failed to fetch scan status');
        }
    }, [scanId, stopPolling]);

    const startPolling = useCallback(() => {
        if (activeRef.current || !scanId) return;
        activeRef.current = true;
        fetchStatus();
        intervalRef.current = setInterval(fetchStatus, intervalMs);
    }, [scanId, intervalMs, fetchStatus]);

    useEffect(() => {
        if (scanId) startPolling();
        return () => stopPolling();
    }, [scanId]); // eslint-disable-line react-hooks/exhaustive-deps

    return {
        status,
        scanData,
        error,
        isPolling: activeRef.current,
        isActive: status === 'queued' || status === 'running',
        startPolling,
        stopPolling,
        fetchStatus,
    };
}