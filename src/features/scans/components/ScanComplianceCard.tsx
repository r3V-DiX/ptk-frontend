'use client';

import { useEffect, useState, useCallback } from 'react';
import { ChevronRight, X, TrendingDown, TrendingUp, Minus } from 'lucide-react';
import type { ComplianceSummary, ComplianceTrendPoint, ComplianceRequirement } from '@/lib/types/index';
import type { Finding } from '@/features/findings/services/findings.service';
import { getComplianceSummary, getComplianceTrend } from '../services/scans.service';

const FW_ORDER: (keyof Pick<ComplianceSummary, 'pci' | 'iso' | 'soc2'>)[] = ['pci', 'iso', 'soc2'];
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
        <div style={{
            position:        'absolute',
            top: 0, left: 0, right: 0, bottom: 0,
            backgroundColor: 'var(--bg-card)',
            borderRadius:    'inherit',
            zIndex:          10,
            display:         'flex',
            flexDirection:   'column',
            overflow:        'hidden',
        }}>
            {/* Header */}
            <div style={{
                padding:         '14px 20px',
                borderBottom:    '1px solid var(--border-default)',
                display:         'flex',
                alignItems:      'center',
                gap:             10,
                backgroundColor: 'var(--bg-elevated)',
                flexShrink:      0,
            }}>
                <span style={{
                    padding:         '2px 8px',
                    borderRadius:    4,
                    fontSize:        10,
                    fontWeight:      800,
                    letterSpacing:   '0.04em',
                    color:           color,
                    backgroundColor: `${color}15`,
                    border:          `1px solid ${color}35`,
                    flexShrink:      0,
                }}>
                    {req.req}
                </span>
                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0, flex: 1 }}>
                    {req.title}
                </p>
                <span style={{ fontSize: 12, color: color, fontWeight: 700, flexShrink: 0 }}>
                    {matched.length} finding{matched.length !== 1 ? 's' : ''}
                </span>
                <button
                    onClick={onClose}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 4, display: 'flex', borderRadius: 4, flexShrink: 0 }}
                    onMouseEnter={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'}
                    onMouseLeave={e => (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'}
                >
                    <X size={15} />
                </button>
            </div>

            {/* Finding list */}
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 20px', display: 'flex', flexDirection: 'column', gap: 8 }}>
                {matched.length === 0 ? (
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '20px auto', fontFamily: 'var(--font-sans)' }}>
                        No findings available (may have been excluded from report).
                    </p>
                ) : matched.map(f => (
                    <div key={f.id} style={{
                        padding:      '10px 14px',
                        borderRadius: 'var(--radius-sm)',
                        border:       '1px solid var(--border-default)',
                        backgroundColor: SEV_BG[f.severity] || 'var(--bg-elevated)',
                    }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: f.description ? 5 : 0 }}>
                            <span style={{
                                padding:         '1px 6px',
                                borderRadius:    3,
                                fontSize:        9,
                                fontWeight:      800,
                                textTransform:   'uppercase',
                                letterSpacing:   '0.06em',
                                color:           SEV_COLOR[f.severity] || 'var(--text-muted)',
                                backgroundColor: `${SEV_COLOR[f.severity]}20`,
                                border:          `1px solid ${SEV_COLOR[f.severity]}40`,
                                flexShrink:      0,
                            }}>
                                {f.severity}
                            </span>
                            <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', flex: 1 }}>
                                {f.title}
                            </span>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', flexShrink: 0, fontFamily: 'var(--font-mono, monospace)' }}>
                                {f.tool}
                            </span>
                        </div>
                        {f.description && (
                            <p style={{ fontSize: 11, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.55 }}>
                                {f.description.length > 160 ? f.description.slice(0, 160) + '…' : f.description}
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

    const hasViolations = FW_ORDER.some(fw => data[fw].unique_findings > 0);
    if (!hasViolations) return null;

    const affected  = data.total_affected_findings;
    const total     = data.total_findings;
    const pct       = Math.round((affected / total) * 100);
    const insight   = data.ai_insight;
    const bullets   = insight?.bullets ?? [];
    const fixFirst  = insight?.fix_first ?? '';
    const showTrend = !trendLoading && trend.length >= 2;

    return (
        <div style={{
            position:        'relative',
            backgroundColor: 'var(--bg-card)',
            border:          '1px solid var(--border-default)',
            borderRadius:    'var(--radius-md)',
            overflow:        'hidden',
            fontFamily:      'var(--font-sans)',
        }}>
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
            <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                    <div style={{ width: 32, height: 32, borderRadius: 8, backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15 }}>
                        🛡️
                    </div>
                    <div>
                        <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>Compliance Risk Summary</p>
                        <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: '2px 0 0' }}>PCI-DSS · ISO 27001 · SOC 2</p>
                    </div>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
                    {/* Trend sparkline in header */}
                    {showTrend && (
                        <Sparkline points={trend} currentId={scanId} />
                    )}
                    <div style={{ textAlign: 'right' }}>
                        <p style={{ fontSize: 22, fontWeight: 800, color: pct >= 50 ? 'var(--sev-high-text)' : 'var(--accent-primary)', margin: 0, lineHeight: 1 }}>{pct}%</p>
                        <p style={{ fontSize: 10, color: 'var(--text-muted)', margin: '3px 0 0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>of findings at risk</p>
                    </div>
                </div>
            </div>

            {/* ── AI Insight bullets ── */}
            {bullets.length === 3 && (
                <div style={{ padding: '16px 20px', borderBottom: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)' }}>
                    <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.08em', color: 'var(--text-muted)', margin: '0 0 12px' }}>
                        ✦ What this means for your business
                    </p>
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {bullets.map((b, i) => (
                            <div key={i} style={{ display: 'flex', gap: 10, alignItems: 'flex-start' }}>
                                <span style={{ fontSize: 14, lineHeight: 1, marginTop: 1, flexShrink: 0 }}>{BULLET_ICONS[i]}</span>
                                <p style={{ fontSize: 12, color: 'var(--text-secondary)', margin: 0, lineHeight: 1.65 }}>{b}</p>
                            </div>
                        ))}
                    </div>
                    {fixFirst && (
                        <div style={{ marginTop: 14, padding: '10px 14px', borderRadius: 8, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderLeft: '3px solid var(--accent-primary)', display: 'flex', gap: 10, alignItems: 'center' }}>
                            <span style={{ fontSize: 14, flexShrink: 0 }}>🎯</span>
                            <div>
                                <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', color: 'var(--text-muted)', margin: '0 0 2px' }}>Fix First</p>
                                <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>{fixFirst}</p>
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* ── Framework columns ── */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                {FW_ORDER.map((fw, i) => {
                    const f      = data[fw];
                    if (f.unique_findings === 0) return null;
                    const isLast = i === FW_ORDER.length - 1;
                    const maxCount = Math.max(...f.requirements.map(r => r.finding_count), 1);

                    return (
                        <div
                            key={fw}
                            style={{
                                padding:     '16px 20px',
                                borderTop:   '1px solid var(--border-subtle)',
                                borderRight: !isLast ? '1px solid var(--border-subtle)' : 'none',
                            }}
                        >
                            {/* Framework header */}
                            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }}>
                                <div style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
                                    <span style={{
                                        padding:         '2px 7px',
                                        borderRadius:    4,
                                        fontSize:        10,
                                        fontWeight:      800,
                                        letterSpacing:   '0.04em',
                                        color:           f.color,
                                        backgroundColor: `${f.color}15`,
                                        border:          `1px solid ${f.color}35`,
                                    }}>
                                        {f.short}
                                    </span>
                                    <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>{f.name}</span>
                                </div>
                                <div style={{ display: 'flex', alignItems: 'baseline', gap: 3 }}>
                                    <span style={{ fontSize: 18, fontWeight: 800, color: f.color, lineHeight: 1 }}>{f.unique_findings}</span>
                                    <span style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>issues</span>
                                </div>
                            </div>

                            {/* Requirement rows — clickable drill-down */}
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
                                {f.requirements.map((r) => {
                                    const barPct = Math.round((r.finding_count / maxCount) * 100);
                                    const hasFindings = findings.length > 0 && r.finding_ids.length > 0;
                                    return (
                                        <div
                                            key={r.req}
                                            onClick={() => hasFindings && handleReqClick(r, f.color)}
                                            style={{ cursor: hasFindings ? 'pointer' : 'default' }}
                                            title={hasFindings ? `Click to see ${r.finding_count} finding${r.finding_count !== 1 ? 's' : ''}` : r.title}
                                        >
                                            {/* Label row */}
                                            <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 3 }}>
                                                <span style={{
                                                    flexShrink:      0,
                                                    fontSize:        9,
                                                    fontWeight:      800,
                                                    letterSpacing:   '0.03em',
                                                    color:           f.color,
                                                    backgroundColor: `${f.color}15`,
                                                    border:          `1px solid ${f.color}35`,
                                                    borderRadius:    3,
                                                    padding:         '1px 5px',
                                                    whiteSpace:      'nowrap',
                                                }}>
                                                    {r.req}
                                                </span>
                                                <span style={{
                                                    fontSize:     11,
                                                    color:        'var(--text-secondary)',
                                                    flex:         1,
                                                    overflow:     'hidden',
                                                    textOverflow: 'ellipsis',
                                                    whiteSpace:   'nowrap',
                                                }} title={r.title}>
                                                    {r.title}
                                                </span>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexShrink: 0 }}>
                                                    <span style={{ fontSize: 11, fontWeight: 700, color: f.color }}>{r.finding_count}</span>
                                                    {hasFindings && (
                                                        <ChevronRight size={11} color={f.color} style={{ opacity: 0.6 }} />
                                                    )}
                                                </div>
                                            </div>
                                            {/* Bar */}
                                            <div style={{ height: 6, borderRadius: 3, backgroundColor: `${f.color}18`, overflow: 'hidden' }}>
                                                <div style={{
                                                    height:          '100%',
                                                    width:           `${barPct}%`,
                                                    backgroundColor: f.color,
                                                    opacity:         0.75,
                                                    borderRadius:    3,
                                                    transition:      'width 0.4s ease',
                                                }} />
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    );
                })}
            </div>

            {/* ── Footer ── */}
            <div style={{ padding: '10px 20px', borderTop: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                    Compliance gaps are derived from scan findings mapped to industry standards. Fixing high-severity issues first reduces risk across all frameworks simultaneously.
                </p>
                {findings.length > 0 && (
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0, flexShrink: 0, opacity: 0.7 }}>
                        Click any row to drill down
                    </p>
                )}
            </div>
        </div>
    );
}