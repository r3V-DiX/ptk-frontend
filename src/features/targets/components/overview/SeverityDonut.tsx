'use client';
// src/features/targets/components/overview/SeverityDonut.tsx
// Hero zone 2: open findings by severity (open_by_severity only) as a donut + legend, with an insight panel.
// Hovering or focusing a slice or its legend row pops that slice out along its own mid-angle and dims the rest.

import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertTriangle, ArrowRight, Check, Maximize2 } from 'lucide-react';
import { ChartDialog } from './ChartDialog';
import { CountValue } from './CountValue';
import {
    SEVERITY_KEYS, SEVERITY_MEANING, buildDonutSlices, buildIdleInsight, clampPct, safeCount, severityPercent, severityTotal,
    type CssVars, type SeverityCounts, type SeverityKey,
} from './overview-helpers';
import { severityMeta } from './overview-severity';

const RADIUS = 66;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const LEAVE_DELAY_MS = 160;

interface SeverityDonutProps {
    counts: SeverityCounts;
    onViewFindings: (severity?: SeverityKey) => void;
}

function useHotSeverity() {
    const [hot, setHot] = useState<SeverityKey | null>(null);
    const timer = useRef<number | null>(null);
    const cancel = () => { if (timer.current !== null) { window.clearTimeout(timer.current); timer.current = null; } };
    useEffect(() => cancel, []);
    const enter = useCallback((key: SeverityKey) => { cancel(); setHot(key); }, []);
    // Hold the hover state briefly so the pointer can travel from a slice to the insight panel.
    const leave = useCallback(() => { cancel(); timer.current = window.setTimeout(() => setHot(null), LEAVE_DELAY_MS); }, []);
    const hold = useCallback(() => cancel(), []);
    return { hot, enter, leave, hold };
}

export function SeverityDonut({ counts, onViewFindings }: SeverityDonutProps) {
    const { hot, enter, leave, hold } = useHotSeverity();
    const [expanded, setExpanded] = useState(false);
    const total = severityTotal(counts);
    const slices = buildDonutSlices(counts, RADIUS);
    const hotMeta = hot ? severityMeta(hot) : null;
    const hotCount = hot ? safeCount(counts[hot]) : 0;

    return (
        <div className="p-[24px_28px_26px]">
            <div className="mb-3.5 flex items-center justify-between gap-2.5 text-[11.5px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">
                Open findings by severity
                <button
                    type="button"
                    onClick={() => setExpanded(true)}
                    aria-label="Open severity details"
                    title="Open details"
                    className="ovw-press grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]"
                >
                    <Maximize2 size={15} aria-hidden="true" />
                </button>
            </div>

            <div className={`flex flex-col items-start gap-6 sm:flex-row sm:items-center ${hot ? 'ovw-dim' : ''}`}>
                <div
                    className="relative size-[172px] shrink-0"
                    role="img"
                    aria-label={`Open findings by severity: ${total} total. ${SEVERITY_KEYS.map(k => `${safeCount(counts[k])} ${k}`).join(', ')}.`}
                >
                    <svg viewBox="0 0 172 172" className="size-full -rotate-90 overflow-visible" aria-hidden="true">
                        <circle cx="86" cy="86" r={RADIUS} fill="none" stroke="var(--border-default)" strokeWidth="20" />
                        {slices.map((s, i) => {
                            const meta = severityMeta(s.key);
                            const style: CssVars = {
                                '--c': CIRCUMFERENCE.toFixed(2), '--i': i, '--dx': `${s.dx.toFixed(2)}px`, '--dy': `${s.dy.toFixed(2)}px`,
                                strokeDasharray: `${s.length.toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`, strokeDashoffset: -s.start.toFixed(2),
                            };
                            return (
                                <circle
                                    key={s.key}
                                    className="ovw-slice"
                                    data-hot={hot === s.key}
                                    cx="86" cy="86" r={RADIUS} fill="none" strokeWidth="20"
                                    stroke={meta?.dot}
                                    style={style}
                                    onMouseEnter={() => enter(s.key)}
                                    onMouseLeave={leave}
                                    onClick={() => setExpanded(true)}
                                />
                            );
                        })}
                    </svg>
                    <div key={hot ?? 'all'} className="ovw-swap pointer-events-none absolute inset-0 grid place-content-center text-center">
                        <b className="font-mono text-[38px] font-semibold leading-none tracking-[-0.045em] text-[var(--text-primary)]">
                            {hot ? hotCount : <CountValue value={total} durationMs={1000} />}
                        </b>
                        <small className="mt-1.5 text-[11.5px] font-semibold text-[var(--text-muted)]">
                            {hotMeta ? `${hotMeta.label} · ${severityPercent(hotCount, total)}%` : 'open findings'}
                        </small>
                    </div>
                </div>

                <div className="grid min-w-0 flex-1 gap-1 self-stretch sm:self-center">
                    {SEVERITY_KEYS.map(key => {
                        const meta = severityMeta(key);
                        const count = safeCount(counts[key]);
                        if (!meta) return null;
                        return (
                            <div
                                key={key}
                                role="button"
                                tabIndex={0}
                                data-hot={hot === key}
                                aria-label={`${meta.label}: ${count} findings`}
                                className="ovw-legend-row -mx-2.5 grid grid-cols-[12px_1fr_auto_44px] items-center gap-2.5 rounded-[11px] px-2.5 py-[7px] text-[13.5px] outline-offset-0"
                                onMouseEnter={() => enter(key)}
                                onMouseLeave={leave}
                                onFocus={() => enter(key)}
                                onBlur={leave}
                                onClick={() => setExpanded(true)}
                                onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(true); } }}
                            >
                                <i aria-hidden="true" className="size-[9px] rounded-full" style={{ backgroundColor: meta.dot }} />
                                <span className="truncate text-[var(--text-secondary)]">{meta.label}</span>
                                <b className="font-mono font-semibold text-[var(--text-primary)]">{count}</b>
                                <span className="text-right font-mono text-[12px] text-[var(--text-muted)]">{severityPercent(count, total)}%</span>
                            </div>
                        );
                    })}
                </div>
            </div>

            <InsightPanel counts={counts} hot={hot} onHold={hold} onLeave={leave} onViewFindings={onViewFindings} />

            {expanded && (
                <ChartDialog title="Open findings by severity" subtitle={`${total} open findings`} onClose={() => setExpanded(false)}>
                    <SeverityTable counts={counts} />
                </ChartDialog>
            )}
        </div>
    );
}

function InsightPanel({ counts, hot, onHold, onLeave, onViewFindings }: {
    counts: SeverityCounts;
    hot: SeverityKey | null;
    onHold: () => void;
    onLeave: () => void;
    onViewFindings: (severity?: SeverityKey) => void;
}) {
    const total = severityTotal(counts);
    const idle = buildIdleInsight(counts);
    const hotMeta = hot ? severityMeta(hot) : null;
    const hotCount = hot ? safeCount(counts[hot]) : 0;

    let color = 'var(--status-success)';
    let icon: ReactNode = <Check size={22} aria-hidden="true" />;
    let title: string;
    let text: string;
    let share = 0;
    let action: { label: string; severity?: SeverityKey } | null = null;

    if (hot && hotMeta) {
        color = hotMeta.dot;
        share = severityPercent(hotCount, total);
        icon = <span className="font-mono text-[15px] font-bold tracking-[-0.03em]">{share}%</span>;
        title = `${hotMeta.label} · ${hotCount} finding${hotCount === 1 ? '' : 's'}`;
        text = hotCount > 0 ? SEVERITY_MEANING[hot] : 'None open right now.';
        if (hotCount > 0) action = { label: `View ${hotCount}`, severity: hot };
    } else if (idle.kind === 'urgent') {
        color = 'var(--sev-critical-dot)';
        share = idle.percent;
        icon = <AlertTriangle size={22} aria-hidden="true" />;
        title = `${idle.count} high or critical finding${idle.count === 1 ? '' : 's'} to fix first`;
        text = `${idle.percent}% of your ${total} open findings.`;
        action = { label: 'Fix first', severity: idle.fixFirst ?? undefined };
    } else if (idle.kind === 'medium') {
        color = 'var(--sev-medium-dot)';
        share = idle.percent;
        icon = <AlertTriangle size={22} aria-hidden="true" />;
        title = 'No critical or high findings';
        text = `Next: ${idle.count} medium finding${idle.count === 1 ? '' : 's'} to plan.`;
        action = { label: `View ${idle.count}`, severity: 'medium' };
    } else if (idle.kind === 'minor') {
        title = 'Only low and info findings';
        text = 'Nothing urgent. Fix them when you can.';
    } else {
        title = 'No open findings';
        text = 'Great work. Rescan regularly.';
    }

    const style: CssVars = { '--ovw-col': color };
    return (
        <div
            key={hot ?? 'idle'}
            data-hot={hot !== null}
            aria-live="polite"
            style={style}
            onMouseEnter={onHold}
            onMouseLeave={onLeave}
            className="ovw-insight ovw-swap mt-4 grid min-h-[86px] grid-cols-[46px_minmax(0,1fr)_auto] items-center gap-3.5 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-4 py-3.5"
        >
            <span
                className="ovw-insight-ic grid size-[46px] place-items-center rounded-[14px]"
                style={{ color, backgroundColor: 'color-mix(in srgb, var(--ovw-col) 13%, var(--bg-card))' }}
            >
                {icon}
            </span>
            <div className="min-w-0">
                <b className="block truncate text-[14.5px] font-semibold tracking-tight text-[var(--text-primary)]" title={title}>{title}</b>
                <small className="mt-0.5 block truncate text-[12.5px] leading-snug text-[var(--text-muted)]" title={text}>{text}</small>
                <div className="ovw-share mt-[9px] h-[5px] overflow-hidden rounded-full bg-[var(--border-default)]">
                    <i className="block h-full rounded-full" style={{ width: `${clampPct(share)}%`, backgroundColor: color }} />
                </div>
            </div>
            {action && (
                <button
                    type="button"
                    onClick={() => onViewFindings(action.severity)}
                    className="ovw-pill inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-[13px] py-[7px] text-[12.5px] font-semibold text-[var(--text-secondary)] hover:border-[var(--ovw-col)] hover:bg-[var(--ovw-col)] hover:text-white"
                >
                    {action.label}
                    <ArrowRight size={13} aria-hidden="true" />
                </button>
            )}
        </div>
    );
}

function SeverityTable({ counts }: { counts: SeverityCounts }) {
    const total = severityTotal(counts);
    return (
        <>
            <table className="mt-1.5 w-full border-collapse text-[13.5px]">
                <caption className="sr-only">Open findings by severity</caption>
                <thead>
                    <tr className="text-left text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                        <th className="py-2 pr-3 font-bold">Severity</th>
                        <th className="w-1/2 py-2 pr-3 font-bold">Share</th>
                        <th className="py-2 pr-3 text-right font-bold">Count</th>
                        <th className="py-2 text-right font-bold">%</th>
                    </tr>
                </thead>
                <tbody>
                    {SEVERITY_KEYS.map((key, i) => {
                        const meta = severityMeta(key);
                        const count = safeCount(counts[key]);
                        const pct = severityPercent(count, total);
                        const style: CssVars = { '--i': i };
                        return (
                            <tr key={key} style={style} className="ovw-rv border-t border-[var(--border-subtle)]">
                                <td className="py-2.5 pr-3">
                                    <span className="inline-flex items-center gap-2.5 text-[var(--text-primary)]">
                                        <i aria-hidden="true" className="size-[9px] rounded-full" style={{ backgroundColor: meta?.dot }} />
                                        {meta?.label}
                                    </span>
                                </td>
                                <td className="py-2.5 pr-3">
                                    <div className="ovw-share h-2 overflow-hidden rounded-full bg-[var(--border-default)]">
                                        <i className="block h-full rounded-full" style={{ width: `${pct}%`, backgroundColor: meta?.dot }} />
                                    </div>
                                </td>
                                <td className="py-2.5 pr-3 text-right font-mono font-semibold text-[var(--text-primary)]">{count}</td>
                                <td className="py-2.5 text-right font-mono text-[var(--text-muted)]">{pct}%</td>
                            </tr>
                        );
                    })}
                </tbody>
            </table>
            <div className="mt-3.5 grid gap-2.5 sm:grid-cols-2">
                {SEVERITY_KEYS.filter(k => safeCount(counts[k]) > 0).map(k => (
                    <div key={k} className="rounded-[13px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5 text-[13px] text-[var(--text-secondary)]">
                        <b className="mb-0.5 block text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{severityMeta(k)?.label}</b>
                        {SEVERITY_MEANING[k]}
                    </div>
                ))}
            </div>
        </>
    );
}
