'use client';
// src/features/scans/components/scan-detail-components.tsx
// Barrel re-export — implementation split into focused files.

export { ScanProgressBar } from './ScanProgressBar';
export { ScanFindingsTable } from './ScanFindingsTable';
export { ScanReportButton } from './ScanReportButton';
export { ScanComplianceCard } from './ScanComplianceCard';

// ── ScanErrorBanners ──────────────────────────────────────────────────────────

import React from 'react';

interface ErrorBannersProps {
    currentStatus: string;
    scanError:     string | null | undefined;
    toolErrors:    Record<string, string> | null | undefined;
    actionError:   string | null;
    onDismissActionError: () => void;
}

export function ScanErrorBanners({ currentStatus, scanError, toolErrors, actionError, onDismissActionError }: ErrorBannersProps) {
    return (
        <>
            {actionError && (
                <div style={{ padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', marginBottom: 0, fontFamily: 'var(--font-sans)' }}>
                    <span>{actionError}</span>
                    <button onClick={onDismissActionError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-high-text)', fontSize: 13, marginLeft: 12, fontFamily: 'var(--font-sans)' }}>✕</button>
                </div>
            )}

            {(currentStatus === 'failed' || currentStatus === 'cancelled') && scanError && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 4 }}>Scan {currentStatus}</p>
                    <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{scanError}</p>
                </div>
            )}

            {toolErrors && Object.keys(toolErrors).length > 0 && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--sev-medium-bg)', border: '1px solid var(--sev-medium-border)', color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 6 }}>Some tools had errors</p>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {Object.entries(toolErrors).map(([tool, err]) => (
                            <li key={tool} style={{ color: 'var(--text-secondary)', marginBottom: 2, fontSize: 12, fontFamily: 'var(--font-sans)' }}>• {tool}: {err}</li>
                        ))}
                    </ul>
                </div>
            )}
        </>
    );
}

// ── ScanMetaGrid ──────────────────────────────────────────────────────────────

import { formatDate } from '@/features/findings/services/findings.service';

function formatDuration(seconds: number): string {
    const m = Math.floor(seconds / 60);
    const s = Math.round(seconds % 60);
    return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

import type { ToolStatus } from '@/features/scans/hooks/use-scan-polling';

const TOOL_META_STYLES: Partial<Record<ToolStatus, { bg: string; color: string; border: string; label?: string }>> = {
    failed:    { bg: 'var(--sev-critical-bg)', color: 'var(--sev-critical-text)', border: 'var(--sev-critical-border)', label: 'failed' },
    timed_out: { bg: 'var(--sev-medium-bg)',   color: 'var(--sev-medium-text)',   border: 'var(--sev-medium-border)',   label: 'timed out' },
};

interface MetaGridProps {
    tools:            string[];
    toolStatuses?:    Record<string, ToolStatus> | undefined;
    startedAt:        string;
    durationSeconds:  number | undefined;
    findingsCount:    number;
    findingsLoading:  boolean;
}

export function ScanMetaGrid({ tools, toolStatuses, startedAt, durationSeconds, findingsCount, findingsLoading }: MetaGridProps) {
    return (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(120px, 1fr))', gap: 20, paddingTop: 20, borderTop: '1px solid var(--border-subtle)' }}>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Tools</p>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {tools.length > 0 ? tools.map(t => {
                        const ts  = toolStatuses?.[t];
                        const sty = ts ? TOOL_META_STYLES[ts] : undefined;
                        return (
                            <span key={t} title={sty?.label ? `${t}: ${sty.label}` : undefined} style={{ padding: '3px 8px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontFamily: 'var(--font-mono)', backgroundColor: sty?.bg ?? 'var(--bg-elevated)', border: `1px solid ${sty?.border ?? 'var(--border-default)'}`, color: sty?.color ?? 'var(--text-secondary)' }}>
                                {t}{sty?.label ? ` ·${sty.label[0]}` : ''}
                            </span>
                        );
                    }) : <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>}
                </div>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Started</p>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>{formatDate(startedAt, true)}</p>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Duration</p>
                <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {durationSeconds ? formatDuration(durationSeconds) : '—'}
                </p>
            </div>
            <div>
                <p style={{ fontSize: 11, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>Findings</p>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {findingsLoading ? '...' : findingsCount}
                </p>
            </div>
        </div>
    );
}

// ── ScanSeverityChips ─────────────────────────────────────────────────────────

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEVERITY_CFG: Record<string, { color: string; bg: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)'  },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)'      },
    medium:   { color: 'var(--accent-primary)',    bg: 'var(--sev-medium-bg)'    },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)'       },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)'      },
};

interface SeverityChipsProps {
    severityCounts: Record<string, number>;
    severityFilter: string;
    onFilter:       (sev: string) => void;
}

export function ScanSeverityChips({ severityCounts, severityFilter, onFilter }: SeverityChipsProps) {
    if (Object.values(severityCounts).every(v => v === 0)) return null;
    return (
        <div className="sev-chips-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 8 }}>
            {SEVERITY_ORDER.map(sev => {
                const count  = severityCounts[sev] ?? 0;
                const cfg    = SEVERITY_CFG[sev];
                const active = severityFilter === sev;
                return (
                    <button key={sev} onClick={() => onFilter(active ? 'all' : sev)}
                        style={{ padding: '14px 8px', textAlign: 'center', borderRadius: 'var(--radius-md)', cursor: 'pointer', transition: 'all 0.15s', backgroundColor: active ? cfg.bg : 'var(--bg-card)', border: `1px solid ${active ? cfg.color : 'var(--border-default)'}`, outline: 'none', fontFamily: 'var(--font-sans)' }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.borderColor = cfg.color)}
                        onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; }}>
                        <p style={{ fontSize: 24, fontWeight: 700, color: cfg.color, margin: 0, fontFamily: 'var(--font-sans)' }}>{count}</p>
                        <p style={{ fontSize: 10, fontWeight: 500, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '4px 0 0', fontFamily: 'var(--font-sans)' }}>{sev}</p>
                    </button>
                );
            })}
        </div>
    );
}
