'use client';
// src/features/targets/components/overview/FindingsPerScanChart.tsx
// Findings per scan (completed scans plot their findings, failed ones show a red ×).
// The big readout above the chart follows the hovered point.

import { useState, type ReactNode } from 'react';
import { Maximize2, TrendingUp } from 'lucide-react';
import { statusLabel } from '@/lib/utils/scan-status';
import { ChartDialog } from './ChartDialog';
import { LineChart } from './LineChart';
import { ErrorNote, OverviewCard, SkeletonRows } from './OverviewCard';
import { SeverityMini } from './SeverityMini';
import {
    SEVERITY_KEYS, buildFindingsPoints, countPlotted, findingsDomain, formatDateTime, formatDuration,
    safeCount, type ChartPoint, type ScanRun,
} from './overview-helpers';
import { severityMeta } from './overview-severity';

interface FindingsPerScanChartProps {
    runs: ScanRun[];
    scorePoints?: ChartPoint[];
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    index: number;
    className?: string;
}

export function FindingsPerScanChart({ runs, loading, error, onRetry, index, className }: FindingsPerScanChartProps) {
    const [expanded, setExpanded] = useState(false);
    const title = 'Findings per scan';
    const subtitle = 'What each scan found. Red × means the scan failed';

    const controls = (
        <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Open chart details"
            title="Open details"
            className="ovw-press grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]"
        >
            <Maximize2 size={15} aria-hidden="true" />
        </button>
    );

    return (
        <OverviewCard icon={<TrendingUp size={17} />} title={title} subtitle={subtitle} right={controls} index={index} className={className}>
            {loading ? (
                <SkeletonRows rows={1} height={260} />
            ) : error ? (
                <ErrorNote text="Failed to load scans." onRetry={onRetry} />
            ) : (
                <ChartBody runs={runs} big={false} />
            )}
            {expanded && (
                <ChartDialog title={title} subtitle="Every scan, in the order they ran" onClose={() => setExpanded(false)}>
                    <ChartBody runs={runs} big />
                </ChartDialog>
            )}
        </OverviewCard>
    );
}

function ChartBody({ runs, big }: { runs: ScanRun[]; big: boolean }) {
    const points = buildFindingsPoints(runs);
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
                <span className="text-[13px]">A chart appears after two completed scans.</span>
            </div>
        );
    }

    const domain = findingsDomain(points.flatMap(p => (p.value === null ? [] : [p.value])));
    const rest = () => setHover(null);

    return (
        <>
            <Readout points={points} active={active} latest={lastPlotted} />
            <LineChart
                points={points}
                domain={domain}
                big={big}
                bands={false}
                active={active}
                onActive={setHover}
                onRest={rest}
                ariaLabel={`Findings per scan: ${plotted} completed scans, latest found ${points[lastPlotted].value}. ${points.length - plotted} did not finish.`}
                axisLabel={p => p.label}
                pointLabel={p => pointSummary(p)}
                tableHead={['Scan', 'Result', 'Findings']}
                tableCells={p => [p.label, p.run ? statusLabel(p.run.status) : '', p.value === null ? '' : String(p.value)]}
                tooltip={p => <Tip point={p} />}
            />
            {big && <DataTable points={points} active={active} />}
        </>
    );
}

function pointSummary(p: ChartPoint): string {
    if (!p.run) return p.label;
    return p.value === null
        ? `Scan ${p.label}, ${statusLabel(p.run.status)}`
        : `Scan ${p.label}, ${p.value} findings`;
}

function Tip({ point }: { point: ChartPoint }) {
    const run = point.run;
    if (!run) return null;
    return point.value === null
        ? <><b className="block text-[13px]">Scan {point.label} · {statusLabel(run.status)}</b><span className="opacity-75">{formatDateTime(run.at)}{run.durationSeconds !== null && ` · stopped after ${formatDuration(run.durationSeconds)}`}</span></>
        : <><b className="block text-[13px]">Scan {point.label} · {point.value} findings</b><span className="opacity-75">{formatDateTime(run.at)}{run.durationSeconds !== null && ` · took ${formatDuration(run.durationSeconds)}`}</span></>;
}

function Readout({ points, active, latest }: { points: ChartPoint[]; active: number; latest: number }) {
    const p = points[active];
    if (!p) return null;
    const isLatest = active === latest;

    let body: ReactNode;
    if (p.run && p.value !== null) {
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

function DataTable({ points, active }: { points: ChartPoint[]; active: number }) {
    return (
        <table className="mt-[18px] w-full border-collapse overflow-hidden rounded-2xl border border-[var(--border-default)] text-[13.5px]">
            <thead>
                <tr className="bg-[var(--bg-elevated)] text-left text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    <th className="px-4 py-2.5">Scan</th>
                    <th className="px-4 py-2.5">Time</th>
                    <th className="px-4 py-2.5">Result</th>
                    <th className="px-4 py-2.5">Found</th>
                    <th className="px-4 py-2.5">Breakdown</th>
                </tr>
            </thead>
            <tbody>
                {points.map((p, i) => (
                    <tr key={i} className={`border-t border-[var(--border-default)] transition-colors ${i === active ? 'bg-[var(--bg-elevated)]' : ''}`}>
                        {p.run && (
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
