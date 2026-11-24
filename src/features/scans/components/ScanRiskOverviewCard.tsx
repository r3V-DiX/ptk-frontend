'use client';
// src/features/scans/components/ScanRiskOverviewCard.tsx
// Authoritative Beginner-Friendly Scan Risk Overview Hero Card
// Prioritizes: 1. Risk Score, 2. Overall Scan Result, 3. What Needs Attention, 4. Recommended Actions
// Technical details (engines, duration, profile) are cleanly kept secondary.

import React, { useMemo, useState } from 'react';
import type { Finding } from '@/features/findings/services/findings.service';
import {
    ShieldCheck,
    ShieldAlert,
    AlertTriangle,
    CheckCircle2,
    Clock,
    Cpu,
    Activity,
    Info,
    Loader2,
} from 'lucide-react';
import Link from 'next/link';

interface Props {
    target: string;
    preset: string | null;
    durationSeconds?: number | null;
    tools: string[];
    toolStatuses?: Record<string, string> | null;
    findings: Finding[];
    findingsLoading?: boolean;
    severityFilter?: string;
    onSeverityFilter?: (sev: string) => void;
    isCompleted?: boolean;
    /** True only while the scan is genuinely in progress. Defaults to !isCompleted. */
    isLive?: boolean;
    onViewFindings?: () => void;
}

/**
 * Accessible info tooltip with keyboard focus and hover support.
 */
function InfoTooltip({
    text,
    side = 'top',
    className = 'ml-1',
}: {
    text: string;
    side?: 'top' | 'bottom';
    className?: string;
}) {
    const [open, setOpen] = useState(false);

    return (
        <span className={`relative inline-flex items-center align-middle ${className}`}>
            <button
                type="button"
                aria-label={text}
                tabIndex={0}
                onMouseEnter={() => setOpen(true)}
                onMouseLeave={() => setOpen(false)}
                onFocus={() => setOpen(true)}
                onBlur={() => setOpen(false)}
                onClick={(e) => {
                    e.stopPropagation();
                    e.preventDefault();
                    setOpen((v) => !v);
                }}
                onKeyDown={(e) => {
                    if (e.key === 'Escape') setOpen(false);
                    if (e.key === 'Enter' || e.key === ' ') {
                        e.stopPropagation();
                    }
                }}
                className="inline-flex items-center justify-center size-3.5 rounded-full text-[var(--text-muted)] hover:text-[var(--text-primary)] focus:text-[var(--text-primary)] focus:outline-none focus:ring-1 focus:ring-[var(--accent-primary)] cursor-help transition-colors"
            >
                <Info size={11} className="shrink-0" />
            </button>
            {open && (
                <span
                    role="tooltip"
                    className={`absolute ${
                        side === 'top' ? 'bottom-full mb-1.5' : 'top-full mt-1.5'
                    } left-1/2 -translate-x-1/2 z-50 w-52 sm:w-60 p-2 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-medium text-[var(--text-primary)] leading-normal shadow-lg pointer-events-none text-center`}
                >
                    {text}
                </span>
            )}
        </span>
    );
}

export default function ScanRiskOverviewCard({
    target,
    preset,
    durationSeconds,
    tools,
    toolStatuses,
    findings,
    findingsLoading = false,
    severityFilter = 'all',
    onSeverityFilter,
    isCompleted = true,
    isLive,
    onViewFindings,
}: Props) {
    // Animate only for genuinely live scans; failed/cancelled/timeout scans must not show loaders.
    const showLoaders = isLive ?? !isCompleted;
    // 1. Calculate severity counts
    const counts = useMemo(() => {
        let crit = 0;
        let high = 0;
        let med = 0;
        let low = 0;
        let info = 0;

        for (const f of findings) {
            const s = (f.effective_severity || f.severity || '').toLowerCase();
            if (s === 'critical') crit++;
            else if (s === 'high') high++;
            else if (s === 'medium') med++;
            else if (s === 'low') low++;
            else info++;
        }
        const total = findings.length;
        return { crit, high, med, low, info, total };
    }, [findings]);

    // 2. Security score (0-100) — strictly null while scan is running
    const score = useMemo(() => {
        if (!isCompleted) return null;
        if (findings.length === 0) return 100;
        const deduction = counts.crit * 25 + counts.high * 10 + counts.med * 4 + counts.low * 1;
        return Math.max(0, Math.min(100, 100 - deduction));
    }, [isCompleted, findings.length, counts]);

    // 3. Human-friendly score grade & posture badge (Priority 1)
    const scoreGrade = useMemo(() => {
        if (score == null) {
            return {
                grade: 'Scan in Progress',
                status: 'Analyzing',
                color: 'var(--text-muted, #94a3b8)',
                desc: 'Security score will be calculated as soon as all checks finish.',
            };
        }
        if (score >= 90) {
            return {
                grade: 'Low Risk',
                status: 'Secure Posture',
                color: 'var(--status-success, #16a34a)',
                desc: 'No critical exposures found. Target is well-protected.',
            };
        }
        if (score >= 75) {
            return {
                grade: 'Needs Attention',
                status: 'Attention Required',
                color: 'var(--sev-high, #ea580c)',
                desc: counts.crit > 0
                    ? `${counts.crit} critical exposure${counts.crit > 1 ? 's require' : ' requires'} immediate remediation.`
                    : `${counts.high} high-severity issue${counts.high !== 1 ? 's are' : ' is'} open for review.`,
            };
        }
        if (score >= 50) {
            return {
                grade: 'Moderate Risk',
                status: 'Elevated Risk',
                color: 'var(--sev-medium, #d97706)',
                desc: 'Multiple vulnerabilities leave services exposed.',
            };
        }
        return {
            grade: 'High Risk',
            status: 'Critical Exposure',
            color: 'var(--sev-critical, #dc2626)',
            desc: 'Severe vulnerabilities identified. Immediate containment recommended.',
        };
    }, [score, counts]);

    // SVG Ring circle properties
    const radius = 38;
    const circumference = 2 * Math.PI * radius; // ~238.76
    const strokeDashoffset = score == null ? circumference : circumference - (circumference * score) / 100;

    // 4. Overall scan result in plain English (Priority 2)
    const resultHeadline = useMemo(() => {
        if (!isCompleted) {
            return {
                title: 'Security assessment in progress',
                subtitlePrefix: `Testing ${target} for security `,
                subtitleSuffix: ` across active security modules. Live findings appear below in real time.`,
                badge: 'Scanning Now',
                badgeStyle: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
            };
        }
        if (counts.total === 0) {
            return {
                title: 'Everything looks good — 0 vulnerabilities found',
                subtitlePrefix: `Your target passed all active security checks with no open `,
                subtitleSuffix: ` detected.`,
                badge: 'Clean / Passed',
                badgeStyle: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20',
            };
        }
        if (counts.crit > 0) {
            return {
                title: `${counts.crit} Critical ${counts.high > 0 ? `& ${counts.high} High` : ''} issue${counts.crit + counts.high > 1 ? 's' : ''} require immediate fix`,
                subtitlePrefix: `Critical exposures and `,
                subtitleSuffix: ` were identified on ${target} that could allow unauthorized access.`,
                badge: 'Action Required',
                badgeStyle: 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20',
            };
        }
        if (counts.high > 0) {
            return {
                title: `${counts.high} High-severity issue${counts.high > 1 ? 's' : ''} need attention`,
                subtitlePrefix: `Significant `,
                subtitleSuffix: ` were detected that should be resolved promptly.`,
                badgeStyle: 'bg-orange-500/10 text-orange-600 dark:text-orange-400 border-orange-500/20',
            };
        }
        if (counts.med > 0) {
            return {
                title: `${counts.med} Medium issue${counts.med > 1 ? 's' : ''} found — No critical threats`,
                subtitlePrefix: `No critical threats detected, but configuration `,
                subtitleSuffix: ` were observed that should be addressed during routine maintenance.`,
                badge: 'Minor Notice',
                badgeStyle: 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20',
            };
        }
        return {
            title: `${counts.total} Informational notice${counts.total > 1 ? 's' : ''} found`,
            subtitlePrefix: `Low-risk observations and service headers recorded. No critical `,
            subtitleSuffix: ` detected.`,
            badge: 'Informational',
            badgeStyle: 'bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20',
        };
    }, [isCompleted, counts, target]);

    // 5. Recommended Actions (Priority 4)
    const recommendedAction = useMemo(() => {
        if (!isCompleted) {
            return {
                titleSuffix: 'Assessment Underway',
                hasRemediate: false,
                desc: 'Engines are currently testing active ports, headers, and services. Findings will stream in as each tool completes.',
                icon: Activity,
                iconColor: 'text-blue-500',
                actionLabel: null,
                actionFilter: null,
                actionHref: null,
            };
        }
        if (counts.crit > 0) {
            return {
                titleSuffix: ' Critical Vulnerabilities First',
                hasRemediate: true,
                desc: `Focus on resolving the ${counts.crit} critical finding${counts.crit > 1 ? 's' : ''} first to protect against external attacks. Step-by-step remediation is provided in each issue below.`,
                icon: AlertTriangle,
                iconColor: 'text-rose-500',
                actionLabel: `Review ${counts.crit} Critical ${counts.crit === 1 ? 'Issue' : 'Issues'} ↓`,
                actionFilter: 'critical',
                actionHref: null,
            };
        }
        if (counts.high > 0) {
            return {
                titleSuffix: ' High-Priority Issues',
                hasRemediate: true,
                desc: `Prioritize fixing the ${counts.high} high-severity issue${counts.high > 1 ? 's' : ''} before your next deployment cycle.`,
                icon: AlertTriangle,
                iconColor: 'text-orange-500',
                actionLabel: `Review ${counts.high} High-Priority ${counts.high === 1 ? 'Issue' : 'Issues'} ↓`,
                actionFilter: 'high',
                actionHref: null,
            };
        }
        if (counts.med > 0) {
            return {
                titleSuffix: ' Medium-Priority Issues',
                hasRemediate: true,
                desc: `No critical threats detected. Address the ${counts.med} medium issue${counts.med > 1 ? 's' : ''} during your regular maintenance window.`,
                icon: ShieldAlert,
                iconColor: 'text-amber-500',
                actionLabel: `View Findings (${counts.total}) ↓`,
                actionFilter: 'medium',
                actionHref: null,
            };
        }
        if (counts.total > 0) {
            return {
                titleSuffix: ' Low & Informational Items',
                hasRemediate: true,
                desc: `Review the informational disclosures when time permits to maintain strong security hygiene.`,
                icon: ShieldCheck,
                iconColor: 'text-blue-500',
                actionLabel: `View Findings (${counts.total}) ↓`,
                actionFilter: 'all',
                actionHref: null,
            };
        }
        return {
            titleSuffix: 'Schedule Continuous Monitoring',
            hasRemediate: false,
            desc: 'Your attack surface is currently clean. Keep automated protection active by setting up scheduled recurring scans.',
            icon: CheckCircle2,
            iconColor: 'text-emerald-500',
            actionLabel: 'Schedule Recurring Scan →',
            actionFilter: null,
            actionHref: `/dashboard/scheduled-scans/new?target=${encodeURIComponent(target)}`,
        };
    }, [isCompleted, counts, target]);

    // Engines counts
    const totalEngines = tools.length || 1;
    const completedEngines = useMemo(() => {
        if (!toolStatuses) return isCompleted ? totalEngines : 0;
        return Object.values(toolStatuses).filter(s => s === 'completed' || s === 'finished' || s === 'done').length;
    }, [toolStatuses, isCompleted, totalEngines]);

    // Duration formatting
    const durationFormatted = useMemo(() => {
        if (durationSeconds == null || durationSeconds <= 0) return '–';
        const hours = Math.floor(durationSeconds / 3600);
        const mins = Math.floor((durationSeconds % 3600) / 60);
        const secs = Math.round(durationSeconds % 60);
        if (hours > 0) return `${hours}h ${mins}m ${secs}s`;
        if (mins > 0) return `${mins}m ${secs}s`;
        return `${secs}s`;
    }, [durationSeconds]);

    // Distribution bar widths
    const dist = useMemo(() => {
        if (counts.total === 0) return { crit: 0, high: 0, med: 0, low: 0, info: 0 };
        return {
            crit: (counts.crit / counts.total) * 100,
            high: (counts.high / counts.total) * 100,
            med: (counts.med / counts.total) * 100,
            low: (counts.low / counts.total) * 100,
            info: (counts.info / counts.total) * 100,
        };
    }, [counts]);

    const handleActionClick = () => {
        if (recommendedAction.actionFilter && onSeverityFilter) {
            onSeverityFilter(recommendedAction.actionFilter);
        }
        if (onViewFindings) {
            onViewFindings();
        } else {
            const el = document.getElementById('findings-workspace');
            if (el) el.scrollIntoView({ behavior: 'smooth' });
        }
    };

    // Requirement 4: Pluralization — use "issue" or "notice" when count === 1, and "issues" or "notices" otherwise.
    // Issues = critical + high + medium + low, notices = info. Hide "+ Y notices" when Y = 0.
    const issuesCount = counts.crit + counts.high + counts.med + counts.low;
    const noticesCount = counts.info;
    const issuesLabel = `${issuesCount} ${issuesCount === 1 ? 'issue' : 'issues'}`;
    const noticesLabel = `${noticesCount} ${noticesCount === 1 ? 'notice' : 'notices'}`;
    const sectionTitle = noticesCount > 0
        ? `What Needs Attention (${issuesLabel} + ${noticesLabel})`
        : `What Needs Attention (${issuesLabel})`;

    return (
        <div className="w-full bg-[var(--bg-card)] border border-[var(--border-subtle)] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-6 transition-all">
            {/* ══ ROW 1: RISK SCORE (1), OVERALL RESULT (2) & RECOMMENDED ACTION (3) ══════════════ */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
                {/* ── Card 1: Security Posture Score ─────────────────── */}
                <div className="lg:col-span-4 xl:col-span-3.5 flex flex-col justify-between p-4.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] gap-3 shadow-2xs">
                    <div className="flex flex-col gap-1.5 min-w-0">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Security Score
                            </span>
                            <span
                                className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold"
                                style={{
                                    backgroundColor: `${scoreGrade.color}15`,
                                    color: scoreGrade.color,
                                }}
                            >
                                <span
                                    className="size-1.5 rounded-full shrink-0"
                                    style={{ backgroundColor: scoreGrade.color }}
                                />
                                {scoreGrade.grade}
                            </span>
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 leading-snug line-clamp-2">
                            {scoreGrade.desc}
                        </h2>
                        <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                            Security score (higher = safer)
                        </p>
                    </div>

                    {/* Bottom: Score Gauge & Value Telemetry */}
                    <div className="flex items-center justify-between gap-3 pt-2 border-t border-[var(--border-subtle)]">
                        <div className="flex items-center gap-2.5">
                            <div className="relative size-8 shrink-0 flex items-center justify-center">
                                {showLoaders ? (
                                    <svg className="size-8 animate-spin" viewBox="0 0 88 88" style={{ animationDuration: '2s' }}>
                                        <circle
                                            cx="44"
                                            cy="44"
                                            r={36}
                                            stroke="var(--bg-elevated, #EEF1F5)"
                                            strokeWidth="8"
                                            fill="none"
                                        />
                                        <circle
                                            cx="44"
                                            cy="44"
                                            r={36}
                                            stroke="var(--accent-primary, #6366f1)"
                                            strokeWidth="8"
                                            fill="none"
                                            strokeLinecap="round"
                                            strokeDasharray="60 170"
                                        />
                                    </svg>
                                ) : (
                                    <svg className="size-8 -rotate-90" viewBox="0 0 88 88">
                                        <circle
                                            cx="44"
                                            cy="44"
                                            r={36}
                                            stroke="var(--bg-elevated, #EEF1F5)"
                                            strokeWidth="8"
                                            fill="none"
                                        />
                                        <circle
                                            cx="44"
                                            cy="44"
                                            r={36}
                                            stroke={scoreGrade.color}
                                            strokeWidth="8"
                                            fill="none"
                                            strokeLinecap="round"
                                            strokeDasharray={2 * Math.PI * 36}
                                            strokeDashoffset={(2 * Math.PI * 36) - ((2 * Math.PI * 36) * Math.min(100, Math.max(0, score ?? 0))) / 100}
                                            className="transition-all duration-1000 ease-out"
                                        />
                                    </svg>
                                )}
                                <div className="absolute inset-0 flex items-center justify-center">
                                    {showLoaders ? (
                                        <Loader2 className="size-3.5 text-[var(--accent-primary)] animate-spin" />
                                    ) : (
                                        <span className="font-mono text-[10px] font-black leading-none text-[var(--text-primary)]">
                                            {score ?? '–'}
                                        </span>
                                    )}
                                </div>
                            </div>
                            <div className="flex items-baseline gap-1">
                                <span className="text-xs font-semibold text-[var(--text-primary)]">
                                    Score:
                                </span>
                                <span className="font-mono text-xs font-bold text-[var(--text-primary)]">
                                    {findingsLoading || score == null ? '–' : score}
                                </span>
                                <span className="text-[10px] font-medium text-[var(--text-muted)]">
                                    / 100
                                </span>
                            </div>
                        </div>
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] shadow-2xs transition-all cursor-default">
                            <span className="relative flex size-1.5 shrink-0">
                                {showLoaders && (
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[var(--accent-primary)] opacity-75" />
                                )}
                                <span
                                    className="relative inline-flex size-1.5 rounded-full"
                                    style={{ backgroundColor: showLoaders ? 'var(--accent-primary)' : scoreGrade.color }}
                                />
                            </span>
                            <span>{scoreGrade.status}</span>
                        </span>
                    </div>
                </div>

                {/* ── Card 2: Overall Scan Result ───────────────────── */}
                <div className="lg:col-span-4 xl:col-span-4.5 flex flex-col justify-between p-4.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] gap-3 shadow-2xs">
                    <div className="flex flex-col gap-1.5">
                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                Overall Scan Result
                            </span>
                            {resultHeadline.badge && (
                                <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${resultHeadline.badgeStyle}`}>
                                    {resultHeadline.badge}
                                </span>
                            )}
                        </div>
                        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 leading-snug">
                            {resultHeadline.title}
                        </h2>
                        {/* Requirement 2: Natural paragraph flow preserves space ("Significant vulnerabilities"). Tooltip term uses same font weight/color as surrounding text. */}
                        <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed">
                            {resultHeadline.subtitlePrefix}
                            vulnerabilities
                            <InfoTooltip text="Weak spots in your website that attackers could misuse" className="ml-1" />
                            {resultHeadline.subtitleSuffix}
                        </p>
                    </div>

                    {/* Concrete Telemetry Badges (Minimal, No Orange, Interactive with Hover Effects) */}
                    <div className="flex items-center gap-2 pt-2 border-t border-[var(--border-subtle)] flex-wrap">
                        <button
                            type="button"
                            onClick={() => onSeverityFilter && onSeverityFilter('all')}
                            className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] shadow-2xs hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.98]"
                            title="Show all issues"
                        >
                            <span className="font-mono font-bold text-[var(--text-primary)]">{issuesCount}</span>
                            <span>{issuesCount === 1 ? 'issue' : 'issues'}</span>
                        </button>
                        {counts.high > 0 && (
                            <button
                                type="button"
                                onClick={() => onSeverityFilter && onSeverityFilter('high')}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] shadow-2xs hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.98]"
                                title="Filter by High Priority findings"
                            >
                                <span className="font-mono font-bold text-[var(--text-primary)]">{counts.high}</span>
                                <span>High Priority</span>
                            </button>
                        )}
                        {counts.crit > 0 && (
                            <button
                                type="button"
                                onClick={() => onSeverityFilter && onSeverityFilter('critical')}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] shadow-2xs hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.98]"
                                title="Filter by Critical findings"
                            >
                                <span className="font-mono font-bold text-[var(--text-primary)]">{counts.crit}</span>
                                <span>Critical</span>
                            </button>
                        )}
                        {noticesCount > 0 && (
                            <button
                                type="button"
                                onClick={() => onSeverityFilter && onSeverityFilter('info')}
                                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-medium bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)] border border-[var(--border-subtle)] hover:border-[var(--border-default)] shadow-2xs hover:shadow-xs transition-all cursor-pointer select-none active:scale-[0.98]"
                                title="Filter by Informational notices"
                            >
                                <span className="font-mono font-bold">{noticesCount}</span>
                                <span>{noticesCount === 1 ? 'notice' : 'notices'}</span>
                            </button>
                        )}
                    </div>
                </div>

                {/* ── Card 3: Recommended Remediation Action ──────────── */}
                <div className="md:col-span-2 lg:col-span-4 xl:col-span-4 flex flex-col justify-between p-4.5 rounded-xl bg-[var(--bg-elevated)]/40 border border-[var(--border-subtle)] gap-3.5 shadow-2xs">
                    <div className="flex flex-col gap-2 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                                Recommended Action
                            </span>
                            <div className="size-6 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)] flex items-center justify-center shrink-0">
                                {React.createElement(recommendedAction.icon, {
                                    size: 13,
                                    className: recommendedAction.iconColor,
                                    strokeWidth: 2.2,
                                })}
                            </div>
                        </div>

                        <h2 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0 leading-snug flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5">
                            {recommendedAction.hasRemediate ? (
                                <>
                                    <span className="inline-flex items-center gap-1 shrink-0 align-baseline">
                                        <span>Remediate</span>
                                        <InfoTooltip text="Fix the problem" className="" />
                                    </span>
                                    <span>{recommendedAction.titleSuffix.trim()}</span>
                                </>
                            ) : (
                                <span>{recommendedAction.titleSuffix.trim()}</span>
                            )}
                        </h2>

                        <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed line-clamp-2">
                            {recommendedAction.desc}
                        </p>
                    </div>

                    {recommendedAction.actionLabel && (
                        recommendedAction.actionHref ? (
                            <Link
                                href={recommendedAction.actionHref}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:opacity-95 text-white shadow-2xs transition-all no-underline cursor-pointer active:scale-[0.98]"
                            >
                                <span>{recommendedAction.actionLabel}</span>
                            </Link>
                        ) : (
                            <button
                                type="button"
                                onClick={handleActionClick}
                                className="w-full inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:opacity-95 text-white shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
                            >
                                <span>{recommendedAction.actionLabel}</span>
                            </button>
                        )
                    )}
                </div>
            </div>

            {/* ══ ROW 2: WHAT NEEDS ATTENTION (SEVERITY CARDS) ═══════════ */}
            <div className="flex flex-col gap-3">
                <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-[var(--text-secondary)] flex items-center gap-1.5">
                        <ShieldAlert size={14} className="text-[var(--accent-primary)]" />
                        <span>{sectionTitle}</span>
                    </span>
                    {severityFilter !== 'all' && (
                        <button
                            type="button"
                            onClick={() => onSeverityFilter && onSeverityFilter('all')}
                            className="text-[11px] text-[var(--accent-primary)] hover:underline font-semibold cursor-pointer"
                        >
                            Showing {severityFilter} only · Show All
                        </button>
                    )}
                </div>

                {/* 5 Clickable Severity Cards (Responsive wrapping on tablet/mobile) */}
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3">
                    {[
                        {
                            key: 'critical',
                            label: 'Critical',
                            count: counts.crit,
                            urgencyTag: 'Fix First',
                            explanation: 'Immediate severe threat that could lead to full system takeover',
                            dotColor: 'bg-red-500',
                            textColor: 'text-red-500 dark:text-red-400',
                            borderColor: 'border-red-500/20',
                            activeBorder: 'border-red-500 ring-2 ring-red-500/20',
                        },
                        {
                            key: 'high',
                            label: 'High',
                            count: counts.high,
                            urgencyTag: 'Action Needed',
                            explanation: 'Significant flaw that could allow unauthorized access or data loss',
                            dotColor: 'bg-orange-500',
                            textColor: 'text-orange-500 dark:text-orange-400',
                            borderColor: 'border-orange-500/20',
                            activeBorder: 'border-orange-500 ring-2 ring-orange-500/20',
                        },
                        {
                            key: 'medium',
                            label: 'Medium',
                            count: counts.med,
                            urgencyTag: 'Plan Fix',
                            explanation: 'Security weakness that could be combined with other flaws to compromise your site',
                            dotColor: 'bg-amber-500',
                            textColor: 'text-amber-600 dark:text-amber-400',
                            borderColor: 'border-amber-500/20',
                            activeBorder: 'border-amber-500 ring-2 ring-amber-500/20',
                        },
                        {
                            key: 'low',
                            label: 'Low',
                            count: counts.low,
                            urgencyTag: 'Minor',
                            explanation: 'Minor issue or configuration hygiene flaw with low direct impact',
                            dotColor: 'bg-blue-500',
                            textColor: 'text-blue-600 dark:text-blue-400',
                            borderColor: 'border-blue-500/20',
                            activeBorder: 'border-blue-500 ring-2 ring-blue-500/20',
                        },
                        {
                            key: 'info',
                            label: 'Info',
                            count: counts.info,
                            urgencyTag: counts.info === 1 ? 'Notice' : 'Notices',
                            explanation: 'Informational discovery or observation with no direct security impact',
                            dotColor: 'bg-slate-400',
                            textColor: 'text-slate-600 dark:text-slate-400',
                            borderColor: 'border-slate-500/20',
                            activeBorder: 'border-slate-500 ring-2 ring-slate-500/20',
                        },
                    ].map((item) => {
                        const isSelected = severityFilter === item.key;
                        const isZero = item.count === 0;

                        const cardBorder = isSelected
                            ? `${item.activeBorder} bg-[var(--bg-elevated)]`
                            : `border-[var(--border-subtle)] hover:${item.borderColor} bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)]/40`;

                        const countTextClass = isZero
                            ? 'text-[var(--text-muted)]'
                            : item.textColor;

                        const badgeText = isZero ? 'All clear ✓' : item.urgencyTag;
                        const badgeStyle = 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]';

                        // Requirement 4: Pluralization on severity cards ("issue"/"notice" vs "issues"/"notices")
                        const countUnitLabel = item.key === 'info'
                            ? (item.count === 1 ? 'notice' : 'notices')
                            : (item.count === 1 ? 'issue' : 'issues');

                        return (
                            <div
                                key={item.key}
                                role="button"
                                tabIndex={0}
                                onClick={() => onSeverityFilter && onSeverityFilter(isSelected ? 'all' : item.key)}
                                onKeyDown={(e) => {
                                    if (e.key === 'Enter' || e.key === ' ') {
                                        e.preventDefault();
                                        if (onSeverityFilter) onSeverityFilter(isSelected ? 'all' : item.key);
                                    }
                                }}
                                className={`group p-3.5 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between gap-3 shadow-2xs hover:shadow-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 ${cardBorder}`}
                                title={`Click to filter by ${item.label} findings`}
                            >
                                <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center gap-1.5">
                                        <span className={`size-2 rounded-full shrink-0 ${item.dotColor}`} />
                                        <span className="text-xs font-semibold text-[var(--text-primary)]">
                                            {item.label}
                                        </span>
                                        <InfoTooltip text={item.explanation} className="ml-0.5" />
                                    </div>
                                    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-md ${badgeStyle}`}>
                                        {badgeText}
                                    </span>
                                </div>
                                <div className="flex items-baseline justify-between mt-1">
                                    <div className="flex items-baseline gap-1.5">
                                        <span className={`text-2xl font-bold font-mono leading-none ${countTextClass}`}>
                                            {item.count}
                                        </span>
                                        <span className="text-xs text-[var(--text-muted)] font-medium">
                                            {countUnitLabel}
                                        </span>
                                    </div>
                                    <span className="text-xs font-medium text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] flex items-center gap-0.5 transition-colors">
                                        View →
                                    </span>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Severity Proportional Bar / Scanning Activity Bar */}
                <div className="relative h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden flex shadow-inner">
                    {showLoaders ? (
                        <div className="relative h-full w-full overflow-hidden bg-[var(--bg-elevated)]">
                            {/* Scanning wave gradient track */}
                            <div className="absolute inset-0 bg-gradient-to-r from-blue-500/20 via-[var(--accent-primary)]/40 to-indigo-500/20" />
                            {/* Continuously traveling high-energy beam */}
                            <div
                                className="absolute inset-y-0 w-1/3 bg-gradient-to-r from-transparent via-[var(--accent-primary)] to-transparent opacity-90 rounded-full"
                                style={{
                                    animation: 'overview-bar-stream 1.8s ease-in-out infinite',
                                }}
                            />
                            {/* Moving striped stream texture */}
                            <div
                                className="absolute inset-0 opacity-40"
                                style={{
                                    backgroundImage: 'repeating-linear-gradient(45deg, rgba(255, 255, 255, 0.4) 0px, rgba(255, 255, 255, 0.4) 6px, transparent 6px, transparent 12px)',
                                    backgroundSize: '18px 18px',
                                    animation: 'overview-bar-stripes 1s linear infinite',
                                }}
                            />
                        </div>
                    ) : counts.total === 0 && isCompleted ? (
                        <div className="h-full w-full bg-[var(--status-success)] opacity-70" />
                    ) : (
                        <>
                            {dist.crit > 0 && <div style={{ width: `${dist.crit}%` }} className="h-full bg-[var(--sev-critical)]" />}
                            {dist.high > 0 && <div style={{ width: `${dist.high}%` }} className="h-full bg-[var(--sev-high)]" />}
                            {dist.med > 0 && <div style={{ width: `${dist.med}%` }} className="h-full bg-[var(--sev-medium)]" />}
                            {dist.low > 0 && <div style={{ width: `${dist.low}%` }} className="h-full bg-[var(--sev-low)]" />}
                            {dist.info > 0 && <div style={{ width: `${dist.info}%` }} className="h-full bg-[var(--sev-info)]" />}
                        </>
                    )}
                </div>
            </div>

            {/* ══ ROW 4: TECHNICAL DETAILS (Secondary & Non-Intrusive) ═════ */}
            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-3 sm:gap-4 flex-wrap">
                    <span className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)] font-medium">Target:</span>
                        <code className="font-mono font-medium text-[var(--text-primary)] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                            {target}
                        </code>
                    </span>
                    <span className="text-[var(--border-subtle)] hidden sm:inline">·</span>
                    <span className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)] font-medium">Profile:</span>
                        <span className="font-medium text-[var(--text-primary)] capitalize">
                            {preset || 'Standard'}
                        </span>
                    </span>
                    <span className="text-[var(--border-subtle)] hidden sm:inline">·</span>
                    <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-[var(--text-muted)] font-medium">Duration:</span>
                        <span className="font-mono font-medium text-[var(--text-primary)]">
                            {durationFormatted}
                        </span>
                    </span>
                    <span className="text-[var(--border-subtle)] hidden sm:inline">·</span>
                    {/* Requirement 5: "Engines ⓘ: 5 of 5 completed" with icon right after word and no space before colon */}
                    <span className="flex items-center gap-1.5">
                        <Cpu size={13} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-[var(--text-muted)] font-medium inline-flex items-center">
                            <span>Engines</span>
                            <InfoTooltip text="Different security checks run on your site" className="ml-1 mr-0.5" />
                            <span>:</span>
                        </span>
                        <span className="font-mono font-medium text-[var(--text-primary)]">
                            {completedEngines} of {totalEngines} completed
                        </span>
                    </span>
                </div>
            </div>

            <style>{`
                @keyframes overview-bar-stream {
                    0%   { left: -35%; }
                    100% { left: 105%; }
                }
                @keyframes overview-bar-stripes {
                    0%   { background-position: 0 0; }
                    100% { background-position: 18px 0; }
                }
            `}</style>
        </div>
    );
}