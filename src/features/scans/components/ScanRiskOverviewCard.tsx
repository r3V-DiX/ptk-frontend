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
    onViewFindings,
}: Props) {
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
                badge: 'Review Needed',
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
        <div className="w-full bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col gap-5 transition-all">
            {/* ══ ROW 1: RISK SCORE (1) & OVERALL RESULT (2) ══════════════ */}
            <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
                {/* ── Priority 1: Risk Score ─────────────────────────── */}
                <div className="flex items-center gap-4 shrink-0">
                    <div className="relative w-20 h-20 sm:w-22 sm:h-22 shrink-0 flex items-center justify-center">
                        <svg className="w-20 h-20 sm:w-22 sm:h-22 -rotate-90" viewBox="0 0 88 88">
                            <circle
                                cx="44"
                                cy="44"
                                r={radius}
                                stroke="var(--bg-elevated, #EEF1F5)"
                                strokeWidth="7"
                                fill="none"
                            />
                            <circle
                                cx="44"
                                cy="44"
                                r={radius}
                                stroke={scoreGrade.color}
                                strokeWidth="7"
                                fill="none"
                                strokeLinecap="round"
                                strokeDasharray={circumference}
                                strokeDashoffset={strokeDashoffset}
                                className="transition-all duration-1000 ease-out"
                            />
                        </svg>
                        <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                            <span className="font-mono text-xl sm:text-2xl font-black leading-none text-[var(--text-primary)]">
                                {findingsLoading || score == null ? '–' : score}
                            </span>
                            <span className="text-[10px] font-semibold text-[var(--text-muted)] mt-0.5">
                                / 100
                            </span>
                        </div>
                    </div>

                    <div className="flex flex-col gap-1 max-w-[220px]">
                        <div className="flex items-center gap-1.5">
                            <span
                                className="size-2 rounded-full shrink-0"
                                style={{ backgroundColor: scoreGrade.color }}
                            />
                            <span
                                className="text-sm font-black tracking-tight"
                                style={{ color: scoreGrade.color }}
                            >
                                {scoreGrade.grade}
                            </span>
                        </div>
                        <span className="text-[11px] text-[var(--text-muted)] font-medium">
                            Security score (higher = safer)
                        </span>
                        <span className="text-xs text-[var(--text-muted)] leading-relaxed">
                            {scoreGrade.desc}
                        </span>
                    </div>
                </div>

                {/* ── Priority 2: Overall Scan Result ─────────────────── */}
                <div className="flex-1 w-full lg:max-w-xl flex flex-col gap-1.5 lg:pl-6 lg:border-l border-[var(--border-subtle)]">
                    <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            Overall Scan Result
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${resultHeadline.badgeStyle}`}>
                            {resultHeadline.badge}
                        </span>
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
            </div>

            {/* ══ ROW 2: WHAT NEEDS ATTENTION (3) — SEVERITY CARDS ═══════ */}
            <div className="flex flex-col gap-2.5 pt-1">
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
                            borderColor: 'border-red-500/30',
                            activeBorder: 'border-red-500 ring-2 ring-red-500/20',
                            bg: 'bg-red-500/10',
                            text: 'text-red-500 dark:text-red-400',
                            badgeStyle: 'bg-red-100 dark:bg-red-500/15 text-red-800 dark:text-red-300 border border-red-500/20',
                        },
                        {
                            key: 'high',
                            label: 'High',
                            count: counts.high,
                            urgencyTag: 'Action Needed',
                            explanation: 'Significant flaw that could allow unauthorized access or data loss',
                            borderColor: 'border-orange-500/30',
                            activeBorder: 'border-orange-500 ring-2 ring-orange-500/20',
                            bg: 'bg-orange-500/10',
                            text: 'text-orange-500 dark:text-orange-400',
                            badgeStyle: 'bg-orange-100 dark:bg-orange-500/15 text-orange-800 dark:text-orange-300 border border-orange-500/20',
                        },
                        {
                            key: 'medium',
                            label: 'Medium',
                            count: counts.med,
                            urgencyTag: 'Plan Fix',
                            explanation: 'Security weakness that could be combined with other flaws to compromise your site',
                            borderColor: 'border-amber-500/30',
                            activeBorder: 'border-amber-500 ring-2 ring-amber-500/20',
                            bg: 'bg-amber-500/10',
                            text: 'text-amber-700 dark:text-amber-400',
                            // Requirement 1: Light tinted background + dark text of same hue meeting WCAG AA (4.5:1)
                            badgeStyle: 'bg-amber-100 dark:bg-amber-500/15 text-amber-800 dark:text-amber-300 border border-amber-500/20',
                        },
                        {
                            key: 'low',
                            label: 'Low',
                            count: counts.low,
                            urgencyTag: 'Minor',
                            explanation: 'Minor issue or configuration hygiene flaw with low direct impact',
                            borderColor: 'border-blue-500/30',
                            activeBorder: 'border-blue-500 ring-2 ring-blue-500/20',
                            bg: 'bg-blue-500/10',
                            text: 'text-blue-700 dark:text-blue-400',
                            // Requirement 1: Light tinted background + dark text of same hue meeting WCAG AA (4.5:1)
                            badgeStyle: 'bg-blue-100 dark:bg-blue-500/15 text-blue-800 dark:text-blue-300 border border-blue-500/20',
                        },
                        {
                            key: 'info',
                            label: 'Info',
                            count: counts.info,
                            // Requirement 4: Pluralization on badge label
                            urgencyTag: counts.info === 1 ? 'Notice' : 'Notices',
                            explanation: 'Informational discovery or observation with no direct security impact',
                            borderColor: 'border-slate-500/30',
                            activeBorder: 'border-slate-500 ring-2 ring-slate-500/20',
                            bg: 'bg-slate-500/10',
                            text: 'text-slate-600 dark:text-slate-400',
                            // Requirement 1: Light tinted background + dark text of same hue meeting WCAG AA (4.5:1)
                            badgeStyle: 'bg-gray-100 dark:bg-gray-500/15 text-gray-700 dark:text-gray-300 border border-gray-500/20',
                        },
                    ].map((item) => {
                        const isSelected = severityFilter === item.key;
                        const isZero = item.count === 0;

                        // Requirement 1 & 2: when count = 0, show green styling with "All clear ✓" badge
                        const cardBorder = isSelected
                            ? item.activeBorder
                            : isZero
                            ? 'border-emerald-500/30 bg-emerald-500/[0.03] hover:border-emerald-500/50'
                            : `${item.borderColor} bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)]`;

                        const countTextClass = isZero
                            ? 'text-emerald-600 dark:text-emerald-400'
                            : item.text;

                        const badgeText = isZero ? 'All clear ✓' : item.urgencyTag;
                        const badgeStyle = isZero
                            ? 'bg-emerald-100 dark:bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20'
                            : item.badgeStyle;

                        // Requirement 4: Pluralization on severity cards ("issue"/"notice" vs "issues"/"notices")
                        const countUnitLabel = item.key === 'info'
                            ? (item.count === 1 ? 'notice' : 'notices')
                            : (item.count === 1 ? 'issue' : 'issues');

                        return (
                            <button
                                key={item.key}
                                type="button"
                                onClick={() => onSeverityFilter && onSeverityFilter(isSelected ? 'all' : item.key)}
                                className={`group p-3 rounded-xl border text-left transition-all duration-150 cursor-pointer flex flex-col justify-between gap-2 shadow-2xs hover:shadow-md hover:border-[var(--accent-primary)] focus:outline-none focus:ring-2 focus:ring-[var(--accent-primary)]/40 ${cardBorder}`}
                                title={`Click to filter by ${item.label} findings`}
                            >
                                <div className="flex items-center justify-between gap-1">
                                    <div className="flex items-center">
                                        <span className="text-xs font-bold text-[var(--text-secondary)]">
                                            {item.label}
                                        </span>
                                        <InfoTooltip text={item.explanation} className="ml-1" />
                                    </div>
                                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded ${badgeStyle}`}>
                                        {badgeText}
                                    </span>
                                </div>
                                <div className="flex items-end justify-between mt-1">
                                    <div className="flex items-baseline gap-1">
                                        <span className={`text-xl sm:text-2xl font-black font-mono leading-none ${countTextClass}`}>
                                            {item.count}
                                        </span>
                                        <span className="text-[11px] text-[var(--text-muted)]">
                                            {countUnitLabel}
                                        </span>
                                    </div>
                                    <span className="text-[11px] font-semibold text-[var(--text-muted)] group-hover:text-[var(--accent-primary)] flex items-center gap-0.5 transition-colors">
                                        View →
                                    </span>
                                </div>
                            </button>
                        );
                    })}
                </div>

                {/* Severity Proportional Bar */}
                <div className="h-1.5 w-full rounded-full bg-[var(--bg-elevated)] overflow-hidden flex shadow-inner">
                    {counts.total === 0 ? (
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

            {/* ══ ROW 3: RECOMMENDED ACTION (4) ══════════════════════════ */}
            <div className="p-3.5 sm:p-4 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
                <div className="flex items-start sm:items-center gap-3">
                    <div className="size-9 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] flex items-center justify-center shrink-0 shadow-2xs mt-0.5 sm:mt-0">
                        {React.createElement(recommendedAction.icon, {
                            size: 18,
                            className: recommendedAction.iconColor,
                            strokeWidth: 2.2,
                        })}
                    </div>
                    <div className="flex flex-col gap-0.5">
                        {/* Requirement 3: "RECOMMENDED ACTION" followed by "Remediate ⓘ High-Priority Issues". Extra "· REMEDIATE ⓘ" label removed. */}
                        <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                RECOMMENDED ACTION
                            </span>
                            <span className="text-xs font-bold text-[var(--text-primary)] inline-flex items-center">
                                {recommendedAction.hasRemediate ? (
                                    <>
                                        <span>Remediate</span>
                                        <InfoTooltip text="Fix the problem" className="ml-1 mr-1" />
                                        <span>{recommendedAction.titleSuffix}</span>
                                    </>
                                ) : (
                                    <span>{recommendedAction.titleSuffix}</span>
                                )}
                            </span>
                        </div>
                        <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed max-w-2xl">
                            {recommendedAction.desc}
                        </p>
                    </div>
                </div>

                {recommendedAction.actionLabel && (
                    recommendedAction.actionHref ? (
                        <Link
                            href={recommendedAction.actionHref}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover,var(--accent-primary))] text-white shadow-2xs transition-all no-underline shrink-0 self-start sm:self-center cursor-pointer"
                        >
                            <span>{recommendedAction.actionLabel}</span>
                        </Link>
                    ) : (
                        <button
                            type="button"
                            onClick={handleActionClick}
                            className="inline-flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover,var(--accent-primary))] text-white shadow-2xs transition-all shrink-0 self-start sm:self-center cursor-pointer"
                        >
                            <span>{recommendedAction.actionLabel}</span>
                        </button>
                    )
                )}
            </div>

            {/* ══ ROW 4: TECHNICAL DETAILS (Secondary & Non-Intrusive) ═════ */}
            <div className="pt-2 border-t border-[var(--border-subtle)] flex flex-wrap items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                <div className="flex items-center gap-4 flex-wrap">
                    <span className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)] font-medium">Target:</span>
                        <code className="font-mono font-semibold text-[var(--text-primary)] px-1.5 py-0.5 rounded bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                            {target}
                        </code>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="text-[var(--text-muted)] font-medium">Profile:</span>
                        <span className="font-semibold text-[var(--text-primary)] capitalize">
                            {preset || 'Standard'}
                        </span>
                    </span>
                    <span className="flex items-center gap-1.5">
                        <Clock size={13} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-[var(--text-muted)] font-medium">Duration:</span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {durationFormatted}
                        </span>
                    </span>
                    {/* Requirement 5: "Engines ⓘ: 5 of 5 completed" with icon right after word and no space before colon */}
                    <span className="flex items-center gap-1.5">
                        <Cpu size={13} className="text-[var(--text-muted)] shrink-0" />
                        <span className="text-[var(--text-muted)] font-medium inline-flex items-center">
                            <span>Engines</span>
                            <InfoTooltip text="Different security checks run on your site" className="ml-1 mr-0.5" />
                            <span>:</span>
                        </span>
                        <span className="font-mono font-semibold text-[var(--text-primary)]">
                            {completedEngines} of {totalEngines} completed
                        </span>
                    </span>
                </div>
            </div>
        </div>
    );
}
