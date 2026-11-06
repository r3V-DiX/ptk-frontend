'use client';
// src/features/targets/components/overview/FindingsPerScanChart.tsx
// Findings per scan (completed scans plot their findings, failed ones show a red ×) and, when this target has at
// least two saved score samples, the score over time. The big readout above the chart follows the hovered point.

import { useState, type ReactNode } from 'react';
import { Maximize2, TrendingUp } from 'lucide-react';
import { GRADE_COLOR, gradeFor } from '@/lib/utils/score-grade';
import { statusLabel } from '@/lib/utils/scan-status';
import { ChartDialog } from './ChartDialog';
import { LineChart } from './LineChart';
import { ErrorNote, OverviewCard, SkeletonRows } from './OverviewCard';
import { SeverityMini } from './SeverityMini';
import {
    SEVERITY_KEYS, buildFindingsPoints, countPlotted, findingsDomain, formatDateTime, formatDuration, formatShortDate,
    hasScoreHistory, safeCount, scoreDomain, type ChartPoint, type ScanRun,
} from './overview-helpers';
import { severityMeta } from './overview-severity';

type View = 'findings' | 'score';

const SCORE_DISABLED = 'Score history is saved after scans. Nothing saved for this target yet.';

interface FindingsPerScanChartProps {
    runs: ScanRun[];
    /** Score samples for THIS target, already built into points. */
    scorePoints: ChartPoint[];
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    index: number;
    className?: string;
}

export function FindingsPerScanChart({ runs, scorePoints, loading, error, onRetry, index, className }: FindingsPerScanChartProps) {
    const [view, setView] = useState<View>('findings');
    const [expanded, setExpanded] = useState(false);
    const scoreEnabled = hasScoreHistory(scorePoints);
    const current: View = view === 'score' && scoreEnabled ? 'score' : 'findings';
    const isScore = current === 'score';
    const title = isScore ? 'Score over time' : 'Findings per scan';
    const subtitle = isScore ? 'Saved score after each scan, with the grade bands' : 'What each scan found. Red × means the scan failed';

    const controls = (
        <div className="flex items-center gap-2">
            <div role="group" aria-label="Chart" className="inline-flex rounded-[11px] border border-[var(--border-strong)] bg-[var(--bg-elevated)] p-[3px]">
                <ViewButton on={!isScore} onClick={() => setView('findings')}>Findings</ViewButton>
                <span title={scoreEnabled ? undefined : SCORE_DISABLED}>
                    <ViewButton on={isScore} disabled={!scoreEnabled} onClick={() => setView('score')}>Score</ViewButton>
                </span>
            </div>
            <button
                type="button"
                onClick={() => setExpanded(true)}
                aria-label="Open chart details"
                title="Open details"
                className="ovw-press grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]"
            >
                <Maximize2 size={15} aria-hidden="true" />
            </button>
        </div>
    );

    return (
        <OverviewCard icon={<TrendingUp size={17} />} title={title} subtitle={subtitle} right={controls} index={index} className={className}>
            {loading ? (
                <SkeletonRows rows={1} height={260} />
            ) : error ? (
                <ErrorNote text="Failed to load scans." onRetry={onRetry} />
            ) : (
                <ChartBody runs={runs} scorePoints={scorePoints} view={current} big={false} />
            )}
            {expanded && (
                <ChartDialog title={title} subtitle={isScore ? 'Saved score after each scan' : 'Every scan, in the order they ran'} onClose={() => setExpanded(false)}>
                    <ChartBody runs={runs} scorePoints={scorePoints} view={current} big />
                </ChartDialog>
            )}
        </OverviewCard>
    );
}

function ViewButton({ on, disabled = false, onClick, children }: { on: boolean; disabled?: boolean; onClick: () => void; children: ReactNode }) {
    return (
        <button
            type="button"
            aria-pressed={on}
            disabled={disabled}
            onClick={onClick}
            className={`ovw-press rounded-lg border-0 px-3 py-[5px] text-[12.5px] font-semibold ${on ? 'cursor-default bg-[var(--accent-primary)] text-white' : 'cursor-pointer bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'} disabled:cursor-not-allowed disabled:opacity-45`}
        >
            {children}
        </button>
    );
}

function ChartBody({ runs, scorePoints, view, big }: { runs: ScanRun[]; scorePoints: ChartPoint[]; view: View; big: boolean }) {
    const isScore = view === 'score';
    const points = isScore ? scorePoints : buildFindingsPoints(runs);
    const plotted = countPlotted(points);
    const lastPlotted = points.reduce((last, p, i) => (p.value === null ? last : i), 0);
    const [hover, setHover] = useState<number | null>(null);
    const active = hover ?? lastPlotted;

    if (plotted < 2) {
        return (
            <div className="grid min-h-[210px] place-items-center gap-1.5 px-2.5 py-6 text-center text-[var(--text-muted)]">
                <svg viewBox="0 0 200 60" className="h-[90px] w-full max-w-[320px]" aria-hidden="true">
                    <path d="M4 48 C40 48 50 20 90 28 S150 8 196 14" fill="none" stroke="var(--border-strong)" strokeWidth="2.4" strokeDasharray="5 7" strokeLinecap="round" />
                </svg>
                <b className="text-[15px] text-[var(--text-primary)]">Not enough scans to draw a trend yet</b>
                <span className="text-[13px]">A chart appears after {isScore ? 'two saved scores' : 'two completed scans'}.</span>
            </div>
        );
    }

    const domain = isScore ? scoreDomain(points.flatMap(p => (p.value === null ? [] : [p.value]))) : findingsDomain(points.flatMap(p => (p.value === null ? [] : [p.value])));
    const rest = () => setHover(null);

    return (
        <>
            <Readout points={points} active={active} isScore={isScore} latest={lastPlotted} />
            <LineChart
                points={points}
                domain={domain}
                big={big}
                bands={isScore}
                active={active}
                onActive={setHover}
                onRest={rest}
                ariaLabel={isScore
                    ? `Score over time: ${plotted} saved scores, latest ${points[lastPlotted].value}.`
                    : `Findings per scan: ${plotted} completed scans, latest found ${points[lastPlotted].value}. ${points.length - plotted} did not finish.`}
                axisLabel={p => (isScore ? formatShortDate(p.at) : p.label)}
                pointLabel={p => pointSummary(p, isScore)}
                tableHead={isScore ? ['Date', 'Score', 'Grade'] : ['Scan', 'Result', 'Findings']}
                tableCells={p => (isScore
                    ? [formatShortDate(p.at), String(p.value ?? ''), p.value === null ? '' : gradeFor(p.value)]
                    : [p.label, p.run ? statusLabel(p.run.status) : '', p.value === null ? '' : String(p.value)])}
                tooltip={p => <Tip point={p} isScore={isScore} />}
            />
            {big && <DataTable points={points} isScore={isScore} active={active} />}
        </>
    );
}

function pointSummary(p: ChartPoint, isScore: boolean): string {
    if (isScore) return `${formatShortDate(p.at)}, score ${p.value}`;
    if (!p.run) return p.label;
    return p.value === null
        ? `Scan ${p.label}, ${statusLabel(p.run.status)}`
        : `Scan ${p.label}, ${p.value} findings`;
}

function Tip({ point, isScore }: { point: ChartPoint; isScore: boolean }) {
    if (isScore) {
        const grade = point.value === null ? null : gradeFor(point.value);
        return <><b className="block text-[13px]">{formatShortDate(point.at)} · score {point.value}</b><span className="opacity-75">Grade {grade}</span></>;
    }
    const run = point.run;
    if (!run) return null;
    return point.value === null
        ? <><b className="block text-[13px]">Scan {point.label} · {statusLabel(run.status)}</b><span className="opacity-75">{formatDateTime(run.at)}{run.durationSeconds !== null && ` · stopped after ${formatDuration(run.durationSeconds)}`}</span></>
        : <><b className="block text-[13px]">Scan {point.label} · {point.value} findings</b><span className="opacity-75">{formatDateTime(run.at)}{run.durationSeconds !== null && ` · took ${formatDuration(run.durationSeconds)}`}</span></>;
}

function Readout({ points, active, isScore, latest }: { points: ChartPoint[]; active: number; isScore: boolean; latest: number }) {
    const p = points[active];
    if (!p) return null;
    const isLatest = active === latest;

    let body: ReactNode;
    if (isScore && p.value !== null) {
        const prev = points.slice(0, active).reverse().find(q => q.value !== null)?.value ?? null;
        const delta = prev === null ? null : p.value - prev;
        const grade = gradeFor(p.value);
        body = (
            <>
                <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)]">{p.value}<small className="text-[15px] font-medium tracking-normal text-[var(--text-muted)]"> /100</small></span>
                <span className="text-[13.5px] text-[var(--text-muted)]">{formatShortDate(p.at)}{isLatest && ' · latest'} · Grade <b style={{ color: GRADE_COLOR[grade] }}>{grade}</b></span>
                {delta !== null && (
                    <span className="rounded-full border border-[var(--border-strong)] bg-[var(--bg-elevated)] px-2.5 py-0.5 font-mono text-[12.5px] font-semibold text-[var(--text-secondary)]">
                        {delta > 0 ? '▲ +' : delta < 0 ? '▼ ' : '● '}{delta} vs previous
                    </span>
                )}
            </>
        );
    } else if (p.run && p.value !== null) {
        const sev = p.run.severity;
        body = (
            <>
                <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.04em] text-[var(--text-primary)]">{p.value}<small className="text-[15px] font-medium tracking-normal text-[var(--text-muted)]"> findings</small></span>
                <span className="text-[13.5px] text-[var(--text-muted)]">
                    Scan {p.label}{p.run.at && ` · ${formatDateTime(p.run.at)}`}{p.run.durationSeconds !== null && ` · took ${formatDuration(p.run.durationSeconds)}`}{isLatest && ' · latest'}
                </span>
                {sev && <div className="basis-full"><SeverityMini counts={sev} /></div>}
            </>
        );
    } else if (p.run) {
        body = (
            <>
                <span className="font-mono text-[34px] font-semibold leading-none tracking-[-0.04em] text-[var(--sev-critical-text)]">{statusLabel(p.run.status)}<small className="text-[15px] font-medium tracking-normal text-[var(--text-muted)]"> · no results</small></span>
                <span className="text-[13.5px] text-[var(--text-muted)]">
                    Scan {p.label}{p.run.at && ` · ${formatDateTime(p.run.at)}`}{p.run.durationSeconds !== null && ` · stopped after ${formatDuration(p.run.durationSeconds)}`}
                </span>
            </>
        );
    }
    return <div key={active} className="ovw-swap mb-1.5 flex min-h-[92px] flex-wrap items-baseline gap-x-3.5 gap-y-1.5" aria-live="polite">{body}</div>;
}

function DataTable({ points, isScore, active }: { points: ChartPoint[]; isScore: boolean; active: number }) {
    return (
        <table className="mt-[18px] w-full border-collapse overflow-hidden rounded-2xl border border-[var(--border-default)] text-[13.5px]">
            <thead>
                <tr className="bg-[var(--bg-elevated)] text-left text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    {isScore
                        ? <><th className="px-4 py-2.5">Date</th><th className="px-4 py-2.5">Score</th><th className="px-4 py-2.5">Grade</th></>
                        : <><th className="px-4 py-2.5">Scan</th><th className="px-4 py-2.5">Time</th><th className="px-4 py-2.5">Result</th><th className="px-4 py-2.5">Found</th><th className="px-4 py-2.5">Breakdown</th></>}
                </tr>
            </thead>
            <tbody>
                {points.map((p, i) => (
                    <tr key={i} className={`border-t border-[var(--border-default)] transition-colors ${i === active ? 'bg-[var(--bg-elevated)]' : ''}`}>
                        {isScore && p.value !== null ? (
                            <>
                                <td className="px-4 py-2.5 font-mono">{formatShortDate(p.at)}</td>
                                <td className="px-4 py-2.5 font-mono font-semibold">{p.value}</td>
                                <td className="px-4 py-2.5 font-semibold" style={{ color: GRADE_COLOR[gradeFor(p.value)] }}>{gradeFor(p.value)}</td>
                            </>
                        ) : p.run && (
                            <>
                                <td className="px-4 py-2.5 font-semibold">{p.label}</td>
                                <td className="px-4 py-2.5 font-mono">{formatDateTime(p.run.at)}</td>
                                <td className="px-4 py-2.5">{statusLabel(p.run.status)}</td>
                                <td className="px-4 py-2.5 font-mono font-semibold">{p.value === null ? '–' : p.value}</td>
                                <td className="px-4 py-2.5 text-[12.5px] text-[var(--text-muted)]">{breakdownText(p)}</td>
                            </>
                        )}
                    </tr>
                ))}
            </tbody>
        </table>
    );
}

function breakdownText(p: ChartPoint): string {
    if (p.value === null) return 'No results';
    const sev = p.run?.severity;
    if (!sev) return p.value === 0 ? 'None' : 'No breakdown';
    return SEVERITY_KEYS.filter(k => safeCount(sev[k]) > 0).map(k => `${severityMeta(k)?.label} ${safeCount(sev[k])}`).join(' · ');
}
