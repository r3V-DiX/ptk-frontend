'use client';
// src/features/targets/components/OverviewTab.tsx

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import ScoreArc from '@/components/ui/ScoreArc';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill from '@/components/ui/ToolPill';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import type { Finding } from '@/lib/types';
import { timeAgo } from '@/lib/utils/time';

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
    const [updating, setUpdating] = useState<string | null>(null);
    const { error: toastError } = useToast();

    useEffect(() => {
        ptkClient.get(`/api/v1/targets/${targetId}/findings`, {
            params: { limit: 5, status: 'open', ordering: 'severity' },
        })
            .then(r => {
                const raw = r.data;
                const items: Finding[] = Array.isArray(raw) ? raw : (raw?.items ?? raw?.findings ?? []);
                setFindings(items.slice(0, 5));
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [targetId]);

    const handleAction = async (id: string, status: 'accepted_risk' | 'fixed') => {
        setUpdating(id);
        try {
            await ptkClient.patch(`/api/v1/findings/${id}`, { status });
            setFindings(prev => prev.filter(f => f.id !== id));
        } catch {
            toastError('Action failed', 'Could not update finding status. Please try again.');
        } finally {
            setUpdating(null);
        }
    };

    if (!loading && findings.length === 0) return null;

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

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

            {/* Score + Severity */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(260px, 100%), 1fr))', gap: 12 }}>
                <div style={card({ padding: '20px 24px' })}>
                    <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 14, fontFamily: 'var(--font-sans)' }}>
                        {target.is_group ? 'AGGREGATE SCORE' : 'SECURITY SCORE'}
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8 }}>
                            <ScoreArc score={score ?? 0} />
                        </div>
                        <div style={{ flex: 1 }}>
                            {score != null ? (
                                <div style={{ fontSize: 13, fontWeight: 700, color: scoreColor(score), marginBottom: 4, fontFamily: 'var(--font-sans)' }}>
                                    {scoreLabel(score)}
                                </div>
                            ) : (
                                <div style={{ fontSize: 13, fontWeight: 500, color: 'var(--text-muted)', marginBottom: 4, fontFamily: 'var(--font-sans)' }}>
                                    Not scanned
                                </div>
                            )}
                            <div style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                                {stats?.open_findings ?? 0} open · {stats?.fixed_findings ?? 0} fixed
                            </div>
                            {target.is_group && stats?.child_count !== undefined && (
                                <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 4, fontFamily: 'var(--font-sans)' }}>
                                    avg across {stats.child_count} subdomain{stats.child_count !== 1 ? 's' : ''}
                                </div>
                            )}
                            <div style={{ marginTop: 10 }}>
                                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>Fix rate</span>
                                    <span style={{ fontSize: 11, color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>
                                        {totalV > 0 ? `${Math.round(((stats?.fixed_findings ?? 0) / totalV) * 100)}%` : '—'}
                                    </span>
                                </div>
                                <div style={{ height: 3, borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-elevated)', overflow: 'hidden' }}>
                                    <div style={{
                                        height: '100%', borderRadius: 'var(--radius-pill)',
                                        width: `${totalV > 0 ? Math.min(100, Math.round(((stats?.fixed_findings ?? 0) / totalV) * 100)) : 0}%`,
                                        backgroundColor: 'var(--accent-primary)', transition: 'width 1s ease',
                                    }} />
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <div style={card({ padding: '20px 24px' })}>
                    <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: 16, fontFamily: 'var(--font-sans)' }}>
                        By Severity
                    </div>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {SEV_CONFIG.map(({ key, label, color }) => {
                            const val = stats?.by_severity?.[key] ?? 0;
                            const pct = totalV > 0 ? (val / totalV) * 100 : 0;
                            const fillWidth = val > 0 ? `${Math.max(2, pct)}%` : '0%';
                            return (
                                <div key={key} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                                    <span style={{ width: 32, fontSize: 10, fontWeight: 600, color, textAlign: 'right', fontFamily: 'var(--font-sans)' }}>{label}</span>
                                    <div style={{ flex: 1, height: 4, borderRadius: 'var(--radius-pill)', backgroundColor: 'var(--bg-elevated)', overflow: 'hidden' }}>
                                        <div style={{ height: '100%', width: fillWidth, backgroundColor: color, transition: 'width 0.8s ease' }} />
                                    </div>
                                    <span style={{ width: 24, fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', textAlign: 'right', fontFamily: 'var(--font-sans)' }}>{val}</span>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Quick stats */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
                {[
                    { label: target.is_group ? 'Subdomains' : 'Total Scans', value: target.is_group ? (stats?.child_count ?? 0) : (stats?.total_scans ?? 0), color: 'var(--text-primary)' },
                    { label: 'Total Findings', value: stats?.total_findings ?? 0, color: 'var(--sev-high-text)' },
                    { label: 'Open',           value: stats?.open_findings  ?? 0, color: 'var(--sev-medium-text)' },
                    { label: 'Fixed',          value: stats?.fixed_findings ?? 0, color: 'var(--accent-primary)' },
                ].map(s => (
                    <div key={s.label} style={card({ padding: '16px', borderRadius: 'var(--radius-md)' })}>
                        <div style={{ fontSize: 11, fontWeight: 500, color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: 8, fontFamily: 'var(--font-sans)' }}>{s.label}</div>
                        <div style={{ fontSize: 28, fontWeight: 700, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)' }}>{s.value}</div>
                    </div>
                ))}
            </div>

            {/* Top Issues — only for real targets with at least one scan */}
            {!target.is_group && scans.length > 0 && (
                <TopIssuesCard targetId={target.id} onViewFindings={onViewFindings} />
            )}

            {/* First-scan empty state (single targets only) */}
            {!target.is_group && scans.length === 0 && (
                <div style={card({ padding: '40px 24px', textAlign: 'center' })}>
                    <div style={{ marginBottom: 12 }}>
                        <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="var(--border-strong)" strokeWidth="1" strokeLinecap="round">
                            <circle cx="12" cy="12" r="10"/>
                            <line x1="12" y1="8" x2="12" y2="12"/>
                            <line x1="12" y1="16" x2="12.01" y2="16"/>
                        </svg>
                    </div>
                    <div style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 6, fontFamily: 'var(--font-sans)' }}>
                        No scans yet
                    </div>
                    <div style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 20, fontFamily: 'var(--font-sans)' }}>
                        Run your first scan to see your security score and findings.
                    </div>
                    <button
                        onClick={onScanLaunched}
                        style={{
                            padding: '8px 20px', fontSize: 12, fontWeight: 600,
                            color: 'white', backgroundColor: 'var(--accent-primary)',
                            border: 'none', borderRadius: 'var(--radius-sm)',
                            cursor: 'pointer', fontFamily: 'var(--font-sans)',
                        }}
                        onMouseEnter={e => ((e.currentTarget as HTMLElement).style.opacity = '0.85')}
                        onMouseLeave={e => ((e.currentTarget as HTMLElement).style.opacity = '1')}>
                        ▶ Run First Scan
                    </button>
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