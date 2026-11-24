'use client';
// src/app/dashboard/scans/[id]/page.tsx
// Scan Workspace — Sprint 5.2 information architecture.
// Layout: Breadcrumbs → Unified Command Card (Header + Progress + 3-KPI & 5-Sev Grid) → Workspace Tabs

import React, { useState, useEffect, useRef } from 'react';
import { useParams } from 'next/navigation';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import Link from 'next/link';
import { ArrowLeft, Layers, Clock, Building2 } from 'lucide-react';
import { enterIn } from '@/lib/animations';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { useScanDetail } from '@/features/scans/hooks/use-scan-detail';
import { useScanActions } from '@/features/scans/hooks/use-scan-actions';
import ScanDetailPageModals from '@/features/scans/components/ScanDetailPageModals';
import SubfinderNmapBanner from '@/features/scans/components/SubfinderNmapBanner';
import ScanHeader from '@/features/scans/components/ScanHeader';
import ScanRiskOverviewCard from '@/features/scans/components/ScanRiskOverviewCard';
import ScanFindingsWorkspace from '@/features/scans/components/ScanFindingsWorkspace';
import { ScanExploitsTab } from '@/features/scans/components/ScanExploitsTab';
import ScanDetailTabs, { type ScanWorkspaceTab } from '@/features/scans/components/ScanDetailTabs';
import ScanOpsTabContent from '@/features/scans/components/ScanOpsTabContent';
import ScanInsightsCard from '@/components/scans/ScanInsightsCard';
import {
    ScanProgressBar,
    ScanErrorBanners,
    ScanComplianceCard,
} from '@/features/scans/components/scan-detail-components';
import {
    ScanLiveFindings,
} from '@/components/scans/ops';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import NotFound from '@/app/not-found';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';

export default function ScanDetailPage() {
    const params = useParams();
    const scanId = params.id as string;
    const detail = useScanDetail(scanId);
    const actions = useScanActions(scanId, detail.scan, detail.setFindings, detail.fetchScan);
    const { switchOrg, activeOrg } = useOrgs();
    const [showSwitchOrgModal, setShowSwitchOrgModal] = useState(false);
    const hasPromptedMismatch = React.useRef(false);
    const {
        hasAccountMismatch,
        targetEmail,
        currentEmail,
        isSwitching,
        isDismissed,
        dismiss,
        handleSwitchAccount,
    } = useAccountMismatch();

    useEffect(() => {
        if (detail.scan?.org_mismatch && !hasPromptedMismatch.current) {
            hasPromptedMismatch.current = true;
            setShowSwitchOrgModal(true);
        }
    }, [detail.scan?.org_mismatch]);
    
    // Sync tab with URL parameter on initialization
    const [activeTab, setActiveTab] = useState<ScanWorkspaceTab>(() => {
        if (typeof window !== 'undefined') {
            const searchTab = new URLSearchParams(window.location.search).get('tab');
            if (searchTab && ['findings', 'exploits', 'insights', 'compliance', 'ops'].includes(searchTab)) {
                return searchTab as ScanWorkspaceTab;
            }
        }
        return 'findings';
    });

    const handleTabChange = (tab: ScanWorkspaceTab) => {
        setActiveTab(tab);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('tab', tab);
            window.history.replaceState({}, '', url.toString());
        }
    };

    const {
        scan, scanLoading, scanFetchError, findings, findingsLoading, findingsError, currentStatus,
        currentProgress, currentTool, toolStatuses, tools, preset,
        isCompleted, isLive, scanData, findingsByTool, filteredFindings,
        severityFilter, setSeverityFilter, showNmapBanner,
        setShowNmapBanner, subfinderSubdomains, dismissNmapBanner,
    } = detail;

    useSetBreadcrumb(scanId, scan?.target ?? undefined);

    const {
        cancelling, rescanning, rescanError, actionError,
        showCancelConfirm, setShowCancelConfirm,
        showDeleteConfirm, setShowDeleteConfirm,
        showNmapModal, setShowNmapModal,
        showRescanChoiceModal, setShowRescanChoiceModal,
        selectedFinding, setSelectedFinding,
        handleCancel, handleForceCancel, handleDelete, handleDeleted, handleRescan,
        handleRescanInScanOrg, handleRescanInActiveOrg,
        handleStatusChange, handleToggleExclusion,
        dismissActionError, dismissRescanError,
    } = actions;

    if (scanLoading) {
        return (
            <div className="flex flex-col items-center justify-center gap-3 py-20">
                <div className="size-6 animate-spin rounded-full border-2 border-border border-t-primary" />
                <span className="text-xs text-text-muted">Loading scan...</span>
            </div>
        );
    }

    if (!scan) {
        if (scanFetchError === 'load_error') {
            return (
                <div className="max-w-2xl mx-auto py-16 space-y-4">
                    <ErrorRetryBanner
                        error="Failed to load scan. Check your network connection or server status and try again."
                        title="Scan Unavailable"
                        onRetry={() => detail.fetchScan()}
                        retryLabel="Retry Loading"
                    />
                    <div className="text-center">
                        <Link href="/dashboard/scans" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
                            ← Back to Scans
                        </Link>
                    </div>
                </div>
            );
        }
        if (scanFetchError === 'forbidden') {
            if (hasAccountMismatch && targetEmail && currentEmail) {
                return (
                    <AccountMismatchNotFoundCard
                        targetEmail={targetEmail}
                        currentEmail={currentEmail}
                        isSwitching={isSwitching}
                        onSwitchAccount={handleSwitchAccount}
                        title="Access Denied"
                        description="You do not have permission to view this scan with your current account."
                    />
                );
            }
            return (
                <div className="max-w-2xl mx-auto py-16 space-y-4">
                    <ErrorRetryBanner
                        error="You do not have permission to view this scan in your current organization context."
                        title="Access Denied"
                        onRetry={() => detail.fetchScan()}
                        retryLabel="Retry"
                    />
                    <div className="text-center">
                        <Link href="/dashboard/scans" className="text-xs font-semibold text-[var(--accent-primary)] hover:underline">
                            ← Back to Scans
                        </Link>
                    </div>
                </div>
            );
        }
        if (hasAccountMismatch && targetEmail && currentEmail) {
            return (
                <AccountMismatchNotFoundCard
                    targetEmail={targetEmail}
                    currentEmail={currentEmail}
                    isSwitching={isSwitching}
                    onSwitchAccount={handleSwitchAccount}
                />
            );
        }
        return <NotFound />;
    }



    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingBottom: 40 }}>

            {/* ── Account Mismatch Notification Banner ── */}
            {hasAccountMismatch && !isDismissed && targetEmail && currentEmail && (
                <AccountMismatchBanner
                    targetEmail={targetEmail}
                    currentEmail={currentEmail}
                    isSwitching={isSwitching}
                    onSwitchAccount={handleSwitchAccount}
                    onDismiss={dismiss}
                />
            )}

            {/* ── Breadcrumb ────────────────────────────────────────────── */}
            <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', ...enterIn('fade-in', 200) }}>
                <Link
                    href="/dashboard/scans"
                    style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text-muted)', textDecoration: 'none' }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
                >
                    <ArrowLeft size={14} /> Back to Scans
                </Link>

                {scan.bulk_scan_id && (
                    <>
                        <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                        <Link
                            href={`/dashboard/scans/bulk/${scan.bulk_scan_id}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', textDecoration: 'none' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
                        >
                            <Layers size={11} /> Part of bulk scan →
                        </Link>
                    </>
                )}

                {scan.schedule_id && !scan.bulk_scan_id && (
                    <>
                        <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                        <Link
                            href={`/dashboard/scheduled-scans/${scan.schedule_id}`}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 12, padding: '3px 8px', borderRadius: 'var(--radius-sm)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-secondary)', textDecoration: 'none' }}
                            onMouseEnter={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--accent-border)'; (e.currentTarget as HTMLElement).style.color = 'var(--accent-primary)'; }}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
                        >
                            <Clock size={11} /> Scheduled scan →
                        </Link>
                    </>
                )}
            </div>

            {/* ── Context Mismatch Banner ─────────────────────────────── */}
            {scan.org_mismatch && (
                <div
                    style={enterIn('slide-down', 200)}
                    className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-amber-500/30 bg-amber-500/10 text-amber-200 text-sm shadow-xs"
                >
                    <div className="flex items-center gap-2.5">
                        <Building2 size={16} className="text-amber-400 shrink-0" />
                        <span>
                            This scan belongs to <strong>{scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'another workspace')}</strong>.
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={() => setShowSwitchOrgModal(true)}
                        className="px-3 py-1.5 text-xs font-semibold rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/40 transition-colors cursor-pointer"
                    >
                        Switch to {scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'Workspace')}
                    </button>
                </div>
            )}

            {/* ── Nmap banner ─────────────────────────────────────────── */}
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

            {/* ══ REPORT / SCAN HEADER ═══════════════════════════════ */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col gap-4">
                <ScanHeader
                    scanId={scanId}
                    target={scan.target}
                    preset={preset}
                    tools={tools}
                    currentStatus={currentStatus}
                    cancelling={cancelling}
                    rescanning={rescanning}
                    rescanError={rescanError}
                    onDismissRescanError={dismissRescanError}
                    hasReport={scan.has_report || !!scan.report_path}
                    targetId={scan.target_id ?? undefined}
                    durationSeconds={scan.duration_seconds}
                    onCancelClick={() => setShowCancelConfirm(true)}
                    onForceCancelClick={handleForceCancel}
                    onDeleteClick={() => setShowDeleteConfirm(true)}
                    onRescan={handleRescan}
                />
                <ScanErrorBanners
                    currentStatus={currentStatus}
                    scanError={scan.error}
                    toolErrors={scan.tool_errors}
                    actionError={actionError}
                    onDismissActionError={dismissActionError}
                />
                {(currentStatus === 'running' || currentStatus === 'merging') && (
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
                        durationSeconds={scan.duration_seconds}
                    />
                )}
            </div>

            {/* ══ RISK OVERVIEW CARD (SCORE RING + SUMMARY + DISTRIBUTION + FACTS) ═════ */}
            <ScanRiskOverviewCard
                target={scan.target}
                preset={preset}
                durationSeconds={scan.duration_seconds}
                tools={tools}
                toolStatuses={toolStatuses as Record<string, string> | undefined}
                findings={findings}
                findingsLoading={findingsLoading}
                severityFilter={severityFilter}
                onSeverityFilter={setSeverityFilter}
                isCompleted={isCompleted}
                isLive={isLive}
                onViewFindings={() => {
                    handleTabChange('findings');
                    const el = document.getElementById('findings-workspace');
                    if (el) el.scrollIntoView({ behavior: 'smooth' });
                }}
            />

            {/* ══ WORKSPACE TABS NAVIGATION ══════════════════════════════ */}
            <ScanDetailTabs
                activeTab={activeTab}
                onTabChange={handleTabChange}
                findingsCount={findings.length}
                isCompleted={isCompleted}
                hasAiInsights={!!scan.ai_insights}
                toolsCount={tools.length}
                currentStatus={currentStatus}
            />

            {/* ══ TAB 1: FINDINGS & VULNERABILITIES WORKSPACE (Full-Width) ══ */}
            {activeTab === 'findings' && (
                <div id="findings-workspace" className="w-full flex flex-col gap-4 min-w-0" style={enterIn('slide-up', 250, 40)}>
                    {currentStatus === 'running' && (
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                            <ScanLiveFindings
                                findings={findings}
                                findingsLoading={findingsLoading}
                                scanStatus={currentStatus}
                                severityFilter={severityFilter}
                                onSeverityFilter={setSeverityFilter}
                                onStatusChange={handleStatusChange}
                                maxVisible={10}
                            />
                        </div>
                    )}

                    <ScanFindingsWorkspace
                        scanId={scanId}
                        target={scan.target}
                        findings={findings}
                        filteredFindings={filteredFindings}
                        findingsLoading={findingsLoading}
                        findingsError={findingsError}
                        severityFilter={severityFilter}
                        currentStatus={currentStatus}
                        toolStatuses={toolStatuses as Record<string, string> | undefined}
                        tools={tools}
                        onClearFilter={() => setSeverityFilter('all')}
                        onSeverityFilter={setSeverityFilter}
                        onRefresh={detail.fetchFindings}
                        onSelectFinding={setSelectedFinding}
                        onExclusionChange={handleToggleExclusion}
                    />
                </div>
            )}

            {/* ══ TAB 2: AI SECURITY BRIEFING ═══════════════════════════ */}
            {activeTab === 'insights' && isCompleted && (
                <div style={enterIn('slide-up', 250, 40)}>
                    <ScanInsightsCard scanId={scanId} initialInsights={scan.ai_insights ?? null} />
                </div>
            )}

            {/* ══ TAB 3: EXPLOIT INTELLIGENCE ═══════════════════════════ */}
            {activeTab === 'exploits' && (
                <div style={enterIn('slide-up', 250, 40)}>
                    <ScanExploitsTab scan={scan} findings={findings} onSelectFinding={setSelectedFinding} />
                </div>
            )}

            {/* ══ TAB 4: COMPLIANCE & FRAMEWORKS MATRIX ═════════════════ */}
            {activeTab === 'compliance' && isCompleted && (
                <div style={enterIn('slide-up', 250, 40)}>
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </div>
            )}

            {/* ══ TAB 5: ENGINES, LOGS & DELTA ══════════════════════════ */}
            {activeTab === 'ops' && (
                <ScanOpsTabContent
                    scanId={scanId}
                    scan={scan}
                    findings={findings}
                    findingsLoading={findingsLoading}
                    tools={tools}
                    toolStatuses={toolStatuses as Record<string, string> | null}
                    currentTool={currentTool}
                    currentStatus={currentStatus}
                    findingsByTool={findingsByTool}
                    isCompleted={isCompleted}
                />
            )}

            {/* ── Modals & Dialogs ────────────────────────────────────── */}
            <ScanDetailPageModals
                selectedFinding={selectedFinding}
                onCloseFinding={() => setSelectedFinding(null)}
                onStatusChange={handleStatusChange}
                findings={findings}
                onSelectFinding={setSelectedFinding}
                showNmapModal={showNmapModal}
                onCloseNmapModal={() => setShowNmapModal(false)}
                subfinderSubdomains={subfinderSubdomains}
                target={scan.target}
                showCancelConfirm={showCancelConfirm}
                onCloseCancelConfirm={() => setShowCancelConfirm(false)}
                onConfirmCancel={handleCancel}
                showDeleteConfirm={showDeleteConfirm}
                onCloseDeleteConfirm={() => setShowDeleteConfirm(false)}
                onConfirmDelete={handleDelete}
                onDeleted={handleDeleted}
                showRescanChoiceModal={showRescanChoiceModal}
                onCloseRescanChoiceModal={() => setShowRescanChoiceModal(false)}
                onRescanInScanOrg={handleRescanInScanOrg}
                onRescanInActiveOrg={handleRescanInActiveOrg}
                scanOrgName={scan.org_name || (scan.is_personal ? 'Personal Workspace' : undefined)}
                activeOrgName={activeOrg?.name || 'Personal Workspace'}
                rescanning={rescanning}
            />

            {/* ── Switch Workspace Profile Modal ───────────────────────── */}
            {scan && (
                <ConfirmDialog
                    open={showSwitchOrgModal}
                    title="Switch Workspace Profile"
                    message={`This scan belongs to ${scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'another profile')}.`}
                    detail={`Your active workspace is currently "${activeOrg?.name || 'Personal Workspace'}". Switch to ${scan.org_name || 'the scan’s workspace'} to access reports, insights, and run actions under the appropriate profile.`}
                    confirmLabel={`Switch to ${scan.org_name || (scan.is_personal ? 'Personal Workspace' : 'Workspace')}`}
                    cancelLabel="Stay in Current Profile"
                    variant="info"
                    onConfirm={() => {
                        setShowSwitchOrgModal(false);
                        switchOrg(scan.is_personal ? null : (scan.org_id ?? null));
                    }}
                    onCancel={() => setShowSwitchOrgModal(false)}
                />
            )}
        </div>
    );
}
