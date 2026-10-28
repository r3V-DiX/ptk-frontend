'use client';
// AssetRiskPanel.tsx — Phase 6: Risk Intelligence Dashboard
// Two open columns inside the parent surface:
//   left  = open findings by severity (stacked bar + severity pills + helper text)
//   right = "Remediation": score trend chart, Open/Fixed/Accepted/Fix-rate counts, progress
//
// Severity pills are interactive when `onSeverityFilter` (filter) or `onViewFindings` (navigate to the
// Findings tab) is supplied; the Findings tab has no severity pre-filter, so navigation is unfiltered.

import React from 'react';
import { TrendingUp, TrendingDown, Minus, ChevronRight, ArrowRight } from 'lucide-react';
import { useGrowIn } from './useIntelMotion';
import type { AssetRisk } from './types';

function scoreToGrade(score: number): { grade: string; color: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B' };
    if (score >= 20) return { grade: 'D', color: '#EA580C' };
    return { grade: 'F', color: '#DC2626' };
}

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

const SECTION_TITLE = 'm-0 text-[15px] font-semibold tracking-tight text-[var(--text-primary)]';

// ── Score trend chart ─────────────────────────────────────────────────────────
// Compact plot with a y-axis (max / min) and two dashed guides. Without history it collapses to a
// single dashed empty-state block (no empty grid or placeholder ticks).

const CHART_W = 400, CHART_H = 72, CHART_PAD = 10;
const GRID_Y = [CHART_PAD, CHART_H - CHART_PAD] as const;

function TrendChart({ history }: { history: { score: number; recorded_at: string }[] }) {
    if (history.length < 2) {
        return (
            <div className="flex items-center justify-center gap-2 rounded-[14px] border border-dashed border-[var(--border-default)] text-[12.5px] text-[var(--text-muted)]"
                style={{ height: CHART_H }}>
                <TrendingUp size={14} aria-hidden="true" />
                No score history yet
            </div>
        );
    }

    const scores = history.map(d => d.score);
    const min = Math.min(...scores);
    const max = Math.max(...scores);
    const span = max - min || 1;
    const pts = scores.map((v, i): [number, number] => [
        (i / (scores.length - 1)) * CHART_W,
        CHART_H - CHART_PAD - ((v - min) / span) * (CHART_H - CHART_PAD * 2),
    ]);
    const line = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' ');
    const last = pts[pts.length - 1];

    return (
        <div className="flex gap-3" style={{ height: CHART_H }}>
            <div aria-hidden="true" className="flex flex-col justify-between items-end py-1.5 font-mono text-[11px] text-[var(--text-faint)]">
                <span>{Math.round(max)}</span>
                <span>{Math.round(min)}</span>
            </div>
            <div className="relative flex-1 min-w-0 overflow-hidden rounded-[14px]"
                style={{ background: 'linear-gradient(180deg, var(--bg-elevated), transparent)' }}>
                <svg viewBox={`0 0 ${CHART_W} ${CHART_H}`} preserveAspectRatio="none" role="img"
                    aria-label={`Score trend from ${scores[0]} to ${scores[scores.length - 1]}`}
                    className="absolute inset-0 w-full h-full">
                    {GRID_Y.map(y => (
                        <line key={y} x1="0" y1={y} x2={CHART_W} y2={y}
                            stroke="var(--border-default)" strokeWidth="1" strokeDasharray="4 5" vectorEffect="non-scaling-stroke" />
                    ))}
                    <path d={`${line} L${CHART_W} ${CHART_H} L0 ${CHART_H} Z`}
                        fill="color-mix(in srgb, var(--accent-primary) 12%, transparent)" stroke="none" />
                    <path d={line} fill="none" stroke="var(--accent-primary)" strokeWidth="2.5"
                        strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                </svg>
                <span aria-hidden="true" className="absolute size-2.5 rounded-full bg-[var(--accent-primary)] border-2 border-[var(--bg-card)]"
                    style={{ left: `${(last[0] / CHART_W) * 100}%`, top: `${(last[1] / CHART_H) * 100}%`, transform: 'translate(-50%, -50%)' }} />
            </div>
        </div>
    );
}

// ── Stat cell (plain column, no dividers) ─────────────────────────────────────

function StatCell({ label, value, color = 'var(--text-primary)' }: {
    label: string; value: string | number; color?: string;
}) {
    return (
        <div className="flex flex-col gap-1.5 min-w-0">
            <span style={{ fontSize: 10.5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.09em', color: 'var(--text-muted)' }}>
                {label}
            </span>
            <span className="tabular-nums" style={{ fontSize: 26, fontWeight: 600, color, lineHeight: 1, letterSpacing: '-0.03em', fontFamily: 'var(--font-mono)' }}>
                {value}
            </span>
        </div>
    );
}

// ── Severity ──────────────────────────────────────────────────────────────────

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

const SEV_LABEL: Record<string, string> = {
    critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Informational',
};

const sevColor = (sev: string) => `var(--sev-${sev}-text)`;

function SeverityPill({ sev, count, active, onClick }: { sev: string; count: number; active: boolean; onClick?: () => void }) {
    const label = SEV_LABEL[sev];
    const isZero = count === 0;
    const className = `group inline-flex items-center gap-2.5 px-3.5 py-[9px] rounded-full border text-[13px] font-medium select-none transition-all bg-[var(--bg-elevated)] border-transparent ${
        isZero ? 'opacity-50' : ''
    } ${
        onClick
            ? 'cursor-pointer hover:opacity-100 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0 hover:bg-[color-mix(in_srgb,var(--c)_14%,var(--bg-card))] hover:shadow-sm'
            : ''
    }`;
    const style = {
        '--c': sevColor(sev),
        ...(active ? { borderColor: sevColor(sev), boxShadow: `0 0 0 1px ${sevColor(sev)}` } : {}),
    } as React.CSSProperties;

    const body = (
        <>
            <span aria-hidden="true" style={{ width: 9, height: 9, borderRadius: '50%', backgroundColor: sevColor(sev), flexShrink: 0 }} />
            <span className="text-[var(--text-primary)]">{label}</span>
            <b className="font-mono font-semibold tabular-nums" style={{ color: isZero ? 'var(--text-muted)' : 'var(--text-primary)' }}>{count}</b>
            {onClick && (
                <ChevronRight size={13} aria-hidden="true"
                    className="-ml-0.5 text-[var(--text-faint)] transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0 group-hover:text-[var(--text-primary)]" />
            )}
        </>
    );

    if (!onClick) return <span className={className} style={style}>{body}</span>;

    return (
        <button type="button" onClick={onClick} aria-pressed={active} className={className} style={style}
            title={isZero ? `0 ${label} findings` : `${count} ${label} findings`}>
            {body}
        </button>
    );
}

function SeveritySection({ risk, severityFilter, onSeverityFilter, onViewFindings, grown }: {
    risk: AssetRisk; severityFilter?: string; onSeverityFilter?: (sev: string) => void; onViewFindings?: () => void; grown: boolean;
}) {
    const counts = SEV_ORDER.map(sev => ({ sev, count: risk.open_by_severity[sev] ?? 0 }));
    const present = counts.filter(c => c.count > 0);
    const summary = present.length
        ? present.map(c => `${c.count} ${SEV_LABEL[c.sev].toLowerCase()}`).join(', ')
        : 'no open findings';

    return (
        <section aria-label="Open findings by severity" className="min-w-0 flex flex-col">
            <div className="flex items-center justify-between mb-[18px] min-h-[34px]">
                <h3 className={SECTION_TITLE}>Findings by severity</h3>
            </div>

            <div role="img" aria-label={`Open findings by severity: ${summary}`}
                className="flex gap-1 mb-6" style={{ height: 14 }}>
                {present.length === 0
                    ? <span className="flex-1 rounded-full bg-[var(--bg-elevated)]" />
                    : present.map((c, i) => (
                        <span key={c.sev} title={`${c.count} ${SEV_LABEL[c.sev]}`}
                            className="rounded-full"
                            style={{
                                flex: `${c.count} 1 0`,
                                minWidth: 14,
                                backgroundColor: sevColor(c.sev),
                                transformOrigin: 'left',
                                transform: grown ? 'scaleX(1)' : 'scaleX(0)',
                                transition: `transform 0.9s ${EASE} ${0.35 + i * 0.09}s`,
                            }} />
                    ))}
            </div>

            <div className="flex flex-wrap gap-2">
                {counts.map(({ sev, count }) => {
                    const onClick = onSeverityFilter
                        ? () => onSeverityFilter(severityFilter === sev ? 'all' : sev)
                        : onViewFindings;
                    return <SeverityPill key={sev} sev={sev} count={count} active={severityFilter === sev} onClick={onClick} />;
                })}
            </div>

            <p className="mt-auto pt-5 mb-0 text-[13px] text-[var(--text-muted)]">
                {risk.open_findings} open of {risk.total_findings} · triage in the Findings tab
            </p>
        </section>
    );
}

// ── Main ──────────────────────────────────────────────────────────────────────

interface Props {
    risk:            AssetRisk;
    severityFilter?: string;
    onSeverityFilter?: (sev: string) => void;
    /** Navigates to the Findings tab (header pill + severity pills when no filter handler is given). */
    onViewFindings?: () => void;
}

export function AssetRiskPanel({ risk, severityFilter, onSeverityFilter, onViewFindings }: Props) {
    const grown = useGrowIn();
    const score = risk.current_score !== null ? Math.round(risk.current_score) : null;
    const graded = score !== null ? scoreToGrade(score) : null;
    const trend = risk.score_trend;

    const fixRate = risk.total_findings > 0
        ? Math.round((risk.fixed_findings / risk.total_findings) * 100)
        : 0;

    const TrendIcon = trend === null ? Minus : trend > 2 ? TrendingUp : trend < -2 ? TrendingDown : Minus;
    const trendColor = trend === null ? 'var(--text-muted)' : trend > 2 ? 'var(--status-success)' : trend < -2 ? 'var(--sev-critical-text)' : 'var(--text-muted)';

    const hasSeverity = risk.total_findings > 0;

    return (
        <div className={`grid gap-9 px-6 pt-6 pb-6 ${hasSeverity ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-12' : ''}`}>

            {hasSeverity && (
                <SeveritySection risk={risk} severityFilter={severityFilter} onSeverityFilter={onSeverityFilter}
                    onViewFindings={onViewFindings} grown={grown} />
            )}

            <section aria-label="Remediation" className="min-w-0 flex flex-col">
                <div className="flex items-center justify-between gap-3 mb-[18px] min-h-[34px]">
                    <h3 className={SECTION_TITLE}>Remediation</h3>
                    {onViewFindings && (
                        <button type="button" onClick={onViewFindings}
                            className="group inline-flex items-center gap-1.5 h-[34px] px-3.5 rounded-full text-[13px] font-semibold cursor-pointer whitespace-nowrap transition-all bg-[var(--accent-subtle)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white hover:-translate-y-px motion-reduce:hover:translate-y-0"
                            style={{ border: 'none', fontFamily: 'var(--font-sans)' }}>
                            View all findings
                            <ArrowRight size={13} aria-hidden="true" className="transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0" />
                        </button>
                    )}
                </div>

                {/* Trend caption: label left, grade / score / delta right (only when a score exists) */}
                <div className="flex items-center justify-between gap-3 mb-2 text-[11px] font-semibold text-[var(--text-muted)]">
                    <span>Score Trend (30 days)</span>
                    {graded && score !== null && (
                        <span className="inline-flex items-center gap-2">
                            <span style={{ color: graded.color }}>Grade {graded.grade} · {score}/100</span>
                            <span className="inline-flex items-center gap-1" style={{ color: trendColor }}>
                                <TrendIcon size={11} aria-hidden="true" />
                                {trend === null ? '—' : Math.abs(trend) > 0 ? `${trend > 0 ? '+' : ''}${trend.toFixed(1)}` : 'Stable'}
                            </span>
                        </span>
                    )}
                </div>
                <div className="mb-5">
                    <TrendChart history={risk.score_history} />
                </div>

                {/* Counts: 4 plain columns */}
                <div className="grid grid-cols-4 gap-2 mb-5">
                    <StatCell label="Open"     value={risk.open_findings}     color="var(--sev-high-text)" />
                    <StatCell label="Fixed"    value={risk.fixed_findings}    color="var(--status-success)" />
                    <StatCell label="Accepted" value={risk.accepted_findings} />
                    <StatCell label="Fix Rate" value={`${fixRate}%`} color={fixRate >= 50 ? 'var(--status-success)' : 'var(--sev-medium-text)'} />
                </div>

                {/* Progress */}
                {risk.total_findings > 0 && (
                    <div className="mt-auto flex items-center gap-3">
                        <div role="progressbar" aria-label="Remediation progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fixRate}
                            className="flex-1"
                            style={{ height: 10, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 99, overflow: 'hidden' }}>
                            <div style={{
                                height: '100%',
                                width: grown ? `${fixRate}%` : '0%',
                                backgroundColor: 'var(--status-success)',
                                borderRadius: 99,
                                transition: `width 1.2s ${EASE} 0.4s`,
                            }} />
                        </div>
                        <span className="font-mono tabular-nums shrink-0" style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--text-muted)' }}>
                            {risk.fixed_findings}/{risk.total_findings} fixed
                        </span>
                    </div>
                )}
            </section>
        </div>
    );
}
