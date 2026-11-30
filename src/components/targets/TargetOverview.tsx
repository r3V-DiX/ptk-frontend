'use client';

import { useMemo, useState, type CSSProperties } from 'react';
import { ArrowRight } from '@phosphor-icons/react';
import { CircleCheck, CircleDashed, CircleX, type LucideIcon } from 'lucide-react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { GradeBadge } from '@/components/targets/TargetCells';
import {
    SEVERITY_META,
    getFixFirst,
    getPortfolioStats,
    getSeverityTotals,
    openHighCritical,
} from '@/components/targets/target-insights';
import { useCountUp } from '@/hooks/use-count-up';

type SegmentId = 'atrisk' | 'healthy' | 'unscanned';

const SEGMENT_ICON: Record<SegmentId, LucideIcon> = { atrisk: CircleX, healthy: CircleCheck, unscanned: CircleDashed };

const RADIUS = 70;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
const SEGMENT_GAP = 10;

const zoneLabel = 'm-0 text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]';

export default function TargetOverview({
    targets,
    activeRiskFilter,
    onSelectFilter,
    onOpenTarget,
}: {
    targets: ApiTarget[];
    activeRiskFilter: string;
    onSelectFilter: (risk: string) => void;
    onOpenTarget: (id: string) => void;
}) {
    const stats = useMemo(() => getPortfolioStats(targets), [targets]);
    const severity = useMemo(() => getSeverityTotals(targets), [targets]);
    const fixFirst = useMemo(() => getFixFirst(targets), [targets]);
    const { total, atRisk, healthy, unscanned, critHigh, critHighTargets, avgScore } = stats;
    const [hovered, setHovered] = useState<SegmentId | null>(null);

    const avgShown = useCountUp(avgScore ?? 0, 1000, 250);
    const critHighShown = useCountUp(critHigh, 900);

    if (total === 0) return null;

    const segments: { id: SegmentId; label: string; noun: string; count: number; color: string }[] = [
        { id: 'atrisk', label: 'At risk (C–F)', noun: 'at risk', count: atRisk, color: 'var(--sev-critical)' },
        { id: 'healthy', label: 'Healthy (A–B)', noun: 'healthy', count: healthy, color: 'var(--status-success)' },
        { id: 'unscanned', label: 'Not scanned', noun: 'not scanned', count: unscanned, color: 'var(--text-muted)' },
    ];
    const live = segments.filter(s => s.count > 0);
    const gap = live.length > 1 ? SEGMENT_GAP : 0;
    const filtered = segments.some(s => s.id === activeRiskFilter);
    const toggle = (id: SegmentId) => onSelectFilter(activeRiskFilter === id ? '' : id);
    const hoveredSegment = segments.find(s => s.id === hovered) ?? null;

    let offset = 0;
    const arcs = live.map((s, i) => {
        const share = (s.count / total) * CIRCUMFERENCE;
        const arc = { ...s, i, length: Math.max(0, share - gap), start: offset + gap / 2 };
        offset += share;
        return arc;
    });

    const severityRows = SEVERITY_META.map(m => ({ ...m, count: severity[m.key] })).filter(m => m.count > 0);
    const severityTotal = severityRows.reduce((sum, m) => sum + m.count, 0);
    const fixMax = fixFirst.length > 0 ? openHighCritical(fixFirst[0]) : 1;

    return (
        <section
            aria-label="Security overview"
            className="ptk-rise rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-sm overflow-hidden px-5 sm:px-6 pt-3.5 pb-4"
            style={{ '--ptk-delay': '55ms' } as CSSProperties}
        >
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 mb-4">
                <div className="flex items-center gap-3 min-w-0 flex-wrap">
                    <h2 className="m-0 text-xs font-bold uppercase tracking-[0.12em] text-[var(--text-muted)]">Security overview</h2>
                    <span
                        aria-label={`${total} ${total === 1 ? 'target' : 'targets'}`}
                        className="inline-flex items-center gap-1.5 shrink-0 h-6 pl-1 pr-2.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-xs font-semibold text-[var(--text-secondary)] shadow-2xs"
                    >
                        <b className="grid place-items-center min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 text-white font-mono text-[11px] font-bold tabular-nums">{total}</b>
                        {total === 1 ? 'target' : 'targets'}
                    </span>
                    <span className="hidden xl:inline text-xs text-[var(--text-muted)] truncate">
                        {stats.scannedCount === 0
                            ? 'No scans yet. Scan a target to see its score.'
                            : `Based on the latest scan of ${stats.scannedCount} of ${total} target${total === 1 ? '' : 's'}`}
                    </span>
                </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)]">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6 md:col-span-2 xl:col-span-1 pb-4 xl:pb-0 xl:pr-6">
                    <div
                        role="img"
                        aria-label={avgScore === null ? 'Average score not available' : `Average score ${avgScore} out of 100`}
                        className={`relative size-32 shrink-0 transition-transform duration-[400ms] ease-out ${hovered ? 'scale-[1.035]' : ''}`}
                    >
                        <svg viewBox="0 0 176 176" className="size-full -rotate-90" aria-hidden="true">
                            <circle cx="88" cy="88" r={RADIUS} fill="none" strokeWidth={15} stroke="var(--border-subtle)" />
                            {arcs.map(a => {
                                const dim = (hovered !== null && hovered !== a.id) || (filtered && activeRiskFilter !== a.id);
                                return (
                                    <circle
                                        key={a.id}
                                        className="ptk-ring-seg cursor-pointer"
                                        cx="88"
                                        cy="88"
                                        r={RADIUS}
                                        fill="none"
                                        stroke={a.color}
                                        strokeWidth={hovered === a.id ? 20 : 15}
                                        strokeLinecap="round"
                                        strokeDasharray={`${a.length} ${CIRCUMFERENCE}`}
                                        strokeDashoffset={-a.start}
                                        opacity={dim ? 0.3 : 1}
                                        style={{ '--c': CIRCUMFERENCE.toFixed(2), '--ptk-i': a.i } as CSSProperties}
                                        onClick={() => toggle(a.id)}
                                        onMouseEnter={() => setHovered(a.id)}
                                        onMouseLeave={() => setHovered(null)}
                                    />
                                );
                            })}
                        </svg>
                        <div className="absolute inset-0 grid place-items-center text-center pointer-events-none">
                            <div className={`ptk-ring-swap [grid-area:1/1] ${hoveredSegment ? 'opacity-0 scale-[0.92]' : ''}`}>
                                <b className="block font-mono text-[30px] font-semibold leading-none tracking-tighter tabular-nums text-[var(--text-primary)]">
                                    {avgScore === null ? '–' : avgShown}
                                </b>
                                <small className="block mt-1 text-[11px] text-[var(--text-muted)]">average score</small>
                            </div>
                            <div className={`ptk-ring-swap [grid-area:1/1] ${hoveredSegment ? '' : 'opacity-0 scale-[0.92]'}`}>
                                <b className="block font-mono text-[30px] font-semibold leading-none tracking-tighter tabular-nums text-[var(--text-primary)]">
                                    {hoveredSegment?.count}
                                </b>
                                <small className="block mt-1 text-[11px] text-[var(--text-muted)]">
                                    {hoveredSegment ? `${hoveredSegment.noun} ${hoveredSegment.count === 1 ? 'target' : 'targets'}` : ''}
                                </small>
                            </div>
                        </div>
                    </div>

                    <div className="flex-1 min-w-0 grid gap-0.5" role="group" aria-label="Targets by status">
                        <h3 className={`${zoneLabel} mb-0.5`}>Targets by status</h3>
                        {segments.map(s => {
                            const on = activeRiskFilter === s.id;
                            return (
                                <button
                                    key={s.id}
                                    type="button"
                                    onClick={() => toggle(s.id)}
                                    onMouseEnter={() => setHovered(s.id)}
                                    onMouseLeave={() => setHovered(null)}
                                    onFocus={() => setHovered(s.id)}
                                    onBlur={() => setHovered(null)}
                                    aria-pressed={on}
                                    className={`group/row flex items-center gap-2 w-full px-2.5 py-1 rounded-lg border text-[12.5px] font-semibold cursor-pointer transition-colors duration-[160ms] ${
                                        on
                                            ? 'bg-[var(--accent-subtle)] border-[var(--accent-primary)] text-[var(--accent-primary-text)]'
                                            : 'bg-[var(--bg-card)] border-[var(--border-default)] text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)]'
                                    }`}
                                >
                                    {(() => {
                                        const Icon = SEGMENT_ICON[s.id];
                                        return <Icon size={16} strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0 transition-transform duration-200 group-hover/row:translate-x-0.5" style={{ color: s.color }} />;
                                    })()}
                                    {s.label}
                                    <b className="ml-auto font-mono font-semibold">{s.count}</b>
                                    <span className="w-9 text-right font-mono text-[11.5px] font-medium text-[var(--text-muted)] tabular-nums">
                                        {Math.round((s.count / total) * 100)}%
                                    </span>
                                </button>
                            );
                        })}
                    </div>
                </div>

                <div className="min-w-0 py-4 md:py-0 border-t md:border-t-0 xl:border-l border-[var(--border-default)] md:pr-6 xl:px-6">
                    <h3 className={zoneLabel}>High &amp; critical findings</h3>
                    <div className={`mt-2 mb-1 font-mono text-[34px] font-semibold leading-none tracking-tighter tabular-nums ${critHigh > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-primary)]'}`}>
                        {critHighShown}
                    </div>
                    <p className="m-0 text-[13px] text-[var(--text-muted)]">
                        open across {critHighTargets} target{critHighTargets === 1 ? '' : 's'}
                    </p>
                    {severityTotal > 0 ? (
                        <div className="flex gap-[3px] h-2.5 mt-3 mb-2" role="img" aria-label="Open findings by severity">
                            {severityRows.map((m, i) => (
                                <i
                                    key={m.key}
                                    className="ptk-grow block h-full rounded-full"
                                    title={`${m.label} ${m.count}`}
                                    style={{ width: `${(m.count / severityTotal) * 100}%`, backgroundColor: m.color, '--ptk-i': i } as CSSProperties}
                                />
                            ))}
                        </div>
                    ) : (
                        <div className="h-2.5 mt-3 mb-2 rounded-full border border-dashed border-[var(--border-default)]" />
                    )}
                    <div className="flex flex-wrap gap-x-4 gap-y-1.5 text-[12.5px] text-[var(--text-muted)]">
                        {severityRows.length > 0 ? severityRows.map(m => (
                            <span key={m.key} className="inline-flex items-center gap-1.5">
                                <i className="size-2 rounded-full" style={{ backgroundColor: m.color }} />
                                {m.label} <b className="font-mono font-semibold text-[var(--text-primary)]">{m.count}</b>
                            </span>
                        )) : <span>No open findings yet</span>}
                    </div>
                </div>

                <div className="min-w-0 pt-4 md:pt-0 border-t md:border-t-0 md:border-l border-[var(--border-default)] md:pl-6">
                    <h3 className={zoneLabel}>Fix first</h3>
                    {fixFirst.length > 0 ? (
                        <ul className="list-none m-0 mt-1.5 p-0 grid gap-0">
                            {fixFirst.map((t, i) => (
                                <li key={t.id} className="ptk-rise" style={{ '--ptk-delay': `${i * 90 + 450}ms` } as CSSProperties}>
                                    <button
                                        type="button"
                                        onClick={() => onOpenTarget(t.id)}
                                        aria-label={`Open ${t.host}, ${openHighCritical(t)} high and critical findings`}
                                        className="group grid grid-cols-[36px_minmax(0,1fr)_auto_16px] items-center gap-3 w-full px-2.5 py-1.5 -mx-2.5 rounded-[14px] bg-transparent border-none cursor-pointer text-left transition-colors duration-[160ms] hover:bg-[var(--bg-elevated)]"
                                    >
                                        <GradeBadge target={t} />
                                        <span className="min-w-0 grid gap-1.5">
                                            <span className="font-mono text-[13.5px] font-semibold text-[var(--text-primary)] truncate">{t.host}</span>
                                            <span className="h-[5px] rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                                                <i
                                                    className="ptk-grow block h-full rounded-full bg-[var(--sev-critical)]"
                                                    style={{ width: `${(openHighCritical(t) / fixMax) * 100}%`, '--ptk-i': i + 2 } as CSSProperties}
                                                />
                                            </span>
                                        </span>
                                        <b className="font-mono text-sm font-semibold text-[var(--sev-critical-text)]">{openHighCritical(t)}</b>
                                        <ArrowRight size={15} className="ptk-icon-nudge text-[var(--text-muted)] opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity" />
                                    </button>
                                </li>
                            ))}
                        </ul>
                    ) : (
                        <p className="mt-3 mb-0 p-4 rounded-[14px] border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)] text-[13.5px] text-[var(--text-muted)]">
                            Nothing urgent. No high or critical findings.
                        </p>
                    )}
                </div>
            </div>
        </section>
    );
}
