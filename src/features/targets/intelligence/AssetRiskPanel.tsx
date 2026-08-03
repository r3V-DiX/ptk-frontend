'use client';
// AssetRiskPanel.tsx — Phase 6: Risk Intelligence Dashboard
// Shows risk score, trend, severity distribution, and findings breakdown.
// Reuses SeverityMetricCard from ops for consistent visuals.

import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { SeverityMetricCard } from '@/components/scans/ops/ScanMetrics';
import type { AssetRisk } from './types';

const card: React.CSSProperties = {
    backgroundColor: 'var(--bg-card)',
    border: '1px solid var(--border-default)',
    borderRadius: 'var(--radius-md)',
    overflow: 'hidden',
};

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E', bg: 'rgba(34,197,94,0.10)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59,130,246,0.10)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234,88,12,0.10)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220,38,38,0.10)' };
}

// ── Risk score sparkline ──────────────────────────────────────────────────────

function RiskSparkline({ history, color }: { history: { score: number; recorded_at: string }[]; color: string }) {
    if (history.length < 2) return null;
    const W = 180, H = 48, PAD = 4;
    const scores = history.map(d => d.score);
    const min = Math.max(0, Math.min(...scores) - 5);
    const max = Math.min(100, Math.max(...scores) + 5);
    const range = max - min || 1;
    const xOf = (i: number) => PAD + (i / (history.length - 1)) * (W - PAD * 2);
    const yOf = (v: number) => PAD + (1 - (v - min) / range) * (H - PAD * 2);
    const pts = history.map((d, i) => `${xOf(i).toFixed(1)},${yOf(d.score).toFixed(1)}`).join(' L ');
    const last = history[history.length - 1];
    return (
        <svg width={W} height={H} style={{ overflow: 'visible' }}>
            <defs>
                <linearGradient id="risk-sparkline-fill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={color} stopOpacity="0.2" />
                    <stop offset="100%" stopColor={color} stopOpacity="0.01" />
                </linearGradient>
            </defs>
            <path
                d={`M ${pts} L ${xOf(history.length - 1).toFixed(1)},${H - PAD} L ${xOf(0).toFixed(1)},${H - PAD} Z`}
                fill="url(#risk-sparkline-fill)" />
            <path d={`M ${pts}`} fill="none" stroke={color} strokeWidth="1.5"
                strokeLinecap="round" strokeLinejoin="round" />
            <circle cx={xOf(history.length - 1)} cy={yOf(last.score)} r="3"
                fill={color} stroke="var(--bg-card)" strokeWidth="1.5" />
        </svg>
    );
}

// ── Stat cell ─────────────────────────────────────────────────────────────────

function StatCell({ label, value, color = 'var(--text-primary)', mono = false }: {
    label: string; value: string | number; color?: string; mono?: boolean;
}) {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 3, padding: '10px 14px', flex: 1, minWidth: 80 }}>
            <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>
                {label}
            </span>
            <span style={{ fontSize: 18, fontWeight: 800, color, lineHeight: 1, fontFamily: mono ? 'var(--font-mono)' : 'var(--font-sans)' }}>
                {value}
            </span>
        </div>
    );
}

// ── Main ──────────────────────────────────────────────────────────────────────

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

interface Props {
    risk:            AssetRisk;
    severityFilter?: string;
    onSeverityFilter?: (sev: string) => void;
}

export function AssetRiskPanel({ risk, severityFilter, onSeverityFilter }: Props) {
    const score = risk.current_score !== null ? Math.round(risk.current_score) : null;
    const { grade, color: gradeColor } = score !== null
        ? scoreToGrade(score)
        : { grade: '—', color: 'var(--text-muted)' };
    const trend = risk.score_trend;

    const fixRate = risk.total_findings > 0
        ? Math.round((risk.fixed_findings / risk.total_findings) * 100)
        : 0;

    const TrendIcon = trend === null ? Minus : trend > 2 ? TrendingUp : trend < -2 ? TrendingDown : Minus;
    const trendColor = trend === null ? 'var(--text-muted)' : trend > 2 ? 'var(--status-success)' : trend < -2 ? 'var(--sev-critical-text)' : 'var(--text-muted)';

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>

            {/* Score + sparkline card */}
            <div style={card}>
                <div style={{ display: 'flex', alignItems: 'stretch', borderBottom: '1px solid var(--border-subtle)' }}>
                    {/* Grade box */}
                    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '16px 20px', borderRight: '1px solid var(--border-subtle)', gap: 4 }}>
                        <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-sm)', backgroundColor: `${gradeColor}18`, border: `2px solid ${gradeColor}50`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
                            <span style={{ fontSize: 26, fontWeight: 800, color: gradeColor, lineHeight: 1 }}>{grade}</span>
                            <span style={{ fontSize: 9, color: gradeColor, opacity: 0.8 }}>{score !== null ? `${score}/100` : '—'}</span>
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
                            <TrendIcon size={11} color={trendColor} />
                            <span style={{ fontSize: 10, fontWeight: 600, color: trendColor }}>
                                {trend === null ? '—' : Math.abs(trend) > 0 ? `${trend > 0 ? '+' : ''}${trend.toFixed(1)}` : 'Stable'}
                            </span>
                        </div>
                    </div>

                    {/* Sparkline */}
                    {risk.score_history.length >= 2 && (
                        <div style={{ flex: 1, padding: '12px 16px', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 4 }}>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', fontWeight: 600 }}>Score Trend (30 days)</span>
                            <RiskSparkline history={risk.score_history} color={gradeColor} />
                        </div>
                    )}
                </div>

                {/* Stats row */}
                <div style={{ display: 'flex', borderBottom: '1px solid var(--border-subtle)', flexWrap: 'wrap' }}>
                    <StatCell label="Open"     value={risk.open_findings}    color="var(--sev-high-text)" mono />
                    <StatCell label="Fixed"    value={risk.fixed_findings}   color="var(--status-success)" mono />
                    <StatCell label="Accepted" value={risk.accepted_findings} mono />
                    <StatCell label="Fix Rate" value={`${fixRate}%`} color={fixRate >= 50 ? 'var(--status-success)' : 'var(--sev-medium-text)'} />
                </div>

                {/* Fix rate bar */}
                {risk.total_findings > 0 && (
                    <div style={{ padding: '10px 14px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 5 }}>
                            <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.07em', color: 'var(--text-muted)' }}>Remediation Progress</span>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>{risk.fixed_findings}/{risk.total_findings}</span>
                        </div>
                        <div style={{ height: 6, backgroundColor: 'var(--bg-elevated)', borderRadius: 3, overflow: 'hidden' }}>
                            <div style={{ height: '100%', width: `${fixRate}%`, backgroundColor: fixRate >= 70 ? 'var(--status-success)' : fixRate >= 40 ? 'var(--sev-medium-text)' : 'var(--sev-high-text)', borderRadius: 3, transition: 'width 0.4s' }} />
                        </div>
                    </div>
                )}
            </div>

            {/* Severity breakdown */}
            {risk.total_findings > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(5, 1fr)', gap: 6 }}>
                    {SEV_ORDER.map(sev => (
                        <SeverityMetricCard
                            key={sev}
                            severity={sev}
                            count={risk.open_by_severity[sev] ?? 0}
                            active={severityFilter === sev}
                            onClick={onSeverityFilter ? () => onSeverityFilter(severityFilter === sev ? 'all' : sev) : undefined}
                        />
                    ))}
                </div>
            )}

        </div>
    );
}
