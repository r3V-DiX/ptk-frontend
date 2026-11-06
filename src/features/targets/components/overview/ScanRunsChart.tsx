'use client';
// src/features/targets/components/overview/ScanRunsChart.tsx
// Scan runs: one bar per scan (height from its duration, colour from its status), status chips and a readout.

import { useState, type ReactNode } from 'react';
import { BarChart3, Maximize2 } from 'lucide-react';
import { isUnsuccessfulStatus, statusLabel } from '@/lib/utils/scan-status';
import { ChartDialog } from './ChartDialog';
import { EmptyNote, ErrorNote, OverviewCard, SkeletonRows } from './OverviewCard';
import { clampPct, countOutcomes, formatDateTime, formatDuration, safeCount, type CssVars, type ScanRun } from './overview-helpers';

const MAX_LABELLED_BARS = 20;

const FILL = {
    completed: 'linear-gradient(180deg, var(--accent-primary-text), var(--accent-primary))',
    failed: 'linear-gradient(180deg, var(--sev-critical-text), var(--status-error))',
    other: 'linear-gradient(180deg, var(--border-strong), var(--text-faint))',
} as const;

function fillFor(status: string): string {
    if (status === 'completed') return FILL.completed;
    return isUnsuccessfulStatus(status) ? FILL.failed : FILL.other;
}

function shortDuration(seconds: number): string {
    return seconds >= 60 ? `${Math.round(seconds / 60)}m` : `${Math.round(seconds)}s`;
}

interface ScanRunsChartProps {
    runs: ScanRun[];
    loading: boolean;
    error: boolean;
    onRetry?: () => void;
    index: number;
}

export function ScanRunsChart({ runs, loading, error, onRetry, index }: ScanRunsChartProps) {
    const [expanded, setExpanded] = useState(false);
    const timed = runs.filter(r => r.durationSeconds !== null);
    const { completed, failed } = countOutcomes(runs);

    const expand = (
        <button
            type="button"
            onClick={() => setExpanded(true)}
            aria-label="Open scan details"
            title="Open details"
            className="ovw-press grid size-[30px] cursor-pointer place-items-center rounded-[9px] border-0 bg-transparent text-[var(--text-muted)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary-text)]"
        >
            <Maximize2 size={15} aria-hidden="true" />
        </button>
    );

    return (
        <OverviewCard icon={<BarChart3 size={17} />} title="Scan runs" subtitle="How long each scan took and how it ended" right={timed.length > 0 ? expand : undefined} index={index}>
            {loading ? (
                <SkeletonRows rows={1} height={220} />
            ) : error ? (
                <ErrorNote text="Failed to load scans." onRetry={onRetry} />
            ) : timed.length === 0 ? (
                <EmptyNote text="No scan durations recorded yet." />
            ) : (
                <>
                    <div className="mb-3 flex flex-wrap gap-2">
                        <Chip tone="ok">{completed} completed</Chip>
                        <Chip tone="bad" title="Failed, cancelled or timed out">{failed} failed or stopped</Chip>
                    </div>
                    <Bars runs={timed} />
                </>
            )}
            {expanded && (
                <ChartDialog title="Scan runs" subtitle="Duration and result of each scan" onClose={() => setExpanded(false)}>
                    <RunsTable runs={runs} />
                </ChartDialog>
            )}
        </OverviewCard>
    );
}

function Chip({ tone, title, children }: { tone: 'ok' | 'bad'; title?: string; children: ReactNode }) {
    const color = tone === 'ok' ? 'var(--status-success)' : 'var(--sev-critical-text)';
    return (
        <span
            title={title}
            className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-bold"
            style={{ color, backgroundColor: tone === 'ok' ? 'var(--status-success-bg)' : 'var(--sev-critical-bg)', borderColor: 'color-mix(in srgb, currentColor 30%, transparent)' }}
        >
            <i aria-hidden="true" className="size-1.5 rounded-full bg-current" />
            {children}
        </span>
    );
}

function Bars({ runs }: { runs: ScanRun[] }) {
    const [hover, setHover] = useState<number | null>(null);
    const longest = Math.max(1, ...runs.map(r => safeCount(r.durationSeconds)));
    const labelled = runs.length <= MAX_LABELLED_BARS;
    const shown = runs[hover ?? runs.length - 1];

    return (
        <>
            <div className={`${hover !== null ? 'ovw-bars-dim' : ''} relative flex h-[190px] items-end border-b border-[var(--border-default)] px-1 pt-2.5 ${runs.length > 12 ? 'gap-1.5' : 'gap-3.5'}`}>
                {runs.map((run, i) => {
                    const seconds = safeCount(run.durationSeconds);
                    const fill: CssVars = { '--i': i, height: `${Math.max(6, clampPct((seconds / longest) * 100))}%`, background: fillFor(run.status) };
                    const val: CssVars = { '--i': i };
                    return (
                        <button
                            key={run.id}
                            type="button"
                            data-hot={hover === i}
                            aria-label={`Scan ${run.label}, ${statusLabel(run.status)}, ${formatDuration(run.durationSeconds)}`}
                            className="ovw-bar relative z-[1] flex h-full min-w-0 flex-1 cursor-pointer flex-col items-center justify-end border-0 bg-transparent p-0"
                            onMouseEnter={() => setHover(i)}
                            onMouseLeave={() => setHover(null)}
                            onFocus={() => setHover(i)}
                            onBlur={() => setHover(null)}
                        >
                            {labelled && <span className="ovw-bar-val mb-[5px] font-mono text-[11px] font-semibold text-[var(--text-secondary)]" style={val}>{shortDuration(seconds)}</span>}
                            <i className="ovw-bar-fill block w-full max-w-14 rounded-[10px_10px_4px_4px]" style={fill} />
                        </button>
                    );
                })}
            </div>
            {labelled && (
                <div className={`flex px-1 pt-2 ${runs.length > 12 ? 'gap-1.5' : 'gap-3.5'}`} aria-hidden="true">
                    {runs.map(r => <span key={r.id} className="min-w-0 flex-1 truncate text-center font-mono text-[11px] text-[var(--text-muted)]">{r.label}</span>)}
                </div>
            )}
            <div key={shown.id} className="ovw-swap mt-3.5 min-h-[70px] rounded-[14px] border border-[var(--border-default)] bg-[var(--bg-elevated)] px-3.5 py-3" aria-live="polite">
                <b className="mb-[3px] block text-[11px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">{hover === null ? 'Latest scan' : `Scan ${shown.label}`}</b>
                <div className="truncate text-[15px] font-semibold text-[var(--text-primary)]">
                    {formatDuration(shown.durationSeconds)} · {statusLabel(shown.status)}{shown.at && ` · ${formatDateTime(shown.at)}`}
                </div>
                {shown.tools.length > 0 && <div className="truncate text-[12.5px] text-[var(--text-muted)]" title={shown.tools.join(', ')}>Tools: {shown.tools.join(', ')}</div>}
            </div>
        </>
    );
}

function RunsTable({ runs }: { runs: ScanRun[] }) {
    return (
        <table className="mt-1.5 w-full border-collapse overflow-hidden rounded-2xl border border-[var(--border-default)] text-[13.5px]">
            <thead>
                <tr className="bg-[var(--bg-elevated)] text-left text-[10.5px] font-bold uppercase tracking-[0.1em] text-[var(--text-muted)]">
                    <th className="px-4 py-2.5">Scan</th><th className="px-4 py-2.5">Time</th><th className="px-4 py-2.5">Duration</th><th className="px-4 py-2.5">Result</th><th className="px-4 py-2.5">Tools</th>
                </tr>
            </thead>
            <tbody>
                {runs.map((r, i) => {
                    const style: CssVars = { '--i': Math.min(i, 10) };
                    return (
                        <tr key={r.id} style={style} className="ovw-rv border-t border-[var(--border-default)] hover:bg-[var(--bg-elevated)]">
                            <td className="px-4 py-2.5 font-semibold">{r.label}</td>
                            <td className="px-4 py-2.5 font-mono">{formatDateTime(r.at)}</td>
                            <td className="px-4 py-2.5 font-mono">{formatDuration(r.durationSeconds)}</td>
                            <td className="px-4 py-2.5">{statusLabel(r.status)}</td>
                            <td className="max-w-[220px] truncate px-4 py-2.5 text-[12.5px] text-[var(--text-muted)]" title={r.tools.join(', ')}>{r.tools.join(', ')}</td>
                        </tr>
                    );
                })}
            </tbody>
        </table>
    );
}
