'use client';
// src/features/scans/hooks/use-scan-detail.ts
// Data fetching + polling for the scan detail page.

import { useState, useEffect, useCallback, useRef } from 'react';
import { ptkClient } from '@/lib/api/client';
import { orgStore } from '@/lib/store/orgStore';
import { sessionStore } from '@/lib/store/sessionStore';
import {
    useScanPolling,
    resolveProgress,
    getCurrentTool,
    getToolStatuses,
    isLiveScanStatus,
} from '@/features/scans/hooks/use-scan-polling';
import type { ScanCapabilities, ScanLinks, ToolStatus } from '@/features/scans/hooks/use-scan-polling';
import type { Finding } from '@/features/findings/services/findings.service';

export interface ScanDetail {
    /** Canonical id — prefer over scan_id */
    id?:               string;
    /** Backward-compat alias */
    scan_id?:          string;
    target:            string;
    status:            string;
    tools?:            string[];
    tools_used?:       string[];
    preset?:           string | null;
    findings_count?:   number;
    started_at:        string;
    completed_at?:     string;
    duration_seconds?: number;
    progress?:         any;
    /** Top-level tool_statuses — prefer over progress.tool_statuses */
    tool_statuses?:    Record<string, ToolStatus>;
    /** Server-authoritative capability flags */
    capabilities?:     ScanCapabilities;
    links?:            ScanLinks;
    error?:            string | null;
    tool_errors?:      Record<string, string> | null;
    has_report?:       boolean;
    report_path?:      string | null;
    ai_insights?:      any | null;
    target_id?:        string | null;
    bulk_scan_id?:     string | null;
    schedule_id?:      string | null;
    engagement_id?:    string | null;
    scan_mode?:        string | null;
    current_phase?:    number | null;
    phases?:           any[] | null;
    org_id?:           string | null;
    org_name?:         string | null;
    is_personal?:      boolean;
    org_mismatch?:     boolean;
}

/** Backend maximum for GET /scans/{id}/findings. */
const FINDINGS_PAGE_SIZE = 500;
const MAX_FINDINGS_PAGES = 40;

const HOSTNAME_RE = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}$/i;
const HOSTNAME_GLOBAL_RE = /\b(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,}\b/gi;

function normalizeHostname(raw: string): string {
    return raw
        .replace(/^https?:\/\//i, '')
        .replace(/\/.*$/, '')
        .replace(/:\d+$/, '')
        .replace(/\s*(?:→|->).*$/, '')
        .trim()
        .replace(/\.+$/, '')
        .toLowerCase();
}

function extractSubdomains(findings: Finding[]): string[] {
    const seen = new Set<string>();
    const results: string[] = [];
    const add = (candidate: string) => {
        const clean = normalizeHostname(candidate);
        if (clean && HOSTNAME_RE.test(clean) && !seen.has(clean)) {
            seen.add(clean);
            results.push(clean);
        }
    };

    for (const f of findings) {
        const tool = (f.tool ?? '').toLowerCase();
        const title = (f.title ?? '').toLowerCase();
        const meta = (f as { meta_info?: Record<string, unknown> }).meta_info ?? {};
        const isSubdomainFinding =
            tool === 'subfinder' ||
            (tool === 'dns' && title.includes('subdomain')) ||
            meta.section === 'brute_subdomains' ||
            meta.section === 'sensitive_subdomain';
        if (!isSubdomainFinding) continue;

        let foundStructured = false;
        if (Array.isArray(meta.subdomains)) {
            for (const item of meta.subdomains) {
                if (typeof item === 'string') { add(item); foundStructured = true; }
                else if (item && typeof item === 'object' && typeof (item as { host?: unknown }).host === 'string') {
                    add((item as { host: string }).host);
                    foundStructured = true;
                }
            }
        }
        if (Array.isArray(meta.found)) {
            for (const item of meta.found) {
                if (item && typeof item === 'object' && typeof (item as { subdomain?: unknown }).subdomain === 'string') {
                    add((item as { subdomain: string }).subdomain);
                    foundStructured = true;
                }
            }
        }
        if (typeof meta.subdomain === 'string') {
            add(meta.subdomain);
            foundStructured = true;
        }

        if (!foundStructured && f.evidence) {
            for (const line of f.evidence.split('\n')) {
                const direct = normalizeHostname(line);
                if (HOSTNAME_RE.test(direct)) {
                    add(direct);
                } else {
                    const matches = line.match(HOSTNAME_GLOBAL_RE) ?? [];
                    for (const m of matches) add(m);
                }
            }
        }
    }
    return results;
}

export function useScanDetail(scanId: string) {
    const [scan,            setScan]            = useState<ScanDetail | null>(null);
    const [scanLoading,     setScanLoading]     = useState(true);
    const [scanFetchError,  setScanFetchError]  = useState<string>('');
    const [findings,        setFindings]        = useState<Finding[]>([]);
    const [findingsError,   setFindingsError]   = useState('');
    const [findingsLoading, setFindingsLoading] = useState(false);
    // Scan ids whose findings have been fetched at least once / re-fetched after completion.
    const [findingsLoadedFor, setFindingsLoadedFor] = useState<string | null>(null);
    const [finalizedFor, setFinalizedFor] = useState<string | null>(null);
    const [severityFilter,  setSeverityFilter]  = useState<string>('all');
    const [showNmapBanner,      setShowNmapBanner]      = useState(false);
    const [subfinderSubdomains, setSubfinderSubdomains]  = useState<string[]>([]);
    const nmapBannerDismissed = useRef(false);

    const fetchScan = useCallback(async () => {
        if (!scanId || scanId === 'undefined') {
            setScanFetchError('not_found');
            setScanLoading(false);
            return null;
        }
        setScanFetchError('');
        try {
            const res = await ptkClient.get(`/api/v2/scans/${scanId}`);
            const raw = res.data?.data ?? res.data;
            const normalized = { ...raw, id: raw.id ?? raw.scan_id ?? scanId, status: (raw.status as string)?.toLowerCase() ?? raw.status };
            setScan(normalized);
            return normalized;
        } catch (err: any) {
            const status = err?.error?.status_code ?? err?.response?.status ?? 0;
            if (status === 404) {
                setScanFetchError('not_found');
                return null;
            } else if (status === 403) {
                setScanFetchError('forbidden');
                return null;
            } else {
                try {
                    const res = await ptkClient.get(`/api/v2/scans/${scanId}/status`);
                    const raw = res.data?.data ?? res.data;
                    const normalized = { ...raw, id: raw.id ?? raw.scan_id ?? scanId, status: (raw.status as string)?.toLowerCase() ?? raw.status };
                    setScan(normalized);
                    return normalized;
                } catch (err2: any) {
                    const s2 = err2?.error?.status_code ?? err2?.response?.status ?? 0;
                    setScanFetchError(s2 === 404 ? 'not_found' : s2 === 403 ? 'forbidden' : 'load_error');
                    return null;
                }
            }
        } finally { setScanLoading(false); }
    }, [scanId]);

    const fetchFindings = useCallback(async () => {
        if (!scanId || scanId === 'undefined') {
            setFindingsLoading(false);
            return;
        }
        setFindingsLoading(true); setFindingsError('');
        try {
            // The endpoint is paginated (default 50): page through it so scores and counts see every finding.
            const collected: Finding[] = [];
            for (let page = 0; page < MAX_FINDINGS_PAGES; page++) {
                const res  = await ptkClient.get(`/api/v2/scans/${scanId}/findings`, {
                    params: { limit: FINDINGS_PAGE_SIZE, offset: collected.length },
                });
                const data = res.data?.data ?? res.data;
                const extracted: Finding[] =
                    Array.isArray(data)           ? data          :
                    Array.isArray(data?.findings) ? data.findings :
                    Array.isArray(data?.items)    ? data.items    :
                    Array.isArray(data?.results)  ? data.results  :
                    [];
                collected.push(...extracted);
                const total = typeof data?.total === 'number' ? data.total : null;
                if (extracted.length === 0 || total === null || collected.length >= total) break;
            }
            setFindings(collected);
        } catch { setFindings([]); setFindingsError('Failed to load findings.'); }
        finally { setFindingsLoading(false); setFindingsLoadedFor(scanId); }
    }, [scanId]);

    useEffect(() => {
        let isMounted = true;
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const orgParam = params.get('org');
            const orgIdParam = params.get('org_id');
            if (orgParam === 'personal' && sessionStore.getActiveOrgId() !== null) {
                sessionStore.applyContext({ active_org_id: null, active_workspace_id: null });
                orgStore.setOrgId(null);
                orgStore.setWorkspaceId(null);
            } else if (orgIdParam && orgIdParam !== sessionStore.getActiveOrgId()) {
                sessionStore.applyContext({ active_org_id: orgIdParam });
                orgStore.setOrgId(orgIdParam);
            }
        }
        fetchScan().then((fetched) => {
            if (isMounted && fetched) {
                fetchFindings();
            }
        });
        return () => { isMounted = false; };
    }, [fetchScan, fetchFindings]);

    // Post-completion refresh: re-read the scan and its findings, then mark results final.
    // Runs once per scan, from whichever path notices completion first (poll, WebSocket, or the
    // state-driven effect below), so a missed callback can never leave the page unfinalised.
    const finalizeStartedFor = useRef<string | null>(null);
    const finalizeResults = useCallback(async () => {
        if (finalizeStartedFor.current === scanId) return;
        finalizeStartedFor.current = scanId;
        try {
            await Promise.all([fetchScan(), fetchFindings()]);
        } finally {
            setFinalizedFor(scanId);
        }
    }, [scanId, fetchScan, fetchFindings]);

    const isActive = scan?.status === 'running' || scan?.status === 'queued' ||
                     scan?.status === 'initializing' || scan?.status === 'cancelling' || scan?.status === 'merging';
    const { status: liveStatus, scanData, error: statusError, fetchStatus: retryStatus } = useScanPolling({
        scanId:     isActive ? scanId : null,
        intervalMs: 3000,
        // Results are final only once the post-completion refresh has landed, so a score shown
        // while watching never differs from the completed view.
        onComplete: () => { void finalizeResults(); },
        // Failed / cancelled / timed-out: refresh the persisted scan so `scan.status`
        // leaves the active set, otherwise loaders and the cancel button stay stuck.
        onFailed:   () => { fetchScan(); fetchFindings(); },
    });

    // Auto-refresh findings if new findings are discovered mid-scan
    const prevFindingsCountRef = useRef<number>(0);
    useEffect(() => {
        const count = scanData?.findings_count;
        if (typeof count === 'number' && count > prevFindingsCountRef.current && count > findings.length) {
            prevFindingsCountRef.current = count;
            fetchFindings();
        }
    }, [scanData?.findings_count, findings.length, fetchFindings]);

    const currentStatus   = liveStatus ?? scan?.status ?? 'queued';
    // Progress never moves backwards while the scan is live (poll/WS sources report different values
    // during AI merging). Terminal states report the server value as-is.
    const rawProgress     = resolveProgress(scanData?.progress ?? scan?.progress);
    const [maxProgress, setMaxProgress] = useState<{ id: string; value: number }>({ id: scanId, value: 0 });
    const maxSoFar        = maxProgress.id === scanId ? maxProgress.value : 0;
    const isLiveNow       = isLiveScanStatus(currentStatus);
    if (isLiveNow && rawProgress !== undefined && rawProgress > maxSoFar) {
        setMaxProgress({ id: scanId, value: rawProgress });
    }
    // 100% is reserved for a backend-confirmed COMPLETED scan; live scans never display more than 99%.
    const currentProgress = isLiveNow && rawProgress !== undefined ? Math.min(99, Math.max(rawProgress, maxSoFar)) : rawProgress;
    const currentTool     = getCurrentTool(scanData?.progress ?? scan?.progress) ?? null;
    // Prefer top-level tool_statuses (Sprint 4.6B contract), fall back to progress.tool_statuses
    const toolStatuses    = getToolStatuses(
        scanData?.progress ?? scan?.progress,
        scanData?.tool_statuses ?? scan?.tool_statuses,
    );
    const tools           = scan?.tools ?? scan?.tools_used ?? [];
    const preset          = scan?.preset ?? null;
    const isCompleted     = currentStatus === 'completed';

    // A scan watched while live that reads as completed always gets finalised, even if the
    // polling callback never fired (polling stops as soon as the persisted scan turns terminal).
    const sawLive = useRef<string | null>(null);
    useEffect(() => {
        if (isLiveScanStatus(currentStatus)) sawLive.current = scanId;
        else if (currentStatus === 'completed' && sawLive.current === scanId) void finalizeResults();
    }, [currentStatus, scanId, finalizeResults]);

    // Canonical scan id — prefer id, fallback to scan_id for backward compat
    const resolvedScanId  = scan?.id ?? scan?.scan_id ?? scanId;

    // Server-authoritative capabilities (Sprint 4.6B). Fall back to status-derived logic
    // while deploying, so old backend responses still work.
    const capabilities: ScanCapabilities = scan?.capabilities ?? {
        can_cancel:  isActive,
        can_retry:   currentStatus === 'failed',
        is_terminal: !isActive && currentStatus !== 'queued',
    };

    useEffect(() => {
        if (
            currentStatus === 'completed' &&
            !nmapBannerDismissed.current &&
            findings.length > 0 &&
            tools.includes('subfinder') &&
            !tools.includes('nmap')
        ) {
            const subs = extractSubdomains(findings);
            if (subs.length > 0) { setSubfinderSubdomains(subs); setShowNmapBanner(true); }
        }
    }, [currentStatus, findings, tools]);

    const severityCounts = findings.reduce((acc, f) => {
        acc[f.severity] = (acc[f.severity] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const findingsByTool = findings.reduce((acc, f) => {
        if (f.tool) acc[f.tool] = (acc[f.tool] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const filteredFindings = severityFilter === 'all'
        ? findings
        : findings.filter(f => f.severity === severityFilter);

    const dismissNmapBanner = () => {
        nmapBannerDismissed.current = true;
        setShowNmapBanner(false);
    };

    return {
        scan, scanLoading, scanFetchError, fetchScan, findings, setFindings,
        findingsLoading, findingsError, fetchFindings,
        findingsLoaded: findingsLoadedFor === scanId,
        resultsFinal: finalizedFor === scanId,
        statusError, retryStatus,
        currentStatus, currentProgress, currentTool, toolStatuses,
        tools, preset, isCompleted, isLive: isLiveScanStatus(currentStatus), scanData,
        resolvedScanId, capabilities,
        severityCounts, findingsByTool, filteredFindings, severityFilter, setSeverityFilter,
        showNmapBanner, setShowNmapBanner, subfinderSubdomains, dismissNmapBanner,
    };
}
