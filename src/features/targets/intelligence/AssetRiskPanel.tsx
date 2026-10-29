'use client';
// AssetRiskPanel.tsx — Phase 6: Risk Intelligence Dashboard
// Two equal halves inside the parent surface, row-aligned (heading 24 / bar+stats 24 / pills+progress 26):
//   left  = open findings by severity (stacked bar + severity pills)
//   right = "Remediation": Open/Fixed/Accepted/Fix-rate on one line, progress
//
// Severity pills are interactive when `onSeverityFilter` (in-place filter) or `onViewFindings` is supplied;
// the latter opens the Findings tab pre-filtered to that severity.

import React from 'react';
import { ChevronRight, ArrowRight } from 'lucide-react';
import { useGrowIn, useCountUp } from './useIntelMotion';
import type { AssetRisk } from './types';

const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

const SECTION_TITLE = 'm-0 text-[12.5px] font-semibold tracking-tight text-[var(--text-primary)]';
const LABEL = 'text-[9.5px] font-semibold uppercase tracking-[0.09em] text-[var(--text-muted)]';

// ── Remediation stat (label + value on one line) ──────────────────────────────

function Stat({ label, value, suffix = '', color = 'var(--text-primary)' }: {
    label: string; value: number; suffix?: string; color?: string;
}) {
    const shown = useCountUp(value, 850);
    return (
        <div className="flex items-baseline gap-1.5 whitespace-nowrap min-w-0">
            <span className={LABEL}>{label}</span>
            <b className="font-mono text-[16px] font-semibold tracking-tight tabular-nums" style={{ color }}>
                <span aria-hidden="true">{shown}{suffix}</span>
                <span className="sr-only">{value}{suffix}</span>
            </b>
        </div>
    );
}

// ── Severity ──────────────────────────────────────────────────────────────────

const SEV_ORDER = ['critical', 'high', 'medium', 'low', 'info'] as const;

const SEV_LABEL: Record<string, string> = {
    critical: 'Critical', high: 'High', medium: 'Medium', low: 'Low', info: 'Informational',
};

const sevColor = (sev: string) => `var(--sev-${sev}-text)`;
const findingsLabel = (count: number, label: string) => `${count} ${label} ${count === 1 ? 'finding' : 'findings'}`;

function SeverityPill({ sev, count, active, onClick }: {
    sev: string; count: number; active: boolean; onClick?: () => void;
}) {
    const label = SEV_LABEL[sev];
    const className = `group inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11.5px] font-medium select-none transition-all bg-[var(--bg-elevated)] border-transparent text-[var(--text-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
        count === 0 ? 'opacity-60 hover:opacity-100' : ''
    } ${
        onClick ? 'cursor-pointer hover:-translate-y-px motion-reduce:hover:translate-y-0 hover:bg-[color-mix(in_srgb,var(--c)_12%,var(--bg-card))] hover:shadow-sm' : ''
    }`;
    const style = {
        '--c': sevColor(sev),
        ...(active ? { borderColor: sevColor(sev), boxShadow: `0 0 0 1px ${sevColor(sev)}` } : {}),
    } as React.CSSProperties;

    const body = (
        <>
            <span aria-hidden="true" className="size-[7px] rounded-full shrink-0" style={{ backgroundColor: sevColor(sev) }} />
            {label}
            <b className="font-mono font-semibold tabular-nums">{count}</b>
            {onClick && (
                <ChevronRight size={11} aria-hidden="true"
                    className="w-0 opacity-0 -ml-1.5 transition-all group-hover:w-[11px] group-hover:opacity-100 group-hover:ml-0 group-focus-visible:w-[11px] group-focus-visible:opacity-100 group-focus-visible:ml-0 text-[var(--c)]" />
            )}
        </>
    );

    if (!onClick) return <div className={className} style={style}>{body}</div>;
    return (
        <button type="button" onClick={onClick} aria-pressed={active} className={className} style={style}
            title={`View ${findingsLabel(count, label)}`}>
            {body}
        </button>
    );
}

function SeveritySection({ risk, severityFilter, onSeverityFilter, onViewFindings, grown }: {
    risk: AssetRisk; severityFilter?: string; onSeverityFilter?: (sev: string) => void; onViewFindings?: (severity?: string) => void; grown: boolean;
}) {
    const counts = SEV_ORDER.map(sev => ({ sev, count: risk.open_by_severity[sev] ?? 0 }));
    const sum = counts.reduce((n, c) => n + c.count, 0);
    const clickFor = (sev: string) => onSeverityFilter
        ? () => onSeverityFilter(severityFilter === sev ? 'all' : sev)
        : onViewFindings ? () => onViewFindings(sev) : undefined;
    const summary = counts.filter(c => c.count > 0).map(c => `${c.count} ${SEV_LABEL[c.sev]}`).join(', ') || 'none';

    return (
        <section aria-label="Open findings by severity" className="min-w-0 flex flex-col">
            <div className="flex items-center justify-between h-6">
                <h3 className={SECTION_TITLE}>Findings by severity</h3>
                <span className="font-mono text-[10.5px] font-semibold px-2 py-0.5 rounded-full bg-[var(--bg-elevated)] text-[var(--text-muted)]">{sum} open</span>
            </div>

            <div className="flex items-center h-6 mt-1">
                <div role="group" aria-label={`Open findings by severity: ${summary}`} className="flex gap-[3px] h-2 w-full">
                    {sum === 0
                        ? <span aria-hidden="true" className="flex-1 rounded-full bg-[var(--border-default)]" />
                        : counts.filter(c => c.count > 0).map(({ sev, count }, k) => {
                            const onClick = clickFor(sev);
                            const cls = 'rounded-full origin-left hover:brightness-110 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]';
                            const style = {
                                flexGrow: count, flexBasis: 0, backgroundColor: sevColor(sev),
                                transform: grown ? 'none' : 'scaleX(0)',
                                transition: `transform 0.9s ${EASE} ${0.3 + k * 0.08}s, filter 0.2s`,
                            } as React.CSSProperties;
                            const label = findingsLabel(count, SEV_LABEL[sev]);
                            return onClick
                                ? <button key={sev} type="button" onClick={onClick} aria-label={`View ${label}`} title={label} className={`${cls} cursor-pointer border-0 p-0`} style={style} />
                                : <span key={sev} role="img" aria-label={label} title={label} className={cls} style={style} />;
                        })}
                </div>
            </div>

            <div className="flex flex-wrap justify-between gap-1.5 min-h-[26px] mt-1.5 items-center">
                {counts.map(({ sev, count }) => (
                    <SeverityPill key={sev} sev={sev} count={count} active={severityFilter === sev} onClick={clickFor(sev)} />
                ))}
            </div>
        </section>
    );
}

// ── Main ──────────────────────────────────────────────────────────────────────

interface Props {
    risk:            AssetRisk;
    severityFilter?: string;
    onSeverityFilter?: (sev: string) => void;
    /** Navigates to the Findings tab (header pill + severity pills when no filter handler is given). */
    onViewFindings?: (severity?: string) => void;
}

export function AssetRiskPanel({ risk, severityFilter, onSeverityFilter, onViewFindings }: Props) {
    const grown = useGrowIn();

    const fixRate = risk.total_findings > 0
        ? Math.round((risk.fixed_findings / risk.total_findings) * 100)
        : 0;

    const hasSeverity = risk.total_findings > 0;

    return (
        <div className={`grid grid-cols-1 gap-4 px-3.5 pt-3 pb-3.5 ptk-ai-rise ${hasSeverity ? 'min-[1100px]:grid-cols-2 min-[1100px]:gap-0' : ''}`}
            style={{ ['--i' as string]: 3 }}>

            {hasSeverity && (
                <div className="min-w-0 min-[1100px]:pr-5">
                    <SeveritySection risk={risk} severityFilter={severityFilter} onSeverityFilter={onSeverityFilter}
                        onViewFindings={onViewFindings} grown={grown} />
                </div>
            )}

            <section aria-label="Remediation" className={`min-w-0 flex flex-col ${hasSeverity ? 'min-[1100px]:pl-5 min-[1100px]:border-l border-[var(--border-default)]' : ''}`}>
                <div className="flex items-center justify-between gap-3 h-6">
                    <h3 className={SECTION_TITLE}>Remediation</h3>
                    {onViewFindings && (
                        <button type="button" onClick={() => onViewFindings()}
                            className="group inline-flex items-center gap-1.5 h-6 px-2.5 rounded-full text-[11.5px] font-semibold cursor-pointer whitespace-nowrap transition-all bg-[var(--accent-subtle)] text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white hover:-translate-y-px motion-reduce:hover:translate-y-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                            style={{ border: 'none', fontFamily: 'var(--font-sans)' }}>
                            View all findings
                            <ArrowRight size={11} aria-hidden="true" className="transition-transform group-hover:translate-x-[3px] motion-reduce:group-hover:translate-x-0" />
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-2 min-[640px]:grid-cols-4 gap-x-3 gap-y-1.5 items-center min-h-6 mt-1">
                    <Stat label="Open"     value={risk.open_findings}     color="var(--sev-high-text)" />
                    <Stat label="Fixed"    value={risk.fixed_findings}    color="var(--status-success)" />
                    <Stat label="Accepted" value={risk.accepted_findings} />
                    <Stat label="Fix rate" value={fixRate} suffix="%" color={fixRate >= 50 ? 'var(--status-success)' : 'var(--sev-medium-text)'} />
                </div>

                {risk.total_findings > 0 && (
                    <div className="flex items-center gap-2.5 min-h-[26px] mt-1.5">
                        <span className={LABEL}>Progress</span>
                        <div role="progressbar" aria-label="Remediation progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={fixRate}
                            className="flex-1 h-2 rounded-full overflow-hidden bg-[var(--border-default)]">
                            <div className="h-full rounded-full"
                                style={{ width: grown ? `${fixRate}%` : '0%', backgroundColor: 'var(--status-success)', transition: `width 1.1s ${EASE} 0.4s` }} />
                        </div>
                        <span className="font-mono tabular-nums shrink-0 text-[11px] font-semibold text-[var(--text-muted)]">
                            {risk.fixed_findings}/{risk.total_findings}
                        </span>
                    </div>
                )}
            </section>
        </div>
    );
}
