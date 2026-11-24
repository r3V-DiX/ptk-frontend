// Path: src/features/scans/hooks/use-scan-polling.ts
// Moved from src/lib/hooks/useScanPolling.ts
// CHANGE: import ptkClient (replaces apiClient — same PTK backend)

import { useState, useEffect, useRef, useCallback } from 'react';
import { ptkClient as apiClient } from '@/lib/api/client';
import { useWebSocket } from '@/contexts/websocket-context';
import { extractApiError } from '@/lib/utils/api-error';

export type ScanStatus =
    | 'queued'
    | 'initializing'
    | 'running'
    | 'merging'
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
    error?:            string | null;
    tool_errors?:      Record<string, string> | null;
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
const ACTIVE_STATUSES = new Set<ScanStatus>(['queued', 'initializing', 'running', 'merging', 'cancelling']);
/** States that terminate polling as successful completion. */
const COMPLETE_STATUSES = new Set<ScanStatus>(['completed']);
/** States that terminate polling as non-success. */
const FAILED_STATUSES = new Set<ScanStatus>(['failed', 'cancelled', 'timeout']);

/** True only while a scan is genuinely in progress — drives every loader/animation. */
export function isLiveScanStatus(status: string | null | undefined): boolean {
    return !!status && ACTIVE_STATUSES.has(status as ScanStatus);
}

/** Lifecycle order. A response that would move a scan backwards is stale and must be ignored. */
const STATUS_RANK: Record<ScanStatus, number> = {
    queued: 0,
    initializing: 1,
    running: 2,
    merging: 3,
    cancelling: 4,
    completed: 5,
    failed: 5,
    cancelled: 5,
    timeout: 5,
};

/** Returns true when `next` may replace `current` (same stage or forward). */
export function isForwardStatus(current: ScanStatus | null, next: ScanStatus): boolean {
    if (current === null) return true;
    const cur = STATUS_RANK[current];
    const nxt = STATUS_RANK[next];
    if (cur === undefined || nxt === undefined) return true;
    return nxt >= cur;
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

    const { subscribe, isConnected } = useWebSocket();

    const intervalRef = useRef<NodeJS.Timeout | null>(null);
    const activeRef = useRef(false);
    const onCompleteRef = useRef(onComplete);
    const onFailedRef = useRef(onFailed);
    const terminalFiredRef = useRef(false);
    // Highest lifecycle status accepted so far — stale poll/WS responses are dropped.
    const lastStatusRef = useRef<ScanStatus | null>(null);

    useEffect(() => {
        // Reset terminal callback guard when tracking a new scan
        terminalFiredRef.current = false;
        lastStatusRef.current = null;
    }, [scanId]);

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
            const res = await apiClient.get(`/api/v2/scans/${scanId}/status`);
            const raw = res.data?.data ?? res.data;
            // Normalize — backend returns uppercase (COMPLETED/RUNNING/QUEUED/…)
            const data: ScanStatusResponse = {
                ...raw,
                status: (raw.status as string).toLowerCase() as ScanStatus,
            };
            if (!isForwardStatus(lastStatusRef.current, data.status)) return;
            lastStatusRef.current = data.status;
            setStatus(data.status);
            setScanData(data);
            setError(null);

            if (COMPLETE_STATUSES.has(data.status)) {
                stopPolling();
                if (!terminalFiredRef.current) {
                    terminalFiredRef.current = true;
                    setTimeout(() => onCompleteRef.current?.(data), 800);
                }
            } else if (FAILED_STATUSES.has(data.status)) {
                stopPolling();
                if (!terminalFiredRef.current) {
                    terminalFiredRef.current = true;
                    setTimeout(() => onFailedRef.current?.(data), 200);
                }
            }
        } catch (err: unknown) {
            setError(extractApiError(err, 'Failed to fetch scan status'));
            // Scan is gone or inaccessible — retrying can never succeed, so stop instead of spinning forever.
            const code = (err as any)?.error?.status_code ?? (err as any)?.response?.status ?? 0;
            if (code === 404 || code === 403) stopPolling();
        }
    }, [scanId, stopPolling]);

    // WebSocket real-time progress subscription
    useEffect(() => {
        if (!scanId) return;

        const unsubscribe = subscribe(`scan:${scanId}`, (payload: any) => {
            if (!payload) return;
            const data = payload.data !== undefined ? payload.data : payload;
            const rawStatus = data.status ?? data.state;
            if (!rawStatus) return;

            const normalizedStatus = (rawStatus as string).toLowerCase() as ScanStatus;
            if (!isForwardStatus(lastStatusRef.current, normalizedStatus)) return;
            lastStatusRef.current = normalizedStatus;

            setScanData((prev) => {
                const next: ScanStatusResponse = {
                    ...(prev || ({} as ScanStatusResponse)),
                    ...data,
                    id: data.id || data.scan_id || prev?.id || scanId,
                    scan_id: data.scan_id || data.id || prev?.scan_id || scanId,
                    status: normalizedStatus,
                    target: data.target ?? prev?.target ?? '',
                    started_at: data.started_at ?? prev?.started_at ?? '',
                    completed_at: data.completed_at ?? prev?.completed_at,
                    findings_count: data.findings_count ?? prev?.findings_count,
                    tool_statuses: data.tool_statuses || prev?.tool_statuses,
                    progress: data.progress ?? (
                        data.progress_percent !== undefined
                            ? {
                                percent: data.progress_percent,
                                current_tool: data.current_tool,
                                completed_tools: data.completed_tools,
                                total_tools: data.total_tools,
                                tool_statuses: data.tool_statuses || prev?.tool_statuses,
                              }
                            : prev?.progress
                    ),
                    error: data.error ?? prev?.error,
                    tool_errors: data.tool_errors ?? prev?.tool_errors,
                };
                return next;
            });

            setStatus(normalizedStatus);
            setError(null);

            if (COMPLETE_STATUSES.has(normalizedStatus)) {
                stopPolling();
                if (!terminalFiredRef.current) {
                    terminalFiredRef.current = true;
                    setTimeout(() => onCompleteRef.current?.(data), 800);
                }
            } else if (FAILED_STATUSES.has(normalizedStatus)) {
                stopPolling();
                if (!terminalFiredRef.current) {
                    terminalFiredRef.current = true;
                    setTimeout(() => onFailedRef.current?.(data), 200);
                }
            }
        });

        return () => {
            unsubscribe();
        };
    }, [scanId, subscribe, stopPolling]);

    // Tab visibility wake-up: re-sync status when user returns to backgrounded tab
    useEffect(() => {
        const handleVisibilityChange = () => {
            if (typeof document !== 'undefined' && document.visibilityState === 'visible' && scanId && !terminalFiredRef.current) {
                fetchStatus();
            }
        };
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', handleVisibilityChange);
            return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
        }
    }, [scanId, fetchStatus]);

    const startPolling = useCallback(() => {
        if (activeRef.current || !scanId) return;
        activeRef.current = true;
        fetchStatus();

        // When WebSocket is connected, live progress is streamed over WS (scan:${scanId}).
        // Only run the recurring polling timer if WebSocket is offline/disconnected.
        // While connected, keep a slow safety-net poll so a missed terminal WS event
        // (dropped message, reconnect gap) can never leave the UI loading forever.
        intervalRef.current = setInterval(fetchStatus, isConnected ? Math.max(intervalMs * 4, 12000) : intervalMs);
    }, [scanId, intervalMs, isConnected, fetchStatus]);

    useEffect(() => {
        if (scanId) {
            stopPolling();
            startPolling();
        }
        return () => stopPolling();
    }, [scanId, isConnected, startPolling, stopPolling]);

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
