'use client';
// src/features/targets/components/ScansTab.tsx

import React from 'react';
import Link from 'next/link';
import { StatusBadge } from '@/components/ui/status/StatusBadge';
import { getTool, getToolDisplayName, TOOLS } from '@/lib/config/tools';
import { timeAgo } from '@/lib/utils/time';
import { Activity, ArrowUpRight, Timer } from 'lucide-react';
import { staggerIn } from '@/lib/animations';
import { deriveExecutionSummary, coverageCompactLabel } from '@/lib/utils/execution-coverage';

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

const SCAN_ACCENT: Record<string, string> = {
    completed: 'var(--status-success)',
    running:   'var(--sev-medium-text)',
    failed:    'var(--sev-high-text)',
    queued:    'var(--accent-primary)',
    cancelled: 'var(--text-faint)',
};

const MAX_TOOLS = 4;
const MAX_STAGGER = 10;

const HEADERS: { label: string; cls: string }[] = [
    { label: 'Status',   cls: 'w-[150px]' },
    { label: 'Tools',    cls: '' },
    { label: 'Findings', cls: 'w-[110px]' },
    { label: 'Duration', cls: 'w-[120px]' },
    { label: 'Date',     cls: 'w-[150px]' },
    { label: '',         cls: 'w-[96px]' },
];

// Plain label: small colored dot + neutral name. No boxes, so mixed tool colors stay calm.
function ToolLabel({ name }: { name: string }) {
    const color = getTool(name, TOOLS)?.color ?? 'var(--text-faint)';
    return (
        <span className="inline-flex items-center gap-1.5 text-[12px] font-medium leading-5 text-[var(--text-secondary)] transition-colors group-hover:text-[var(--text-primary)]">
            <span aria-hidden="true" className="w-1.5 h-1.5 rounded-full shrink-0 opacity-80" style={{ backgroundColor: color }} />
            {getToolDisplayName(name, TOOLS)}
        </span>
    );
}

const CARD = 'w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';

function Message({ children }: { children: React.ReactNode }) {
    return <div className={`${CARD} px-6 py-12 text-center`}>{children}</div>;
}

export function ScansTab({ scans, loading, error, onRetry }: ScansTabProps) {
    if (loading) return (
        <div className={CARD} aria-busy="true">
            <div className="px-5 py-3 min-h-[52px] border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                <Activity size={14} className="text-[var(--accent-primary)]" /> Scan History
            </div>
            <div className="p-5 flex flex-col gap-3">
                {Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="ptk-skeleton h-12 rounded-xl" style={{ opacity: 1 - i * 0.15 }} />
                ))}
            </div>
        </div>
    );

    if (error) return (
        <Message>
            <p className="m-0 mb-2 text-xs text-[var(--sev-high-text)]">Failed to load scan history.</p>
            {onRetry && (
                <button type="button" onClick={onRetry} className="text-[11px] font-semibold text-[var(--accent-primary)] bg-transparent border-none cursor-pointer">
                    Retry →
                </button>
            )}
        </Message>
    );

    if (scans.length === 0) return (
        <Message><p className="m-0 text-xs text-[var(--text-faint)]">No scans yet for this target</p></Message>
    );

    const totalFindings = scans.reduce((n, s) => n + (s.findings_count || 0), 0);

    return (
        <div className={CARD}>
            {/* Header — mirrors the Security Event Timeline card */}
            <div className="px-5 py-3 min-h-[52px] border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 flex-wrap">
                <span className="text-[11px] font-bold text-[var(--text-primary)] uppercase tracking-wider flex items-center gap-2">
                    <Activity size={14} className="text-[var(--accent-primary)]" />
                    <span>Scan History</span>
                </span>
                <div className="flex items-center gap-1.5 font-mono text-[11px]">
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                        <b className="text-[var(--text-primary)]">{scans.length}</b> {scans.length === 1 ? 'scan' : 'scans'}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)]">
                        <b className="text-[var(--text-primary)]">{totalFindings}</b> {totalFindings === 1 ? 'finding' : 'findings'}
                    </span>
                </div>
            </div>

            <div className="overflow-x-auto [-webkit-overflow-scrolling:touch]">
                <table className="w-full min-w-[820px] border-collapse text-xs">
                    <thead>
                        <tr className="border-b border-[var(--border-default)]">
                            {HEADERS.map((h, i) => (
                                <th key={i} scope="col" className={`px-5 py-3 text-left text-[10px] font-bold uppercase tracking-[0.12em] text-[var(--text-muted)] ${h.cls}`}>
                                    {h.label}
                                </th>
                            ))}
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border-subtle)]">
                        {scans.map((scan, i) => {
                            const accent = SCAN_ACCENT[scan.status] ?? 'var(--border-strong)';
                            const execSummary = deriveExecutionSummary(scan.status, scan.tool_statuses, scan.tools ?? []);
                            const coverage = coverageCompactLabel(execSummary);
                            const noCoverage = execSummary.coverage === 'no_success';
                            const tools = scan.tools ?? [];
                            const hidden = tools.slice(MAX_TOOLS);
                            const dur = fmtDuration(scan.started_at, scan.completed_at);
                            const hasFindings = scan.findings_count > 0;
                            return (
                                <tr
                                    key={scan.id}
                                    className="group transition-colors duration-200 hover:bg-[var(--bg-elevated)]"
                                    style={staggerIn(Math.min(i, MAX_STAGGER), 'slide-up', 40)}
                                >
                                    <td className="relative px-5 py-4 align-middle">
                                        <span
                                            aria-hidden="true"
                                            className="absolute left-0 top-3 bottom-3 w-[3px] rounded-r-full opacity-60 transition-all duration-200 group-hover:opacity-100 group-hover:top-1.5 group-hover:bottom-1.5"
                                            style={{ backgroundColor: accent }}
                                        />
                                        <div className="flex flex-col items-start gap-1.5">
                                            <StatusBadge status={scan.status} />
                                            {coverage && (
                                                <span
                                                    title={`${execSummary.successful} of ${execSummary.total} modules completed`}
                                                    className="text-[10px] font-semibold px-1.5 py-0.5 rounded-md whitespace-nowrap border"
                                                    style={{
                                                        backgroundColor: noCoverage ? 'var(--status-error-bg)' : 'var(--warning-dim)',
                                                        color:           noCoverage ? 'var(--danger)'          : 'var(--status-warning)',
                                                        borderColor:     noCoverage ? 'var(--danger-border)'   : 'var(--warning-border)',
                                                    }}
                                                >
                                                    {coverage}
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 align-middle">
                                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                                            {tools.slice(0, MAX_TOOLS).map(t => <ToolLabel key={t} name={t} />)}
                                            {hidden.length > 0 && (
                                                <span title={hidden.map(t => getToolDisplayName(t, TOOLS)).join(', ')} className="text-[12px] font-medium text-[var(--text-muted)] cursor-default">
                                                    +{hidden.length} more
                                                </span>
                                            )}
                                        </div>
                                    </td>

                                    <td className="px-5 py-4 align-middle">
                                        <span
                                            className="inline-flex items-center justify-center min-w-9 px-2.5 py-1 rounded-lg font-mono text-[13px] font-bold tabular-nums border transition-transform duration-200 motion-safe:group-hover:scale-105"
                                            style={hasFindings
                                                ? { color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', borderColor: 'var(--sev-high-border)' }
                                                : { color: 'var(--text-muted)',    backgroundColor: 'var(--bg-elevated)', borderColor: 'var(--border-subtle)' }}
                                        >
                                            {scan.findings_count}
                                        </span>
                                    </td>

                                    <td className="px-5 py-4 align-middle">
                                        {dur === '—' ? (
                                            <span className="text-[var(--text-faint)]">—</span>
                                        ) : (
                                            <span className="inline-flex items-center gap-1.5 font-mono text-[12px] text-[var(--text-secondary)]">
                                                <Timer size={12} aria-hidden="true" className="text-[var(--text-muted)]" />
                                                {dur}
                                            </span>
                                        )}
                                    </td>

                                    <td className="px-5 py-4 align-middle whitespace-nowrap">
                                        {scan.started_at ? (
                                            <>
                                                <div className="text-[12px] font-medium text-[var(--text-primary)]">{fmtDate(scan.started_at)}</div>
                                                <div className="mt-0.5 text-[11px] text-[var(--text-muted)]">{timeAgo(scan.started_at)}</div>
                                            </>
                                        ) : (
                                            <span className="text-[var(--text-faint)]">—</span>
                                        )}
                                    </td>

                                    <td className="px-5 py-4 align-middle text-right">
                                        <Link
                                            href={`/dashboard/scans/${scan.id}`}
                                            aria-label={`View scan ${scan.id}`}
                                            className="inline-flex items-center gap-1 h-7 px-3 rounded-full text-[11px] font-semibold no-underline whitespace-nowrap transition-all duration-200 text-[var(--accent-primary)] bg-[var(--accent-subtle)] hover:bg-[var(--accent-primary)] hover:text-white"
                                        >
                                            View
                                            <ArrowUpRight size={12} aria-hidden="true" className="transition-transform duration-200 motion-safe:group-hover:translate-x-0.5 motion-safe:group-hover:-translate-y-0.5" />
                                        </Link>
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
