'use client';

import { useEffect, useState, useCallback } from 'react';
import { ChevronRight, X, TrendingDown, TrendingUp, Minus, ShieldCheck } from 'lucide-react';
import type { ComplianceSummary, ComplianceTrendPoint, ComplianceRequirement } from '@/lib/types/index';
import type { Finding } from '@/features/findings/services/findings.service';
import { getComplianceSummary, getComplianceTrend } from '../services/scans.service';
import { getToolDisplayName } from '@/lib/config/tools';

const FW_ORDER: (keyof Pick<ComplianceSummary, 'owasp' | 'pci' | 'iso' | 'soc2'>)[] = ['owasp', 'pci', 'iso', 'soc2'];
const BULLET_ICONS = ['⚠️', '🔧', '📋'];

const SEV_COLOR: Record<string, string> = {
    critical: 'var(--sev-critical-text)',
    high:     'var(--sev-high-text)',
    medium:   'var(--sev-medium-text)',
    low:      'var(--sev-low-text)',
    info:     'var(--text-muted)',
};
const SEV_BG: Record<string, string> = {
    critical: 'var(--sev-critical-bg)',
    high:     'var(--sev-high-bg)',
    medium:   'var(--sev-medium-bg)',
    low:      'var(--sev-low-bg)',
    info:     'var(--bg-elevated)',
};
const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'];

// ── Sparkline SVG ─────────────────────────────────────────────────────────────
function Sparkline({ points, currentId }: { points: ComplianceTrendPoint[]; currentId: string }) {
    if (points.length < 2) return null;

    const W = 200, H = 48, PAD = 6;
    const vals = points.map(p => p.pct);
    const min  = Math.min(...vals);
    const max  = Math.max(...vals);
    const range = max - min || 1;

    const toX = (i: number) => PAD + (i / (points.length - 1)) * (W - PAD * 2);
    const toY = (v: number) => H - PAD - ((v - min) / range) * (H - PAD * 2);

    const linePath = points
        .map((p, i) => `${i === 0 ? 'M' : 'L'} ${toX(i).toFixed(1)} ${toY(p.pct).toFixed(1)}`)
        .join(' ');

    const fillPath = `${linePath} L ${toX(points.length - 1).toFixed(1)} ${H} L ${toX(0).toFixed(1)} ${H} Z`;

    const last    = vals[vals.length - 1];
    const second  = vals[vals.length - 2];
    const trend   = last < second ? 'down' : last > second ? 'up' : 'flat';
    const trendColor = trend === 'down' ? 'var(--status-success)' : trend === 'up' ? 'var(--sev-high-text)' : 'var(--text-muted)';

    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div>
                <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} style={{ display: 'block', overflow: 'visible' }}>
                    {/* Fill under line */}
                    <path d={fillPath} fill="var(--accent-primary)" opacity={0.08} />
                    {/* Line */}
                    <path d={linePath} fill="none" stroke="var(--accent-primary)" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
                    {/* Dots */}
                    {points.map((p, i) => {
                        const isCurrent = p.scan_id === currentId;
                        return (
                            <circle
                                key={p.scan_id}
                                cx={toX(i)}
                                cy={toY(p.pct)}
                                r={isCurrent ? 4 : 2.5}
                                fill={isCurrent ? 'var(--accent-primary)' : 'var(--bg-card)'}
                                stroke="var(--accent-primary)"
                                strokeWidth={isCurrent ? 2 : 1.5}
                            />
                        );
                    })}
                    {/* Current scan label */}
                    {(() => {
                        const ci = points.findIndex(p => p.scan_id === currentId);
                        if (ci < 0) return null;
                        const cx = toX(ci);
                        const cy = toY(points[ci].pct);
                        const labelX = ci > points.length / 2 ? cx - 4 : cx + 4;
                        const anchor = ci > points.length / 2 ? 'end' : 'start';
                        return (
                            <text x={labelX} y={cy - 7} textAnchor={anchor}
                                fontSize="9" fontWeight="700" fill="var(--accent-primary)"
                                fontFamily="var(--font-sans)">
                                {points[ci].pct}%
                            </text>
                        );
                    })()}
                </svg>
                {/* X-axis labels: first and last date */}
                <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 2 }}>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {points[0].completed_at ? new Date(points[0].completed_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}
                    </span>
                    <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                        {points[points.length - 1].completed_at ? new Date(points[points.length - 1].completed_at!).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''}
                    </span>
                </div>
            </div>
            {/* Trend indicator */}
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2 }}>
                {trend === 'down' && <TrendingDown size={14} color={trendColor} />}
                {trend === 'up'   && <TrendingUp   size={14} color={trendColor} />}
                {trend === 'flat' && <Minus         size={14} color={trendColor} />}
                <span style={{ fontSize: 10, fontWeight: 700, color: trendColor, fontFamily: 'var(--font-sans)' }}>
                    {trend === 'down' ? `−${second - last}%` : trend === 'up' ? `+${last - second}%` : '—'}
                </span>
                <span style={{ fontSize: 9, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', textAlign: 'center', lineHeight: 1.3 }}>
                    vs prev
                </span>
            </div>
        </div>
    );
}

// ── Drill-down panel ──────────────────────────────────────────────────────────
function DrillDownPanel({
    req,
    color,
    findings,
    onClose,
}: {
    req:      ComplianceRequirement;
    color:    string;
    findings: Finding[];
    onClose:  () => void;
}) {
    const matched = findings
        .filter(f => req.finding_ids.includes(f.id))
        .sort((a, b) => SEV_ORDER.indexOf(a.severity) - SEV_ORDER.indexOf(b.severity));

    return (
        <div className="absolute inset-0 bg-[var(--bg-card)] rounded-[inherit] z-20 flex flex-col overflow-hidden animate-fadeIn">
            {/* Header */}
            <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)] flex items-center justify-between gap-3 shrink-0">
                <div className="flex items-center gap-2.5 min-w-0">
                    <span
                        className="px-2.5 py-1 rounded-md text-xs font-mono font-black tracking-wide shrink-0"
                        style={{
                            color: color,
                            backgroundColor: `${color}15`,
                            border: `1px solid ${color}35`,
                        }}
                    >
                        {req.req}
                    </span>
                    <h4 className="text-xs sm:text-sm font-bold text-[var(--text-primary)] m-0 truncate" title={req.title}>
                        {req.title}
                    </h4>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)]" style={{ color }}>
                        {matched.length} {matched.length === 1 ? 'Finding' : 'Findings'}
                    </span>
                    <button
                        type="button"
                        onClick={onClose}
                        className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)] transition-colors cursor-pointer border border-transparent hover:border-[var(--border-default)]"
                        title="Close drilldown panel"
                    >
                        <X size={15} />
                    </button>
                </div>
            </div>

            {/* Finding list */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 flex flex-col gap-2.5">
                {matched.length === 0 ? (
                    <p className="text-xs text-[var(--text-muted)] text-center my-6">
                        No active findings associated with this requirement.
                    </p>
                ) : matched.map(f => (
                    <div
                        key={f.id}
                        className="p-3 rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)]/60 hover:bg-[var(--bg-elevated)] transition-all shadow-2xs flex flex-col gap-2"
                    >
                        <div className="flex items-center justify-between gap-2.5 flex-wrap">
                            <div className="flex items-center gap-2">
                                <span
                                    className="px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase tracking-wide shrink-0"
                                    style={{
                                        color: SEV_COLOR[f.severity] || 'var(--text-muted)',
                                        backgroundColor: `${SEV_COLOR[f.severity]}15`,
                                        border: `1px solid ${SEV_COLOR[f.severity]}30`,
                                    }}
                                >
                                    {f.severity}
                                </span>
                                <span className="text-xs font-bold text-[var(--text-primary)]">
                                    {f.title}
                                </span>
                            </div>
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--text-secondary)] font-mono shrink-0">
                                {f.tool ? getToolDisplayName(f.tool) : 'Engine'}
                            </span>
                        </div>
                        {f.description && (
                            <p className="text-xs text-[var(--text-secondary)] m-0 leading-relaxed font-normal">
                                {f.description.length > 200 ? f.description.slice(0, 200) + '…' : f.description}
                            </p>
                        )}
                    </div>
                ))}
            </div>
        </div>
    );
}

// ── Main card ─────────────────────────────────────────────────────────────────
interface Props {
    scanId:   string;
    findings?: Finding[];
}

export function ScanComplianceCard({ scanId, findings = [] }: Props) {
    const [data,         setData]         = useState<ComplianceSummary | null>(null);
    const [loading,      setLoading]      = useState(true);
    const [trend,        setTrend]        = useState<ComplianceTrendPoint[]>([]);
    const [trendLoading, setTrendLoading] = useState(true);
    const [drillReq,     setDrillReq]     = useState<{ req: ComplianceRequirement; color: string } | null>(null);

    useEffect(() => {
        getComplianceSummary(scanId)
            .then(setData)
            .catch(() => setData(null))
            .finally(() => setLoading(false));
    }, [scanId]);

    useEffect(() => {
        getComplianceTrend(scanId, 8)
            .then(setTrend)
            .catch(() => setTrend([]))
            .finally(() => setTrendLoading(false));
    }, [scanId]);

    const handleReqClick = useCallback((req: ComplianceRequirement, color: string) => {
        setDrillReq({ req, color });
    }, []);

    if (loading) return (
        <div style={{ padding: '20px 24px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', fontSize: 13, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
            Checking compliance…
        </div>
    );

    if (!data) return null;

    const hasViolations = FW_ORDER.some(fw => (data[fw]?.unique_findings ?? 0) > 0);
    if (!hasViolations) return null;

    const affected  = data.total_affected_findings;
    const total     = data.total_findings;
    const pct       = Math.round((affected / total) * 100);
    const insight   = data.ai_insight;
    const bullets   = insight?.bullets ?? [];
    const fixFirst  = insight?.fix_first ?? '';
    const showTrend = !trendLoading && trend.length >= 2;

    return (
        <div className="relative w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden flex flex-col">
            {/* ── Drill-down overlay ── */}
            {drillReq && (
                <DrillDownPanel
                    req={drillReq.req}
                    color={drillReq.color}
                    findings={findings}
                    onClose={() => setDrillReq(null)}
                />
            )}

            {/* ── Header ── */}
            <div className="px-5 py-4 border-b border-[var(--border-subtle)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                        <ShieldCheck size={20} strokeWidth={2.2} />
                    </div>
                    <div>
                        <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)] m-0">
                            Compliance Risk Summary
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0">
                            Automated gap assessment mapped to PCI-DSS, ISO 27001, and SOC 2
                        </p>
                    </div>
                </div>

                <div className="flex items-center gap-4 self-start sm:self-auto">
                    {showTrend && (
                        <Sparkline points={trend} currentId={scanId} />
                    )}
                    <div className="text-right">
                        <div className="text-xl sm:text-2xl font-black font-mono tracking-tight text-[var(--sev-high-text)] leading-none">
                            {pct}%
                        </div>
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] mt-0.5 block">
                            Findings at Risk
                        </span>
                    </div>
                </div>
            </div>

            {/* ── AI Business Insights Strip ── */}
            {bullets.length === 3 && (
                <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-col gap-2.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] block">
                        ✦ Security & Business Impact
                    </span>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                        {bullets.map((b, i) => (
                            <div key={i} className="flex items-start gap-2 p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] shadow-2xs">
                                <span className="text-xs shrink-0 mt-0.5">{BULLET_ICONS[i]}</span>
                                <p className="text-[11px] text-[var(--text-secondary)] m-0 leading-relaxed font-medium">{b}</p>
                            </div>
                        ))}
                    </div>
                    {fixFirst && (
                        <div className="flex items-center gap-2.5 px-3 py-2 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] border-l-4 border-l-[var(--accent-primary)] shadow-2xs">
                            <span className="text-xs shrink-0">🎯</span>
                            <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-2">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-primary-text)]">
                                    Priority Recommendation:
                                </span>
                                <span className="text-[11px] font-bold text-[var(--text-primary)]">
                                    {fixFirst}
                                </span>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Framework Columns: full-width responsive grid ── */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 divide-x-0 sm:divide-x divide-[var(--border-subtle)]">
                {FW_ORDER.map((fw) => {
                    const f = data[fw];
                    if (!f || f.unique_findings === 0) return null;
                    const maxCount = Math.max(...f.requirements.map(r => r.finding_count), 1);

                    return (
                        <div key={fw} className="p-4 flex flex-col gap-2.5">
                            {/* Framework header */}
                            <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <span
                                        className="px-2 py-0.5 rounded text-[10px] font-mono font-bold tracking-wide"
                                        style={{
                                            color: f.color,
                                            backgroundColor: `${f.color}15`,
                                            border: `1px solid ${f.color}35`,
                                        }}
                                    >
                                        {f.short}
                                    </span>
                                    <span className="text-xs font-semibold text-[var(--text-primary)]">{f.name}</span>
                                </div>
                                <div className="flex items-baseline gap-1">
                                    <span className="text-base font-black font-mono" style={{ color: f.color }}>
                                        {f.unique_findings}
                                    </span>
                                    <span className="text-[9px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                                        issues
                                    </span>
                                </div>
                            </div>

                            {/* Requirement rows — interactive drill-down */}
                            <div className="flex flex-col gap-1.5">
                                {f.requirements.map((r) => {
                                    const barPct = Math.round((r.finding_count / maxCount) * 100);
                                    const hasFindings = findings.length > 0 && r.finding_ids.length > 0;
                                    return (
                                        <button
                                            type="button"
                                            key={r.req}
                                            onClick={() => hasFindings && handleReqClick(r, f.color)}
                                            disabled={!hasFindings}
                                            className={`w-full text-left px-2.5 py-2 rounded-lg border transition-all ${
                                                hasFindings
                                                    ? 'bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border-[var(--border-subtle)] hover:border-[var(--border-strong)] cursor-pointer shadow-2xs'
                                                    : 'bg-transparent border-transparent opacity-60'
                                            }`}
                                            title={hasFindings ? `Click to inspect ${r.finding_count} finding${r.finding_count !== 1 ? 's' : ''}` : r.title}
                                        >
                                            {/* Label row */}
                                            <div className="flex items-center gap-2 mb-1">
                                                <span
                                                    className="px-1.5 py-0.2 rounded text-[9px] font-mono font-bold shrink-0"
                                                    style={{
                                                        color: f.color,
                                                        backgroundColor: `${f.color}15`,
                                                        border: `1px solid ${f.color}30`,
                                                    }}
                                                >
                                                    {r.req}
                                                </span>
                                                <span className="text-[11px] font-medium text-[var(--text-secondary)] flex-1 truncate" title={r.title}>
                                                    {r.title}
                                                </span>
                                                <div className="flex items-center gap-1 shrink-0">
                                                    <span className="text-[11px] font-bold font-mono" style={{ color: f.color }}>
                                                        {r.finding_count}
                                                    </span>
                                                    {hasFindings && (
                                                        <ChevronRight size={11} style={{ color: f.color, opacity: 0.7 }} />
                                                    )}
                                                </div>
                                            </div>
                                            {/* Progress meter */}
                                            <div className="h-1 rounded-full bg-[var(--bg-card)] overflow-hidden border border-[var(--border-subtle)]">
                                                <div
                                                    className="h-full rounded-full transition-all duration-500"
                                                    style={{
                                                        width: `${barPct}%`,
                                                        backgroundColor: f.color,
                                                    }}
                                                />
                                            </div>
                                        </button>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ── Footer ── */}
            <div className="px-5 py-2.5 border-t border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 flex flex-col sm:flex-row items-center justify-between gap-2">
                <p className="text-[10px] text-[var(--text-muted)] m-0">
                    Compliance gaps are derived from active vulnerabilities mapped to standard frameworks.
                </p>
                {findings.length > 0 && (
                    <span className="text-[10px] font-mono font-bold text-[var(--text-secondary)] uppercase tracking-wider">
                        Interactive drilldown available
                    </span>
                )}
            </div>
        </div>
    );
}