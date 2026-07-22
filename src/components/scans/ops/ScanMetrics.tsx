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
        <div style={{
            padding: '14px 16px',
            background: 'var(--bg-card)',
            border: '1px solid var(--border-default)',
            borderTop: color ? `2px solid ${color}` : '2px solid var(--border-subtle)',
            borderRadius: 'var(--radius-md)',
            display: 'flex', flexDirection: 'column', gap: 3,
        }}>
            <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
                {label}
            </span>
            {loading ? (
                <div style={{ height: 24, width: 40, borderRadius: 4, background: 'var(--bg-elevated)', animation: 'ops-pulse 1.5s ease-in-out infinite' }} />
            ) : (
                <span style={{ fontSize: 24, fontWeight: 800, lineHeight: 1, color: color ?? 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>
                    {value}
                </span>
            )}
            {sub && <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{sub}</span>}
        </div>
    );
}

// ── Severity metric card ──────────────────────────────────────────────────────

const SEV_CFG: Record<string, { color: string; bg: string; border: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', border: 'var(--sev-critical-border)' },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     border: 'var(--sev-high-border)'     },
    medium:   { color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   border: 'var(--sev-medium-border)'   },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      border: 'var(--sev-low-border)'      },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     border: 'var(--border-subtle)'       },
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
            onClick={onClick}
            disabled={!onClick || count === 0}
            style={{
                padding: '10px 12px', textAlign: 'center', cursor: onClick && count > 0 ? 'pointer' : 'default',
                background: active ? cfg.bg : 'var(--bg-card)',
                border: `1px solid ${active ? cfg.color : 'var(--border-default)'}`,
                borderRadius: 'var(--radius-md)', transition: 'all 0.12s',
                opacity: count === 0 ? 0.4 : 1, fontFamily: 'var(--font-sans)',
                boxShadow: active ? `0 0 0 1px ${cfg.color}` : 'none',
            }}
            onMouseEnter={e => {
                if (onClick && count > 0) {
                    (e.currentTarget as HTMLElement).style.borderColor = cfg.color;
                    if (!active) {
                        (e.currentTarget as HTMLElement).style.background = `color-mix(in srgb, ${cfg.bg} 40%, transparent)`;
                    }
                }
            }}
            onMouseLeave={e => {
                if (!active && onClick && count > 0) {
                    (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)';
                    (e.currentTarget as HTMLElement).style.background = 'var(--bg-card)';
                }
            }}
        >
            <div style={{ fontSize: 22, fontWeight: 800, color: count === 0 ? 'var(--text-muted)' : cfg.color, lineHeight: 1, fontFamily: 'var(--font-mono)' }}>
                {count}
            </div>
            <div style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', marginTop: 4 }}>
                {severity}
            </div>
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
}

function formatDuration(s: number): string {
    const m = Math.floor(s / 60);
    const r = Math.round(s % 60);
    return m > 0 ? `${m}m ${r}s` : `${r}s`;
}

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

export function ScanMetricsGrid({ findings, findingsLoading, durationSeconds, toolCount, severityFilter, onSeverityFilter }: ScanMetricsGridProps) {
    const counts = findings.reduce((acc, f) => {
        acc[f.severity] = (acc[f.severity] ?? 0) + 1;
        return acc;
    }, {} as Record<string, number>);

    const total = findings.length;
    const critHigh = (counts.critical ?? 0) + (counts.high ?? 0);

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {/* Summary row */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12 }}>
                <MetricCard
                    label="Findings"
                    value={findingsLoading ? '…' : total}
                    sub={critHigh > 0 ? `${critHigh} critical/high` : undefined}
                    color={total > 0 ? 'var(--sev-high-text)' : undefined}
                    loading={findingsLoading}
                />
                <MetricCard
                    label="Tools"
                    value={toolCount ?? 0}
                    color="var(--accent-primary)"
                />
                <MetricCard
                    label="Duration"
                    value={durationSeconds != null ? formatDuration(durationSeconds) : '—'}
                    color="var(--text-primary)"
                />
            </div>

            {/* Severity breakdown */}
            {total > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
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

            <style>{`@keyframes ops-pulse { 0%,100%{opacity:1} 50%{opacity:0.4} }`}</style>
        </div>
    );
}
