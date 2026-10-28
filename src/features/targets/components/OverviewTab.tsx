'use client';
// src/features/targets/components/OverviewTab.tsx

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
    Play, AlertTriangle, RotateCcw, ShieldCheck, ShieldAlert,
    KeyRound, Sparkles, TrendingUp, TrendingDown, Globe,
    Activity, Clock, ChevronRight, BarChart2, CheckCircle2, Layers,
} from 'lucide-react';
import ScoreArc from '@/components/ui/ScoreArc';
import StatusBadge from '@/components/ui/StatusBadge';
import ToolPill from '@/components/ui/ToolPill';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import type { Finding } from '@/lib/types';
import { timeAgo } from '@/lib/utils/time';
import { extractApiError } from '@/lib/utils/api-error';
import { useAssetIntelligence } from '@/features/targets/intelligence';
import type { Tab } from './TargetHeader';

// ─── Helpers ─────────────────────────────────────────────────────────────────

function scoreColor(s: number): string {
    if (s >= 80) return 'var(--status-success)';
    if (s >= 60) return 'var(--sev-medium-text)';
    if (s >= 40) return 'var(--sev-high-text)';
    return 'var(--sev-critical-text)';
}

function scoreLabel(s: number): string {
    if (s >= 80) return 'Good';
    if (s >= 60) return 'Moderate';
    if (s >= 40) return 'High Risk';
    return 'Critical';
}

function fmtDate(d: string | null): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en', { month: 'short', day: 'numeric', year: 'numeric' });
}

function fmtDuration(started: string | null, completed: string | null): string {
    if (!started || !completed) return '';
    const s = Math.round((new Date(completed).getTime() - new Date(started).getTime()) / 1000);
    if (s < 60) return `${s}s`;
    return `${Math.floor(s / 60)}m ${s % 60}s`;
}

const SEV_CONFIG = [
    { key: 'critical', label: 'Critical', short: 'CRIT', color: 'var(--sev-critical-text)', bg: 'var(--sev-critical-bg)', dot: 'var(--sev-critical)' },
    { key: 'high',     label: 'High',     short: 'HIGH', color: 'var(--sev-high-text)',     bg: 'var(--sev-high-bg)',     dot: 'var(--sev-high)'     },
    { key: 'medium',   label: 'Medium',   short: 'MED',  color: 'var(--sev-medium-text)',   bg: 'var(--sev-medium-bg)',   dot: 'var(--sev-medium)'   },
    { key: 'low',      label: 'Low',      short: 'LOW',  color: 'var(--sev-low-text)',      bg: 'var(--sev-low-bg)',      dot: 'var(--sev-low)'      },
    { key: 'info',     label: 'Info',     short: 'INFO', color: 'var(--sev-info-text)',     bg: 'var(--sev-info-bg)',     dot: 'var(--sev-info)'     },
];

const SEV_HEX: Record<string, string> = {
    critical: 'var(--sev-critical)', high: 'var(--sev-high)',
    medium: 'var(--sev-medium)', low: 'var(--sev-low)', info: 'var(--sev-info)',
};

const STATUS_COLOR: Record<string, string> = {
    completed: 'var(--status-success)',
    running:   'var(--status-warning)',
    failed:    'var(--status-error)',
    queued:    'var(--status-neutral)',
    cancelled: 'var(--text-faint)',
};

// ─── Shared primitives ────────────────────────────────────────────────────────

function SideCard({ children, className = '' }: { children: React.ReactNode; className?: string }) {
    return (
        <div className={`bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-4
            transition-all duration-200 ease-out hover:shadow-md hover:-translate-y-px ${className}`}
            style={{ willChange: 'transform' }}>
            {children}
        </div>
    );
}

function SideCardHeader({
    icon, title, action, onAction,
}: {
    icon: React.ReactNode;
    title: string;
    action?: string;
    onAction?: () => void;
}) {
    return (
        <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
                <span className="w-5 h-5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] flex items-center justify-center text-[var(--text-muted)] shrink-0">
                    {icon}
                </span>
                <span className="text-[10px] font-black uppercase tracking-widest text-[var(--text-muted)]">{title}</span>
            </div>
            {action && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="flex items-center gap-0.5 text-[10px] font-bold text-[var(--accent-primary-text)] bg-transparent border-0 cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
                >
                    {action}
                    <ChevronRight size={10} />
                </button>
            )}
        </div>
    );
}

function SkeletonRow({ h = 20 }: { h?: number }) {
    return <div className="ptk-skeleton rounded-md" style={{ height: h }} />;
}

function Skeleton({ rows = 3, h = 20 }: { rows?: number; h?: number }) {
    return (
        <div className="flex flex-col gap-2">
            {Array.from({ length: rows }).map((_, i) => <SkeletonRow key={i} h={h} />)}
        </div>
    );
}

function EmptyState({ text }: { text: string }) {
    return <p className="m-0 text-[12px] text-[var(--text-muted)] leading-relaxed">{text}</p>;
}

function InlineError({ message, onRetry }: { message: string; onRetry?: () => void }) {
    return (
        <div className="flex items-start justify-between gap-3">
            <span className="flex items-center gap-1.5 text-[12px] text-[var(--text-secondary)]">
                <AlertTriangle size={13} className="shrink-0 text-[var(--sev-high-text)]" />
                {message}
            </span>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="inline-flex items-center gap-1 px-2 py-0.5 text-[11px] font-semibold rounded border border-[var(--border-default)] bg-[var(--bg-elevated)] text-[var(--text-primary)] cursor-pointer shrink-0 hover:border-[var(--border-strong)] transition-colors"
                >
                    <RotateCcw size={10} /> Retry
                </button>
            )}
        </div>
    );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
    if (data.length < 2) return null;
    const W = 200, H = 48, P = 4;
    const min = Math.min(...data), max = Math.max(...data), span = max - min || 1;
    const pts = data.map((v, i) =>
        `${P + (i / (data.length - 1)) * (W - 2 * P)},${H - P - ((v - min) / span) * (H - 2 * P)}`
    ).join(' ');
    const firstY = H - P - ((data[0] - min) / span) * (H - 2 * P);
    const lastY = H - P - ((data[data.length - 1] - min) / span) * (H - 2 * P);
    return (
        <div className="relative">
            <svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
                <defs>
                    <linearGradient id="spkFill" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor={color} stopOpacity="0.15" />
                        <stop offset="100%" stopColor={color} stopOpacity="0" />
                    </linearGradient>
                </defs>
                <polygon
                    points={`${P},${H} ${pts} ${P + ((data.length - 1) / (data.length - 1)) * (W - 2 * P)},${H}`}
                    fill="url(#spkFill)"
                />
                <polyline points={pts} fill="none" stroke={color} strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round" />
                <circle cx={P} cy={firstY} r="3" fill={color} opacity="0.5" />
                <circle cx={P + (W - 2 * P)} cy={lastY} r="3.5" fill={color} />
            </svg>
            <div className="flex justify-between mt-1">
                <span className="text-[10px] font-mono text-[var(--text-muted)]">{data[0]}</span>
                <span className="text-[10px] font-mono" style={{ color }}>{data[data.length - 1]}</span>
            </div>
        </div>
    );
}

// ─── Types ────────────────────────────────────────────────────────────────────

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

export interface OverviewTabProps {
    target: {
        id: string;
        host: string;
        is_group: boolean;
        stats?: TargetStats;
        is_verified?: boolean;
        verified_at?: string | null;
        verification_method?: string | null;
        score_history?: { score: number; recorded_at: string }[];
    };
    scans: TargetScan[];
    scansLoading?: boolean;
    scansError?: boolean;
    onRetryScans?: () => void;
    onScanLaunched?: () => void;
    onViewAllScans?: () => void;
    onViewFindings?: () => void;
    onNavigate?: (tab: Tab) => void;
}

interface CredSummary { total: number; valid: number; needsAttention: number }

// ─── Top Issues ───────────────────────────────────────────────────────────────

function TopIssuesPanel({ targetId, onViewFindings }: { targetId: string; onViewFindings?: () => void }) {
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
            .catch(err => setFetchError(extractApiError(err, 'Failed to load top issues.')))
            .finally(() => setLoading(false));
    }, [targetId]);

    useEffect(() => { fetchFindings(); }, [fetchFindings]);

    const handleAction = async (id: string, status: 'accepted_risk' | 'fixed') => {
        setUpdating(id);
        try {
            await ptkClient.patch(`/api/v2/findings/${id}`, { status });
            setFindings(prev => prev.filter(f => f.id !== id));
        } catch (err: unknown) {
            toastError('Action failed', extractApiError(err, 'Could not update finding status.'));
        } finally {
            setUpdating(null);
        }
    };

    if (!loading && !fetchError && findings.length === 0) return null;

    return (
        <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl overflow-hidden transition-shadow duration-200 hover:shadow-md">
            {/* Header */}
            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
                <div className="flex items-center gap-2">
                    <AlertTriangle size={12} className="text-[var(--sev-high-text)]" />
                    <h3 className="m-0 text-[11px] font-black uppercase tracking-widest text-[var(--text-primary)]">Open Issues</h3>
                </div>
                <button
                    type="button"
                    onClick={onViewFindings}
                    className="flex items-center gap-0.5 text-[10px] font-bold text-[var(--accent-primary-text)] bg-transparent border-0 cursor-pointer opacity-70 hover:opacity-100 transition-opacity"
                >
                    View all findings <ChevronRight size={10} />
                </button>
            </div>

            {/* Body */}
            {loading ? (
                <div className="p-4 flex flex-col gap-2">
                    {[0, 1, 2].map(i => <SkeletonRow key={i} h={48} />)}
                </div>
            ) : fetchError ? (
                <div className="p-4">
                    <InlineError message={fetchError} onRetry={fetchFindings} />
                </div>
            ) : (
                <div>
                    {findings.map((f, i) => {
                        const sevColor = SEV_HEX[f.severity] ?? 'var(--border-strong)';
                        const sevCfg = SEV_CONFIG.find(s => s.key === f.severity);
                        const busy = updating === f.id;
                        return (
                            <div
                                key={f.id}
                                className="group flex items-center gap-3 px-4 py-3 transition-all duration-150 hover:bg-[var(--bg-elevated)]"
                                style={{
                                    borderBottom: i < findings.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                    borderLeft: `3px solid ${sevColor}`,
                                    opacity: busy ? 0.5 : 1,
                                    transition: busy ? 'opacity 0.15s' : 'background 0.15s, opacity 0.15s',
                                    animation: `cardFadeUp 0.3s ease-out ${i * 45}ms both`,
                                }}
                            >
                                {/* Severity badge */}
                                {sevCfg && (
                                    <span
                                        className="shrink-0 text-[9px] font-black font-mono tracking-wider px-1.5 py-1 rounded-md"
                                        style={{ color: sevCfg.color, backgroundColor: sevCfg.bg }}
                                    >
                                        {sevCfg.short}
                                    </span>
                                )}

                                {/* Title + tool */}
                                <div className="flex-1 min-w-0">
                                    <span className="text-[13px] font-semibold text-[var(--text-primary)] truncate block leading-snug group-hover:text-[var(--accent-primary-text)] transition-colors duration-150">
                                        {f.title}
                                    </span>
                                    {f.tool && (
                                        <span className="text-[10px] font-mono text-[var(--text-muted)]">{f.tool}</span>
                                    )}
                                </div>

                                {/* Actions — visible on hover */}
                                <div className="flex items-center gap-1 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150">
                                    <ActionBtn label="Accept" hoverColor="#D97706" disabled={busy} onClick={() => handleAction(f.id, 'accepted_risk')} />
                                    <ActionBtn label="Fixed"  hoverColor="var(--status-success)" disabled={busy} onClick={() => handleAction(f.id, 'fixed')} />
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

function ActionBtn({
    label, hoverColor, disabled, onClick,
}: {
    label: string; hoverColor: string; disabled: boolean; onClick: () => void;
}) {
    const [hovered, setHovered] = useState(false);
    return (
        <button
            type="button"
            disabled={disabled}
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            className="px-2.5 py-1 text-[10px] font-semibold rounded cursor-pointer disabled:cursor-default disabled:opacity-40 transition-colors"
            style={{
                border: `1px solid ${hovered && !disabled ? hoverColor : 'var(--border-default)'}`,
                color: hovered && !disabled ? hoverColor : 'var(--text-muted)',
                backgroundColor: 'transparent',
            }}
        >
            {label}
        </button>
    );
}

// ─── Main component ───────────────────────────────────────────────────────────

export function OverviewTab({
    target, scans, scansLoading = false, scansError = false, onRetryScans,
    onViewAllScans, onViewFindings, onNavigate,
}: OverviewTabProps) {
    const stats   = target.stats;
    const score   = stats?.score != null ? Math.round(stats.score) : null;
    const totalV  = stats?.total_findings ?? 0;
    const fixedV  = stats?.fixed_findings ?? 0;
    const openV   = stats?.open_findings ?? 0;
    const router  = useRouter();
    const go      = (tab: Tab) => () => onNavigate?.(tab);

    const [quickLaunching, setQuickLaunching] = useState<string | null>(null);
    const { success: toastSuccess, error: toastError } = useToast();
    const { data: intel, loading: intelLoading, error: intelError, refetch: refetchIntel } = useAssetIntelligence(target.id);

    const [creds, setCreds] = useState<CredSummary | null>(null);
    const [credsLoading, setCredsLoading] = useState(!target.is_group);
    const [credsError, setCredsError] = useState(false);

    // eslint-disable-next-line react-hooks/preserve-manual-memoization
    const loadCreds = useCallback(() => {
        if (target.is_group) return;
        ptkClient.get(`/api/v2/targets/${target.id}/credentials`)
            .then(r => {
                const items: { validation_status: string }[] = r.data?.items ?? (Array.isArray(r.data) ? r.data : []);
                setCreds({
                    total: r.data?.total ?? items.length,
                    valid: items.filter(c => c.validation_status === 'valid').length,
                    needsAttention: items.filter(c => ['expired', 'failed', 'unreachable'].includes(c.validation_status)).length,
                });
                setCredsError(false);
            })
            .catch(() => setCredsError(true))
            .finally(() => setCredsLoading(false));
    }, [target.id, target.is_group]);

    useEffect(() => { loadCreds(); }, [loadCreds]);

    const handleDirectScan = async (preset: 'quick' | 'full' | 'deep') => {
        if (quickLaunching) return;
        setQuickLaunching(preset);
        try {
            const res = await ptkClient.post('/api/v2/scans', { target: target.host, preset });
            const scanId = res.data?.id || res.data?.scan_id;
            toastSuccess('Scan Launched', `"${preset}" scan started for ${target.host}`);
            router.push(scanId ? `/dashboard/scans/${scanId}` : '/dashboard/scans');
        } catch {
            toastError('Scan Failed', 'Failed to launch scan on target.');
            setQuickLaunching(null);
        }
    };

    const hasScans   = scans.length > 0;
    const openBySev  = stats?.open_by_severity ?? {};
    const sevTotal   = SEV_CONFIG.reduce((n, { key }) => n + (stats?.by_severity?.[key] ?? 0), 0);
    const trend      = intel?.risk.score_trend ?? null;
    const history    = (
        intel?.risk.score_history?.length ? intel.risk.score_history : (target.score_history ?? [])
    ).map(h => h.score);
    const remediation = totalV > 0 ? Math.round((fixedV / totalV) * 100) : null;
    const scoreCol   = score != null ? scoreColor(score) : 'var(--text-muted)';

    return (
        <div className="flex flex-col gap-5">

            {/* ── SCORE + METRICS HERO ──────────────────────────────────── */}
            <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl overflow-hidden transition-shadow duration-300 hover:shadow-md">
                {/* Thin accent bar — animates width in */}
                <div
                    className="h-0.5 w-full"
                    style={{
                        background: `linear-gradient(90deg, ${scoreCol} 0%, transparent 70%)`,
                        animation: 'accentSlide 0.6s ease-out both',
                    }}
                />
                <style>{`
                    @keyframes accentSlide {
                        from { opacity: 0; transform: scaleX(0); transform-origin: left; }
                        to   { opacity: 1; transform: scaleX(1); transform-origin: left; }
                    }
                    @keyframes cardFadeUp {
                        from { opacity: 0; transform: translateY(6px); }
                        to   { opacity: 1; transform: translateY(0); }
                    }
                `}</style>

                <div className="px-4 py-3 sm:px-5">
                    <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-5">
                        {/* Score arc */}
                        <div className="flex items-center gap-3 shrink-0">
                            <ScoreArc score={hasScans ? score : null} radius={38} showLabel={false} />
                            <div className="flex flex-col gap-0.5">
                                <span className="text-[9px] font-bold uppercase tracking-widest text-[var(--text-muted)]">
                                    {target.is_group ? 'Aggregate Risk' : 'Security Score'}
                                </span>
                                <span className="text-[15px] font-black tracking-tight leading-none"
                                    style={{ color: hasScans && score != null ? scoreCol : 'var(--text-secondary)' }}>
                                    {hasScans && score != null ? scoreLabel(score) : 'Not assessed'}
                                </span>
                                {trend != null && trend !== 0 && (
                                    <span className="flex items-center gap-1 text-[10px] font-mono"
                                        style={{ color: trend > 0 ? 'var(--status-success)' : 'var(--sev-high-text)' }}>
                                        {trend > 0 ? <TrendingUp size={10} /> : <TrendingDown size={10} />}
                                        {trend > 0 ? '+' : ''}{Math.round(trend)} pts
                                    </span>
                                )}
                                {target.is_group && stats?.child_count !== undefined && (
                                    <span className="text-[10px] text-[var(--text-muted)]">
                                        {stats.child_count} asset{stats.child_count !== 1 ? 's' : ''}
                                    </span>
                                )}
                            </div>
                        </div>

                        {/* Divider */}
                        <div className="hidden sm:block w-px h-14 bg-[var(--border-subtle)] self-center" />

                        {/* Metrics + severity */}
                        <div className="flex-1 min-w-0 flex flex-col gap-2">
                            {/* Metric cards — always fill full width */}
                            <div className="flex gap-2">
                                {([
                                    {
                                        Icon: target.is_group ? Layers : Activity,
                                        label: target.is_group ? 'Subdomains' : 'Total Scans',
                                        value: target.is_group ? (stats?.child_count ?? 0) : (stats?.total_scans ?? 0),
                                        accent: 'var(--text-secondary)',
                                        valueColor: 'var(--text-primary)',
                                    },
                                    {
                                        Icon: AlertTriangle,
                                        label: 'Open Findings',
                                        value: openV,
                                        accent: openV > 0 ? 'var(--sev-high-text)' : 'var(--border-strong)',
                                        valueColor: openV > 0 ? 'var(--sev-high-text)' : 'var(--text-primary)',
                                    },
                                    {
                                        Icon: BarChart2,
                                        label: 'Total Findings',
                                        value: totalV,
                                        accent: 'var(--text-secondary)',
                                        valueColor: 'var(--text-primary)',
                                    },
                                    {
                                        Icon: CheckCircle2,
                                        label: 'Fixed Findings',
                                        value: fixedV,
                                        accent: fixedV > 0 ? 'var(--status-success)' : 'var(--border-strong)',
                                        valueColor: fixedV > 0 ? 'var(--status-success)' : 'var(--text-primary)',
                                    },
                                    ...(remediation != null ? [{
                                        Icon: TrendingUp,
                                        label: 'Remediation Rate',
                                        value: `${remediation}%`,
                                        accent: remediation >= 70 ? 'var(--status-success)' : remediation >= 30 ? 'var(--sev-medium-text)' : 'var(--sev-high-text)',
                                        valueColor: remediation >= 70 ? 'var(--status-success)' : remediation >= 30 ? 'var(--sev-medium-text)' : 'var(--sev-high-text)',
                                    }] : []),
                                ] as const).map((m, i) => (
                                    <div
                                        key={m.label}
                                        className="flex-1 min-w-0 flex flex-col gap-2 px-3 py-2.5 rounded-lg bg-[var(--bg-elevated)] cursor-default
                                            transition-all duration-200 ease-out
                                            hover:-translate-y-0.5 hover:shadow-sm hover:bg-[var(--bg-card)]"
                                        style={{
                                            borderLeft: `2px solid ${m.accent}`,
                                            willChange: 'transform',
                                            animation: `cardFadeUp 0.35s ease-out ${i * 60}ms both`,
                                        }}
                                    >
                                        <div className="flex items-center gap-1">
                                            <m.Icon size={10} className="transition-transform duration-200 group-hover:scale-110" style={{ color: m.accent }} />
                                            <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate leading-none">{m.label}</span>
                                        </div>
                                        <div
                                            className="text-[20px] font-black font-mono tracking-tight leading-none"
                                            style={{ color: m.valueColor }}
                                        >
                                            {m.value}
                                        </div>
                                    </div>
                                ))}
                            </div>

                            {/* Severity distribution — only renders when there's data */}
                            {sevTotal > 0 && (
                                <div>
                                    <div
                                        className="flex h-1.5 rounded-full overflow-hidden bg-[var(--bg-elevated)]"
                                        role="img" aria-label="Findings by severity"
                                    >
                                        {SEV_CONFIG.map(({ key, dot }) => {
                                            const v = stats?.by_severity?.[key] ?? 0;
                                            return v > 0
                                                ? <div key={key} className="h-full transition-[width] duration-700"
                                                    style={{ width: `${(v / sevTotal) * 100}%`, backgroundColor: dot }} />
                                                : null;
                                        })}
                                    </div>
                                    <div className="flex flex-wrap gap-x-3 gap-y-1 mt-1.5">
                                        {SEV_CONFIG.map(({ key, label, dot, color }) => {
                                            const v = stats?.by_severity?.[key] ?? 0;
                                            const ov = openBySev[key] ?? 0;
                                            if (v === 0) return null;
                                            return (
                                                <span key={key} className="inline-flex items-center gap-1 text-[10px] font-mono text-[var(--text-secondary)]">
                                                    <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: dot }} />
                                                    <span style={{ color }}>{label}</span>
                                                    <b className="text-[var(--text-primary)]">{v}</b>
                                                    {ov > 0 && <span className="text-[var(--text-muted)]">({ov})</span>}
                                                </span>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>

            {/* ── FIRST-SCAN LAUNCHPAD ──────────────────────────────────── */}
            {!target.is_group && !scansLoading && !scansError && !hasScans && (
                <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl p-5 sm:p-6">
                    <div className="flex items-center gap-2.5 mb-1.5">
                        <div className="w-7 h-7 rounded-lg flex items-center justify-center bg-[var(--accent-subtle)] border border-[var(--accent-border)]">
                            <Play size={13} className="text-[var(--accent-primary)] fill-current" />
                        </div>
                        <h2 className="m-0 text-[15px] font-black tracking-tight text-[var(--text-primary)]">
                            No scans run yet
                        </h2>
                    </div>
                    <p className="text-[12px] text-[var(--text-muted)] mt-1 mb-5 leading-relaxed max-w-lg">
                        Launch an initial audit on{' '}
                        <span className="font-mono font-semibold text-[var(--text-primary)]">{target.host}</span>{' '}
                        to discover vulnerabilities, open ports, and misconfigurations.
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        {([
                            ['quick', '⚡ Quick Check',       '~2 min',  'Port discovery, live services, technology profiling.',          'Launch'],
                            ['full',  '🛡️ Vulnerability Audit', '~5 min',  'CVEs, SSL/TLS, DNS hygiene, security headers.',                'Launch'],
                            ['deep',  '🚀 Deep Attack Surface', '~12 min', 'Subdomains, APIs, crawl, deep exploit checks.',                'Launch'],
                        ] as const).map(([preset, title, eta, desc, cta]) => (
                            <button
                                key={preset}
                                type="button"
                                onClick={() => handleDirectScan(preset)}
                                disabled={Boolean(quickLaunching)}
                                className="group text-left p-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-colors cursor-pointer disabled:opacity-50 flex flex-col gap-3"
                            >
                                <div className="flex items-start justify-between gap-2">
                                    <span className="text-[13px] font-bold text-[var(--text-primary)] leading-snug">{title}</span>
                                    <span className="text-[10px] font-mono text-[var(--text-muted)] shrink-0 mt-0.5 bg-[var(--bg-card)] px-1.5 py-0.5 rounded">{eta}</span>
                                </div>
                                <p className="m-0 text-[11px] text-[var(--text-muted)] leading-relaxed">{desc}</p>
                                <span className="text-[11px] font-bold text-[var(--accent-primary-text)] group-hover:underline">
                                    {quickLaunching === preset ? 'Launching…' : `${cta} →`}
                                </span>
                            </button>
                        ))}
                    </div>
                </div>
            )}

            {/* ── MAIN CONTENT ──────────────────────────────────────────── */}
            <div className="flex flex-col gap-4">

                {/* Primary panels — full width */}
                <div className="flex flex-col gap-4 min-w-0">

                    {/* Top Issues — single targets */}
                    {!target.is_group && hasScans && (
                        <TopIssuesPanel targetId={target.id} onViewFindings={onViewFindings} />
                    )}

                    {/* At-Risk Subdomains — groups */}
                    {target.is_group && (
                        <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl overflow-hidden transition-shadow duration-200 hover:shadow-md">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
                                <div className="flex items-center gap-2">
                                    <AlertTriangle size={12} className="text-[var(--sev-high-text)]" />
                                    <h3 className="m-0 text-[11px] font-black uppercase tracking-widest text-[var(--text-primary)]">At-Risk Subdomains</h3>
                                </div>
                                <button type="button" onClick={go('subdomains')}
                                    className="flex items-center gap-0.5 text-[10px] font-bold text-[var(--accent-primary-text)] bg-transparent border-0 cursor-pointer opacity-70 hover:opacity-100 transition-opacity">
                                    View all <ChevronRight size={10} />
                                </button>
                            </div>
                            {stats?.children_at_risk && stats.children_at_risk.length > 0 ? (
                                <div>
                                    {stats.children_at_risk.map((child, i) => (
                                        <button
                                            key={child.id}
                                            type="button"
                                            onClick={() => router.push(`/dashboard/targets/${child.id}`)}
                                            className="group w-full flex items-center gap-3 px-4 py-3 bg-transparent border-0 cursor-pointer text-left transition-colors duration-150 hover:bg-[var(--bg-elevated)]"
                                            style={{
                                                borderBottom: i < stats.children_at_risk!.length - 1 ? '1px solid var(--border-subtle)' : 'none',
                                                animation: `cardFadeUp 0.3s ease-out ${i * 40}ms both`,
                                            }}
                                        >
                                            <span className="flex-1 min-w-0 truncate text-[13px] font-medium text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors duration-150">{child.host}</span>
                                            <div className="flex items-center gap-1.5 shrink-0">
                                                {child.open_critical > 0 && (
                                                    <span className="text-[9px] font-black font-mono px-1.5 py-0.5 rounded-md"
                                                        style={{ color: 'var(--sev-critical-text)', backgroundColor: 'var(--sev-critical-bg)' }}>
                                                        C{child.open_critical}
                                                    </span>
                                                )}
                                                {child.open_high > 0 && (
                                                    <span className="text-[9px] font-black font-mono px-1.5 py-0.5 rounded-md"
                                                        style={{ color: 'var(--sev-high-text)', backgroundColor: 'var(--sev-high-bg)' }}>
                                                        H{child.open_high}
                                                    </span>
                                                )}
                                                <span className="text-[13px] font-bold font-mono text-[var(--text-secondary)] tabular-nums w-7 text-right">
                                                    {Math.round(child.score)}
                                                </span>
                                                <ChevronRight size={12} className="text-[var(--text-muted)] opacity-0 group-hover:opacity-100 transition-opacity duration-150" />
                                            </div>
                                        </button>
                                    ))}
                                </div>
                            ) : (
                                <div className="px-4 py-5">
                                    <EmptyState text="No subdomains with open critical or high findings." />
                                </div>
                            )}
                        </div>
                    )}

                    {/* Recent Scans */}
                    {!target.is_group && (
                        <div className="bg-[var(--bg-card)] border border-[var(--border-default)] rounded-xl overflow-hidden transition-shadow duration-200 hover:shadow-md">
                            <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40">
                                <div className="flex items-center gap-2">
                                    <Activity size={12} className="text-[var(--text-muted)]" />
                                    <h3 className="m-0 text-[11px] font-black uppercase tracking-widest text-[var(--text-primary)]">Recent Scans</h3>
                                </div>
                                {scans.length > 0 && (
                                    <button type="button" onClick={onViewAllScans}
                                        className="flex items-center gap-0.5 text-[10px] font-bold text-[var(--accent-primary-text)] bg-transparent border-0 cursor-pointer opacity-70 hover:opacity-100 transition-opacity">
                                        View all {scans.length} <ChevronRight size={10} />
                                    </button>
                                )}
                            </div>
                            <div className="p-3">
                                {scansLoading ? (
                                    <Skeleton rows={3} h={44} />
                                ) : scansError ? (
                                    <InlineError message="Failed to load scans." onRetry={onRetryScans} />
                                ) : scans.length === 0 ? (
                                    <div className="py-2"><EmptyState text="No scans recorded for this target yet." /></div>
                                ) : (
                                    <div className="flex flex-col gap-1">
                                        {scans.slice(0, 5).map((scan, i) => {
                                            const statusColor = STATUS_COLOR[scan.status] ?? 'var(--border-strong)';
                                            const dur = fmtDuration(scan.started_at, scan.completed_at);
                                            return (
                                                <Link
                                                    key={scan.id}
                                                    href={`/dashboard/scans/${scan.id}`}
                                                    className="group flex items-center gap-3 px-3 py-2.5 rounded-lg no-underline transition-all duration-150 hover:bg-[var(--bg-elevated)] hover:shadow-sm"
                                                    style={{ animation: `cardFadeUp 0.3s ease-out ${i * 50}ms both` }}
                                                >
                                                    {/* Status dot */}
                                                    <span className="w-2 h-2 rounded-full shrink-0 ring-2 ring-current/20" style={{ backgroundColor: statusColor, color: statusColor }} />

                                                    {/* Main info */}
                                                    <div className="flex-1 min-w-0">
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <StatusBadge status={scan.status} />
                                                            {scan.tools?.slice(0, 3).map(t => <ToolPill key={t} name={t} />)}
                                                            {(scan.tools?.length ?? 0) > 3 && (
                                                                <span className="text-[10px] text-[var(--text-muted)] font-mono">+{scan.tools.length - 3}</span>
                                                            )}
                                                        </div>
                                                        <div className="text-[10px] text-[var(--text-muted)] font-mono mt-0.5">
                                                            {fmtDate(scan.started_at)}{dur && ` · ${dur}`}
                                                        </div>
                                                    </div>

                                                    {/* Finding count */}
                                                    <div className="text-right shrink-0">
                                                        <div className="text-[15px] font-black font-mono leading-none text-[var(--text-primary)] group-hover:text-[var(--accent-primary-text)] transition-colors duration-150">
                                                            {scan.findings_count}
                                                        </div>
                                                        <div className="text-[9px] uppercase tracking-wider text-[var(--text-muted)] mt-0.5">found</div>
                                                    </div>
                                                </Link>
                                            );
                                        })}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {/* ── INTELLIGENCE GRID — below main content ─────────── */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">

                    {/* Attack Surface */}
                    <SideCard>
                        <SideCardHeader icon={<Globe size={11} />} title="Attack Surface" action="Details" onAction={go('surface')} />
                        {intelLoading ? (
                            <Skeleton rows={2} h={16} />
                        ) : intelError || !intel ? (
                            <InlineError message="Couldn't load surface data." onRetry={refetchIntel} />
                        ) : (
                            <>
                                <div className="grid grid-cols-4 gap-2 mb-3">
                                    {[
                                        { label: 'Ports',     value: intel.intelligence.open_ports.length },
                                        { label: 'High-risk', value: intel.intelligence.high_risk_ports.length, warn: intel.intelligence.high_risk_ports.length > 0 },
                                        { label: 'Subdomains',value: intel.intelligence.subdomains.length },
                                        { label: 'Tech',      value: intel.intelligence.tech_stack.length },
                                    ].map(m => (
                                        <div key={m.label}
                                            className="text-center p-2 rounded-lg bg-[var(--bg-elevated)] transition-colors duration-150 hover:bg-[var(--bg-hover)]">
                                            <div className="text-[16px] font-black font-mono leading-none"
                                                style={{ color: m.warn ? 'var(--sev-high-text)' : 'var(--text-primary)' }}>
                                                {m.value}
                                            </div>
                                            <div className="text-[8px] uppercase tracking-wider text-[var(--text-muted)] mt-0.5">{m.label}</div>
                                        </div>
                                    ))}
                                </div>
                                {intel.intelligence.tech_stack.length > 0 && (
                                    <div className="flex flex-wrap gap-1 pt-2 border-t border-[var(--border-subtle)]">
                                        {intel.intelligence.tech_stack.slice(0, 8).map(t => (
                                            <span key={t.name}
                                                className="text-[9px] font-mono px-1.5 py-0.5 rounded-md bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)] transition-colors duration-150 hover:border-[var(--border-strong)] hover:text-[var(--text-primary)]">
                                                {t.name}{t.version ? ` ${t.version}` : ''}
                                            </span>
                                        ))}
                                    </div>
                                )}
                                {intel.intelligence.tech_stack.length === 0 && intel.intelligence.open_ports.length === 0 && (
                                    <EmptyState text="No exposure detected yet." />
                                )}
                            </>
                        )}
                    </SideCard>

                    {/* Risk Trend */}
                    <SideCard>
                        <SideCardHeader icon={<Activity size={11} />} title="Risk Trend" action="Details" onAction={go('risk')} />
                        {intelLoading ? (
                            <Skeleton rows={1} h={48} />
                        ) : history.length >= 2 ? (
                            <Sparkline data={history} color={scoreCol} />
                        ) : (
                            <EmptyState text="Score history available after at least two scans." />
                        )}
                    </SideCard>

                    {/* Auth & Roles */}
                    {!target.is_group && (
                        <SideCard>
                            <SideCardHeader icon={<KeyRound size={11} />} title="Auth & Roles" action="Manage" onAction={go('credentials')} />
                            {credsLoading ? (
                                <Skeleton rows={1} h={16} />
                            ) : credsError ? (
                                <InlineError message="Couldn't load credentials." onRetry={() => { setCredsLoading(true); loadCreds(); }} />
                            ) : !creds || creds.total === 0 ? (
                                <EmptyState text="No roles configured. Add credentials to enable authenticated scanning." />
                            ) : (
                                <div className="flex items-center gap-3 flex-wrap">
                                    <span className="text-[12px] font-bold text-[var(--text-primary)]">
                                        {creds.total} role{creds.total !== 1 ? 's' : ''}
                                    </span>
                                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg-elevated)]" style={{ color: 'var(--status-success)' }}>
                                        {creds.valid} valid
                                    </span>
                                    {creds.needsAttention > 0 && (
                                        <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--sev-high-bg)]" style={{ color: 'var(--sev-high-text)' }}>
                                            {creds.needsAttention} flagged
                                        </span>
                                    )}
                                </div>
                            )}
                        </SideCard>
                    )}

                    {/* Ownership */}
                    <SideCard>
                        <SideCardHeader icon={<ShieldCheck size={11} />} title="Ownership" action="Manage" onAction={go('verification')} />
                        <div className="flex items-center gap-2.5">
                            <span className="w-6 h-6 rounded-lg flex items-center justify-center shrink-0"
                                style={{ backgroundColor: target.is_verified ? 'rgba(34,197,94,0.12)' : 'rgba(245,158,11,0.12)' }}>
                                {target.is_verified
                                    ? <ShieldCheck size={13} style={{ color: 'var(--status-success)' }} />
                                    : <ShieldAlert size={13} style={{ color: 'var(--sev-medium-text)' }} />}
                            </span>
                            <div className="min-w-0">
                                <div className="text-[12px] font-bold text-[var(--text-primary)]">
                                    {target.is_verified ? 'Verified' : 'Not verified'}
                                </div>
                                <div className="text-[10px] text-[var(--text-muted)] truncate">
                                    {target.is_verified
                                        ? `${target.verified_at ? fmtDate(target.verified_at) : ''}${target.verification_method ? ` · ${target.verification_method}` : ''}`
                                        : 'Verify to unlock intrusive scans'
                                    }
                                </div>
                            </div>
                        </div>
                    </SideCard>

                    {/* Recent Activity */}
                    <SideCard>
                        <SideCardHeader icon={<Clock size={11} />} title="Recent Activity" action="Timeline" onAction={go('timeline')} />
                        {intelLoading ? (
                            <Skeleton rows={3} h={14} />
                        ) : !intel || intel.recent_scans.length === 0 ? (
                            <EmptyState text="No activity recorded yet." />
                        ) : (
                            <ol className="m-0 p-0 list-none flex flex-col gap-1.5">
                                {intel.recent_scans.slice(0, 5).map((s, i) => {
                                    const c = STATUS_COLOR[s.status] ?? 'var(--border-strong)';
                                    return (
                                        <li key={s.id}
                                            className="flex items-center gap-2 py-1 px-2 rounded-lg text-[11px] transition-colors duration-150 hover:bg-[var(--bg-elevated)]"
                                            style={{ animation: `cardFadeUp 0.25s ease-out ${i * 40}ms both` }}>
                                            <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: c }} />
                                            <span className="capitalize font-semibold text-[var(--text-primary)]">{s.status}</span>
                                            <span className="text-[var(--text-muted)]">· {s.findings_count} finding{s.findings_count !== 1 ? 's' : ''}</span>
                                            <span className="ml-auto text-[var(--text-muted)] shrink-0 font-mono text-[10px]">
                                                {s.started_at ? timeAgo(s.started_at) : '—'}
                                            </span>
                                        </li>
                                    );
                                })}
                            </ol>
                        )}
                    </SideCard>

                    {/* AI Summary CTA */}
                    <SideCard className="bg-[var(--accent-subtle)] border-[var(--accent-border)]">
                        <SideCardHeader icon={<Sparkles size={11} className="text-[var(--accent-primary)]" />} title="AI Summary" action="Generate" onAction={go('ai-summary')} />
                        <p className="m-0 text-[11px] text-[var(--text-secondary)] leading-relaxed">
                            Executive summary, top risks, and prioritized remediation — generated on demand.
                        </p>
                    </SideCard>

                </div>{/* end intelligence grid */}
            </div>{/* end outer flex */}
        </div>
    );
}
