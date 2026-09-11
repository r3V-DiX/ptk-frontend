'use client';
// src/features/targets/components/OverviewTab.tsx

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Play, AlertTriangle, RotateCcw } from 'lucide-react';
import ScoreArc from '@/components/ui/ScoreArc';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill from '@/components/ui/ToolPill';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import type { Finding } from '@/lib/types';
import { timeAgo } from '@/lib/utils/time';
import { extractApiError } from '@/lib/utils/api-error';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    ...extra,
});

function scoreColor(s: number): string {
    if (s >= 80) return 'var(--status-success)';
    if (s >= 60) return 'var(--sev-medium-text)';
    if (s >= 40) return 'var(--sev-high-text)';
    return 'var(--sev-critical-text)';
}

function scoreLabel(s: number): string {
    if (s >= 80) return 'GOOD';
    if (s >= 60) return 'MODERATE';
    if (s >= 40) return 'HIGH RISK';
    return 'CRITICAL';
}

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

const SEV_CONFIG = [
    { key: 'critical', label: 'CRIT', color: 'var(--sev-critical-text)' },
    { key: 'high',     label: 'HIGH', color: 'var(--sev-high-text)'     },
    { key: 'medium',   label: 'MED',  color: 'var(--sev-medium-text)'   },
    { key: 'low',      label: 'LOW',  color: 'var(--sev-low-text)'      },
    { key: 'info',     label: 'INFO', color: 'var(--sev-info-text)'     },
];

const STATUS_COLOR: Record<string, string> = {
    completed: 'var(--accent-primary)',
    running:   'var(--sev-medium-text)',
    failed:    'var(--sev-high-text)',
    queued:    'var(--text-muted)',
    cancelled: 'var(--text-faint)',
};

export interface TargetStats {
    total_scans:       number;
    open_findings:     number;
    total_findings:    number;
    fixed_findings:    number;
    score:             number;
    by_severity:       Record<string, number>;
    open_by_severity:  Record<string, number>;
    last_scan_status:  string | null;
    child_count?:      number;
    children_at_risk?: {
        id: string; host: string; score: number;
        open_critical: number; open_high: number;
    }[];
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
}

const SEV_HEX: Record<string, string> = {
    critical: 'var(--sev-critical)', high: 'var(--sev-high)', medium: 'var(--sev-medium)', low: 'var(--sev-low)', info: 'var(--sev-info)',
};

function TopIssuesCard({ targetId, onViewFindings }: { targetId: string; onViewFindings?: () => void }) {
    const [findings, setFindings] = useState<Finding[]>([]);
    const [loading, setLoading] = useState(true);
    const [fetchError, setFetchError] = useState<string | null>(null);
    const [updating, setUpdating] = useState<string | null>(null);
    const { error: toastError } = useToast();

    const fetchFindings = useCallback(() => {
        setLoading(true);
        setFetchError(null);
        ptkClient.get(`/api/v2/targets/${targetId}/findings`, {
            params: { limit: 5, status: 'open', ordering: 'severity' },
        })
            .then(r => {
                const raw = r.data;
                const items: Finding[] = Array.isArray(raw) ? raw : (raw?.items ?? raw?.findings ?? []);
                setFindings(items.slice(0, 5));
            })
            .catch(err => {
                setFetchError(extractApiError(err, 'Failed to load top issues for this target.'));
            })
            .finally(() => setLoading(false));
    }, [targetId]);

    useEffect(() => {
        fetchFindings();
    }, [fetchFindings]);

    const handleAction = async (id: string, status: 'accepted_risk' | 'fixed') => {
        setUpdating(id);
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setFindings(prev => prev.filter(f => f.id !== id));
        } catch (err: unknown) {
            toastError('Action failed', extractApiError(err, 'Could not update finding status. Please try again.'));
        } finally {
            setUpdating(null);
        }
    };

    if (!loading && !fetchError && findings.length === 0) return null;

    return (
        <div style={card({ overflow: 'hidden' })}>
            <div style={{
                padding: '10px 16px', borderBottom: '1px solid var(--border-subtle)',
                backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
                <span style={{ fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                    Top Issues
                </span>
                <button
                    onClick={() => onViewFindings?.()}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--accent-primary)', fontFamily: 'var(--font-sans)', fontWeight: 600 }}>
                    View all →
                </button>
            </div>

            {loading ? (
                <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[0, 1, 2].map(i => <div key={i} className="ptk-skeleton" style={{ height: 40, borderRadius: 'var(--radius-sm)' }} />)}
                </div>
            ) : fetchError ? (
                <div style={{
                    padding: '16px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    gap: 12,
                    backgroundColor: 'rgba(239, 68, 68, 0.05)',
                }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        <AlertTriangle size={16} className="text-[var(--sev-high-text)] shrink-0" />
                        <span style={{ fontSize: 12, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                            {fetchError}
                        </span>
                    </div>
                    <button
                        type="button"
                        onClick={fetchFindings}
                        style={{
                            display: 'inline-flex',
                            alignItems: 'center',
                            gap: 5,
                            padding: '4px 10px',
                            fontSize: 11,
                            fontWeight: 600,
                            borderRadius: 'var(--radius-sm)',
                            border: '1px solid var(--border-default)',
                            backgroundColor: 'var(--bg-card)',
                            color: 'var(--text-primary)',
                            cursor: 'pointer',
                        }}
                    >
                        <RotateCcw size={12} />
                        Retry
                    </button>
                </div>
            ) : (
                findings.map((f, i) => {
                    const color = SEV_HEX[f.severity] ?? '#6B7280';
                    const busy  = updating === f.id;
                    return (
                        <div key={f.id} style={{
                            display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
                            borderBottom: i < findings.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                            borderLeft: `3px solid ${color}`,
                        }}>
                            {/* Severity dot + title */}
                            <div style={{ flex: 1, minWidth: 0 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 2 }}>
                                    <span style={{
                                        fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 'var(--radius-sm)',
                                        color, backgroundColor: `${color}18`, border: `1px solid ${color}40`,
                                        fontFamily: 'var(--font-sans)', flexShrink: 0,
                                    }}>
                                        {f.severity.toUpperCase()}
                                    </span>
                                    <span style={{
                                        fontSize: 12, fontWeight: 500, color: 'var(--text-primary)',
                                        fontFamily: 'var(--font-sans)', overflow: 'hidden',
                                        textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                                    }}>
                                        {f.title}
                                    </span>
                                </div>
                                <span style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                                    {f.tool}
                                </span>
                            </div>

                            {/* Quick actions */}
                            <div style={{ display: 'flex', gap: 4, flexShrink: 0 }}>
                                <button
                                    disabled={busy}
                                    onClick={() => handleAction(f.id, 'accepted_risk')}
                                    title="Accept Risk"
                                    style={{
                                        padding: '3px 8px', fontSize: 10, fontWeight: 500,
                                        color: 'var(--text-muted)', backgroundColor: 'transparent',
                                        border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                        cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.5 : 1,
                                        fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
                                    }}
                                    onMouseEnter={e => { if (!busy) { e.currentTarget.style.borderColor = '#F59E0B'; e.currentTarget.style.color = '#F59E0B'; } }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
                                    Accept
                                </button>
                                <button
                                    disabled={busy}
                                    onClick={() => handleAction(f.id, 'fixed')}
                                    title="Mark Fixed"
                                    style={{
                                        padding: '3px 8px', fontSize: 10, fontWeight: 500,
                                        color: 'var(--text-muted)', backgroundColor: 'transparent',
                                        border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)',
                                        cursor: busy ? 'default' : 'pointer', opacity: busy ? 0.5 : 1,
                                        fontFamily: 'var(--font-sans)', transition: 'all 0.12s',
                                    }}
                                    onMouseEnter={e => { if (!busy) { e.currentTarget.style.borderColor = '#22C55E'; e.currentTarget.style.color = '#22C55E'; } }}
                                    onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-muted)'; }}>
                                    Fixed
                                </button>
                            </div>
                        </div>
                    );
                })
            )}
        </div>
    );
}

export interface OverviewTabProps {
    target: {
        id: string;
        host: string;
        is_group: boolean;
        stats?: TargetStats;
    };
    scans: TargetScan[];
    onScanLaunched?: () => void;
    onViewAllScans?: () => void;
    onViewFindings?: () => void;
}

export function OverviewTab({ target, scans, onScanLaunched, onViewAllScans, onViewFindings }: OverviewTabProps) {
    const stats    = target.stats;
    const rawScore = stats?.score;
    const score    = rawScore != null ? Math.round(rawScore) : null;
    const totalV   = stats?.total_findings ?? 0;
    const router = useRouter();
    const [quickLaunching, setQuickLaunching] = useState<string | null>(null);
    const { success: toastSuccess, error: toastError } = useToast();

    const handleDirectScan = async (preset: 'quick' | 'full' | 'deep') => {
        if (quickLaunching) return;
        setQuickLaunching(preset);
        try {
            const res = await ptkClient.post('/api/v2/scans', {
                target: target.host,
                preset,
            });
            const scanId = res.data?.id || res.data?.scan_id;
            toastSuccess('Scan Launched', `Scan with preset "${preset}" started for ${target.host}`);
            if (scanId) {
                router.push(`/dashboard/scans/${scanId}`);
            } else {
                router.push('/dashboard/scans');
            }
        } catch (err: unknown) {
            toastError('Scan Failed', 'Failed to launch scan on target.');
            setQuickLaunching(null);
        }
    };

    return (
        <div className="flex flex-col gap-5">
            {/* Score + Severity 2-column Grid */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Security Score Card */}
                <div className="p-6 sm:p-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
                    <div className="flex items-center justify-between mb-4">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                            {target.is_group ? 'Aggregate Risk Score' : 'Security Posture Score'}
                        </span>
                        {scans.length === 0 && (
                            <span className="px-2.5 py-0.5 rounded-full bg-[var(--sev-medium-bg)] text-[var(--sev-medium-text)] border border-[var(--sev-medium-border)] text-[10px] font-mono font-bold">
                                PENDING FIRST SCAN
                            </span>
                        )}
                    </div>

                    <div className="flex items-center gap-6">
                        <div className="flex flex-col items-center gap-2">
                            <ScoreArc score={score ?? 0} />
                        </div>
                        <div className="flex-1">
                            {scans.length > 0 && score != null ? (
                                <div className="text-base font-black tracking-tight mb-1" style={{ color: scoreColor(score) }}>
                                    {scoreLabel(score)}
                                </div>
                            ) : (
                                <div className="text-base font-bold text-[var(--text-secondary)] mb-1">
                                    Awaiting Initial Audit
                                </div>
                            )}
                            <div className="text-xs text-[var(--text-muted)]">
                                {stats?.open_findings ?? 0} open · {stats?.fixed_findings ?? 0} resolved
                            </div>
                            {target.is_group && stats?.child_count !== undefined && (
                                <div className="text-[11px] text-[var(--text-muted)] mt-1">
                                    Aggregated across {stats.child_count} asset{stats.child_count !== 1 ? 's' : ''}
                                </div>
                            )}
                            <div className="mt-4">
                                <div className="flex justify-between items-center text-xs mb-1.5">
                                    <span className="text-[var(--text-muted)]">Remediation Rate</span>
                                    <span className="font-mono font-bold text-[var(--text-primary)]">
                                        {totalV > 0 ? `${Math.round(((stats?.fixed_findings ?? 0) / totalV) * 100)}%` : '—'}
                                    </span>
                                </div>
                                <div className="h-2 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
                                    <div
                                        className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-700"
                                        style={{ width: `${totalV > 0 ? Math.min(100, Math.round(((stats?.fixed_findings ?? 0) / totalV) * 100)) : 0}%` }}
                                    />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                {/* By Severity Card */}
                <div className="p-6 sm:p-7 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs flex flex-col justify-between">
                    <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-4">
                        Findings by Severity
                    </div>
                    <div className="flex flex-col gap-3">
                        {SEV_CONFIG.map(({ key, label, color }) => {
                            const val = stats?.by_severity?.[key] ?? 0;
                            const pct = totalV > 0 ? (val / totalV) * 100 : 0;
                            const fillWidth = val > 0 ? `${Math.max(4, pct)}%` : '0%';
                            return (
                                <div key={key} className="flex items-center gap-3">
                                    <span className="w-10 text-[11px] font-bold font-mono text-right" style={{ color }}>
                                        {label}
                                    </span>
                                    <div className="flex-1 h-2.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden border border-[var(--border-subtle)] p-0.5">
                                        <div
                                            className="h-full rounded-full transition-all duration-500"
                                            style={{ width: fillWidth, backgroundColor: color }}
                                        />
                                    </div>
                                    <span className="w-8 text-xs font-bold font-mono text-[var(--text-primary)] text-right">
                                        {val}
                                    </span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Quick Metrics 4-card Grid */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                {[
                    { label: target.is_group ? 'Subdomains' : 'Total Scans', value: target.is_group ? (stats?.child_count ?? 0) : (stats?.total_scans ?? 0), color: 'text-[var(--text-primary)]' },
                    { label: 'Total Findings', value: stats?.total_findings ?? 0, color: 'text-[var(--sev-high-text)]' },
                    { label: 'Open Vulnerabilities', value: stats?.open_findings ?? 0, color: 'text-[var(--sev-medium-text)]' },
                    { label: 'Resolved Issues', value: stats?.fixed_findings ?? 0, color: 'text-[var(--accent-primary-text)]' },
                ].map(s => (
                    <div key={s.label} className="p-4 sm:p-5 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs">
                        <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                            {s.label}
                        </span>
                        <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${s.color}`}>
                            {s.value}
                        </div>
                    </div>
                ))}
            </div>

            {/* Top Issues — only for real targets with at least one scan */}
            {!target.is_group && scans.length > 0 && (
                <TopIssuesCard targetId={target.id} onViewFindings={onViewFindings} />
            )}

            {/* Interactive First-Scan Launchpad (single targets only with 0 scans) */}
            {!target.is_group && scans.length === 0 && (
                <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-8 sm:p-10 shadow-xs relative overflow-hidden">
                    <div className="max-w-3xl mx-auto text-center flex flex-col items-center">
                        <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 shadow-2xs">
                            <Play size={24} className="fill-current" />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                            No Security Scans Run Yet
                        </h2>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-xl leading-relaxed">
                            Launch an initial security audit on <span className="font-mono font-bold text-[var(--text-primary)]">{target.host}</span> to uncover open ports, active services, misconfigurations, and CVE vulnerabilities.
                        </p>

                        {/* Preset Cards Selector */}
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 w-full mt-6 text-left">
                            <button
                                type="button"
                                onClick={() => handleDirectScan('quick')}
                                disabled={Boolean(quickLaunching)}
                                className="p-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group flex flex-col justify-between shadow-2xs"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                            <span>⚡ Quick Check</span>
                                        </span>
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">~2 min</span>
                                    </div>
                                    <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                                        Fast network discovery, open ports, and live technology profiling.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-4">
                                    {quickLaunching === 'quick' ? 'Launching...' : 'Run Quick Check →'}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleDirectScan('full')}
                                disabled={Boolean(quickLaunching)}
                                className="p-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group flex flex-col justify-between shadow-2xs"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                            <span>🛡️ Vulnerability Audit</span>
                                        </span>
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">~5 min</span>
                                    </div>
                                    <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                                        Vulnerability Scanner templates, SSL/TLS audit, DNS hygiene, and security headers.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-4">
                                    {quickLaunching === 'full' ? 'Launching...' : 'Run Full Audit →'}
                                </span>
                            </button>

                            <button
                                type="button"
                                onClick={() => handleDirectScan('deep')}
                                disabled={Boolean(quickLaunching)}
                                className="p-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group flex flex-col justify-between shadow-2xs"
                            >
                                <div>
                                    <div className="flex items-center justify-between mb-2">
                                        <span className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                                            <span>🚀 Deep Attack Surface</span>
                                        </span>
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">~12 min</span>
                                    </div>
                                    <p className="text-xs text-[var(--text-muted)] m-0 leading-relaxed">
                                        Comprehensive web crawler, subdomains, exposed APIs, and deep exploit checks.
                                    </p>
                                </div>
                                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-4">
                                    {quickLaunching === 'deep' ? 'Launching...' : 'Run Deep Audit →'}
                                </span>
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* At-risk subdomains (group only) */}
            {target.is_group && stats?.children_at_risk && stats.children_at_risk.length > 0 && (
                <div style={card({ overflow: 'hidden' })}>
                    <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>
                            At-Risk Subdomains
                        </span>
                    </div>
                    {stats.children_at_risk.map((child, i) => (
                        <div key={child.id}
                            onClick={() => router.push(`/dashboard/targets/${child.id}`)}
                            style={{
                                display: 'flex', alignItems: 'center', gap: 16,
                                padding: '10px 16px', cursor: 'pointer', transition: 'background 0.1s',
                                borderBottom: i < stats.children_at_risk!.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                            }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>
                            <div style={{ flex: 1, fontSize: 13, fontWeight: 500, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{child.host}</div>
                            {child.open_critical > 0 && (
                                <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-critical-text)', backgroundColor: 'var(--sev-critical-bg)', border: '1px solid var(--sev-critical-border)', fontFamily: 'var(--font-sans)' }}>
                                    C{child.open_critical}
                                </span>
                            )}
                            {child.open_high > 0 && (
                                <span style={{ fontSize: 9, fontWeight: 700, padding: '2px 6px', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', fontFamily: 'var(--font-sans)' }}>
                                    H{child.open_high}
                                </span>
                            )}
                            <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', width: 30, textAlign: 'right', fontFamily: 'var(--font-sans)' }}>
                                {Math.round(child.score)}
                            </div>
                            <span style={{ color: 'var(--text-faint)', fontSize: 11, fontFamily: 'var(--font-sans)' }}>→</span>
                        </div>
                    ))}
                </div>
            )}

            {/* Recent scans (single targets only) */}
            {!target.is_group && scans.length > 0 && (
                <div style={card({ overflow: 'hidden' })}>
                    <div style={{ padding: '10px 16px', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', fontFamily: 'var(--font-sans)' }}>Recent Scans</span>
                    </div>
                    {scans.slice(0, 5).map((scan, i) => (
                        <Link key={scan.id} href={`/dashboard/scans/${scan.id}`}
                            style={{ textDecoration: 'none', display: 'block' }}
                            onMouseEnter={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'var(--bg-elevated)')}
                            onMouseLeave={e => ((e.currentTarget as HTMLElement).style.backgroundColor = 'transparent')}>
                            <div style={{
                                display: 'flex', alignItems: 'center', gap: 12, padding: '10px 16px',
                                borderBottom: i < Math.min(scans.length, 5) - 1 ? '1px solid var(--border-subtle)' : 'none',
                            }}>
                                <div style={{ width: 2, height: 28, borderRadius: 'var(--radius-pill)', backgroundColor: STATUS_COLOR[scan.status] ?? 'var(--border-strong)', flexShrink: 0 }} />
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                                        <StatusBadge status={scan.status} />
                                        {scan.tools?.slice(0, 5).map(t => <ToolPill key={t} name={t} />)}
                                    </div>
                                    <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                        {fmtDate(scan.started_at)} · {fmtDuration(scan.started_at, scan.completed_at)}
                                    </div>
                                </div>
                                <div style={{ textAlign: 'right', flexShrink: 0 }}>
                                    <div style={{ fontSize: 15, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>
                                        {scan.findings_count}
                                    </div>
                                    <div style={{ fontSize: 10, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>found</div>
                                </div>
                                <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                                    <path d="M2 6h8M6 2l4 4-4 4" stroke="var(--text-faint)" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            </div>
                        </Link>
                    ))}
                    {scans.length > 5 && (
                        <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border-subtle)', textAlign: 'right' }}>
                            <button
                                onClick={() => onViewAllScans?.()}
                                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                                View all {scans.length} scans →
                            </button>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}