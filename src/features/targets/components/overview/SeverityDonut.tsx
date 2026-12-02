'use client';
// src/features/targets/components/overview/SeverityDonut.tsx
// Hero zone 2: open findings by severity (open_by_severity only) as a donut + legend, with an insight panel.
// Hovering or focusing a slice or its legend row pops that slice out along its own mid-angle and dims the rest.

import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { AlertTriangle, ArrowRight, Check, ChartColumn, Cuboid, Donut, Maximize2 } from 'lucide-react';
import { ChartDialog } from './ChartDialog';
import { Bars, Ring3D, SeverityExplorer } from './SeverityExplorer';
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

type View = 'donut' | '3d' | 'bars';
const VIEW_KEY = 'ptk.severity-view';
const VIEW_OPTIONS: { key: View; label: string; icon: ReactNode }[] = [
    { key: 'donut', label: 'Donut view', icon: <Donut size={15} aria-hidden="true" /> },
    { key: '3d', label: '3D view', icon: <Cuboid size={15} aria-hidden="true" /> },
    { key: 'bars', label: 'Bar view', icon: <ChartColumn size={15} aria-hidden="true" /> },
];
// Round caps stick out half the stroke width, so slices need a wider gap.
const GAP = 27;

// The chosen view is remembered per browser; a tiny external store keeps it SSR-safe.
let memoryView: View = 'donut'; // used when localStorage is blocked
const viewListeners = new Set<() => void>();
const subscribeView = (cb: () => void) => { viewListeners.add(cb); return () => { viewListeners.delete(cb); }; };
function readView(): View {
    try {
        const v = window.localStorage.getItem(VIEW_KEY);
        return v === '3d' || v === 'bars' || v === 'donut' ? v : memoryView;
    } catch { return memoryView; }
}
function writeView(v: View) {
    memoryView = v;
    try { window.localStorage.setItem(VIEW_KEY, v); } catch { /* storage unavailable: view resets on reload */ }
    viewListeners.forEach(l => l());
}

function ViewSwitch({ view, onChange }: { view: View; onChange: (v: View) => void }) {
    const idx = VIEW_OPTIONS.findIndex(o => o.key === view);
    return (
        <div role="group" aria-label="Chart view" className="relative grid grid-cols-3 rounded-[11px] bg-[var(--bg-elevated)] p-0.5 ring-1 ring-[var(--border-default)]">
            <span
                aria-hidden="true"
                className="absolute inset-y-0.5 left-0.5 w-[calc((100%-4px)/3)] rounded-[9px] bg-[var(--bg-card)] shadow-sm ring-1 ring-[var(--border-default)] transition-transform duration-[450ms] [transition-timing-function:cubic-bezier(0.3,1.5,0.5,1)]"
                style={{ transform: `translateX(${idx * 100}%)` }}
            />
            {VIEW_OPTIONS.map(o => (
                <button
                    key={o.key}
                    type="button"
                    aria-pressed={view === o.key}
                    aria-label={o.label}
                    title={o.label}
                    onClick={() => onChange(o.key)}
                    className={`ovw-press relative z-[1] grid h-[26px] w-8 cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent transition-colors ${view === o.key ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'}`}
                >
                    {o.icon}
                </button>
            ))}
        </div>
    );
}

export function SeverityDonut({ counts, onViewFindings }: SeverityDonutProps) {
    const { hot, enter, leave, hold } = useHotSeverity();
    const [expanded, setExpanded] = useState(false);
    const view = useSyncExternalStore(subscribeView, readView, () => 'donut' as View);
    const total = severityTotal(counts);
    const slices = buildDonutSlices(counts, RADIUS, GAP);
    const hotMeta = hot ? severityMeta(hot) : null;
    const hotCount = hot ? safeCount(counts[hot]) : 0;
    const setHot = useCallback((k: SeverityKey | null) => (k ? enter(k) : leave()), [enter, leave]);

    const changeView = (v: View) => writeView(v);

    const legend = (
        <div className="grid min-w-0 flex-1 gap-1 self-stretch sm:self-center">
            {SEVERITY_KEYS.map((key, i) => {
                const meta = severityMeta(key);
                const count = safeCount(counts[key]);
                if (!meta) return null;
                const style: CssVars = { '--i': i, '--row-col': meta.dot };
                return (
                    <div
                        key={key}
                        role="button"
                        tabIndex={0}
                        data-hot={hot === key}
                        aria-label={`${meta.label}: ${count} findings`}
                        style={style}
                        className="ovw-legend-row ovw-rv -mx-2.5 grid grid-cols-[12px_1fr_auto_44px] items-center gap-2.5 rounded-[11px] px-2.5 py-[4px] text-[13px] outline-offset-0"
                        onMouseEnter={() => enter(key)}
                        onMouseLeave={leave}
                        onFocus={() => enter(key)}
                        onBlur={leave}
                        onClick={() => setExpanded(true)}
                        onKeyDown={e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setExpanded(true); } }}
                    >
                        <i aria-hidden="true" className="ovw-dot size-[9px] rounded-full" style={{ backgroundColor: meta.dot }} />
                        <span className="truncate text-[var(--text-secondary)]">{meta.label}</span>
                        <b className="font-mono font-semibold text-[var(--text-primary)]"><CountValue value={count} durationMs={800} delayMs={i * 70} /></b>
                        <span className="text-right font-mono text-[12px] text-[var(--text-muted)]">{severityPercent(count, total)}%</span>
                    </div>
                );
            })}
        </div>
    );

    const donut = (
        <div
            className="relative size-[132px] shrink-0"
            role="img"
            aria-label={`Open findings by severity: ${total} total. ${SEVERITY_KEYS.map(k => `${safeCount(counts[k])} ${k}`).join(', ')}.`}
        >
            <div aria-hidden="true" className="ovw-aura" data-hot={hot !== null} style={{ '--aura': hotMeta?.dot ?? 'var(--accent-primary)' } as CssVars} />
            <svg viewBox="0 0 172 172" className="relative size-full -rotate-90 overflow-visible" aria-hidden="true">
                <circle cx="86" cy="86" r={RADIUS} fill="none" stroke="var(--border-default)" strokeWidth="20" />
                {slices.map((s, i) => {
                    const meta = severityMeta(s.key);
                    const style: CssVars = {
                        '--c': CIRCUMFERENCE.toFixed(2), '--i': i, '--dx': `${s.dx.toFixed(2)}px`, '--dy': `${s.dy.toFixed(2)}px`, '--glow': meta?.dot ?? '#000',
                        strokeDasharray: `${s.length.toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`, strokeDashoffset: -s.start.toFixed(2),
                    };
                    return (
                        <circle
                            key={s.key}
                            className="ovw-slice"
                            data-hot={hot === s.key}
                            cx="86" cy="86" r={RADIUS} fill="none" strokeWidth="20" strokeLinecap="round"
                            stroke={meta?.dot}
                            style={style}
                        />
                    );
                })}
                {/* Static, invisible hit targets: the visible slices move/grow on hover, so they must not receive the pointer. */}
                {slices.map(s => (
                    <circle
                        key={`hit-${s.key}`}
                        className="ovw-slice-hit"
                        cx="86" cy="86" r={RADIUS} fill="none" strokeWidth="20" stroke="transparent"
                        strokeDasharray={`${(s.length + 20).toFixed(2)} ${CIRCUMFERENCE.toFixed(2)}`}
                        strokeDashoffset={-(s.start - 10)}
                        pointerEvents="stroke"
                        onMouseEnter={() => enter(s.key)}
                        onMouseLeave={leave}
                        onClick={() => setExpanded(true)}
                    />
                ))}
            </svg>
            <div key={hot ?? 'all'} className="ovw-swap pointer-events-none absolute inset-0 grid place-content-center text-center">
                <b className="font-mono text-[30px] font-semibold leading-none tracking-[-0.045em] text-[var(--text-primary)]">
                    {hot ? hotCount : <CountValue value={total} durationMs={600} />}
                </b>
                <small className="mt-1 text-[11px] font-semibold text-[var(--text-muted)]">
                    {hotMeta ? `${hotMeta.label} · ${severityPercent(hotCount, total)}%` : 'open findings'}
                </small>
            </div>
        </div>
    );

    return (
        <div className="p-[18px_24px_20px]">
            <div className="mb-2.5 flex items-center justify-between gap-2.5 text-[11.5px] font-bold uppercase tracking-[0.11em] text-[var(--text-muted)]">
                Open findings by severity
                <span className="flex items-center gap-1.5">
                    <ViewSwitch view={view} onChange={changeView} />
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        aria-label="Open severity details"
                        title="Open details"
                        className="ovw-press grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]"
                    >
                        <Maximize2 size={15} aria-hidden="true" />
                    </button>
                </span>
            </div>

            <div key={view} className={`ovw-swap flex flex-col items-start gap-5 sm:flex-row sm:items-center ${hot ? 'ovw-dim' : ''}`}>
                {view === 'bars' ? (
                    <div className="w-full"><Bars counts={counts} hot={hot} setHot={setHot} rounded zoom={0.9} /></div>
                ) : view === '3d' ? (
                    <>
                        <div className="shrink-0"><Ring3D counts={counts} hot={hot} setHot={setHot} rounded spin zoom={0.5} /></div>
                        {legend}
                    </>
                ) : (
                    <>
                        {donut}
                        {legend}
                    </>
                )}
            </div>

            <InsightPanel counts={counts} hot={hot} onHold={hold} onLeave={leave} onViewFindings={onViewFindings} />

            {expanded && (
                <ChartDialog title="Open findings by severity" subtitle={`${total} open findings`} onClose={() => setExpanded(false)}>
                    <SeverityExplorer counts={counts} table={<SeverityTable counts={counts} />} />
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
    let icon: ReactNode = <Check size={18} aria-hidden="true" />;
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
        icon = <AlertTriangle size={18} aria-hidden="true" />;
        title = `${idle.count} high or critical finding${idle.count === 1 ? '' : 's'} to fix first`;
        text = `${idle.percent}% of your ${total} open findings.`;
        action = { label: 'Fix first', severity: idle.fixFirst ?? undefined };
    } else if (idle.kind === 'medium') {
        color = 'var(--sev-medium-dot)';
        share = idle.percent;
        icon = <AlertTriangle size={18} aria-hidden="true" />;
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
            className="ovw-insight ovw-swap mt-3 grid min-h-[60px] grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
        >
            <span
                className="ovw-insight-ic grid size-[38px] place-items-center rounded-[12px]"
                style={{ color, backgroundColor: 'color-mix(in srgb, var(--ovw-col) 13%, var(--bg-card))' }}
            >
                {icon}
            </span>
            <div className="min-w-0">
                <b className="block truncate text-[14.5px] font-semibold tracking-tight text-[var(--text-primary)]" title={title}>{title}</b>
                <small className="mt-0.5 block truncate text-[12.5px] leading-snug text-[var(--text-muted)]" title={text}>{text}</small>
                <div className="ovw-share mt-[7px] h-1 overflow-hidden rounded-full bg-[var(--border-default)]">
                    <i className="block h-full rounded-full" style={{ width: `${clampPct(share)}%`, backgroundColor: color }} />
                </div>
            </div>
            {action && (
                <button
                    type="button"
                    onClick={() => onViewFindings(action.severity)}
                    className="ovw-pill inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--border-strong)] bg-[var(--bg-card)] px-3 py-[6px] text-[12.5px] font-semibold text-[var(--text-secondary)] hover:border-[var(--ovw-col)] hover:bg-[var(--ovw-col)] hover:text-white"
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
