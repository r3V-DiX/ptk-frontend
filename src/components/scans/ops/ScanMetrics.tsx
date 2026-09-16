'use client';
// src/components/scans/ops/ScanMetrics.tsx
// Reusable metric cards and severity breakdown for scan operations center.

import React from 'react';
import { ShieldAlert, ShieldCheck, Clock, ChevronRight } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';

// ── Severity Configuration ──────────────────────────────────────────────────

const SEVERITY_CONFIG: Record<string, {
    label: string;
    color: string;
    bg: string;
    border: string;
    dotBg: string;
}> = {
    info: {
        label: 'Informational',
        color: 'var(--sev-info-text, #38bdf8)',
        bg: 'var(--sev-info-bg, rgba(56, 189, 248, 0.08))',
        border: 'var(--sev-info-border, rgba(56, 189, 248, 0.25))',
        dotBg: 'bg-sky-400',
    },
    low: {
        label: 'Low',
        color: 'var(--sev-low-text, #60a5fa)',
        bg: 'var(--sev-low-bg, rgba(96, 165, 250, 0.08))',
        border: 'var(--sev-low-border, rgba(96, 165, 250, 0.25))',
        dotBg: 'bg-blue-400',
    },
    medium: {
        label: 'Medium',
        color: 'var(--sev-medium-text, #fbbf24)',
        bg: 'var(--sev-medium-bg, rgba(251, 191, 36, 0.08))',
        border: 'var(--sev-medium-border, rgba(251, 191, 36, 0.25))',
        dotBg: 'bg-amber-400',
    },
    high: {
        label: 'High',
        color: 'var(--sev-high-text, #fb923c)',
        bg: 'var(--sev-high-bg, rgba(251, 146, 60, 0.08))',
        border: 'var(--sev-high-border, rgba(251, 146, 60, 0.25))',
        dotBg: 'bg-orange-500',
    },
    critical: {
        label: 'Critical',
        color: 'var(--sev-critical-text, #f43f5e)',
        bg: 'var(--sev-critical-bg, rgba(244, 63, 94, 0.08))',
        border: 'var(--sev-critical-border, rgba(244, 63, 94, 0.25))',
        dotBg: 'bg-rose-500',
    },
};

const SEV_ORDER = ['info', 'low', 'medium', 'high', 'critical'] as const;

// ── Severity Metric Pill ────────────────────────────────────────────────────

interface SevPillProps {
    severity: string;
    count: number;
    active?: boolean;
    onClick?: () => void;
}

export function SeverityMetricCard({ severity, count, active, onClick }: SevPillProps) {
    const cfg = SEVERITY_CONFIG[severity] ?? SEVERITY_CONFIG.info;
    const isZero = count === 0;

    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!onClick}
            className={`group flex items-center justify-between px-2.5 py-1.5 sm:py-2 rounded-xl border transition-all cursor-pointer shadow-2xs select-none ${
                active
                    ? 'ring-1.5 scale-[1.01]'
                    : isZero
                    ? 'opacity-60 hover:opacity-100 bg-[var(--bg-elevated)]/60 border-[var(--border-default)]'
                    : 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
            style={{
                backgroundColor: active ? cfg.bg : undefined,
                borderColor: active ? cfg.color : undefined,
                boxShadow: active ? `0 0 0 1.5px ${cfg.color}` : undefined,
            }}
            title={isZero ? `0 ${cfg.label} findings` : `Filter by ${cfg.label} findings (${count})`}
        >
            <div className="flex items-center gap-1.5 min-w-0">
                <span className={`size-1.5 sm:size-2 rounded-full shrink-0 ${cfg.dotBg} ${active ? 'animate-pulse' : ''}`} />
                <div className="flex items-baseline gap-1 truncate">
                    <span
                        className="text-xs font-black font-mono tracking-tight leading-none"
                        style={{ color: isZero ? 'var(--text-muted)' : 'var(--text-primary)' }}
                    >
                        {count}
                    </span>
                    <span className="text-[10.5px] font-semibold text-[var(--text-secondary)] truncate">
                        {cfg.label}
                    </span>
                </div>
            </div>
            <ChevronRight
                size={12}
                className={`shrink-0 transition-transform ${
                    active
                        ? 'translate-x-0.5'
                        : 'text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:translate-x-0.5'
                }`}
                style={{ color: active ? cfg.color : undefined }}
            />
        </button>
    );
}

// ── KPI Metric Card ─────────────────────────────────────────────────────────

interface KpiCardProps {
    label: string;
    value: string | number;
    subtitle: string;
    icon: React.ReactNode;
    theme: 'rose' | 'sky' | 'emerald';
    loading?: boolean;
}

const THEME_STYLES = {
    rose: {
        container: 'border-rose-500/20 bg-rose-500/5 hover:border-rose-500/30',
        label: 'text-rose-400/90',
        value: 'text-rose-500',
        subtitle: 'text-rose-400/80',
        iconBg: 'bg-rose-500/10 border-rose-500/20 text-rose-500',
    },
    sky: {
        container: 'border-sky-500/20 bg-sky-500/5 hover:border-sky-500/30',
        label: 'text-sky-400/90',
        value: 'text-sky-400',
        subtitle: 'text-sky-400/80',
        iconBg: 'bg-sky-500/10 border-sky-500/20 text-sky-400',
    },
    emerald: {
        container: 'border-emerald-500/20 bg-emerald-500/5 hover:border-emerald-500/30',
        label: 'text-emerald-400/90',
        value: 'text-emerald-400',
        subtitle: 'text-emerald-400/80',
        iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
    },
};

export function KpiMetricCard({ label, value, subtitle, icon, theme, loading = false }: KpiCardProps) {
    const style = THEME_STYLES[theme];

    return (
        <div className={`rounded-xl px-3.5 py-2 sm:py-2.5 border ${style.container} flex items-center justify-between gap-3 transition-all shadow-2xs`}>
            <div className="flex flex-col min-w-0">
                <span className={`text-[9.5px] font-bold uppercase tracking-wider ${style.label} block mb-0.5`}>
                    {label}
                </span>
                {loading ? (
                    <div className="h-5 w-12 rounded bg-[var(--bg-hover)] animate-pulse my-0.5" />
                ) : (
                    <span className={`text-lg sm:text-xl font-black font-mono tracking-tight leading-none ${style.value}`}>
                        {value}
                    </span>
                )}
                <span className={`text-[10.5px] font-medium ${style.subtitle} mt-0.5 truncate`}>
                    {subtitle}
                </span>
            </div>
            <div className={`size-8 rounded-lg border flex items-center justify-center shrink-0 shadow-xs ${style.iconBg}`}>
                {icon}
            </div>
        </div>
    );
}

// ── Scan Metrics Grid (Top 3 KPI + Bottom 5 Severity Pills) ───────────────────

interface ScanMetricsGridProps {
    findings: Finding[];
    findingsLoading?: boolean;
    durationSeconds?: number | null;
    toolCount?: number;
    severityFilter?: string;
    onSeverityFilter?: (sev: string) => void;
    isCompleted?: boolean;
    toolStatuses?: Record<string, string> | null;
}

function formatDuration(s: number): string {
    const m = Math.floor(s / 60);
    const r = Math.round(s % 60);
    return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

export function ScanMetricsGrid({
    findings,
    findingsLoading,
    durationSeconds,
    toolCount,
    severityFilter,
    onSeverityFilter,
    isCompleted = false,
    toolStatuses,
}: ScanMetricsGridProps) {
    const counts = findings.reduce((acc, f) => {
        const key = f.severity?.toLowerCase() || 'info';
        acc[key] = (acc[key] ?? 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const total = findings.length;
    const criticalCount = counts.critical ?? 0;
    const highCount = counts.high ?? 0;
    const critHigh = criticalCount + highCount;

    // Subtitle calculations
    const criticalSubtitle = criticalCount === 0
        ? 'No critical issues'
        : `${criticalCount} critical ${criticalCount === 1 ? 'issue' : 'issues'} found`;

    const totalSubtitle = critHigh > 0
        ? `${critHigh} Critical/High issues`
        : total > 0
        ? 'Across all categories'
        : 'Zero vulnerabilities detected';

    let durationSubtitle = 'Analysis in progress';
    if (isCompleted) {
        if (toolStatuses && toolCount) {
            const passedCount = Object.values(toolStatuses).filter(s => s === 'completed').length;
            durationSubtitle = `Finished ${passedCount}/${toolCount} engines`;
        } else if (toolCount) {
            durationSubtitle = `Finished ${toolCount} engines`;
        } else {
            durationSubtitle = 'Scan completed successfully';
        }
    }

    return (
        <div className="w-full flex flex-col gap-2">
            {/* Top 3 KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
                <KpiMetricCard
                    label="CRITICAL FINDINGS"
                    value={findingsLoading ? '…' : criticalCount}
                    subtitle={criticalSubtitle}
                    icon={<ShieldAlert size={16} />}
                    theme="rose"
                    loading={findingsLoading}
                />
                <KpiMetricCard
                    label="TOTAL FINDINGS"
                    value={findingsLoading ? '…' : total}
                    subtitle={totalSubtitle}
                    icon={<ShieldCheck size={16} />}
                    theme="sky"
                    loading={findingsLoading}
                />
                <KpiMetricCard
                    label="EXECUTION DURATION"
                    value={durationSeconds != null && durationSeconds > 0 ? formatDuration(durationSeconds) : '—'}
                    subtitle={durationSubtitle}
                    icon={<Clock size={16} />}
                    theme="emerald"
                />
            </div>

            {/* Bottom 5 Severity Pills (Informational → Low → Medium → High → Critical) */}
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5 pt-0.5">
                {SEV_ORDER.map(sev => (
                    <SeverityMetricCard
                        key={sev}
                        severity={sev}
                        count={counts[sev] ?? 0}
                        active={severityFilter === sev}
                        onClick={onSeverityFilter ? () => onSeverityFilter(severityFilter === sev ? 'all' : sev) : undefined}
                    />
                ))}
            </div>
        </div>
    );
}

// Backward compatibility export for legacy MetricCard consumers
export function MetricCard({
    label,
    value,
    sub,
    color,
    loading = false,
}: {
    label: string;
    value: string | number;
    sub?: string;
    color?: string;
    loading?: boolean;
}) {
    return (
        <div className="flex flex-col justify-center px-5 py-3">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                {label}
            </span>
            <div className="flex items-baseline gap-2">
                {loading ? (
                    <div className="h-7 w-16 rounded-md bg-[var(--bg-hover)] animate-pulse" />
                ) : (
                    <span
                        className="text-xl sm:text-2xl font-black font-mono tracking-tight leading-none"
                        style={{ color: color ?? 'var(--text-primary)' }}
                    >
                        {value}
                    </span>
                )}
                {sub && (
                    <span className="text-xs font-semibold text-[var(--text-secondary)] font-mono">
                        {sub}
                    </span>
                )}
            </div>
        </div>
    );
}
