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
import { deriveExecutionSummary } from '@/lib/utils/execution-coverage';
import { getToolDisplayName } from '@/lib/config/tools';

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
    const label = (txt: string) => (
        <p style={{ fontSize: 10, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)', marginBottom: 8, fontFamily: 'var(--font-sans)' }}>{txt}</p>
    );
    const coverageSummary = currentStatus
        ? deriveExecutionSummary(currentStatus, toolStatuses as Record<string, string> | undefined, tools)
        : null;
    const showCoverageRow = coverageSummary &&
        (coverageSummary.coverage === 'partial' || coverageSummary.coverage === 'no_success');

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, paddingTop: 16 }}>

            {/* Execution coverage warning — only shown for partial/no_success */}
            {showCoverageRow && (
                <div role="status" style={{ display: 'flex', alignItems: 'flex-start', gap: 10, padding: '10px 14px', borderRadius: 'var(--radius-sm)', backgroundColor: coverageSummary.coverage === 'no_success' ? 'var(--status-error-bg)' : 'var(--warning-dim)', border: `1px solid ${coverageSummary.coverage === 'no_success' ? 'var(--danger-border)' : 'var(--warning-border)'}` }}>
                    <span aria-hidden="true" style={{ fontSize: 14, marginTop: 1 }}>{coverageSummary.coverage === 'no_success' ? '✗' : '⚠'}</span>
                    <div style={{ flex: 1 }}>
                        <p style={{ fontSize: 12, fontWeight: 600, color: coverageSummary.coverage === 'no_success' ? 'var(--danger)' : 'var(--status-warning)', fontFamily: 'var(--font-sans)', margin: 0, marginBottom: 3 }}>
                            {coverageSummary.coverage === 'no_success' ? 'No modules completed successfully' : `Partial coverage — ${coverageSummary.successful} of ${coverageSummary.total} modules completed`}
                        </p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', margin: 0 }}>
                            {coverageSummary.coverage === 'no_success'
                                ? 'This scan result cannot be interpreted as a clean security assessment.'
                                : `${[coverageSummary.failed > 0 && `${coverageSummary.failed} failed`, coverageSummary.timedOut > 0 && `${coverageSummary.timedOut} timed out`].filter(Boolean).join(', ')}. Findings from incomplete modules are unavailable.`
                            }
                        </p>
                    </div>
                </div>
            )}

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 16 }}>

            {/* Tools with per-tool finding counts */}
            <div>
                {label('Tools Run')}
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
                    {tools.length > 0 ? tools.map(t => {
                        const ts    = toolStatuses?.[t];
                        const sty   = ts ? TOOL_META_STYLES[ts] : undefined;
                        const count = findingsByTool?.[t];
                        return (
                            <span key={t} title={sty?.label ? `${getToolDisplayName(t)}: ${sty.label}` : undefined} style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 8px', borderRadius: 'var(--radius-sm)', fontSize: 11, fontFamily: 'var(--font-mono)', backgroundColor: sty?.bg ?? 'var(--bg-elevated)', border: `1px solid ${sty?.border ?? 'var(--border-default)'}`, color: sty?.color ?? 'var(--text-secondary)' }}>
                                {getToolDisplayName(t)}
                                {sty?.label && <span style={{ fontSize: 9, opacity: 0.8 }}>·{sty.label[0]}</span>}
                                {count !== undefined && count > 0 && (
                                    <span style={{ fontSize: 9, fontWeight: 700, backgroundColor: 'var(--bg-card)', color: 'var(--text-muted)', border: '1px solid var(--border-default)', borderRadius: 3, padding: '0 4px', lineHeight: 1.7 }}>{count}</span>
                                )}
                            </span>
                        );
                    }) : <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>}
                </div>
            </div>

            {/* Started */}
            <div>
                {label('Started')}
                <p style={{ fontSize: 13, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>{formatDate(startedAt, true)}</p>
            </div>

            {/* Duration */}
            <div>
                {label('Duration')}
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                    {durationSeconds != null ? formatDuration(durationSeconds) : '—'}
                </p>
            </div>

            {/* Findings */}
            <div>
                {label('Findings')}
                <p style={{ fontSize: 22, fontWeight: 800, color: findingsCount > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)', lineHeight: 1 }}>
                    {findingsLoading ? <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>…</span> : findingsCount}
                </p>
                {!findingsLoading && findingsCount > 0 && (
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '3px 0 0', fontFamily: 'var(--font-sans)' }}>vulnerabilities</p>
                )}
            </div>

            {/* Report generated at */}
            {reportGeneratedAt && (
                <div>
                    {label('Report')}
                    <p style={{ fontSize: 12, color: 'var(--status-success)', margin: 0, fontFamily: 'var(--font-sans)' }}>Generated</p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0', fontFamily: 'var(--font-sans)' }}>{formatDate(reportGeneratedAt, true)}</p>
                </div>
            )}
            </div>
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
