'use client';
// src/features/scans/components/ScanRiskOverviewCard.tsx
// Hero of the Scan Completed page: score ring, impact bars, score history and the next action.
// Numbers and graphs only; the maths lives in scan-metrics.ts and score-history.ts.

import { useMemo } from 'react';
import Link from 'next/link';
import { ArrowDown, CalendarClock } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { useAfterMount } from '@/hooks/use-after-mount';
import { useMagnetic } from '@/hooks/use-magnetic';
import type { SevKey } from '@/lib/utils/severity';
import { useScoreHistory } from '@/features/scans/hooks/use-score-history';
import {
    computeScore,
    countBySeverity,
    countFinishedChecks,
    getScoreBand,
    pluralise,
    pointsLostBySeverity,
    summariseRemediation,
    type PriorityId,
} from '@/features/scans/lib/scan-metrics';
import { countIssues } from '@/features/scans/lib/score-history';
import ImpactBars from './score-hero/ImpactBars';
import ScoreHistory from './score-hero/ScoreHistory';
import { CHART_HEIGHT } from './score-hero/ScoreHistoryChart';
import ScoreRing from './score-hero/ScoreRing';
import { cssVars, stagger } from './scan-report-style';
import './score-hero/score-hero.css';

interface Props {
    scanId: string;
    /** Links this scan to its history; without it the history matches on the target host. */
    targetId?: string | null;
    target: string;
    /** When this scan finished (falls back to when it started). */
    completedAt: string;
    tools: string[];
    toolStatuses?: Record<string, string> | null;
    findings: Finding[];
    severityFilter: string;
    isCompleted: boolean;
    /** True only while the scan is genuinely in progress. */
    isLive: boolean;
    /** Findings failed to load, so no honest score can be shown. */
    unavailable: boolean;
    onFilterSeverity: (severity: SevKey) => void;
    onSeeWhatToFix: (priority: PriorityId) => void;
}

const CARD_CLASS =
    'sh-card grid grid-cols-1 gap-5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center sm:gap-x-8 sm:p-4 xl:grid-cols-[auto_minmax(0,26rem)_minmax(0,1fr)] xl:gap-x-9 xl:px-6 xl:py-4';
const ASIDE_CLASS =
    'grid content-center gap-3 border-t border-[var(--border-subtle)] pt-4 sm:col-span-2 xl:col-span-1 xl:w-full xl:max-w-[36rem] xl:justify-self-end xl:border-l xl:border-t-0 xl:py-1 xl:pl-8 xl:pt-1';

function HeroSkeleton() {
    const sk = (d: number) => cssVars({ '--sk-d': `${d}ms` });
    return (
        <div className={CARD_CLASS} style={cssVars({ '--gc': 'var(--accent-primary)' })} role="status" aria-busy="true" aria-label="Loading score">
            <div className="sr-skel mx-auto size-24 rounded-full sm:mx-0 sm:size-[112px]" style={sk(0)} />
            <div className="grid min-w-0 gap-3.5">
                <div className="sr-skel h-4 w-48 rounded-md" style={sk(80)} />
                {[100, 84, 66].map((w, row) => (
                    <div key={row} className="sr-skel h-2.5 rounded-full" style={{ ...sk(160 + row * 80), width: `${w}%`, maxWidth: '36rem' }} />
                ))}
            </div>
            <div className={ASIDE_CLASS}>
                <div className="sr-skel rounded-xl" style={{ ...sk(200), height: CHART_HEIGHT + 34 }} />
                <div className="sr-skel h-[42px] rounded-[11px]" style={sk(320)} />
            </div>
        </div>
    );
}

function ScoreHero({
    scanId,
    targetId,
    target,
    completedAt,
    tools,
    toolStatuses,
    findings,
    severityFilter,
    isCompleted,
    isLive,
    unavailable,
    onFilterSeverity,
    onSeeWhatToFix,
}: Props) {
    const animateIn = useAfterMount();
    const magnetic = useMagnetic<HTMLElement>();

    const counts = useMemo(() => countBySeverity(findings), [findings]);
    const score = isCompleted && !unavailable ? computeScore(counts) : null;
    const lost = useMemo(() => pointsLostBySeverity(counts), [counts]);
    const remediation = useMemo(() => summariseRemediation(counts), [counts]);
    const band = getScoreBand(score ?? 0);

    const totalChecks = tools.length || 1;
    const finishedChecks = countFinishedChecks(toolStatuses, totalChecks, isCompleted);

    const completedTime = Date.parse(completedAt);
    const { state: history, retry } = useScoreHistory({ targetId, target, enabled: score !== null });

    const riskLabel = isLive ? 'Scanning' : unavailable ? 'Unavailable' : score === null ? 'Incomplete' : band.label;
    const riskColor = isLive ? 'var(--accent-primary)' : score === null ? 'var(--sev-medium)' : band.color;
    const scheduleHref = `/dashboard/scheduled-scans/new?target=${encodeURIComponent(target)}`;
    const ctaClass =
        'sr-shine inline-flex h-9 w-full cursor-pointer items-center justify-center gap-2 rounded-[11px] bg-[var(--accent-primary)] px-4 text-[13.5px] font-semibold text-white no-underline shadow-[0_8px_20px_-10px_var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:scale-[0.98]';

    return (
        <section
            style={{ ...stagger(1), ...cssVars({ '--gc': riskColor }) }}
            className={`sr-rv ${CARD_CLASS} ${animateIn ? 'sh-go' : ''}`}
            aria-label="Security score summary"
        >
            <ScoreRing score={score} color={riskColor} animateIn={animateIn} />

            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                    <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                        Your security score
                    </span>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: riskColor }}>
                        <i className="sh-risk-dot size-1.5 rounded-full" style={{ backgroundColor: riskColor }} aria-hidden />
                        {riskLabel}
                    </span>
                </div>
                {score === null ? (
                    <>
                        <h2 className="mt-1.5 text-xl font-bold leading-tight tracking-tight text-[var(--text-primary)]">
                            {isLive ? 'Security assessment in progress' : unavailable ? 'Results unavailable' : 'This scan did not finish'}
                        </h2>
                        <p className="mt-1.5 max-w-xl text-sm text-[var(--text-secondary)]">
                            {isLive
                                ? `Testing ${target} across ${pluralise(totalChecks, 'check')}.`
                                : unavailable
                                    ? "We couldn't load the findings for this scan. Use Try again below."
                                    : `${pluralise(findings.length, 'finding')} recorded before it stopped.`}
                        </p>
                    </>
                ) : (
                    <ImpactBars counts={counts} lost={lost} severityFilter={severityFilter} onFilterSeverity={onFilterSeverity} />
                )}
            </div>

            <div className={ASIDE_CLASS}>
                {score === null || Number.isNaN(completedTime) ? (
                    <>
                        <span className="text-xs font-semibold text-[var(--text-muted)]">Checks finished</span>
                        <div className="flex items-baseline gap-2">
                            <b className="font-mono text-3xl font-bold tracking-tight text-[var(--text-primary)] tabular-nums">{finishedChecks}</b>
                            <span className="text-sm text-[var(--text-muted)]">of {totalChecks}</span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded bg-[color-mix(in_srgb,var(--text-primary)_8%,transparent)]" aria-hidden>
                            <i className="block h-full bg-[var(--accent-primary)]" style={{ width: `${(finishedChecks / totalChecks) * 100}%` }} />
                        </div>
                    </>
                ) : (
                    <>
                        <ScoreHistory
                            state={history}
                            scanId={scanId}
                            completedTime={completedTime}
                            score={score}
                            issues={countIssues(counts)}
                            color={riskColor}
                            onRetry={retry}
                        />
                        {remediation.priority ? (
                            <button
                                ref={magnetic}
                                type="button"
                                onClick={() => remediation.priority && onSeeWhatToFix(remediation.priority)}
                                className={ctaClass}
                            >
                                See what to fix
                                <ArrowDown size={16} aria-hidden />
                            </button>
                        ) : (
                            <Link ref={magnetic} href={scheduleHref} className={ctaClass}>
                                Schedule a scan
                                <CalendarClock size={16} aria-hidden />
                            </Link>
                        )}
                    </>
                )}
            </div>
        </section>
    );
}

export default function ScanRiskOverviewCard({ findingsLoading = false, ...props }: Props & { findingsLoading?: boolean }) {
    if (findingsLoading && props.findings.length === 0) return <HeroSkeleton />;
    return <ScoreHero {...props} />;
}
