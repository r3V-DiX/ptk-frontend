'use client';
// src/app/dashboard/scans/bulk/[id]/use-bulk-scan.ts
// Data for the Bulk Scan page: the bulk record, every child scan, the findings, and a 4s status poll
// that refetches only when something changed.

import { useCallback, useEffect, useRef, useState } from 'react';
import { bulkScansAPI, type ChildScanSummary } from '@/features/bulk-scans/services/bulk-scans.service';
import type { Finding } from '@/features/findings/services/findings.service';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { isActiveBulkStatus, isChildLive, type BulkDetail } from './bulk-scan-model';

/** Poll cadence by how long the page has been open: fast at the start, then easing back to the steady interval. */
const POLL_FAST_MS = 1000;
const POLL_WARM_MS = 2000;
const POLL_STEADY_MS = 4000;
const FAST_WINDOW_MS = 15_000;
const WARM_WINDOW_MS = 60_000;
/** While children are still being created, keep the fast cadence for at most this long. */
const CHILDREN_WINDOW_MS = 30_000;
/** Above this many targets the child list is too heavy to refetch every second. */
const FAST_REFRESH_MAX_TARGETS = 100;
/** Every Nth poll refetches the bulk even when the counters did not move, so child statuses keep up. */
const FULL_REFRESH_EVERY = 2;
/** Findings are refetched when their total moves, and at least this often. */
const FINDINGS_REFRESH_EVERY = 5;
/** Bulk scans hold at most 500 targets, which is also the `/scans` page maximum. */
const CHILD_PAGE = 500;
/** Backend maximum for the findings endpoint. */
const FINDINGS_PAGE = 1000;

function statusOf(err: unknown): number {
    const e = err as { error?: { status_code?: number }; response?: { status?: number } } | null;
    return e?.error?.status_code ?? e?.response?.status ?? 0;
}

const byId = (a: ChildScanSummary, b: ChildScanSummary) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);

type BulkResult =
    | { ok: true; detail: BulkDetail; kids: ChildScanSummary[] | null }
    | { ok: false; status: number };

type FindingsResult = { ok: true; items: Finding[]; total: number } | { ok: false; message: string };

async function requestBulk(bulkId: string): Promise<BulkResult> {
    try {
        const [detail, kids] = await Promise.all([
            bulkScansAPI.getById(bulkId, 1),
            bulkScansAPI.getScans(bulkId, { limit: CHILD_PAGE }).catch((err: unknown) => {
                logger.warn('[BulkScan] Child scans failed to load', { bulkId, status: statusOf(err) });
                return null;
            }),
        ]);
        return { ok: true, detail: detail as BulkDetail, kids: kids ? [...kids.items].sort(byId) : null };
    } catch (err: unknown) {
        return { ok: false, status: statusOf(err) };
    }
}

async function requestFindings(bulkId: string, offset: number): Promise<FindingsResult> {
    try {
        const res = await bulkScansAPI.getFindings(bulkId, { limit: FINDINGS_PAGE, offset });
        return { ok: true, items: res.items, total: res.total };
    } catch (err: unknown) {
        const message = extractApiError(err, 'Failed to load batch findings');
        logger.error('[BulkScan] Failed to fetch findings', { bulkId, error: message });
        return { ok: false, message };
    }
}

export function useBulkScan(bulkId: string) {
    const [bulk, setBulk] = useState<BulkDetail | null>(null);
    const [children, setChildren] = useState<ChildScanSummary[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [findings, setFindings] = useState<Finding[]>([]);
    const [findingsTotal, setFindingsTotal] = useState(0);
    const [findingsReady, setFindingsReady] = useState(false);
    const [findingsLoading, setFindingsLoading] = useState(false);
    const [findingsError, setFindingsError] = useState(false);
    /** When the page opened; the poll cadence eases off from here. */
    const openedAt = useRef(0);
    /** Bumps after every successful refresh; drives lazy per-child detail refetches. */
    const [refreshCount, setRefreshCount] = useState(0);

    const applyBulk = useCallback((result: BulkResult) => {
        setLoading(false);
        if (result.ok) {
            setBulk(result.detail);
            if (result.kids) setChildren(result.kids);
            setFetchError(null);
            setRefreshCount(count => count + 1);
        } else if (result.status === 404) setBulk(null);
        else if (result.status === 403) setFetchError('You do not have permission to view this bulk scan.');
        else if (result.status >= 500) setFetchError('A server error occurred while loading this scan. Please try again.');
        else setFetchError('Unable to load this bulk scan. Please check your connection.');
    }, []);

    const applyFindings = useCallback((result: FindingsResult, append: boolean) => {
        setFindingsLoading(false);
        if (!result.ok) {
            setFindingsError(true);
            return;
        }
        setFindings(previous => {
            if (!append) return result.items;
            const known = new Set(previous.map(finding => finding.id));
            return [...previous, ...result.items.filter(finding => !known.has(finding.id))];
        });
        setFindingsTotal(result.total);
        setFindingsError(false);
        setFindingsReady(true);
    }, []);

    const fetchBulk = useCallback(() => requestBulk(bulkId).then(applyBulk), [bulkId, applyBulk]);
    const loadFindings = useCallback(() => requestFindings(bulkId, 0).then(result => applyFindings(result, false)), [bulkId, applyFindings]);

    /** Same as `loadFindings` but shows the refresh spinner; for user actions and polling. */
    const fetchFindings = useCallback(() => {
        setFindingsLoading(true);
        return loadFindings();
    }, [loadFindings]);

    const loadMoreFindings = useCallback(() => {
        setFindingsLoading(true);
        return requestFindings(bulkId, findings.length).then(result => applyFindings(result, true));
    }, [bulkId, findings.length, applyFindings]);

    const replaceFinding = useCallback((updated: Finding) => {
        setFindings(previous => previous.map(finding => (finding.id === updated.id ? updated : finding)));
    }, []);

    /** User-triggered refresh: keeps the loader visible for a minimum time so the click is always noticeable. */
    const [refreshing, setRefreshing] = useState(false);
    const [findingsRefreshing, setFindingsRefreshing] = useState(false);
    const minDelay = () => new Promise<void>(resolve => window.setTimeout(resolve, 700));

    const refresh = useCallback(() => {
        setRefreshing(true);
        void Promise.all([fetchBulk(), fetchFindings(), minDelay()]).finally(() => setRefreshing(false));
    }, [fetchBulk, fetchFindings]);

    const refreshFindings = useCallback(() => {
        setFindingsRefreshing(true);
        void Promise.all([fetchFindings(), minDelay()]).finally(() => setFindingsRefreshing(false));
    }, [fetchFindings]);

    useEffect(() => {
        openedAt.current = Date.now();
        void fetchBulk();
        void loadFindings();
    }, [fetchBulk, loadFindings]);

    // Poll while the bulk or any child can still change, as one timeout chain: the next poll is scheduled only after the
    // previous one finished, so requests never overlap. Hidden tabs pause and catch up as soon as they are shown again.
    const isLive = bulk !== null && (isActiveBulkStatus(bulk.status) || children.some(child => isChildLive(child.status)));
    const latest = useRef({ bulk, children });
    useEffect(() => {
        latest.current = { bulk, children };
    }, [bulk, children]);

    useEffect(() => {
        if (!isLive) return;
        let timer = 0;
        let stopped = false;
        let busy = false;
        let tick = 0;

        const nextDelay = (): number => {
            const age = Date.now() - openedAt.current;
            const { bulk: current, children: loaded } = latest.current;
            const waitingForChildren = loaded.length < (current?.total_targets ?? 0) && age < CHILDREN_WINDOW_MS;
            if (age < FAST_WINDOW_MS || waitingForChildren) return POLL_FAST_MS;
            return age < WARM_WINDOW_MS ? POLL_WARM_MS : POLL_STEADY_MS;
        };

        const poll = async () => {
            busy = true;
            tick += 1;
            try {
                const status = await bulkScansAPI.getStatus(bulkId);
                if (stopped) return;
                const { bulk: current, children: loaded } = latest.current;
                const totalChanged = !current || status.total_findings !== current.total_findings;
                const changed =
                    totalChanged ||
                    status.status !== current.status ||
                    status.progress_percent !== current.progress_percent ||
                    status.completed_targets !== current.completed_targets ||
                    status.failed_targets !== current.failed_targets;
                const missingChildren = loaded.length < status.total_targets;
                const fast = Date.now() - openedAt.current < FAST_WINDOW_MS && status.total_targets <= FAST_REFRESH_MAX_TARGETS;
                const work: Promise<unknown>[] = [];
                if (changed || missingChildren || fast || tick % FULL_REFRESH_EVERY === 0) work.push(fetchBulk());
                if (totalChanged || status.status !== current?.status || tick % FINDINGS_REFRESH_EVERY === 0) work.push(fetchFindings());
                await Promise.all(work);
            } catch (err: unknown) {
                logger.warn('[BulkScan] Background status poll error', { bulkId, status: statusOf(err) });
                await fetchBulk();
            } finally {
                busy = false;
                if (!stopped && !document.hidden) timer = window.setTimeout(poll, nextDelay());
            }
        };

        const onVisibility = () => {
            if (document.hidden || busy || stopped) return;
            window.clearTimeout(timer);
            void poll();
        };

        timer = window.setTimeout(poll, nextDelay());
        document.addEventListener('visibilitychange', onVisibility);
        return () => {
            stopped = true;
            window.clearTimeout(timer);
            document.removeEventListener('visibilitychange', onVisibility);
        };
    }, [isLive, bulkId, fetchBulk, fetchFindings]);

    return {
        bulk,
        children,
        loading,
        fetchError,
        findings,
        findingsTotal,
        findingsReady,
        findingsLoading,
        findingsError,
        refreshCount,
        isLive,
        refresh,
        refreshing,
        refreshFindings,
        findingsRefreshing,
        refetchFindings: fetchFindings,
        loadMoreFindings,
        replaceFinding,
    };
}
