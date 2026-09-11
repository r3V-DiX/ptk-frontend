'use client';
// src/app/dashboard/scans/[id]/page.tsx
// Scan Workspace — Sprint 5.2 information architecture.
// Layout: Header → Executive Summary → Main Workspace (70/30) → Footer

import React, { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useSetBreadcrumb } from '@/contexts/breadcrumb-context';
import Link from 'next/link';
import { ArrowLeft, CalendarClock, Layers, Clock, ShieldAlert, Sparkles, ShieldCheck, Activity, Terminal, Flame, ArrowRight, Target } from 'lucide-react';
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
import { ScanExploitsTab } from '@/features/scans/components/ScanExploitsTab';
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
    const [activeTab, setActiveTab] = useState<'findings' | 'exploits' | 'insights' | 'compliance' | 'ops'>('findings');

    // Sync tab with URL if needed
    const searchTab = typeof window !== 'undefined' ? new URLSearchParams(window.location.search).get('tab') : null;
    React.useEffect(() => {
        if (searchTab && ['findings', 'exploits', 'insights', 'compliance', 'ops'].includes(searchTab)) {
            setActiveTab(searchTab as any);
        }
    }, [searchTab]);

    const handleTabChange = (tab: 'findings' | 'exploits' | 'insights' | 'compliance' | 'ops') => {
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
                    durationSeconds={scan.duration_seconds}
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
                    isCompleted={isCompleted}
                    toolStatuses={toolStatuses as Record<string, string> | undefined}
                />

                {/* Post-Scan Next Steps & Workflow Strip (surfaced globally on completion) */}
                {isCompleted && (
                    <div className="mt-3 flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs flex-wrap">
                        <div className="flex items-center gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Next Actions:
                            </span>
                            <span className="text-xs text-[var(--text-secondary)] font-medium hidden md:inline">
                                Explore target attack surface or automate assessment
                            </span>
                        </div>
                        <div className="flex items-center gap-2 flex-wrap">
                            {scan.target_id && (
                                <Link
                                    href={`/dashboard/targets/${scan.target_id}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all no-underline shadow-2xs"
                                >
                                    <Target size={13} />
                                    <span>Target Profile</span>
                                </Link>
                            )}
                            {findings.length > 0 && (
                                <Link
                                    href={`/dashboard/findings?scan_id=${scanId}`}
                                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-all no-underline shadow-2xs"
                                >
                                    <ShieldAlert size={13} />
                                    <span>Findings Console</span>
                                </Link>
                            )}
                            <Link
                                href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)] hover:text-white border border-[var(--accent-border)] text-[var(--accent-primary-text)] transition-all no-underline shadow-2xs"
                            >
                                <CalendarClock size={13} />
                                <span>Schedule Recurring</span>
                            </Link>
                        </div>
                    </div>
                )}
            </div>

            {/* ══ WORKSPACE TABS NAVIGATION ══════════════════════════════ */}
            <div className="w-full p-1.5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                {/* Tab 1: Findings */}
                <button
                    type="button"
                    onClick={() => handleTabChange('findings')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 ${
                        activeTab === 'findings'
                            ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    <ShieldAlert size={15} className="shrink-0" />
                    <span>Findings &amp; Vulnerabilities</span>
                    <span
                        className={`px-2 py-0.5 rounded-full text-xs font-mono font-bold transition-all ${
                            activeTab === 'findings'
                                ? 'bg-white/20 text-white'
                                : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                        }`}
                    >
                        {findings.length}
                    </span>
                </button>

                {/* Tab 2: AI Security Briefing */}
                {isCompleted && (
                    <button
                        type="button"
                        onClick={() => handleTabChange('insights')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 ${
                            activeTab === 'insights'
                                ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                    >
                        <Sparkles size={15} className="shrink-0" />
                        <span>AI Security Briefing</span>
                        {scan.ai_insights ? (
                            <span className="size-2 rounded-full bg-amber-300 animate-pulse shrink-0" />
                        ) : (
                            <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-all ${
                                    activeTab === 'insights'
                                        ? 'bg-white/20 text-white'
                                        : 'bg-purple-500/10 text-purple-400 border border-purple-500/20'
                                }`}
                            >
                                Pentoolkit AI
                            </span>
                        )}
                    </button>
                )}

                {/* Tab 3: Exploit Intelligence */}
                {(isCompleted || findings.length > 0) && (
                    <button
                        type="button"
                        onClick={() => handleTabChange('exploits')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 ${
                            activeTab === 'exploits'
                                ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                    >
                        <Flame size={15} className={`shrink-0 ${activeTab === 'exploits' ? 'text-amber-200' : 'text-amber-400'}`} />
                        <span>Exploit Intelligence</span>
                        <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-all ${
                                activeTab === 'exploits'
                                    ? 'bg-white/20 text-white'
                                    : findings.length === 0
                                    ? 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20'
                                    : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                            }`}
                        >
                            {findings.length === 0 ? 'Verified' : 'Intel'}
                        </span>
                    </button>
                )}

                {/* Tab 4: Compliance & Frameworks */}
                {isCompleted && findings.length > 0 && (
                    <button
                        type="button"
                        onClick={() => handleTabChange('compliance')}
                        className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 ${
                            activeTab === 'compliance'
                                ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                        }`}
                    >
                        <ShieldCheck size={15} className="shrink-0" />
                        <span>Compliance &amp; Frameworks</span>
                        <span
                            className={`px-2 py-0.5 rounded-full text-[11px] font-mono font-bold transition-all ${
                                activeTab === 'compliance'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                            }`}
                        >
                            4 Frameworks
                        </span>
                    </button>
                )}

                {/* Tab 5: Engines, Logs & Delta */}
                <button
                    type="button"
                    onClick={() => handleTabChange('ops')}
                    className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer select-none whitespace-nowrap shrink-0 ${
                        activeTab === 'ops'
                            ? 'bg-[var(--accent-primary)] text-white shadow-sm shadow-[var(--accent-primary)]/25'
                            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                    }`}
                >
                    <Activity
                        size={15}
                        className={`shrink-0 ${
                            currentStatus === 'running' ? 'text-amber-300 animate-spin' : ''
                        }`}
                    />
                    <span>Engines, Logs &amp; Delta</span>
                    {currentStatus === 'running' ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-amber-400 text-slate-950 font-mono shadow-2xs animate-pulse">
                            Live
                        </span>
                    ) : (
                        <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold transition-all ${
                                activeTab === 'ops'
                                    ? 'bg-white/20 text-white'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                            }`}
                        >
                            {tools.length} Engines
                        </span>
                    )}
                </button>
            </div>

            {/* ══ TAB 1: FINDINGS & VULNERABILITIES WORKSPACE (Full-Width) ══ */}
            {activeTab === 'findings' && (
                <div className="w-full flex flex-col gap-4 min-w-0" style={enterIn('slide-up', 250, 40)}>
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
                        />
                    )}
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
                    <ScanExploitsTab scan={scan} findings={findings} />
                </div>
            )}

            {/* ══ TAB 4: COMPLIANCE & FRAMEWORKS MATRIX ═════════════════ */}
            {activeTab === 'compliance' && isCompleted && (
                <div style={enterIn('slide-up', 250, 40)}>
                    <ScanComplianceCard scanId={scanId} findings={findings} />
                </div>
            )}

            {/* ══ TAB 4: ENGINES, LOGS & DELTA ══════════════════════════ */}
            {activeTab === 'ops' && (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start" style={enterIn('slide-up', 250, 40)}>
                    {/* Execution Timeline (Pipeline + Activity + Terminal Logs) */}
                    <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                        <ScanExecutionTimeline
                            scan={scan} findings={findings} tools={tools}
                            toolStatuses={toolStatuses} currentTool={currentTool}
                            scanStatus={currentStatus}
                        />
                    </div>

                    {/* Right column: Scan Specification, Delta & Quick Links */}
                    <div className="flex flex-col gap-4">
                        {/* Scan Specification / Metadata */}
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 shadow-xs">
                            <ScanMetaGrid
                                tools={tools} toolStatuses={toolStatuses}
                                startedAt={scan.started_at} durationSeconds={scan.duration_seconds}
                                findingsCount={findings.length} findingsLoading={findingsLoading}
                                findingsByTool={findingsByTool}
                                reportGeneratedAt={scanExt.report_generated_at ?? null}
                                currentStatus={currentStatus}
                            />
                        </div>

                        {/* Comparative Scan Delta / Diff vs prior scan */}
                        {isCompleted && <ScanDelta scanId={scanId} />}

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
                                        <span>All Findings Repository</span>
                                        <span className="text-xs">→</span>
                                    </Link>
                                )}
                                <Link
                                    href={`/dashboard/scheduled-scans/new?target=${encodeURIComponent(scan.target)}&tools=${encodeURIComponent(tools.join(','))}`}
                                    className="inline-flex items-center gap-2 h-9 px-3 text-xs font-bold rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all no-underline shadow-2xs"
                                >
                                    <CalendarClock size={13} />
                                    <span>Schedule Recurring Scan</span>
                                </Link>
                            </div>
                        )}
                    </div>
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
