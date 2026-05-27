'use client';
// src/app/dashboard/scans/[id]/page.tsx

import React from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft, CheckCircle2, CalendarClock } from 'lucide-react';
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
    ScanSeverityChips,
    ScanFindingsTable,
    ScanComplianceCard,
} from '@/features/scans/components/scan-detail-components';

export default function ScanDetailPage() {
    const params = useParams();
    const router = useRouter();
    const scanId = params.id as string;

    const detail  = useScanDetail(scanId);
    const actions = useScanActions(scanId, detail.scan, detail.setFindings, detail.fetchScan);

    const { scan, scanLoading, findings, findingsLoading, findingsError, currentStatus,
            currentProgress, currentTool, toolStatuses, tools, preset,
            isCompleted, scanData, severityCounts, filteredFindings,
            severityFilter, setSeverityFilter, showNmapBanner,
            setShowNmapBanner, subfinderSubdomains, dismissNmapBanner } = detail;

    const { cancelling, rescanning, rescanError, actionError,
            showCancelConfirm, setShowCancelConfirm,
            showDeleteConfirm, setShowDeleteConfirm,
            showNmapModal, setShowNmapModal,
            selectedFinding, setSelectedFinding,
            handleCancel, handleDelete, handleRescan,
            handleStatusChange, handleToggleExclusion,
            dismissActionError } = actions;

    if (scanLoading) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <div style={{ width: 24, height: 24, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'sd-spin 0.7s linear infinite' }} />
            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading scan...</span>
            <style>{`@keyframes sd-spin { to { transform: rotate(360deg); } }`}</style>
        </div>
    );

    if (!scan) return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '80px 0', gap: 12 }}>
            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Scan not found</p>
            <Link href="/dashboard/scans" style={{ fontSize: 13, color: 'var(--accent-primary)', textDecoration: 'none' }}>← Back to Scans</Link>
        </div>
    );

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 40 }}>

            <Link href="/dashboard/scans" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none', alignSelf: 'flex-start', ...enterIn('fade-in', 200) }}
                onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}>
                <ArrowLeft size={14} /> Back to Scans
            </Link>

            {showNmapBanner && (
                <div style={enterIn('slide-down', 250)}>
                    <SubfinderNmapBanner
                        subdomains={subfinderSubdomains}
                        target={scan.target}
                        onDismiss={dismissNmapBanner}
                        onScan={() => { setShowNmapBanner(false); setShowNmapModal(true); }}
                    />
                </div>
            )}

            {/* Header + meta card */}
            <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 16, ...enterIn('slide-up', 300, 80) }}>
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
                <div style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: 16 }}>
                    <ScanMetaGrid
                        tools={tools} toolStatuses={toolStatuses}
                        startedAt={scan.started_at} durationSeconds={scan.duration_seconds}
                        findingsCount={findings.length} findingsLoading={findingsLoading}
                    />
                </div>
            </div>

            {/* Completion banner */}
            {isCompleted && (
                <div style={{ ...enterIn('slide-down', 300, 60), backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid #22c55e', borderRadius: 'var(--radius-md)', padding: '14px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                        <CheckCircle2 size={16} style={{ color: '#22c55e', flexShrink: 0 }} />
                        <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{findings.length} finding{findings.length !== 1 ? 's' : ''} found</span>
                        <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>· Review your findings below or schedule a recurring scan</span>
                    </div>
                    <Link href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '6px 12px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', textDecoration: 'none', color: 'var(--text-secondary)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-primary)'; el.style.borderColor = 'var(--border-strong)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.color = 'var(--text-secondary)'; el.style.borderColor = 'var(--border-default)'; }}>
                        <CalendarClock size={12} /> Schedule recurring scan
                    </Link>
                </div>
            )}

            {isCompleted && (
                <div style={enterIn('slide-up', 300, 80)}>
                    <ScanDelta scanId={scanId} />
                </div>
            )}

            {findings.length > 0 && (
                <div style={enterIn('scale-in', 250, 120)}>
                    <ScanSeverityChips severityCounts={severityCounts} severityFilter={severityFilter} onFilter={setSeverityFilter} />
                </div>
            )}

            {isCompleted && (
                <div style={enterIn('slide-down', 300, 100)}>
                    <ScanInsightsCard scanId={scanId} initialInsights={scan.ai_insights ?? null} />
                </div>
            )}

            {isCompleted && findings.length > 0 && (
                <div style={enterIn('slide-up', 300, 120)}>
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </div>
            )}

            <div style={enterIn('slide-up', 300, 140)}>
                <ScanFindingsTable
                    findings={findings} filteredFindings={filteredFindings}
                    findingsLoading={findingsLoading} findingsError={findingsError}
                    severityFilter={severityFilter} currentStatus={currentStatus}
                    onClearFilter={() => setSeverityFilter('all')}
                    onRefresh={detail.fetchFindings}
                    onSelectFinding={setSelectedFinding}
                    onExclusionChange={handleToggleExclusion}
                />
            </div>

            {isCompleted && scan.target_id && (
                <div style={{ display: 'flex', gap: 8 }}>
                    <Link href={`/dashboard/targets/${scan.target_id}`}
                        style={{ padding: '7px 14px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', color: 'var(--accent-primary)', backgroundColor: 'var(--accent-primary-muted)', border: '1px solid var(--accent-border)', textDecoration: 'none', fontFamily: 'var(--font-sans)', display: 'inline-flex', alignItems: 'center', gap: 6 }}
                        onMouseEnter={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-subtle)'; el.style.borderColor = 'var(--accent-primary)'; }}
                        onMouseLeave={e => { const el = e.currentTarget as HTMLElement; el.style.backgroundColor = 'var(--accent-primary-muted)'; el.style.borderColor = 'var(--accent-border)'; }}>
                        View Target Profile →
                    </Link>
                </div>
            )}

            {selectedFinding && (
                <FindingDetailModal finding={selectedFinding} onClose={() => setSelectedFinding(null)} onStatusChange={handleStatusChange} />
            )}
            {showNmapModal && (
                <NmapBulkModal subdomains={subfinderSubdomains} parentTarget={scan.target}
                    onClose={() => setShowNmapModal(false)}
                    onLaunched={id => router.push(`/dashboard/scans/bulk/${id}`)} />
            )}

            <style>{`
                @keyframes sd-spin { to { transform: rotate(360deg); } }
                @media (max-width: 1023px) { .fcol-desc { display: none; } }
                @media (max-width: 767px) { .fcol-cve { display: none; } .fcol-status { display: none; } }
                @media (max-width: 639px) { .fcol-tool { display: none; } .sev-chips-grid { grid-template-columns: repeat(5, minmax(52px, 1fr)) !important; overflow-x: auto; gap: 4px !important; } }
                @media (max-width: 479px) { .scan-header-actions { flex-direction: column !important; align-items: stretch !important; } .scan-header-actions button, .scan-header-actions a { width: 100% !important; justify-content: center !important; } }
            `}</style>

            <ConfirmDialog open={showCancelConfirm} title="Cancel scan" message={`Stop the scan running on ${scan.target}?`} detail="Findings collected so far will be preserved." confirmLabel="Cancel Scan" variant="warning"
                onConfirm={() => { setShowCancelConfirm(false); handleCancel(); }} onCancel={() => setShowCancelConfirm(false)} />
            <ConfirmDialog open={showDeleteConfirm} title="Delete scan" message="This will permanently delete the scan and all its findings." detail="This cannot be undone." confirmLabel="Delete" variant="danger"
                onConfirm={() => { setShowDeleteConfirm(false); handleDelete(); }} onCancel={() => setShowDeleteConfirm(false)} />
        </div>
    );
}
