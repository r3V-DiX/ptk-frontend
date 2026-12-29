'use client';
// src/app/dashboard/scans/[id]/page.tsx
// Scan Workspace — Sprint 5.2 information architecture.
// Layout: Header → Score hero → Results by area → Workspace tabs → Active tab panel

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import Link from 'next/link';
import { ArrowRight, Layers, Clock, Building2 } from 'lucide-react';
import { enterIn } from '@/lib/animations';
import { useReducedMotion } from '@/hooks/use-reduced-motion';
import { useOrgs } from '@/features/orgs/hooks/useOrgs';
import { useScanDetail } from '@/features/scans/hooks/use-scan-detail';
import { useScanActions } from '@/features/scans/hooks/use-scan-actions';
import { aiPentestService } from '@/features/ai-pentest/services/ai-pentest.service';
import type { AgentRun, AgentRunAuditReport } from '@/features/ai-pentest/types';
import {
    computeScore,
    countBySeverity,
    formatClock,
    type PriorityId,
} from '@/features/scans/lib/scan-metrics';
import { countDoneChecks, deriveChecks, deriveConsolidationStep, resolvePercent, summariseLiveScan } from '@/features/scans/lib/scan-live';
import { useElapsedSeconds } from '@/features/scans/hooks/use-elapsed';
import { useScanHandoff } from '@/features/scans/hooks/use-scan-handoff';
import type { SevKey } from '@/lib/utils/severity';
import ScanDetailPageModals from '@/features/scans/components/ScanDetailPageModals';
import SubfinderNmapBanner from '@/features/scans/components/SubfinderNmapBanner';
import ScanHeader from '@/features/scans/components/ScanHeader';
import ScanRiskOverviewCard from '@/features/scans/components/ScanRiskOverviewCard';
import ScanAreaCard from '@/features/scans/components/ScanAreaCard';
import ScanFindingsWorkspace from '@/features/scans/components/ScanFindingsWorkspace';
import ScanReportLoader from '@/features/scans/components/ScanReportLoader';
import { ScanExploitsTab } from '@/features/scans/components/ScanExploitsTab';
import ScanDetailTabs, {
    getTabLockReason,
    panelElementId,
    tabElementId,
    type ScanWorkspaceTab,
} from '@/features/scans/components/ScanDetailTabs';
import ScanOpsTabContent from '@/features/scans/components/ScanOpsTabContent';
import ScanInsightsCard from '@/components/scans/ScanInsightsCard';
import {
    ScanErrorBanners,
    ScanComplianceCard,
} from '@/features/scans/components/scan-detail-components';
import ScanLiveConsole from '@/features/scans/components/live/ScanLiveConsole';
import ScanChecksCard from '@/features/scans/components/live/ScanChecksCard';
import ScanLiveFeed from '@/features/scans/components/live/ScanLiveFeed';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import NotFound from '@/app/not-found';
import { useAccountMismatch } from '@/features/auth/hooks/useAccountMismatch';
import { AccountMismatchBanner, AccountMismatchNotFoundCard } from '@/features/auth/components';
import { stagger } from '@/features/scans/components/scan-report-style';
import '@/features/scans/components/scan-report.css';
import '@/features/scans/components/scan-live.css';

function TabPanel({ tab, children }: { tab: ScanWorkspaceTab; children: React.ReactNode }) {
    return (
        <div role="tabpanel" id={panelElementId(tab)} aria-labelledby={tabElementId(tab)} tabIndex={-1} className="sr-panel flex min-w-0 flex-col gap-4">
            {children}
        </div>
    );
}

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

    const {
        scan, scanLoading, scanFetchError, findings, findingsLoading, findingsError, currentStatus,
        currentProgress, currentTool, toolStatuses, tools, preset,
        isCompleted, isLive, scanData, findingsByTool,
        severityFilter, setSeverityFilter, showNmapBanner,
        setShowNmapBanner, subfinderSubdomains, dismissNmapBanner,
        findingsLoaded, resultsFinal, statusError, retryStatus,
    } = detail;

    useSetBreadcrumb(scanId, scan?.target ?? undefined);

    const reduceMotion = useReducedMotion();
    const [priorityFilter, setPriorityFilter] = useState<PriorityId | null>(null);
    const severityCounts = useMemo(() => countBySeverity(findings), [findings]);
    const findingsUnavailable = Boolean(findingsError) && findings.length === 0;
    const issueCount = findings.length - severityCounts.info;
    const isAiPentest = preset === 'ai_pentest';
    const [aiRun, setAiRun] = useState<AgentRun | null>(null);
    const [aiAudit, setAiAudit] = useState<AgentRunAuditReport | null>(null);
    useEffect(() => {
        if (!isAiPentest || !scan?.target_id) return;
        let cancelled = false;
        (async () => {
            try {
                const res = await aiPentestService.listRuns(scan.target_id ?? undefined);
                const match = (res.items ?? []).find((r) => r.scan_id === scanId) ?? null;
                if (cancelled || !match) return;
                setAiRun(match);
                const report = await aiPentestService.getAuditReport(match.id);
                if (!cancelled) setAiAudit(report);
            } catch {
                // Best effort; companion card still links to AI Pentest hub
            }
        })();
        return () => { cancelled = true; };
    }, [isAiPentest, scan?.target_id, scanId]);

    const checks = deriveChecks({ tools, toolStatuses, currentTool, scanStatus: currentStatus, findingsByTool });
    // AI consolidation is the final stage, so it counts as a step everywhere (header, counters, progress).
    const consolidation = deriveConsolidationStep(currentStatus, currentTool);
    const totalChecks = checks.length > 0 ? checks.length + 1 : 1;
    const finishedChecks = countDoneChecks(checks) + (checks.length > 0 && consolidation.state === 'done' ? 1 : 0);
    const liveScore = isCompleted && resultsFinal && !findingsUnavailable ? computeScore(severityCounts) : null;
    const elapsed = useElapsedSeconds({
        startedAt: scanData?.started_at || scan?.started_at,
        endedAt: scanData?.completed_at ?? scan?.completed_at,
        durationSeconds: scan?.duration_seconds,
        live: isLive && currentStatus !== 'queued',
    });
    const handoff = useScanHandoff({
        scanId,
        // Before the scan loads, status falls back to "queued" (live). That placeholder must not count
        // as watching a run, or an already-completed scan opens on the live view.
        isLive: isLive && scan !== null,
        isCompleted,
        // Final data has landed (score or "score unavailable"); a failed findings fetch must not block the hand-off.
        resultsReady: isCompleted && resultsFinal,
        paused: actions.selectedFinding !== null,
    });
    const { showLive, leaving, autoOpening, openResults, markInteracted } = handoff;
    const liveSummary = summariseLiveScan({
        status: currentStatus,
        checks,
        currentTool,
        findingsCount: findings.length,
        resultsReady: resultsFinal,
    });
    const livePercent = resolvePercent(currentStatus, currentProgress, finishedChecks, totalChecks);

    // Switching tabs must not cancel the automatic hand-off to the results view; only "Stay here" does.
    const handleTabChange = useCallback((tab: ScanWorkspaceTab) => {
        setActiveTab(tab);
        if (typeof window !== 'undefined') {
            const url = new URL(window.location.href);
            url.searchParams.set('tab', tab);
            window.history.replaceState({}, '', url.toString());
        }
    }, []);
    // A tab that is locked (e.g. ?tab=insights on a running scan) falls back to Issues Found.
    const visibleTab: ScanWorkspaceTab = getTabLockReason(activeTab, { isCompleted, isLive, findingsCount: findings.length })
        ? 'findings'
        : activeTab;

    const showFindings = useCallback(() => {
        handleTabChange('findings');
        requestAnimationFrame(() => {
            document.getElementById('findings-workspace')?.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
        });
    }, [handleTabChange, reduceMotion]);

    const filterBySeverity = useCallback((severity: SevKey) => {
        setPriorityFilter(null);
        setSeverityFilter(severityFilter === severity ? 'all' : severity);
        showFindings();
    }, [severityFilter, setSeverityFilter, showFindings]);

    const showPriority = useCallback((priority: PriorityId) => {
        setSeverityFilter('all');
        setPriorityFilter(priority);
        showFindings();
    }, [setSeverityFilter, showFindings]);

    const {
        cancelling, rescanning, rescanError, actionError,
        showCancelConfirm, setShowCancelConfirm,
        showDeleteConfirm, setShowDeleteConfirm,
        showNmapModal, setShowNmapModal,
        showRescanChoiceModal, setShowRescanChoiceModal,
        selectedFinding, setSelectedFinding,
        handleCancel, handleForceCancel, handleDelete, handleDeleted, handleRescan,
        handleRescanInScanOrg, handleRescanInActiveOrg,
        handleStatusChange,
        dismissActionError, dismissRescanError,
    } = actions;

    if (scanLoading) return <ScanReportLoader />;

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
        <div className="sr-root mx-auto flex w-full min-w-0 max-w-[1680px] flex-col gap-4 px-1 pb-10 sm:px-2 lg:px-4">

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

            {/* ══ HEADER ═════════════════════════════════════════════════ */}
            <div style={stagger(0)} className="sr-rv flex flex-col gap-3">
                {(scan.bulk_scan_id || (scan.schedule_id && !scan.bulk_scan_id)) && (
                    <div className="flex flex-wrap items-center gap-2.5">
                        {scan.bulk_scan_id && (
                            <Link
                                href={`/dashboard/scans/bulk/${scan.bulk_scan_id}`}
                                className="group/bulk inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--accent-border)] bg-[var(--bg-card)] px-3 text-[13px] font-semibold text-[var(--accent-primary-text)] no-underline shadow-xs transition-[background-color,box-shadow] duration-200 hover:bg-[var(--accent-subtle)] hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                            >
                                <Layers size={14} aria-hidden /> Part of bulk scan
                                <ArrowRight size={14} aria-hidden className="transition-transform duration-300 group-hover/bulk:translate-x-0.5" />
                            </Link>
                        )}
                        {scan.schedule_id && !scan.bulk_scan_id && (
                            <Link
                                href={`/dashboard/scheduled-scans/${scan.schedule_id}`}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[var(--border-default)] bg-[var(--bg-elevated)] px-2 py-0.5 text-xs text-[var(--text-secondary)] no-underline transition-colors hover:border-[var(--accent-border)] hover:text-[var(--accent-primary)]"
                            >
                                <Clock size={11} /> Scheduled scan →
                            </Link>
                        )}
                    </div>
                )}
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
                    targetId={scan.target_id ?? undefined}
                    durationSeconds={scan.duration_seconds}
                    liveElapsed={isLive && elapsed !== null ? formatClock(elapsed) : null}
                    finishedChecks={finishedChecks}
                    totalChecks={totalChecks}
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
                {isLive && statusError && (
                    <ErrorRetryBanner
                        error={statusError}
                        title="Live updates interrupted"
                        variant="warning"
                        compact
                        showRequestId={false}
                        onRetry={retryStatus}
                        retryLabel="Retry now"
                    />
                )}
            </div>

            {isAiPentest ? (
                <section
                    aria-label="AI Pentest V2 Summary"
                    className="mb-6 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 shadow-xs"
                >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                        <div className="flex items-center gap-4">
                            <div className="flex size-14 items-center justify-center rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-2xl font-bold text-[var(--text-primary)]">
                                {aiAudit?.overall_risk_grade ?? (aiRun?.status === 'COMPLETED' ? '—' : '…')}
                            </div>
                            <div>
                                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--text-muted)]">
                                    AI Pentest V2 Companion Scan
                                </div>
                                <div className="mt-0.5 text-base font-bold text-[var(--text-primary)]">
                                    {aiAudit
                                        ? `${aiAudit.findings.filter((f) => f.verification_status !== 'INCONCLUSIVE').length} counted finding(s) · Overall Grade ${aiAudit.overall_risk_grade ?? 'Not Graded'}`
                                        : aiRun
                                        ? `${aiRun.findings_count} finding(s) recorded · Status ${aiRun.status}`
                                        : 'Results are stored in AI Pentest V2.'}
                                </div>
                                <p className="mt-1 text-xs text-[var(--text-muted)]">
                                    Classic tool-runner checks and 0–100 scorecards do not apply to AI Pentest V2 runs. Use Download Report above for PDF/HTML or open the full V2 workspace.
                                </p>
                            </div>
                        </div>
                        <Link
                            href={aiRun ? `/dashboard/ai-pentest?runId=${encodeURIComponent(aiRun.id)}` : '/dashboard/ai-pentest'}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent-primary)] px-4 py-2 text-xs font-semibold text-white no-underline transition-colors hover:bg-[var(--accent-primary-hover)]"
                        >
                            Open AI Pentest Results
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </section>
            ) : showLive ? (
                <>
                    {/* ══ LIVE CONSOLE + CHECKS ══════════════════════════════ */}
                    <ScanLiveConsole
                        summary={liveSummary}
                        percent={livePercent}
                        finishedChecks={finishedChecks}
                        totalChecks={totalChecks}
                        elapsedSeconds={elapsed}
                        findingsCount={currentStatus === 'merging' && findings.length === 0 ? null : findings.length}
                        score={liveScore}
                        scoreUnavailable={isCompleted && resultsFinal && findingsUnavailable}
                        autoOpening={autoOpening}
                        leaving={leaving}
                        onOpenResults={openResults}
                        onStay={markInteracted}
                    />
                    <ScanChecksCard checks={checks} consolidation={consolidation} finishedChecks={finishedChecks} totalChecks={totalChecks} percent={livePercent} leaving={leaving} />
                </>
            ) : (
                <>
                    {/* ══ SCORE HERO + RESULTS BY AREA ═══════════════════════ */}
                    <ScanRiskOverviewCard
                        scanId={scan.id ?? scanId}
                        targetId={scan.target_id}
                        completedAt={scan.completed_at ?? scan.started_at}
                        target={scan.target}
                        tools={tools}
                        toolStatuses={toolStatuses as Record<string, string> | undefined}
                        findings={findings}
                        findingsLoading={findingsLoading}
                        severityFilter={severityFilter}
                        isCompleted={isCompleted}
                        isLive={isLive}
                        unavailable={findingsUnavailable}
                        onFilterSeverity={filterBySeverity}
                        onSeeWhatToFix={showPriority}
                    />
                    {findings.length > 0 && <ScanAreaCard findings={findings} />}
                </>
            )}

            {/* ══ WORKSPACE TABS NAVIGATION ══════════════════════════════ */}
            {!isAiPentest && (
            <ScanDetailTabs
                activeTab={visibleTab}
                onTabChange={handleTabChange}
                issueCount={issueCount}
                findingsCount={findings.length}
                isCompleted={isCompleted}
                isLive={isLive}
            />
            )}

            {/* ══ TAB 1: ISSUES FOUND ═══════════════════════════════════ */}
            {!isAiPentest && visibleTab === 'findings' && (
                <div id="findings-workspace" className="scroll-mt-20">
                    <TabPanel tab="findings">
                        {showLive ? (
                            <ScanLiveFeed
                                findings={findings}
                                findingsLoaded={findingsLoaded}
                                findingsError={findingsError}
                                mode={liveSummary.mode}
                                leaving={leaving}
                                onRetry={detail.fetchFindings}
                                onSelectFinding={setSelectedFinding}
                            />
                        ) : (
                            <ScanFindingsWorkspace
                                scanId={scanId}
                                target={scan.target}
                                findings={findings}
                                findingsLoading={findingsLoading}
                                findingsError={findingsError}
                                isLive={isLive}
                                severityFilter={severityFilter}
                                priorityFilter={priorityFilter}
                                onPriorityFilter={setPriorityFilter}
                                onClearSeverityFilter={() => setSeverityFilter('all')}
                                onRefresh={detail.fetchFindings}
                                onSelectFinding={setSelectedFinding}
                            />
                        )}
                    </TabPanel>
                </div>
            )}

            {/* ══ TAB 2: AI SUMMARY ═════════════════════════════════════ */}
            {visibleTab === 'insights' && isCompleted && (
                <TabPanel tab="insights">
                    <ScanInsightsCard scanId={scanId} initialInsights={scan.ai_insights ?? null} />
                </TabPanel>
            )}

            {/* ══ TAB 3: ATTACK RISK (EXPLOIT INTELLIGENCE) ═════════════ */}
            {visibleTab === 'exploits' && (
                <TabPanel tab="exploits">
                    <ScanExploitsTab scan={scan} findings={findings} onSelectFinding={setSelectedFinding} />
                </TabPanel>
            )}

            {/* ══ TAB 4: COMPLIANCE & FRAMEWORKS MATRIX ═════════════════ */}
            {visibleTab === 'compliance' && isCompleted && (
                <TabPanel tab="compliance">
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </TabPanel>
            )}

            {/* ══ TAB 5: SCAN LOGS (ENGINES, LOGS & DELTA) ══════════════ */}
            {visibleTab === 'ops' && (
                <TabPanel tab="ops">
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
                </TabPanel>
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
