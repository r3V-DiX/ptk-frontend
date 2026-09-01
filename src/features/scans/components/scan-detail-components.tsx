'use client';
// src/features/scans/components/scan-detail-components.tsx
// Barrel re-export — implementation split into focused files.

export { ScanProgressBar } from './ScanProgressBar';
export { ScanFindingsTable } from './ScanFindingsTable';
export { ScanReportButton } from './ScanReportButton';
export { ScanComplianceCard } from './ScanComplianceCard';

// ── ScanErrorBanners ──────────────────────────────────────────────────────────

import React from 'react';
import { getToolDisplayName } from '@/lib/config/tools';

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
                <div style={{ padding: '8px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, display: 'flex', alignItems: 'center', justifyContent: 'space-between', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--sev-high-text)', color: 'var(--sev-high-text)', marginBottom: 0, fontFamily: 'var(--font-sans)' }}>
                    <span>{actionError}</span>
                    <button onClick={onDismissActionError} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--sev-high-text)', fontSize: 13, marginLeft: 12, fontFamily: 'var(--font-sans)' }}>✕</button>
                </div>
            )}

            {(currentStatus === 'failed' || currentStatus === 'cancelled' || currentStatus === 'timeout') && scanError && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--sev-high-text)', color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 4 }}>Scan {currentStatus}</p>
                    <p style={{ color: 'var(--text-secondary)', margin: 0 }}>{scanError}</p>
                </div>
            )}

            {toolErrors && Object.keys(toolErrors).length > 0 && (
                <div style={{ padding: '10px 14px', borderRadius: 'var(--radius-sm)', fontSize: 12, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--sev-medium-text)', color: 'var(--sev-medium-text)', fontFamily: 'var(--font-sans)' }}>
                    <p style={{ fontWeight: 700, marginBottom: 6 }}>Some tools had errors</p>
                    <ul style={{ margin: 0, padding: 0, listStyle: 'none' }}>
                        {Object.entries(toolErrors).map(([tool, err]) => (
                            <li key={tool} style={{ color: 'var(--text-secondary)', marginBottom: 2, fontSize: 12, fontFamily: 'var(--font-sans)' }}>• {getToolDisplayName(tool)}: {err}</li>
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
import { deriveExecutionSummary } from '@/lib/utils/execution-coverage';

const TOOL_META_STYLES: Partial<Record<ToolStatus, { bg: string; color: string; border: string; label?: string }>> = {
    failed:    { bg: 'var(--sev-critical-bg)', color: 'var(--sev-critical-text)', border: 'var(--sev-critical-border)', label: 'failed' },
    timed_out: { bg: 'var(--sev-medium-bg)',   color: 'var(--sev-medium-text)',   border: 'var(--sev-medium-border)',   label: 'timed out' },
};

interface MetaGridProps {
    tools:               string[];
    toolStatuses?:       Record<string, ToolStatus> | undefined;
    startedAt:           string;
    durationSeconds:     number | undefined;
    findingsCount:       number;
    findingsLoading:     boolean;
    findingsByTool?:     Record<string, number>;
    reportGeneratedAt?:  string | null;
    currentStatus?:      string;
}

export function ScanMetaGrid({ tools, toolStatuses, startedAt, durationSeconds, findingsCount, findingsLoading, findingsByTool, reportGeneratedAt, currentStatus }: MetaGridProps) {
    const coverageSummary = currentStatus
        ? deriveExecutionSummary(currentStatus, toolStatuses as Record<string, string> | undefined, tools)
        : null;
    const showCoverageRow = coverageSummary &&
        (coverageSummary.coverage === 'partial' || coverageSummary.coverage === 'no_success');

    return (
        <div className="flex flex-col gap-4">
            {/* Header Title */}
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-subtle)]">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    Scan Specification
                </span>
                <span className="text-[11px] font-mono font-bold text-[var(--accent-primary-text)] bg-[var(--accent-subtle)] border border-[var(--accent-border)] px-2 py-0.5 rounded-md">
                    {tools.length} {tools.length === 1 ? 'Module' : 'Modules'}
                </span>
            </div>

            {/* Execution coverage warning */}
            {showCoverageRow && (
                <div role="status" className={`flex items-start gap-2.5 p-3 rounded-xl border text-xs ${coverageSummary.coverage === 'no_success' ? 'bg-[var(--status-error-bg)] border-[var(--danger-border)]' : 'bg-[var(--warning-dim)] border-[var(--warning-border)]'}`}>
                    <span aria-hidden="true" className="text-sm font-bold mt-0.5">{coverageSummary.coverage === 'no_success' ? '✗' : '⚠'}</span>
                    <div className="flex-1">
                        <p className={`font-bold m-0 mb-1 ${coverageSummary.coverage === 'no_success' ? 'text-[var(--danger)]' : 'text-[var(--status-warning)]'}`}>
                            {coverageSummary.coverage === 'no_success' ? 'No modules completed successfully' : `Partial coverage — ${coverageSummary.successful} of ${coverageSummary.total} modules completed`}
                        </p>
                        <p className="text-[var(--text-muted)] m-0 text-[11px] leading-relaxed">
                            {coverageSummary.coverage === 'no_success'
                                ? 'This scan result cannot be interpreted as a clean security assessment.'
                                : `${[coverageSummary.failed > 0 && `${coverageSummary.failed} failed`, coverageSummary.timedOut > 0 && `${coverageSummary.timedOut} timed out`].filter(Boolean).join(', ')}. Findings from incomplete modules are unavailable.`
                            }
                        </p>
                    </div>
                </div>
            )}

            {/* Configured Modules Grid / Pills */}
            <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-2">
                    Security Modules
                </span>
                <div className="flex flex-wrap gap-2">
                    {tools.length > 0 ? tools.map(t => {
                        const ts    = toolStatuses?.[t];
                        const sty   = ts ? TOOL_META_STYLES[ts] : undefined;
                        const count = findingsByTool?.[t];
                        return (
                            <div
                                key={t}
                                title={sty?.label ? `${getToolDisplayName(t)}: ${sty.label}` : undefined}
                                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-xl text-xs font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[var(--text-secondary)] shadow-2xs hover:border-[var(--border-strong)] transition-all"
                                style={sty ? { backgroundColor: sty.bg, borderColor: sty.border, color: sty.color } : undefined}
                            >
                                <span className="font-medium text-[var(--text-primary)]">{getToolDisplayName(t)}</span>
                                {count !== undefined && count > 0 && (
                                    <span className="text-[10px] font-mono font-black px-1.5 py-0.2 rounded-md bg-[var(--bg-card)] text-[var(--sev-high-text)] border border-[var(--border-subtle)] shadow-2xs">
                                        {count}
                                    </span>
                                )}
                            </div>
                        );
                    }) : <span className="text-xs text-[var(--text-muted)]">—</span>}
                </div>
            </div>

            {/* Execution Metadata Timestamps & Timing */}
            <div className="grid grid-cols-2 gap-3 pt-3 border-t border-[var(--border-subtle)]">
                <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                        Scan Started
                    </span>
                    <p className="text-xs font-mono font-bold text-[var(--text-primary)] m-0 truncate">
                        {formatDate(startedAt, true)}
                    </p>
                </div>
                <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)]">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                        Execution Time
                    </span>
                    <p className="text-xs font-mono font-black text-[var(--accent-primary-text)] m-0">
                        {durationSeconds != null ? formatDuration(durationSeconds) : '—'}
                    </p>
                </div>
            </div>

            {/* Report Generated status */}
            {reportGeneratedAt && (
                <div className="flex items-center justify-between p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs">
                    <span className="font-semibold text-[var(--accent-primary-text)]">Executive Report</span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">{formatDate(reportGeneratedAt, true)}</span>
                </div>
            )}
        </div>
    );
}

// ── ScanSeverityChips ─────────────────────────────────────────────────────────

const SEVERITY_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;
const SEVERITY_CFG: Record<string, { color: string; bg: string }> = {
    critical: { color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)'  },
    high:     { color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)'      },
    medium:   { color: 'var(--sev-medium-text)',    bg: 'var(--sev-medium-bg)'    },
    low:      { color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)'       },
    info:     { color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)'      },
};

interface SeverityChipsProps {
    severityCounts: Record<string, number>;
    severityFilter: string;
    onFilter:       (sev: string) => void;
}

export function ScanSeverityChips({ severityCounts, severityFilter, onFilter }: SeverityChipsProps) {
    const total = SEVERITY_ORDER.reduce((s, k) => s + (severityCounts[k] ?? 0), 0);
    if (total === 0) return null;
    const riskScore = Math.min(10, (
        (severityCounts.critical ?? 0) * 10 +
        (severityCounts.high     ?? 0) * 7  +
        (severityCounts.medium   ?? 0) * 4  +
        (severityCounts.low      ?? 0) * 1
    ) / Math.max(1, total)).toFixed(1);
    const riskLabel = Number(riskScore) >= 7 ? 'High Risk' : Number(riskScore) >= 4 ? 'Medium Risk' : 'Low Risk';
    const riskColor = Number(riskScore) >= 7 ? 'var(--sev-high-text)' : Number(riskScore) >= 4 ? 'var(--sev-medium-text)' : 'var(--sev-low-text)';

    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 14 }}>
            {/* Header row */}
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>Risk Breakdown</span>
                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{total} total</span>
                </div>
                <span style={{ fontSize: 12, fontWeight: 700, color: riskColor, fontFamily: 'var(--font-sans)' }}>{riskLabel}</span>
            </div>

            {/* Distribution bar */}
            <div style={{ display: 'flex', height: 4, borderRadius: 2, overflow: 'hidden', gap: 1 }}>
                {SEVERITY_ORDER.filter(s => (severityCounts[s] ?? 0) > 0).map(s => (
                    <div key={s} style={{ flex: severityCounts[s] ?? 0, background: SEVERITY_CFG[s].color, opacity: 0.85 }} />
                ))}
            </div>

            {/* Chips row */}
            <div className="sev-chips-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                {SEVERITY_ORDER.map(sev => {
                    const count  = severityCounts[sev] ?? 0;
                    const cfg    = SEVERITY_CFG[sev];
                    const active = severityFilter === sev;
                    return (
                        <button key={sev} onClick={() => onFilter(active ? 'all' : sev)}
                            style={{ padding: '10px 8px', textAlign: 'center', borderRadius: 'var(--radius-sm)', cursor: count === 0 ? 'default' : 'pointer', transition: 'all 0.15s', backgroundColor: active ? cfg.bg : 'var(--bg-elevated)', border: `1px solid ${active ? cfg.color : 'var(--border-subtle)'}`, outline: 'none', fontFamily: 'var(--font-sans)', opacity: count === 0 ? 0.4 : 1 }}
                            onMouseEnter={e => { if (count > 0) (e.currentTarget as HTMLElement).style.borderColor = cfg.color; }}
                            onMouseLeave={e => { if (!active && count > 0) (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-subtle)'; }}>
                            <p style={{ fontSize: 20, fontWeight: 700, color: count === 0 ? 'var(--text-muted)' : cfg.color, margin: 0, lineHeight: 1 }}>{count}</p>
                            <p style={{ fontSize: 9, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '5px 0 0' }}>{sev}</p>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
