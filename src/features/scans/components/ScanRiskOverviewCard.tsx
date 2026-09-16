'use client';
// src/features/scans/components/ScanRiskOverviewCard.tsx

import React, { useMemo } from 'react';
import type { Finding } from '@/features/findings/services/findings.service';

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
}: Props) {
    // Calculate severity counts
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

    // Calculate dynamic security score (0-100)
    const score = useMemo(() => {
        if (findings.length === 0) return 100;
        const deduction = counts.crit * 25 + counts.high * 10 + counts.med * 4 + counts.low * 1;
        return Math.max(0, Math.min(100, 100 - deduction));
    }, [findings.length, counts]);

    // Score grade and description
    const scoreGrade = useMemo(() => {
        if (score >= 90) {
            return {
                grade: 'Excellent posture',
                color: 'var(--status-success, #16a34a)',
                desc: 'No critical or high exposures detected across tested attack vectors.',
            };
        }
        if (score >= 75) {
            return {
                grade: 'Needs attention',
                color: 'var(--sev-high, #d4630a)',
                desc: counts.crit > 0
                    ? `${counts.crit} critical exposure${counts.crit > 1 ? 's' : ''} requires immediate remediation.`
                    : `No critical exposure, but ${counts.high} high-severity issue${counts.high !== 1 ? 's are' : ' is'} open.`,
            };
        }
        if (score >= 50) {
            return {
                grade: 'Moderate risk',
                color: 'var(--sev-medium, #d97706)',
                desc: 'Multiple security vulnerabilities detected that leave services exposed.',
            };
        }
        return {
            grade: 'Critical exposure',
            color: 'var(--sev-critical, #dc2626)',
            desc: 'Severe vulnerabilities identified. Immediate containment recommended.',
        };
    }, [score, counts]);

    // SVG Ring circle properties
    const radius = 42;
    const circumference = 2 * Math.PI * radius; // ~263.89
    const strokeDashoffset = circumference - (circumference * score) / 100;

    // Engines counts
    const totalEngines = tools.length || 1;
    const completedEngines = useMemo(() => {
        if (!toolStatuses) return isCompleted ? totalEngines : 0;
        return Object.values(toolStatuses).filter(s => s === 'completed' || s === 'finished' || s === 'done').length;
    }, [toolStatuses, isCompleted, totalEngines]);

    // Duration formatting supporting seconds, minutes, hours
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

    return (
        <div className="w-full bg-[var(--bg-card)] border border-[var(--border-default)] rounded-2xl p-5 sm:p-6 shadow-xs flex flex-col lg:flex-row items-stretch lg:items-center gap-6 lg:gap-8 transition-all">
            {/* ── 1. Score Ring Block ─────────────────────────────────── */}
            <div className="flex items-center gap-4.5 shrink-0 lg:pr-8 lg:border-r border-[var(--border-subtle)]">
                <div className="relative w-24 h-24 shrink-0 flex items-center justify-center">
                    <svg className="w-24 h-24 -rotate-90" viewBox="0 0 96 96">
                        <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke="var(--bg-elevated, #EEF1F5)"
                            strokeWidth="8"
                            fill="none"
                        />
                        <circle
                            cx="48"
                            cy="48"
                            r={radius}
                            stroke={scoreGrade.color}
                            strokeWidth="8"
                            fill="none"
                            strokeLinecap="round"
                            strokeDasharray={circumference}
                            strokeDashoffset={strokeDashoffset}
                            className="transition-all duration-1000 ease-out"
                        />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                        <span className="font-mono text-2xl sm:text-[26px] font-bold leading-none text-[var(--text-primary)]">
                            {findingsLoading ? '–' : score}
                        </span>
                        <span className="text-[10px] font-semibold text-[var(--text-muted)] mt-0.5">
                            / 100
                        </span>
                    </div>
                </div>

                <div className="flex flex-col gap-1 max-w-[180px]">
                    <span
                        className="text-sm font-bold tracking-tight"
                        style={{ color: scoreGrade.color }}
                    >
                        {scoreGrade.grade}
                    </span>
                    <span className="text-xs text-[var(--text-muted)] leading-relaxed">
                        {scoreGrade.desc}
                    </span>
                </div>
            </div>

            {/* ── 2. Summary & Distribution Block ────────────────────── */}
            <div className="flex flex-col gap-3.5 flex-1 min-w-0">
                <div className="text-sm leading-relaxed text-[var(--text-secondary)]">
                    This scan checked <b className="font-mono font-semibold text-[var(--text-primary)]">{target}</b> across {totalEngines} engine{totalEngines !== 1 ? 's' : ''} in {durationFormatted}.{' '}
                    {counts.crit === 0 && counts.high === 0 ? (
                        <span>No critical or high-severity vulnerabilities were found.</span>
                    ) : (
                        <span>
                            <b className="text-[var(--text-primary)] font-semibold">
                                {counts.crit > 0 ? `${counts.crit} critical` : ''}
                                {counts.crit > 0 && counts.high > 0 ? ' and ' : ''}
                                {counts.high > 0 ? `${counts.high} high-severity` : ''} issue{counts.crit + counts.high > 1 ? 's' : ''}
                            </b>{' '}
                            require review and remediation before the next audit cycle.
                        </span>
                    )}
                </div>

                {/* Proportional Distribution Bar */}
                <div className="flex flex-col gap-2">
                    <div className="h-2 w-full max-w-md rounded-full bg-[var(--bg-elevated)] overflow-hidden flex shadow-inner">
                        {counts.total === 0 ? (
                            <div className="h-full w-full bg-[var(--status-success)] opacity-60" />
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

                    {/* Interactive Legend with click filter */}
                    <div className="flex items-center gap-3.5 sm:gap-4 flex-wrap text-xs">
                        {[
                            { key: 'critical', label: 'Critical', count: counts.crit, color: 'var(--sev-critical)' },
                            { key: 'high', label: 'High', count: counts.high, color: 'var(--sev-high)' },
                            { key: 'medium', label: 'Medium', count: counts.med, color: 'var(--sev-medium)' },
                            { key: 'low', label: 'Low', count: counts.low, color: 'var(--sev-low)' },
                            { key: 'info', label: 'Info', count: counts.info, color: 'var(--sev-info)' },
                        ].map(item => {
                            const isSelected = severityFilter === item.key;
                            return (
                                <button
                                    key={item.key}
                                    type="button"
                                    onClick={() => onSeverityFilter && onSeverityFilter(isSelected ? 'all' : item.key)}
                                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md border text-[11px] sm:text-xs transition-all cursor-pointer ${
                                        isSelected
                                            ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)] text-[var(--text-primary)] font-bold'
                                            : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                                    }`}
                                >
                                    <span className="size-2 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                                    <span>{item.label}</span>
                                    <span className="font-mono font-bold text-[var(--text-primary)] ml-0.5">{item.count}</span>
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* ── 3. Facts Block ─────────────────────────────────────── */}
            <div className="flex flex-row lg:flex-col justify-between lg:justify-center gap-3 lg:gap-2.5 shrink-0 lg:pl-8 lg:border-l border-[var(--border-subtle)] pt-4 lg:pt-0 border-t lg:border-t-0 text-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 lg:gap-5">
                    <span className="text-[var(--text-muted)] font-medium">Target</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)] truncate max-w-[120px]">{target}</span>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 lg:gap-5">
                    <span className="text-[var(--text-muted)] font-medium">Scan type</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)] capitalize">{preset || 'Standard'}</span>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 lg:gap-5">
                    <span className="text-[var(--text-muted)] font-medium">Engines run</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{completedEngines} / {totalEngines}</span>
                </div>
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-1 lg:gap-5">
                    <span className="text-[var(--text-muted)] font-medium">Duration</span>
                    <span className="font-mono font-semibold text-[var(--text-primary)]">{durationFormatted}</span>
                </div>
            </div>
        </div>
    );
}
