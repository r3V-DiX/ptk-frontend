'use client';
// src/features/targets/components/OverviewTab.tsx
// Target Overview: score, severity, key numbers, scan charts, attack surface and the bottom row.
// Data comes from props the page already loads (/summary, /scans, credentials) plus the shared /intelligence profile.
// This component makes no requests of its own.

import React from 'react';
import { normalizeStatus, isCompletedStatus } from '@/lib/utils/scan-status';
import { useAssetIntelligence } from '@/features/targets/intelligence';
import { AiSummaryCard } from './overview/AiSummaryCard';
import { AtRiskSubdomainsCard, type AtRiskChild } from './overview/AtRiskSubdomainsCard';
import { AttackSurfaceCard } from './overview/AttackSurfaceCard';
import { ThreatStudioCard } from './overview/ThreatStudioCard';
import { FirstScanCard } from './overview/FirstScanCard';
import { FindingsPerScanChart } from './overview/FindingsPerScanChart';
import { HeroScore } from './overview/HeroScore';
import { KeyNumbers } from './overview/KeyNumbers';
import { RecentScansCard } from './overview/RecentScansCard';
import { ScanRunsChart } from './overview/ScanRunsChart';
import { SecuritySetupCard } from './overview/SecuritySetupCard';
import { SeverityDonut } from './overview/SeverityDonut';
import { TopIssuesCard } from './overview/TopIssuesCard';
import {
    buildScorePoints, countOutcomes, deriveSetupSteps, isSetupReady, showFirstScanPrompt, readSeverityCounts, safeCount, toScanRuns,
    type SeverityKey, type SetupStepId,
} from './overview/overview-helpers';
import './overview/overview.css';
import type { Tab } from './TargetHeader';

// ─── Types ────────────────────────────────────────────────────────────────────

export interface TargetStats {
    total_scans:       number;
    open_findings:     number;
    total_findings:    number;
    fixed_findings:    number;
    score:             number;
    by_severity:       Record<string, number>;
    open_by_severity:  Record<string, number>;
    last_scan_status:  string | null;
    child_count?:      number;
    children_at_risk?: AtRiskChild[];
}

export interface TargetScan {
    id: string;
    target: string;
    tools: string[];
    status: string;
    findings_count: number;
    /** Lowercase keys, only the severities that occurred. `{}` for old or unfinalized scans. */
    findings_by_severity?: Record<string, number>;
    duration_seconds?: number | null;
    started_at: string;
    completed_at: string | null;
    created_at?: string;
    progress: { percent: number };
}

export interface OverviewTabProps {
    target: {
        id: string;
        host: string;
        is_group: boolean;
        stats?: TargetStats;
        is_verified?: boolean;
    };
    scans: TargetScan[];
    /** Credentials total loaded by the page; `undefined` while loading or if the request failed. */
    credentialsTotal?: number;
    scansLoading?: boolean;
    scansError?: boolean;
    onRetryScans?: () => void;
    /** Opens the scan launcher. */
    onScanLaunched?: () => void;
    onViewAllScans?: () => void;
    onViewFindings?: (severity?: SeverityKey) => void;
    onNavigate?: (tab: Tab) => void;
}

// ─── Main component ───────────────────────────────────────────────────────────

export function OverviewTab({
    target, scans, credentialsTotal, scansLoading = false, scansError = false, onRetryScans,
    onScanLaunched, onViewAllScans, onViewFindings, onNavigate,
}: OverviewTabProps) {
    const { data: intel, loading: intelLoading, error: intelError, refetch: refetchIntel } = useAssetIntelligence(target.id);
    const stats = target.stats;
    const isGroup = target.is_group;

    const runs = React.useMemo(() => toScanRuns(scans, normalizeStatus, stats?.total_scans), [scans, stats?.total_scans]);
    const newestFirst = React.useMemo(() => [...runs].reverse(), [runs]);
    const scorePoints = React.useMemo(() => buildScorePoints(intel?.risk.score_history), [intel]);
    const scansReady = !scansLoading && !scansError;

    const openCounts = readSeverityCounts(stats?.open_by_severity);
    const criticalHighOpen = stats ? safeCount(openCounts.critical) + safeCount(openCounts.high) : undefined;
    const totalFindings = safeCount(stats?.total_findings);
    const fixRate = totalFindings > 0 ? Math.round((safeCount(stats?.fixed_findings) / totalFindings) * 100) : null;
    const hasScans = safeCount(stats?.total_scans) > 0 || scans.length > 0;
    const score = stats && hasScans && Number.isFinite(stats.score) ? Math.round(stats.score) : null;
    const intelFailed = !intelLoading && (Boolean(intelError) || !intel);

    const completedScans = runs.filter(r => isCompletedStatus(r.status)).length;
    const setupInput = {
        hasCompletedScan: scansReady ? completedScans > 0 : undefined,
        isVerified: Boolean(target.is_verified),
        credentialsTotal,
        criticalHighOpen,
    };
    const setupReady = isSetupReady(setupInput);
    const steps = deriveSetupSteps(setupInput);
    const firstScan = showFirstScanPrompt({ isGroup, scansReady, scanCount: scans.length, totalScans: safeCount(stats?.total_scans) });

    const go = (tab: Tab) => () => onNavigate?.(tab);
    const fixFirst: SeverityKey = safeCount(openCounts.critical) > 0 ? 'critical' : 'high';
    const runSetupAction = (id: SetupStepId) => {
        if (id === 'scan') onScanLaunched?.();
        else if (id === 'ownership') onNavigate?.('verification');
        else if (id === 'login') onNavigate?.('credentials');
        else if (id === 'fix') onViewFindings?.(fixFirst);
    };
    const viewFindings = (severity?: SeverityKey) => onViewFindings?.(severity);

    return (
        <div className="flex min-w-0 flex-col gap-5">
            {/* Hero: score, severity, key numbers */}
            <section
                aria-label="Security overview"
                style={{ '--i': 0 } as React.CSSProperties}
                className="ovw-rise grid min-w-0 grid-cols-1 gap-px overflow-hidden rounded-[20px] border border-[var(--border-default)] bg-[var(--border-default)] shadow-xs md:grid-cols-2 xl:grid-cols-[minmax(0,0.9fr)_minmax(0,1.35fr)_minmax(0,1fr)]"
            >
                <div className="bg-[var(--bg-card)] md:col-span-2 xl:col-span-1"><HeroScore score={score} isGroup={isGroup} /></div>
                {stats && (
                    <>
                        <div className="min-w-0 bg-[var(--bg-card)]">
                            <SeverityDonut counts={openCounts} onViewFindings={viewFindings} />
                        </div>
                        <div className="min-w-0 bg-[var(--bg-card)]">
                            <KeyNumbers
                                isGroup={isGroup}
                                total={isGroup ? safeCount(stats.child_count) : safeCount(stats.total_scans)}
                                outcomes={!isGroup && scansReady ? countOutcomes(runs) : null}
                                open={safeCount(stats.open_findings)}
                                urgent={(criticalHighOpen ?? 0) > 0}
                                fixed={safeCount(stats.fixed_findings)}
                                fixRate={fixRate}
                            />
                        </div>
                    </>
                )}
            </section>

            {firstScan && <FirstScanCard host={target.host} onRun={onScanLaunched} />}

            <div className="grid min-w-0 gap-5 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
                <FindingsPerScanChart runs={runs} scorePoints={scorePoints} loading={scansLoading} error={scansError} onRetry={onRetryScans} index={1} />
                <AiSummaryCard onGenerate={onNavigate ? go('ai-summary') : undefined} />
            </div>

            <div className={`grid min-w-0 gap-5 ${isGroup ? '' : 'lg:grid-cols-2'}`}>
                <ScanRunsChart runs={runs} loading={scansLoading} error={scansError} onRetry={onRetryScans} index={5} />
                {!isGroup && (
                    <AttackSurfaceCard
                        intel={intel}
                        loading={intelLoading}
                        error={intelFailed}
                        onRetry={refetchIntel}
                        onDetails={go('surface')}
                        index={6}
                    />
                )}
            </div>

            <div className={`grid min-w-0 items-stretch gap-5 md:grid-cols-2 ${isGroup ? '' : 'xl:grid-cols-3 md:[&>*:last-child:nth-child(odd)]:col-span-2 xl:[&>*:last-child:nth-child(odd)]:col-span-1'}`}>
                {isGroup ? (
                    <AtRiskSubdomainsCard rows={stats?.children_at_risk} onViewAll={go('subdomains')} />
                ) : (
                    <TopIssuesCard
                        findings={intel?.top_findings}
                        loading={intelLoading}
                        error={intelFailed}
                        onRetry={refetchIntel}
                        onViewFindings={viewFindings}
                        index={7}
                    />
                )}
                <RecentScansCard runs={newestFirst} loading={scansLoading} error={scansError} onRetry={onRetryScans} onViewAll={onViewAllScans} index={8} />
                {!isGroup && (
                    <SecuritySetupCard
                        steps={steps}
                        loading={!setupReady}
                        host={target.host}
                        completedScans={completedScans}
                        credentialsTotal={credentialsTotal}
                        criticalHighOpen={criticalHighOpen}
                        onAction={runSetupAction}
                        index={9}
                    />
                )}
                {!isGroup && (
                    <ThreatStudioCard targetId={target.id} host={target.host} />
                )}
            </div>
        </div>
    );
}
