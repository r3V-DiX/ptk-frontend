'use client';
// src/components/scans/ops/ScanMetrics.tsx
// Reusable metric cards for scan operations center.
// Cards can be used standalone or in a grid.

import React from 'react';
import type { Finding } from '@/features/findings/services/findings.service';

// ── Single metric card ────────────────────────────────────────────────────────

interface MetricCardProps {
    label:    string;
    value:    string | number;
    sub?:     string;
    color?:   string;
    loading?: boolean;
}

export function MetricCard({ label, value, sub, color, loading = false }: MetricCardProps) {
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

// ── Severity metric card ──────────────────────────────────────────────────────

const SEV_CFG: Record<string, { color: string; bg: string; border: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--border-default)'      },
};

interface SevCardProps {
    severity: string;
    count:    number;
    active?:  boolean;
    onClick?: () => void;
}

export function SeverityMetricCard({ severity, count, active, onClick }: SevCardProps) {
    const cfg = SEV_CFG[severity] ?? SEV_CFG.info;
    return (
        <button
            type="button"
            onClick={onClick}
            disabled={!onClick || count === 0}
            className={`flex flex-col items-center justify-center py-2.5 px-3 rounded-xl border transition-all cursor-pointer shadow-2xs ${
                count === 0 ? 'opacity-35 cursor-not-allowed bg-[var(--bg-elevated)]/30 border-[var(--border-subtle)]' : 'hover:scale-[1.02]'
            }`}
            style={{
                backgroundColor: active ? cfg.bg : undefined,
                borderColor: active ? cfg.color : undefined,
                boxShadow: active ? `0 0 0 1.5px ${cfg.color}` : undefined,
            }}
        >
            <span
                className="text-lg sm:text-xl font-black font-mono tracking-tight leading-none"
                style={{ color: count === 0 ? 'var(--text-muted)' : cfg.color }}
            >
                {count}
            </span>
            <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mt-1">
                {severity}
            </span>
        </button>
    );
}

// ── Scan metrics grid ─────────────────────────────────────────────────────────

interface ScanMetricsGridProps {
    findings:       Finding[];
    findingsLoading?: boolean;
    durationSeconds?: number | null;
    toolCount?:       number;
    severityFilter?:  string;
    onSeverityFilter?: (sev: string) => void;
    isCompleted?:     boolean;
    toolStatuses?:    Record<string, string> | null;
}

function formatDuration(s: number): string {
    const m = Math.floor(s / 60);
    const r = Math.round(s % 60);
    return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

export function ScanMetricsGrid({ findings, findingsLoading, durationSeconds, toolCount, severityFilter, onSeverityFilter, isCompleted = false, toolStatuses }: ScanMetricsGridProps) {
    const counts = findings.reduce((acc, f) => {
        acc[f.severity] = (acc[f.severity] ?? 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const total = findings.length;
    const critHigh = (counts.critical ?? 0) + (counts.high ?? 0);

    // Compute passed modules when finished
    let engineSub = toolCount ? `${toolCount} Engines` : undefined;
    if (isCompleted && toolStatuses && toolCount) {
        const passedCount = Object.values(toolStatuses).filter(s => s === 'completed').length;
        engineSub = `${passedCount}/${toolCount} Finished`;
    }

    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col gap-3">
            {/* Top Summary Row: 3 metrics in clean horizontal dividing strip */}
            <div className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-default)] bg-[var(--bg-elevated)] rounded-xl border border-[var(--border-default)] shadow-2xs">
                <MetricCard
                    label="Identified Findings"
                    value={findingsLoading ? '…' : total}
                    sub={critHigh > 0 ? `${critHigh} Critical/High` : undefined}
                    color={total > 0 ? 'var(--sev-high-text)' : undefined}
                    loading={findingsLoading}
                />
                <MetricCard
                    label={isCompleted ? "Completed Modules" : "Active Modules"}
                    value={toolCount ?? 0}
                    sub={engineSub}
                    color="var(--accent-primary)"
                />
                <MetricCard
                    label="Execution Duration"
                    value={durationSeconds != null ? formatDuration(durationSeconds) : '—'}
                    color="var(--text-primary)"
                />
            </div>

            {/* Bottom Severity Strip: Proportional, interactive 5-column metric chips */}
            {total > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5 pt-0.5">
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
            )}
        </div>
    );
}
