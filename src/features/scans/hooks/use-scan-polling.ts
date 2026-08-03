// Path: src/features/scans/hooks/use-scan-polling.ts
// Moved from src/lib/hooks/useScanPolling.ts
// CHANGE: import ptkClient (replaces apiClient — same PTK backend)

import { useState, useEffect, useRef, useCallback } from 'react';
import { ptkClient as apiClient } from '@/lib/api/client';

export type ScanStatus =
    | 'queued'
    | 'initializing'
    | 'running'
    | 'cancelling'
    | 'completed'
    | 'failed'
    | 'cancelled'
    | 'timeout';

export type ToolStatus = 'done' | 'running' | 'pending' | 'failed' | 'timed_out' | 'cancelled';

export interface ScanProgress {
    current_tool?: string;
    completed_tools?: number;
    total_tools?: number;
    percent?: number;
    tool_statuses?: Record<string, ToolStatus>;
}

export interface ScanCapabilities {
    can_cancel:  boolean;
    can_retry:   boolean;
    is_terminal: boolean;
}

export interface ScanLinks {
    engagement_id?: string | null;
    bulk_scan_id?:  string | null;
    schedule_id?:   string | null;
    target_id?:     string | null;
}

export interface ScanStatusResponse {
    /** Canonical ID — prefer over scan_id */
    id?:               string;
    /** Backward-compat alias for id */
    scan_id?:          string;
    status:            ScanStatus;
    target:            string;
    tools?:            string[];
    tools_used?:       string[];
    started_at:        string;
    completed_at?:     string;
    duration_seconds?: number;
    findings_count?:   number;
    progress?:         number | ScanProgress | null;
    /** Top-level tool_statuses — prefer over progress.tool_statuses */
    tool_statuses?:    Record<string, ToolStatus>;
    /** Server-authoritative capability flags */
    capabilities?:     ScanCapabilities;
    links?:            ScanLinks;
    scan_mode?:        string | null;
    current_phase?:    number | null;
    phases?:           any[] | null;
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

/**
 * Resolve tool statuses. Prefers top-level tool_statuses (Sprint 4.6B contract),
 * falls back to progress.tool_statuses for backward compat.
 */
export function getToolStatuses(
    progress: ScanStatusResponse['progress'],
    topLevel?: Record<string, ToolStatus>,
): Record<string, ToolStatus> | undefined {
    if (topLevel) return topLevel;
    if (progress && typeof progress === 'object') {
        return (progress as ScanProgress).tool_statuses ?? undefined;
    }
    return undefined;
}

/** States where polling should continue — scan is not yet terminal. */
const ACTIVE_STATUSES = new Set<ScanStatus>(['queued', 'initializing', 'running', 'cancelling']);
/** States that terminate polling as successful completion. */
const COMPLETE_STATUSES = new Set<ScanStatus>(['completed']);
/** States that terminate polling as non-success. */
const FAILED_STATUSES = new Set<ScanStatus>(['failed', 'cancelled', 'timeout']);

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
            // Normalize — backend returns uppercase (COMPLETED/RUNNING/QUEUED/…)
            const data: ScanStatusResponse = {
                ...raw,
                status: (raw.status as string).toLowerCase() as ScanStatus,
            };
            setStatus(data.status);
            setScanData(data);
            setError(null);

            if (COMPLETE_STATUSES.has(data.status)) {
                stopPolling();
                setTimeout(() => onCompleteRef.current?.(data), 800);
            } else if (FAILED_STATUSES.has(data.status)) {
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
        isActive: status !== null && ACTIVE_STATUSES.has(status),
        startPolling,
        stopPolling,
        fetchStatus,
    };
}
