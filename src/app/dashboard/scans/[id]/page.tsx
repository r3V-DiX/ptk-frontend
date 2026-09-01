'use client';
// src/app/dashboard/scans/[id]/page.tsx
// Scan Workspace — Sprint 5.2 information architecture.
// Layout: Header → Executive Summary → Main Workspace (70/30) → Footer

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Layers, Clock } from 'lucide-react';
import { enterIn } from '@/lib/animations';
import { useScanDetail }  from '@/features/scans/hooks/use-scan-detail';
import { useScanActions } from '@/features/scans/hooks/use-scan-actions';
import FindingDetailModal  from '@/components/findings/FindingDetailModal';
import NmapBulkModal       from '@/features/scans/components/NmapBulkModal';
import ScanInsightsCard    from '@/components/scans/ScanInsightsCard';
import ConfirmDialog       from '@/components/ui/ConfirmDialog';
import SubfinderNmapBanner from '@/features/scans/components/SubfinderNmapBanner';
import ScanHeader          from '@/features/scans/components/ScanHeader';
import { ScanDelta }       from '@/components/scans/ScanDelta';
import {
    ScanProgressBar,
    ScanErrorBanners,
    ScanMetaGrid,
    ScanComplianceCard,
    ScanFindingsTable,
} from '@/features/scans/components/scan-detail-components';
import {
    ScanMetricsGrid,
    ScanLiveFindings,
    ScanExecutionTimeline,
} from '@/components/scans/ops';
import NotFound from '@/app/not-found';

export default function ScanDetailPage() {
    const params = useParams();
    const router = useRouter();
    const scanId = params.id as string;

    const detail  = useScanDetail(scanId);
    const actions = useScanActions(scanId, detail.scan, detail.setFindings, detail.fetchScan);
    const [isFullWidth, setIsFullWidth] = useState(false);

    const {
        scan, scanLoading, scanFetchError, findings, findingsLoading, findingsError, currentStatus,
        currentProgress, currentTool, toolStatuses, tools, preset,
        isCompleted, scanData, findingsByTool, filteredFindings,
        severityFilter, setSeverityFilter, showNmapBanner,
        setShowNmapBanner, subfinderSubdomains, dismissNmapBanner,
    } = detail;

    useSetBreadcrumb(scanId, scan?.target ?? undefined);

    type ScanExt = typeof scan & { report_generated_at?: string | null };
    const scanExt = scan as ScanExt;

    const {
        cancelling, rescanning, rescanError, actionError,
        showCancelConfirm, setShowCancelConfirm,
        showDeleteConfirm, setShowDeleteConfirm,
        showNmapModal, setShowNmapModal,
        selectedFinding, setSelectedFinding,
        handleCancel, handleDelete, handleRescan,
        handleStatusChange, handleToggleExclusion,
        dismissActionError, dismissRescanError,
    } = actions;

    if (scanLoading) return (
        <div className="flex flex-col items-center justify-center gap-3 py-20">
            <div className="size-6 animate-spin rounded-full border-2 border-border border-t-primary" />
            <span className="text-xs text-text-muted">Loading scan...</span>
        </div>
    );

    if (!scan) {
        if (scanFetchError === 'load_error') {
            return (
                <div className="flex flex-col items-center justify-center py-20 gap-3">
                    <p className="text-sm font-bold text-[var(--text-primary)] m-0">Failed to load scan</p>
                    <p className="text-xs text-[var(--text-muted)] m-0">Check your network connection or server status and try again.</p>
                    <button
                        onClick={() => detail.fetchScan()}
                        className="mt-2 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition cursor-pointer"
                    >
                        Retry Loading
                    </button>
                    <Link href="/dashboard/scans" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline mt-2">
                        ← Back to Scans
                    </Link>
                </div>
            );
        }
        return <NotFound />;
    }

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 40 }}>

            {/* ── Breadcrumb ────────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', ...enterIn('fade-in', 200) }}>
                <Link href="/dashboard/scans"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}>
                    <ArrowLeft size={14} /> Back to Scans
                </Link>

                {scan.bulk_scan_id && (
                    <>
                        <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                        <Link href={`/dashboard/scans/bulk/${scan.bulk_scan_id}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', textDecoration: 'none' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                            <Layers size={11} /> Part of bulk scan →
                        </Link>
                    </>
                )}

                {scan.schedule_id && !scan.bulk_scan_id && (
                    <>
                        <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                        <Link href={`/dashboard/scheduled-scans/${scan.schedule_id}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', textDecoration: 'none' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                            <Clock size={11} /> Scheduled scan →
                        </Link>
                    </>
                )}
            </div>

            {/* ── Nmap banner ─────────────────────────────────────────── */}
            {showNmapBanner && (
                <div style={enterIn('slide-down', 250)}>
                    <SubfinderNmapBanner
                        subdomains={subfinderSubdomains} target={scan.target}
                        onDismiss={dismissNmapBanner}
                        onScan={() => { setShowNmapBanner(false); setShowNmapModal(true); }}
                    />
                </div>
            )}

            {/* ══ HEADER CARD ═══════════════════════════════════════════ */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col gap-3">
                <ScanHeader
                    scanId={scanId} target={scan.target} preset={preset} tools={tools}
                    currentStatus={currentStatus} cancelling={cancelling}
                    rescanning={rescanning} rescanError={rescanError}
                    onDismissRescanError={dismissRescanError}
                    hasReport={scan.has_report || !!scan.report_path}
                    targetId={scan.target_id ?? undefined}
                    onCancelClick={() => setShowCancelConfirm(true)}
                    onDeleteClick={() => setShowDeleteConfirm(true)}
                    onRescan={handleRescan}
                />
                <ScanErrorBanners
                    currentStatus={currentStatus} scanError={scan.error}
                    toolErrors={scan.tool_errors} actionError={actionError}
                    onDismissActionError={dismissActionError}
                />
                <ScanProgressBar
                    currentStatus={currentStatus} currentProgress={currentProgress}
                    currentTool={currentTool} toolStatuses={toolStatuses}
                    scanMode={scan.scan_mode ?? null}
                    currentPhase={scanData?.current_phase ?? scan?.current_phase ?? null}
                    phases={scanData?.phases ?? scan?.phases ?? null}
                    tools={tools} startedAt={scan.started_at} findingsCount={findings.length}
                />
            </div>

            {/* ══ EXECUTIVE SUMMARY ════════════════════════════════════ */}
            <div style={{ ...enterIn('fade-in', 250, 60) }}>
                <ScanMetricsGrid
                    findings={findings} findingsLoading={findingsLoading}
                    durationSeconds={scan.duration_seconds ?? null}
                    toolCount={tools.length}
                    severityFilter={severityFilter}
                    onSeverityFilter={setSeverityFilter}
                />
            </div>

            {/* ══ AI SECURITY BRIEFING ═══════════════════════════════ */}
            {isCompleted && (
                <div style={enterIn('slide-up', 280, 80)}>
                    <ScanInsightsCard scanId={scanId} initialInsights={scan.ai_insights ?? null} />
                </div>
            )}

            {/* ══ MAIN WORKSPACE ══════════════════════════════════════ */}
            <div
                className={`scan-workspace-grid grid ${isFullWidth ? 'is-full-width grid-cols-1' : 'grid-cols-1 lg:grid-cols-[1fr_340px]'} gap-4 items-start`}
                style={enterIn('slide-up', 300, 100)}
            >
                {/* ── Findings workspace ────────────────────────────── */}
                <div className="flex flex-col gap-4 min-w-0">

                    {/* Live findings (running scan only) */}
                    {currentStatus === 'running' && (
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                            <ScanLiveFindings
                                findings={findings} findingsLoading={findingsLoading}
                                scanStatus={currentStatus}
                                severityFilter={severityFilter}
                                onSeverityFilter={setSeverityFilter}
                                onStatusChange={handleStatusChange}
                                maxVisible={10}
                            />
                        </div>
                    )}

                    {/* Full findings table */}
                    {(isCompleted || findings.length > 0) && (
                        <ScanFindingsTable
                            findings={findings} filteredFindings={filteredFindings}
                            findingsLoading={findingsLoading} findingsError={findingsError}
                            severityFilter={severityFilter} currentStatus={currentStatus}
                            toolStatuses={toolStatuses as Record<string, string> | undefined}
                            tools={tools}
                            onClearFilter={() => setSeverityFilter('all')}
                            onSeverityFilter={setSeverityFilter}
                            onRefresh={detail.fetchFindings}
                            onSelectFinding={setSelectedFinding}
                            onExclusionChange={handleToggleExclusion}
                            isFullWidth={isFullWidth}
                            onToggleFullWidth={() => setIsFullWidth(prev => !prev)}
                        />
                    )}

                    {/* Scan delta */}
                    {isCompleted && <ScanDelta scanId={scanId} />}
                </div>

                {/* ── Execution + Intelligence ──────────────────────── */}
                <div className={`flex flex-col gap-4 ${isFullWidth ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4' : ''}`}>

                    {/* Execution Timeline (Pipeline + Activity + Logs) */}
                    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                        <ScanExecutionTimeline
                            scan={scan} findings={findings} tools={tools}
                            toolStatuses={toolStatuses} currentTool={currentTool}
                            scanStatus={currentStatus}
                        />
                    </div>

                    {/* Metadata */}
                    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 shadow-xs">
                        <ScanMetaGrid
                            tools={tools} toolStatuses={toolStatuses}
                            startedAt={scan.started_at} durationSeconds={scan.duration_seconds}
                            findingsCount={findings.length} findingsLoading={findingsLoading}
                            findingsByTool={findingsByTool}
                            reportGeneratedAt={scanExt.report_generated_at ?? null}
                            currentStatus={currentStatus}
                        />
                    </div>

                    {/* Quick Completion Action Links */}
                    {isCompleted && (
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 shadow-xs flex flex-col gap-2.5">
                            {scan.target_id && (
                                <Link
                                    href={`/dashboard/targets/${scan.target_id}`}
                                    className="inline-flex items-center justify-between h-9 px-3 text-xs font-bold rounded-xl text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all no-underline shadow-2xs"
                                >
                                    <span>View Target Profile</span>
                                    <span className="text-xs">→</span>
                                </Link>
                            )}
                            {findings.length > 0 && (
                                <Link
                                    href={`/dashboard/findings?scan_id=${scanId}`}
                                    className="inline-flex items-center justify-between h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all no-underline shadow-2xs"
                                >
                                    <span>All Findings</span>
                                    <span className="text-xs">→</span>
                                </Link>
                            )}
                            <Link
                                href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                                className="inline-flex items-center gap-2 h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all no-underline shadow-2xs"
                            >
                                <CalendarClock size={13} />
                                <span>Schedule Recurring</span>
                            </Link>
                        </div>
                    )}
                </div>
            </div>

            {/* ══ COMPLIANCE RISK SUMMARY (Full-Width Section) ════════ */}
            {isCompleted && findings.length > 0 && (
                <div style={enterIn('slide-up', 320, 120)}>
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </div>
            )}

            {/* ── Modals ──────────────────────────────────────────────── */}
            {selectedFinding && (
                <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
            )}
            {showNmapModal && (
                <NmapBulkModal subdomains={subfinderSubdomains} parentTarget={scan.target}
                    onClose={() => setShowNmapModal(false)}
                    onLaunched={id => router.push(`/dashboard/scans/bulk/${id}`)} />
            )}

            <ConfirmDialog open={showCancelConfirm} title="Cancel scan" message={`Stop the scan running on ${scan.target}?`} detail="Findings collected so far will be preserved." confirmLabel="Cancel Scan" variant="warning"
                onConfirm={() => { setShowCancelConfirm(false); handleCancel(); }} onCancel={() => setShowCancelConfirm(false)} />
            <ConfirmDialog open={showDeleteConfirm} title="Delete scan" message="This will permanently delete the scan and all its findings." detail="This cannot be undone." confirmLabel="Delete" variant="danger"
                onConfirm={() => { setShowDeleteConfirm(false); handleDelete(); }} onCancel={() => setShowDeleteConfirm(false)} />

            <style>{`
                @keyframes sd-spin { to { transform: rotate(360deg); } }
                @media (max-width: 1280px) { .scan-workspace-grid:not(.is-full-width) { grid-template-columns: 1fr 280px !important; } }
                @media (max-width: 1023px) { .scan-workspace-grid:not(.is-full-width) { grid-template-columns: 1fr !important; } }
                .scan-workspace-grid.is-full-width { grid-template-columns: 1fr !important; }
                @media (max-width: 639px)  { .sev-chips-grid { grid-template-columns: repeat(5, minmax(52px, 1fr)) !important; overflow-x: auto; gap: 4px !important; } }
                @media (max-width: 479px)  { .scan-header-actions { flex-direction: column !important; align-items: stretch !important; } .scan-header-actions button, .scan-header-actions a { width: 100% !important; justify-content: center !important; } }
            `}</style>
        </div>
    );
}
