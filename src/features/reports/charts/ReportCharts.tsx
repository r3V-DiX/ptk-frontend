'use client';
// src/features/reports/charts/ReportCharts.tsx
// Pure SVG report charts — no external chart library.
// Same hand-crafted pattern as ActivityChart and ScoreHistoryChart.

import React from 'react';
import type { SeverityCount, ChartSeries } from '../types';

// ── Shared constants ──────────────────────────────────────────────────────────

export const SEV_COLORS: Record<keyof SeverityCount, string> = {
    critical: '#DC2626',
    high:     '#EA580C',
    medium:   '#F59E0B',
    low:      '#3B82F6',
    info:     '#6B7280',
};

const SEV_ORDER: (keyof SeverityCount)[] = ['critical', 'high', 'medium', 'low', 'info'];

// ── Donut / Severity Distribution ─────────────────────────────────────────────

export function SeverityDonut({
    counts,
    size = 120,
}: {
    counts: SeverityCount;
    size?:  number;
}) {
    const cx = size / 2;
    const cy = size / 2;
    const r  = size * 0.38;
    const stroke = size * 0.14;
    const total  = SEV_ORDER.reduce((s, k) => s + (counts[k] ?? 0), 0);

    if (total === 0) {
        return (
            <svg width={size} height={size}>
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="var(--border-default)" strokeWidth={stroke} />
                <text x={cx} y={cy} textAnchor="middle" dominantBaseline="central"
                    fontSize={size * 0.14} fontWeight={700} fill="var(--text-muted)"
                    fontFamily="var(--font-mono)">0</text>
            </svg>
        );
    }

    const circumference = 2 * Math.PI * r;
    const filtered = SEV_ORDER.filter(k => counts[k] > 0);
    const arcs = filtered.reduce<{ key: string; dash: number; gap: number; offset: number }[]>(
        (acc, k) => {
            const prevOffset = acc.length > 0 ? acc[acc.length - 1].offset + acc[acc.length - 1].dash : 0;
            const pct  = counts[k] / total;
            const dash = pct * circumference;
            acc.push({ key: k, dash, gap: circumference - dash, offset: prevOffset });
            return acc;
        },
        []
    );

    return (
        <svg width={size} height={size}>
            <circle cx={cx} cy={cy} r={r} fill="none"
                stroke="var(--border-subtle)" strokeWidth={stroke} />
            {arcs.map(a => (
                <circle key={a.key} cx={cx} cy={cy} r={r} fill="none"
                    stroke={SEV_COLORS[a.key as keyof SeverityCount]}
                    strokeWidth={stroke}
                    strokeDasharray={`${a.dash} ${a.gap}`}
                    strokeDashoffset={-a.offset + circumference * 0.25}
                    style={{ transition: 'stroke-dasharray 400ms ease' }}
                />
            ))}
            <text x={cx} y={cy - size * 0.04} textAnchor="middle" dominantBaseline="central"
                fontSize={size * 0.18} fontWeight={700} fill="var(--text-primary)"
                fontFamily="var(--font-mono)">{total}</text>
            <text x={cx} y={cy + size * 0.14} textAnchor="middle"
                fontSize={size * 0.09} fill="var(--text-muted)"
                fontFamily="var(--font-sans)">findings</text>
        </svg>
    );
}

// ── Horizontal bar chart ──────────────────────────────────────────────────────

export function SeverityBars({
    counts,
    width = 260,
}: {
    counts: SeverityCount;
    width?: number;
}) {
    const total   = SEV_ORDER.reduce((s, k) => s + (counts[k] ?? 0), 0);
    const rowH    = 26;
    const labelW  = 64;
    const countW  = 32;
    const barW    = width - labelW - countW - 16;
    const height  = SEV_ORDER.length * rowH;

    return (
        <svg width={width} height={height} style={{ display: 'block' }}>
            {SEV_ORDER.map((sev, i) => {
                const count = counts[sev] ?? 0;
                const fill  = count / Math.max(total, 1);
                const y     = i * rowH + rowH / 2;
                return (
                    <g key={sev}>
                        <text x={0} y={y} dominantBaseline="central"
                            fontSize={10} fontWeight={600}
                            fill="var(--text-secondary)"
                            fontFamily="var(--font-sans)"
                        >{sev.charAt(0).toUpperCase() + sev.slice(1)}</text>

                        <rect x={labelW} y={y - 6} width={barW} height={12}
                            rx={3} fill="var(--bg-elevated)" />
                        {count > 0 && (
                            <rect x={labelW} y={y - 6}
                                width={Math.max(4, fill * barW)} height={12}
                                rx={3} fill={SEV_COLORS[sev]}
                                opacity={0.85}
                                style={{ transition: 'width 400ms ease' }}
                            />
                        )}
                        <text x={labelW + barW + 6} y={y} dominantBaseline="central"
                            fontSize={10} fontWeight={700}
                            fill={count > 0 ? SEV_COLORS[sev] : 'var(--text-muted)'}
                            fontFamily="var(--font-mono)"
                        >{count}</text>
                    </g>
                );
            })}
        </svg>
    );
}

// ── Risk score gauge ──────────────────────────────────────────────────────────

export function RiskGauge({ score, size = 100 }: { score: number; size?: number }) {
    const cx     = size / 2;
    const cy     = size * 0.6;
    const r      = size * 0.4;
    const stroke = size * 0.1;
    const pct    = Math.min(100, Math.max(0, score)) / 100;

    const color = score >= 80 ? '#10B981' : score >= 60 ? '#F59E0B' : score >= 40 ? '#EA580C' : '#DC2626';

    const arcPath = (from: number, to: number, radius: number) => {
        const x1 = cx + Math.cos(from) * radius;
        const y1 = cy + Math.sin(from) * radius;
        const x2 = cx + Math.cos(to)   * radius;
        const y2 = cy + Math.sin(to)   * radius;
        const large = (to - from) > Math.PI ? 1 : 0;
        return `M ${x1} ${y1} A ${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
    };

    return (
        <svg width={size} height={size * 0.65}>
            <path d={arcPath(Math.PI, 0, r)} fill="none"
                stroke="var(--border-default)" strokeWidth={stroke} strokeLinecap="round" />
            {score > 0 && (
                <path d={arcPath(Math.PI, Math.PI + pct * Math.PI, r)} fill="none"
                    stroke={color} strokeWidth={stroke} strokeLinecap="round"
                    style={{ transition: 'all 600ms ease' }} />
            )}
            <text x={cx} y={cy - 2} textAnchor="middle" dominantBaseline="central"
                fontSize={size * 0.22} fontWeight={700} fill={color}
                fontFamily="var(--font-mono)">{score}</text>
        </svg>
    );
}

// ── Generic horizontal bar series ─────────────────────────────────────────────

export function SeriesBarChart({
    series,
    width  = 260,
    label  = 'value',
}: {
    series: ChartSeries[];
    width?: number;
    label?: string;
}) {
    const max    = Math.max(...series.map(s => s.value), 1);
    const rowH   = 28;
    const labelW = 100;
    const countW = 36;
    const barW   = width - labelW - countW - 12;
    const height = series.length * rowH;

    return (
        <svg width={width} height={height} style={{ display: 'block' }}>
            {series.map((s, i) => {
                const y    = i * rowH + rowH / 2;
                const fill = s.value / max;
                return (
                    <g key={s.label}>
                        <text x={0} y={y} dominantBaseline="central"
                            fontSize={9} fill="var(--text-secondary)"
                            fontFamily="var(--font-sans)"
                        >{s.label.length > 14 ? s.label.slice(0, 13) + '…' : s.label}</text>

                        <rect x={labelW} y={y - 7} width={barW} height={14}
                            rx={3} fill="var(--bg-elevated)" />
                        {s.value > 0 && (
                            <rect x={labelW} y={y - 7}
                                width={Math.max(4, fill * barW)} height={14}
                                rx={3} fill={s.color} opacity={0.8} />
                        )}
                        <text x={labelW + barW + 6} y={y} dominantBaseline="central"
                            fontSize={10} fontWeight={700}
                            fill={s.value > 0 ? s.color : 'var(--text-muted)'}
                            fontFamily="var(--font-mono)"
                        >{s.value} <tspan fontSize={8} fontWeight={400} fill="var(--text-muted)">{label}</tspan></text>
                    </g>
                );
            })}
        </svg>
    );
}

// ── Severity legend strip ─────────────────────────────────────────────────────

export function SeverityLegend({ counts }: { counts: SeverityCount }) {
    const total = SEV_ORDER.reduce((s, k) => s + (counts[k] ?? 0), 0);
    return (
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            {SEV_ORDER.map(sev => {
                const count = counts[sev] ?? 0;
                if (!count) return null;
                return (
                    <div key={sev} style={{
                        display: 'flex', alignItems: 'center', gap: 5,
                        padding: '3px 8px', borderRadius: 'var(--radius-pill)',
                        backgroundColor: `${SEV_COLORS[sev]}15`,
                        border: `1px solid ${SEV_COLORS[sev]}30`,
                    }}>
                        <span style={{ width: 7, height: 7, borderRadius: '50%', backgroundColor: SEV_COLORS[sev], flexShrink: 0 }} />
                        <span style={{ fontSize: 10, fontWeight: 600, color: SEV_COLORS[sev], textTransform: 'capitalize' }}>{sev}</span>
                        <span style={{ fontSize: 10, fontWeight: 700, color: SEV_COLORS[sev], fontFamily: 'var(--font-mono)' }}>{count}</span>
                        <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>({total > 0 ? Math.round(count / total * 100) : 0}%)</span>
                    </div>
                );
            })}
        </div>
    );
}
