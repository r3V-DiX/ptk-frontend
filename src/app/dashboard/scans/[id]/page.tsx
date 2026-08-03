'use client';
// src/app/dashboard/scans/[id]/page.tsx
// Scan Workspace — Sprint 5.2 information architecture.
// Layout: Header → Executive Summary → Main Workspace (70/30) → Footer

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Layers, Clock, FileBarChart, Download } from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { enterIn } from '@/lib/animations';
import { useAuth } from '@/contexts/auth-context';
import { downloadReport } from '@/features/reports/services/reports.service';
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

export default function ScanDetailPage() {
    const params = useParams();
    const router = useRouter();
    const scanId = params.id as string;

    const detail  = useScanDetail(scanId);
    const actions = useScanActions(scanId, detail.scan, detail.setFindings, detail.fetchScan);

    const {
        scan, scanLoading, scanFetchError, findings, findingsLoading, findingsError, currentStatus,
        currentProgress, currentTool, toolStatuses, tools, preset,
        isCompleted, scanData, findingsByTool, filteredFindings,
        severityFilter, setSeverityFilter, showNmapBanner,
        setShowNmapBanner, subfinderSubdomains, dismissNmapBanner,
    } = detail;

    useSetBreadcrumb(scanId, scan?.target ?? undefined);

    const { user, hasFeature } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const { error: toastError } = useToast();

    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const handleDownload = async (fmt: 'html' | 'pdf' | 'csv') => {
        if (downloading[fmt] || !scan) return;
        setDownloading(prev => ({ ...prev, [fmt]: true }));
        try {
            await downloadReport(scanId, fmt);
        } catch (err: unknown) {
            const e = err as { error?: { detail?: string }; message?: string };
            toastError(e?.error?.detail ?? e?.message ?? 'Report download failed. Please retry.');
        } finally {
            setDownloading(prev => ({ ...prev, [fmt]: false }));
        }
    };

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
        dismissActionError,
    } = actions;

    if (scanLoading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite' }} />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading scan...</span>
            <style>{`@keyframes sd-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (!scan) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            {scanFetchError === 'load_error' ? (
                <>
                    <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Failed to load scan</p>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Check your connection or try again.</p>
                    <button
                        onClick={() => detail.fetchScan()}
                        style={{ fontSize: 13, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', padding: 0 }}
                    >Retry</button>
                </>
            ) : (
                <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Scan not found</p>
            )}
            <Link href="/dashboard/scans" style={{ fontSize: 13, color: 'var(--accent-primary)', textDecoration: 'none' }}>← Back to Scans</Link>
        </div>
    );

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
            <div style={{
                backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)', padding: '20px 24px',
                display: 'flex', flexDirection: 'column', gap: 14,
                ...enterIn('slide-up', 300, 80),
            }}>
                <ScanHeader
                    scanId={scanId} target={scan.target} preset={preset} tools={tools}
                    currentStatus={currentStatus} cancelling={cancelling}
                    rescanning={rescanning} rescanError={rescanError}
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

            {/* ══ MAIN WORKSPACE — 70/30 split ═════════════════════════ */}
            <div
                className="scan-workspace-grid"
                style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 320px',
                    gap: 16,
                    alignItems: 'start',
                    ...enterIn('slide-up', 300, 100),
                }}
            >
                {/* ── LEFT 70%: Findings workspace ─────────────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12, minWidth: 0 }}>

                    {/* Live findings (running scan only) */}
                    {currentStatus === 'running' && (
                        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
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
                        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                            <ScanFindingsTable
                                findings={findings} filteredFindings={filteredFindings}
                                findingsLoading={findingsLoading} findingsError={findingsError}
                                severityFilter={severityFilter} currentStatus={currentStatus}
                                toolStatuses={toolStatuses as Record<string, string> | undefined}
                                tools={tools}
                                onClearFilter={() => setSeverityFilter('all')}
                                onRefresh={detail.fetchFindings}
                                onSelectFinding={setSelectedFinding}
                                onExclusionChange={handleToggleExclusion}
                            />
                        </div>
                    )}

                    {/* Compliance risk */}
                    {isCompleted && findings.length > 0 && (
                        <ScanComplianceCard scanId={scanId} findings={findings} />
                    )}

                    {/* Scan delta */}
                    {isCompleted && <ScanDelta scanId={scanId} />}
                </div>

                {/* ── RIGHT 30%: Execution + Intelligence ──────────── */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>

                    {/* AI Insights */}
                    <ScanInsightsCard scanId={scanId} initialInsights={scan.ai_insights ?? null} />

                    {/* Execution Timeline (Pipeline + Activity + Logs) */}
                    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
                        <ScanExecutionTimeline
                            scan={scan} findings={findings} tools={tools}
                            toolStatuses={toolStatuses} currentTool={currentTool}
                            scanStatus={currentStatus}
                        />
                    </div>

                    {/* Metadata */}
                    <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '14px 16px' }}>
                        <ScanMetaGrid
                            tools={tools} toolStatuses={toolStatuses}
                            startedAt={scan.started_at} durationSeconds={scan.duration_seconds}
                            findingsCount={findings.length} findingsLoading={findingsLoading}
                            findingsByTool={findingsByTool}
                            reportGeneratedAt={scanExt.report_generated_at ?? null}
                            currentStatus={currentStatus}
                        />
                    </div>
                </div>
            </div>

            {/* ══ FOOTER — completion actions ══════════════════════════ */}
            {isCompleted && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', ...enterIn('fade-in', 200) }}>
                    {scan.target_id && (
                        <Link href={`/dashboard/targets/${scan.target_id}`}
                            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-border)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-subtle)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-muted)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; }}>
                            View Target Profile →
                        </Link>
                    )}
                    {findings.length > 0 && (
                        <Link href={`/dashboard/findings?scan_id=${scanId}`}
                            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                            All Findings →
                        </Link>
                    )}
                    <Link href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                        style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                        <CalendarClock size={12} /> Schedule recurring →
                    </Link>
                    <button onClick={() => handleDownload('html')} disabled={downloading['html']}
                        style={{ padding: '7px 14px', fontSize: 12, fontWeight: 600, borderRadius: 'var(--radius-sm)', color: 'white', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', cursor: downloading['html'] ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-sans)', opacity: downloading['html'] ? 0.7 : 1 }}
                        onMouseEnter={e => { if (!downloading['html']) (e.currentTarget as HTMLElement).style.opacity = '0.86'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.opacity = '1'; }}>
                        <FileBarChart size={12} /> {downloading['html'] ? 'Downloading…' : 'HTML Report'}
                    </button>
                    {(isAdmin || hasFeature('pdf_reports')) && (
                        <button onClick={() => handleDownload('pdf')} disabled={downloading['pdf']}
                            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', cursor: downloading['pdf'] ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-sans)', opacity: downloading['pdf'] ? 0.7 : 1 }}
                            onMouseEnter={e => { if (!downloading['pdf']) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                            <Download size={12} /> {downloading['pdf'] ? 'Downloading…' : 'PDF'}
                        </button>
                    )}
                    {(isAdmin || hasFeature('csv_export')) && (
                        <button onClick={() => handleDownload('csv')} disabled={downloading['csv']}
                            style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', cursor: downloading['csv'] ? 'wait' : 'pointer', display: 'inline-flex', alignItems: 'center', gap: 6, fontFamily: 'var(--font-sans)', opacity: downloading['csv'] ? 0.7 : 1 }}
                            onMouseEnter={e => { if (!downloading['csv']) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}>
                            <Download size={12} /> {downloading['csv'] ? 'Downloading…' : 'CSV'}
                        </button>
                    )}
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
                @media (max-width: 1280px) { .scan-workspace-grid { grid-template-columns: 1fr 280px !important; } }
                @media (max-width: 1023px) { .scan-workspace-grid { grid-template-columns: 1fr !important; } }
                @media (max-width: 639px)  { .sev-chips-grid { grid-template-columns: repeat(5, minmax(52px, 1fr)) !important; overflow-x: auto; gap: 4px !important; } }
                @media (max-width: 479px)  { .scan-header-actions { flex-direction: column !important; align-items: stretch !important; } .scan-header-actions button, .scan-header-actions a { width: 100% !important; justify-content: center !important; } }
            `}</style>
        </div>
    );
}
