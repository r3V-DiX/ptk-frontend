'use client';
// src/app/dashboard/scans/[id]/page.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { enterIn } from '@/lib/animations';
import { useScanPolling, resolveProgress, getCurrentTool, getToolStatuses } from '@/features/scans/hooks/use-scan-polling';
import FindingDetailModal  from '@/components/findings/FindingDetailModal';
import NmapBulkModal       from '@/features/scans/components/NmapBulkModal';
import ScanInsightsCard    from '@/components/scans/ScanInsightsCard';
import ConfirmDialog       from '@/components/ui/ConfirmDialog';
import SubfinderNmapBanner from '@/features/scans/components/SubfinderNmapBanner';
import ScanHeader          from '@/features/scans/components/ScanHeader';
import {
    ScanProgressBar,
    ScanErrorBanners,
    ScanMetaGrid,
    ScanSeverityChips,
    ScanFindingsTable,
    ScanComplianceCard,
} from '@/features/scans/components/scan-detail-components';
import {
    Finding, findingsAPI,
} from '@/features/findings/services/findings.service';
import { CheckCircle2, CalendarClock } from 'lucide-react';

interface ScanDetail {
    id?:               string;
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
    error?:            string | null;
    tool_errors?:      any;
    has_report?:       boolean;
    report_path?:      string | null;
    ai_insights?:      any | null;
    target_id?:        string | null;
    scan_mode?:        string | null;
    current_phase?:    number | null;
    phases?:           any[] | null;
}

function extractSubdomains(findings: Finding[]): string[] {
    const seen = new Set<string>();
    const results: string[] = [];
    for (const f of findings.filter(f => f.tool === 'subfinder')) {
        if (!f.evidence) continue;
        for (const line of f.evidence.split('\n')) {
            const clean = line.replace(/^https?:\/\//i, '').replace(/\/.*$/, '').replace(/:\d+$/, '').trim();
            if (clean && !seen.has(clean)) { seen.add(clean); results.push(clean); }
        }
    }
    return results;
}

export default function ScanDetailPage() {
    const params = useParams();
    const router = useRouter();
    const scanId = params.id as string;

    const [scan,            setScan]            = useState<ScanDetail | null>(null);
    const [scanLoading,     setScanLoading]     = useState(true);
    const [findings,        setFindings]        = useState<Finding[]>([]);
    const [findingsLoading, setFindingsLoading] = useState(false);
    const [selectedFinding, setSelectedFinding] = useState<Finding | null>(null);
    const [cancelling,      setCancelling]      = useState(false);
    const [severityFilter,  setSeverityFilter]  = useState<string>('all');
    const [actionError,     setActionError]     = useState<string | null>(null);
    const [showNmapBanner,      setShowNmapBanner]     = useState(false);
    const [showNmapModal,       setShowNmapModal]       = useState(false);
    const [subfinderSubdomains, setSubfinderSubdomains] = useState<string[]>([]);
    const [showCancelConfirm,   setShowCancelConfirm]   = useState(false);
    const [showDeleteConfirm,   setShowDeleteConfirm]   = useState(false);
    const [rescanning,          setRescanning]          = useState(false);
    const [rescanError,         setRescanError]         = useState<string | null>(null);
    const nmapBannerDismissed = React.useRef(false);

    const fetchScan = useCallback(async () => {
        try {
            const res = await ptkClient.get(`/api/v1/scans/${scanId}`);
            const raw = res.data;
            setScan({ ...raw, status: (raw.status as string)?.toLowerCase() ?? raw.status });
        } catch {
            try {
                const res = await ptkClient.get(`/api/v1/scans/${scanId}/status`);
                const raw = res.data;
                setScan({ ...raw, status: (raw.status as string)?.toLowerCase() ?? raw.status });
            } catch { /* not found */ }
        } finally { setScanLoading(false); }
    }, [scanId]);

    const fetchFindings = useCallback(async () => {
        setFindingsLoading(true);
        try {
            const res  = await ptkClient.get(`/api/v1/scans/${scanId}/findings`);
            const data = res.data;
            const extracted =
                Array.isArray(data)           ? data          :
                Array.isArray(data?.findings) ? data.findings :
                Array.isArray(data?.items)    ? data.items    :
                Array.isArray(data?.results)  ? data.results  :
                [];
            setFindings(extracted);
        } catch { setFindings([]); }
        finally { setFindingsLoading(false); }
    }, [scanId]);

    useEffect(() => { fetchScan(); fetchFindings(); }, [fetchScan, fetchFindings]);

    const isActive = scan?.status === 'running' || scan?.status === 'queued';
    const { status: liveStatus, scanData } = useScanPolling({
        scanId:     isActive ? scanId : null,
        intervalMs: 3000,
        onComplete: () => { fetchScan(); fetchFindings(); },
    });

    const currentStatus   = liveStatus ?? scan?.status ?? 'queued';
    const currentProgress = resolveProgress(scanData?.progress ?? scan?.progress);
    const currentTool     = getCurrentTool(scanData?.progress ?? scan?.progress) ?? null;
    const toolStatuses    = getToolStatuses(scanData?.progress ?? scan?.progress);
    const tools           = scan?.tools ?? scan?.tools_used ?? [];
    const preset          = scan?.preset ?? null;

    useEffect(() => {
        if (currentStatus === 'completed' && !nmapBannerDismissed.current && findings.length > 0
            && tools.includes('subfinder') && !tools.includes('nmap')) {
            const subs = extractSubdomains(findings);
            if (subs.length > 0) { setSubfinderSubdomains(subs); setShowNmapBanner(true); }
        }
    }, [currentStatus, findings, tools]);

    const severityCounts = findings.reduce((acc, f) => {
        acc[f.severity] = (acc[f.severity] || 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const filteredFindings = severityFilter === 'all'
        ? findings
        : findings.filter(f => f.severity === severityFilter);

    const handleCancel = async () => {
        setCancelling(true);
        try {
            await ptkClient.post(`/api/v1/scans/${scanId}/cancel`);
            fetchScan();
        } catch (err: any) {
            setActionError(err?.response?.data?.detail || 'Failed to cancel scan.');
        } finally { setCancelling(false); }
    };

    const handleDelete = async () => {
        try {
            await ptkClient.delete(`/api/v1/scans/${scanId}`);
            router.push('/dashboard/scans');
        } catch (err: any) {
            setActionError(err?.response?.data?.detail || 'Failed to delete scan.');
        }
    };

    const handleRescan = async () => {
        if (rescanning) return;
        setRescanning(true);
        setRescanError(null);
        try {
            const res = await ptkClient.post('/api/v1/scans', {
                target: scan!.target,
                tools: scan!.tools_used ?? scan!.tools ?? tools,
                preset: scan!.preset,
            });
            const newScanId = res.data?.scan_id ?? res.data?.id;
            router.push(`/dashboard/scans/${newScanId}`);
        } catch (err: any) {
            const msg = err?.response?.data?.detail || err?.message || 'Failed to start rescan';
            setRescanError(msg);
            setTimeout(() => setRescanError(null), 3000);
        } finally {
            setRescanning(false);
        }
    };

    const handleToggleExclusion = useCallback((findingId: string, excluded: boolean) => {
        setFindings(prev => prev.map(f => f.id === findingId ? { ...f, excluded } : f));
    }, []);

    const handleStatusChange = async (id: string, status: Finding['status']) => {
        try {
            const updated = await findingsAPI.update(id, { status });
            setFindings(prev => prev.map(f => f.id === updated.id ? updated : f));
            if (selectedFinding?.id === id) setSelectedFinding(prev => prev ? { ...prev, status } : null);
            return { success: true };
        } catch (err: unknown) {
            return { success: false, error: err instanceof Error ? err.message : 'Failed' };
        }
    };

    const isCompleted = currentStatus === 'completed';

    // ── Loading state ──────────────────────────────────────────────────────────
    if (scanLoading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite' }} />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading scan...</span>
            <style>{`@keyframes sd-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    // ── Not found ──────────────────────────────────────────────────────────────
    if (!scan) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Scan not found</p>
            <Link href="/dashboard/scans" style={{ fontSize: 13, color: 'var(--accent-primary)', textDecoration: 'none' }}>← Back to Scans</Link>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 40 }}>

            {/* ── Back link ─────────────────────────────────────────────────── */}
            <Link
                href="/dashboard/scans"
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none',
                    alignSelf: 'flex-start',
                    ...enterIn('fade-in', 200),
                }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
            >
                <ArrowLeft size={14} />
                Back to Scans
            </Link>

            {/* ── SubfinderNmapBanner ───────────────────────────────────────── */}
            {showNmapBanner && (
                <div style={enterIn('slide-down', 250)}>
                    <SubfinderNmapBanner
                        subdomains={subfinderSubdomains}
                        target={scan.target}
                        onDismiss={() => { nmapBannerDismissed.current = true; setShowNmapBanner(false); }}
                        onScan={() => { setShowNmapBanner(false); setShowNmapModal(true); }}
                    />
                </div>
            )}

            {/* ── Header + Meta card ───────────────────────────────────────── */}
            <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                padding: '20px 24px',
                display: 'flex',
                flexDirection: 'column',
                gap: 16,
                ...enterIn('slide-up', 300, 80),
            }}>
                <ScanHeader
                    scanId={scanId}
                    target={scan.target}
                    preset={preset}
                    tools={tools}
                    currentStatus={currentStatus}
                    cancelling={cancelling}
                    rescanning={rescanning}
                    rescanError={rescanError}
                    hasReport={scan.has_report || !!scan.report_path}
                    targetId={scan.target_id ?? undefined}
                    onCancelClick={() => setShowCancelConfirm(true)}
                    onDeleteClick={() => setShowDeleteConfirm(true)}
                    onRescan={handleRescan}
                />

                <ScanErrorBanners
                    currentStatus={currentStatus}
                    scanError={scan.error}
                    toolErrors={scan.tool_errors}
                    actionError={actionError}
                    onDismissActionError={() => setActionError(null)}
                />

                <ScanProgressBar
                    currentStatus={currentStatus}
                    currentProgress={currentProgress}
                    currentTool={currentTool}
                    toolStatuses={toolStatuses}
                    scanMode={scan.scan_mode ?? null}
                    currentPhase={scanData?.current_phase ?? scan?.current_phase ?? null}
                    phases={scanData?.phases ?? scan?.phases ?? null}
                    tools={tools}
                    startedAt={scan.started_at}
                    findingsCount={findings.length}
                />

                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
                    <ScanMetaGrid
                        tools={tools}
                        startedAt={scan.started_at}
                        durationSeconds={scan.duration_seconds}
                        findingsCount={findings.length}
                        findingsLoading={findingsLoading}
                    />
                </div>
            </div>

            {/* ── Completion banner ─────────────────────────────────────────── */}
            {isCompleted && (
                <div style={{
                    ...enterIn('slide-down', 300, 60),
                    backgroundColor: 'var(--bg-card)',
                    border: '1px solid var(--border-default)',
                    borderLeft: '3px solid #22c55e',
                    borderRadius: 'var(--radius-md)',
                    padding: '14px 20px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    flexWrap: 'wrap',
                    gap: 12,
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CheckCircle2 size={16} style={{ color: '#22c55e', flexShrink: 0 }} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                            {findings.length} finding{findings.length !== 1 ? 's' : ''} found
                        </span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                            · Review your findings below or schedule a recurring scan
                        </span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                        <Link
                            href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                            style={{
                                display: 'inline-flex', alignItems: 'center', gap: 6,
                                padding: '6px 12px', fontSize: 12, fontWeight: 500,
                                borderRadius: 'var(--radius-sm)', textDecoration: 'none',
                                color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)',
                                border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)',
                                transition: 'all var(--transition-fast)',
                            }}
                            onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                            onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}
                        >
                            <CalendarClock size={12} /> Schedule recurring scan
                        </Link>
                    </div>
                </div>
            )}

            {/* ── Severity breakdown ───────────────────────────────────────── */}
            {findings.length > 0 && (
                <div style={enterIn('scale-in', 250, 120)}>
                    <ScanSeverityChips
                        severityCounts={severityCounts}
                        severityFilter={severityFilter}
                        onFilter={setSeverityFilter}
                    />
                </div>
            )}

            {/* ── AI Analysis ──────────────────────────────────────────────── */}
            {isCompleted && (
                <div style={enterIn('slide-down', 300, 100)}>
                    <ScanInsightsCard
                        scanId={scanId}
                        initialInsights={scan.ai_insights ?? null}
                    />
                </div>
            )}

            {/* ── Compliance mapping ──────────────────────────────────────── */}
            {isCompleted && findings.length > 0 && (
                <div style={enterIn('slide-up', 300, 120)}>
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </div>
            )}

            {/* ── Findings table ───────────────────────────────────────────── */}
            <div style={enterIn('slide-up', 300, 140)}>
                <ScanFindingsTable
                    findings={findings}
                    filteredFindings={filteredFindings}
                    findingsLoading={findingsLoading}
                    severityFilter={severityFilter}
                    currentStatus={currentStatus}
                    onClearFilter={() => setSeverityFilter('all')}
                    onRefresh={fetchFindings}
                    onSelectFinding={setSelectedFinding}
                    onExclusionChange={handleToggleExclusion}
                />
            </div>

            {/* ── Target link (bottom, only if target_id is set) ───────────── */}
            {isCompleted && scan.target_id && (
                <div style={{ display: 'flex', gap: 8 }}>
                    <Link
                        href={`/dashboard/targets/${scan.target_id}`}
                        style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-border)', textDecoration: 'none', fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-subtle)'; el.style.borderColor = 'var(--accent-primary)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-primary-muted)'; el.style.borderColor = 'var(--accent-border)'; }}
                    >
                        View Target Profile →
                    </Link>
                </div>
            )}

            {/* ── Modals ───────────────────────────────────────────────────── */}
            {selectedFinding && (
                <FindingDetailModal
                    finding={selectedFinding}
                    onClose={() => setSelectedFinding(null)}
                    onStatusChange={handleStatusChange}
                />
            )}

            {showNmapModal && (
                <NmapBulkModal
                    subdomains={subfinderSubdomains}
                    parentTarget={scan.target}
                    onClose={() => setShowNmapModal(false)}
                    onLaunched={id => router.push(`/dashboard/scans/bulk/${id}`)}
                />
            )}

            <style>{`
                @keyframes sd-spin { to { transform: rotate(360deg); } }
                @media (max-width: 1023px) { .fcol-desc { display: none; } }
                @media (max-width: 767px) {
                    .fcol-cve    { display: none; }
                    .fcol-status { display: none; }
                }
                @media (max-width: 639px) {
                    .fcol-tool { display: none; }
                    .sev-chips-grid {
                        grid-template-columns: repeat(5, minmax(52px, 1fr)) !important;
                        overflow-x: auto;
                        gap: 4px !important;
                    }
                }
                @media (max-width: 479px) {
                    .scan-header-actions {
                        flex-direction: column !important;
                        align-items: stretch !important;
                    }
                    .scan-header-actions button,
                    .scan-header-actions a {
                        width: 100% !important;
                        justify-content: center !important;
                    }
                }
            `}</style>

            <ConfirmDialog
                open={showCancelConfirm}
                title="Cancel scan"
                message={`Stop the scan running on ${scan.target}?`}
                detail="Findings collected so far will be preserved."
                confirmLabel="Cancel Scan"
                variant="warning"
                onConfirm={() => { setShowCancelConfirm(false); handleCancel(); }}
                onCancel={() => setShowCancelConfirm(false)}
            />
            <ConfirmDialog
                open={showDeleteConfirm}
                title="Delete scan"
                message="This will permanently delete the scan and all its findings."
                detail="This cannot be undone."
                confirmLabel="Delete"
                variant="danger"
                onConfirm={() => { setShowDeleteConfirm(false); handleDelete(); }}
                onCancel={() => setShowDeleteConfirm(false)}
            />
        </div>
    );
}
