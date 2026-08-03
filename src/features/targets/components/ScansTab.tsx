'use client';
// src/features/targets/components/ScansTab.tsx

import React from 'react';
import Link from 'next/link';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill from '@/components/ui/ToolPill';
import { timeAgo } from '@/lib/utils/time';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function fmtDate(d: string | null): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDuration(started: string | null, completed: string | null): string {
    if (!started || !completed) return '—';
    const s = Math.round((new Date(completed).getTime() - new Date(started).getTime()) / 1000);
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export interface TargetScan {
    id: string;
    target: string;
    tools: string[];
    status: string;
    findings_count: number;
    started_at: string;
    completed_at: string | null;
    progress: { percent: number };
    tool_statuses?: Record<string, string> | null;
}

export interface ScansTabProps {
    scans: TargetScan[];
    loading: boolean;
    error?: boolean;
    onRetry?: () => void;
}

export function ScansTab({ scans, loading, error, onRetry }: ScansTabProps) {
    if (loading) return (
        <div style={{ padding: '40px', textAlign: 'center', color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>
            Loading scan history…
        </div>
    );

    if (error) return (
        <div style={card({ padding: '32px', textAlign: 'center' })}>
            <p style={{ color: 'var(--sev-high-text)', fontSize: 12, fontFamily: 'var(--font-sans)', marginBottom: 8 }}>
                Failed to load scan history.
            </p>
            {onRetry && (
                <button onClick={onRetry} style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Retry →
                </button>
            )}
        </div>
    );

    if (scans.length === 0) return (
        <div style={card({ padding: '48px', textAlign: 'center' })}>
            <p style={{ color: 'var(--text-faint)', fontSize: 12, fontFamily: 'var(--font-sans)' }}>No scans yet for this target</p>
        </div>
    );

    return (
        <div style={card({ overflow: 'auto' })}>
            <div style={{ overflowX: 'auto', WebkitOverflowScrolling: 'touch' }}>
            <table style={{ width: '100%', minWidth: 580, fontSize: 12, borderCollapse: 'collapse' }}>
                <thead>
                    <tr style={{ borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                        {['STATUS', 'TOOLS', 'FINDINGS', 'DURATION', 'DATE', ''].map(h => (
                            <th key={h} style={{ padding: '10px 16px', textAlign: 'left', fontSize: 9, fontWeight: 600, letterSpacing: '0.08em', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>{h}</th>
                        ))}
                    </tr>
                </thead>
                <tbody>
                    {scans.map((scan, i) => (
                        <tr key={scan.id}
                            style={{ borderBottom: i < scans.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 0.1s' }}
                            onMouseEnter={e => (e.currentTarget.style.backgroundColor = 'var(--bg-elevated)')}
                            onMouseLeave={e => (e.currentTarget.style.backgroundColor = 'transparent')}>
                            <td style={{ padding: '12px 16px', position: 'relative' }}>
                                <div style={{
                                    position: 'absolute', left: 0, top: '20%', bottom: '20%',
                                    width: 2, borderRadius: '0 var(--radius-sm) var(--radius-sm) 0',
                                    backgroundColor: ({
                                        completed: 'var(--status-success)',
                                        running:   'var(--sev-medium-text)',
                                        failed:    'var(--sev-high-text)',
                                        queued:    'var(--text-muted)',
                                        cancelled: 'var(--text-faint)',
                                    } as Record<string, string>)[scan.status] ?? 'var(--border-strong)',
                                }} />
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, alignItems: 'flex-start' }}>
                                    <StatusBadge status={scan.status} />
                                    {(() => {
                                        const execSummary = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools ?? []);
                                        const label = coverageCompactLabel(execSummary);
                                        if (!label) return null;
                                        return (
                                            <span title={`${execSummary.successful} of ${execSummary.total} modules completed`} style={{ fontSize: 10, padding: '2px 6px', borderRadius: 'var(--radius-sm)', fontWeight: 600, fontFamily: 'var(--font-sans)', backgroundColor: execSummary.coverage === 'no_success' ? 'var(--status-error-bg)' : 'var(--warning-dim)', color: execSummary.coverage === 'no_success' ? 'var(--danger)' : 'var(--status-warning)', border: `1px solid ${execSummary.coverage === 'no_success' ? 'var(--danger-border)' : 'var(--warning-border)'}`, whiteSpace: 'nowrap' }}>
                                                {label}
                                            </span>
                                        );
                                    })()}
                                </div>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                                <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
                                    {scan.tools?.slice(0, 5).map(t => <ToolPill key={t} name={t} />)}
                                    {(scan.tools?.length ?? 0) > 5 && (
                                        <span style={{ fontSize: 9, color: 'var(--text-faint)', fontFamily: 'var(--font-sans)' }}>+{scan.tools.length - 5}</span>
                                    )}
                                </div>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                                <span style={{ fontWeight: 700, fontSize: 14, fontFamily: 'var(--font-sans)', color: scan.findings_count > 0 ? 'var(--sev-high-text)' : 'var(--text-faint)' }}>
                                    {scan.findings_count}
                                </span>
                            </td>
                            <td style={{ padding: '12px 16px', color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                {fmtDuration(scan.started_at, scan.completed_at)}
                            </td>
                            <td style={{ padding: '12px 16px', color: 'var(--text-faint)', whiteSpace: 'nowrap', fontFamily: 'var(--font-sans)' }}>
                                <div>{fmtDate(scan.started_at)}</div>
                                <div style={{ fontSize: 10, color: 'var(--text-faint)' }}>{timeAgo(scan.started_at)}</div>
                            </td>
                            <td style={{ padding: '12px 16px' }}>
                                <Link href={`/dashboard/scans/${scan.id}`}
                                    style={{ color: 'var(--accent-primary)', fontSize: 11, textDecoration: 'none', fontFamily: 'var(--font-sans)' }}>
                                    View
                                </Link>
                            </td>
                        </tr>
                    ))}
                </tbody>
            </table>
            </div>
        </div>
    );
}
