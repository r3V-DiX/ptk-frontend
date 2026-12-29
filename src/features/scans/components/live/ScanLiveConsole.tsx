'use client';
// src/features/scans/components/live/ScanLiveConsole.tsx
// Live console card: progress ring, headline, activity line, stats and the locked score panel
// that cross-fades into the real score when the scan finishes.

import { useEffect, useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { useDocumentHidden } from '@/hooks/use-document-hidden';
import { useMagnetic } from '@/hooks/use-magnetic';
import { useTweenedNumber } from '@/hooks/use-tweened-number';
import { AUTO_OPEN_MS } from '@/features/scans/hooks/use-scan-handoff';
import { formatClock, getScoreBand } from '@/features/scans/lib/scan-metrics';
import type { LiveSummary } from '@/features/scans/lib/scan-live';
import { cssVars, stagger } from '../scan-report-style';
import ScanLiveRing from './ScanLiveRing';
import { StatusBadge, type StatusKind } from '@/components/ui/status/StatusBadge';

const LEVEL: Record<LiveSummary['mode'], { label: string; kind: StatusKind }> = {
    idle: { label: 'Waiting', kind: 'pending' },
    running: { label: 'Updating live', kind: 'running' },
    done: { label: 'Finished', kind: 'completed' },
    failed: { label: 'Stopped', kind: 'failed' },
    stopped: { label: 'Cancelled', kind: 'cancelled' },
};

interface Props {
    summary: LiveSummary;
    /** Real progress, 0-100. */
    percent: number;
    finishedChecks: number;
    totalChecks: number;
    elapsedSeconds: number | null;
    /** null while findings are still being consolidated (the real count is not known yet). */
    findingsCount: number | null;
    /** Final score, or null until every check finished and the findings are final. */
    score: number | null;
    /** The scan finished but its findings could not be loaded, so no honest score exists. */
    scoreUnavailable: boolean;
    autoOpening: boolean;
    leaving: boolean;
    onOpenResults: () => void;
    /** Cancels the automatic hand-off so the user can stay on the live view. */
    onStay: () => void;
}

/** Visible countdown so it is clear the results page opens by itself. Mounts only while the hand-off runs. */
function HandoffNote({ onStay }: { onStay: () => void }) {
    const [seconds, setSeconds] = useState(Math.ceil(AUTO_OPEN_MS / 1000));
    useEffect(() => {
        const timer = window.setInterval(() => setSeconds(value => Math.max(1, value - 1)), 1000);
        return () => window.clearInterval(timer);
    }, []);
    return (
        <p role="status" className="sr-activity m-0 flex flex-wrap items-center gap-x-2 text-[12.5px] font-medium text-[var(--accent-primary-text)]">
            <span>Opening your full results in {seconds}s…</span>
            <button
                type="button"
                onClick={onStay}
                className="cursor-pointer border-0 bg-transparent p-0 text-[12.5px] font-semibold text-[var(--text-muted)] underline underline-offset-2 hover:text-[var(--text-primary)]"
            >
                Stay here
            </button>
        </p>
    );
}

/** `bump` re-plays a small pop each time the value changes (counters, not the clock). */
function Stat({ label, value, bump = false }: { label: string; value: string | number; bump?: boolean }) {
    return (
        <div className="grid gap-0.5 border-l border-[var(--border-subtle)] px-4 first:border-l-0 first:pl-0 sm:px-6">
            <small className="text-[11.5px] font-medium text-[var(--text-muted)]">{label}</small>
            <b key={bump ? value : undefined} className={`${bump ? 'sr-bump ' : ''}font-mono text-lg font-bold leading-tight tracking-tight text-[var(--text-primary)] tabular-nums`}>
                {value}
            </b>
        </div>
    );
}

function lockedMessage(summary: LiveSummary, scoreUnavailable: boolean): string {
    if (scoreUnavailable) return 'We couldn’t load the findings, so no score is shown.';
    if (summary.mode === 'done') return 'Finalising your score…';
    if (summary.mode === 'failed') return 'A score needs every check to finish. Run the scan again.';
    if (summary.mode === 'stopped') return 'A score needs every check to finish.';
    return 'Calculated when every check has finished.';
}

export default function ScanLiveConsole({
    summary, percent, finishedChecks, totalChecks, elapsedSeconds, findingsCount,
    score, scoreUnavailable, autoOpening, leaving, onOpenResults, onStay,
}: Props) {
    const hidden = useDocumentHidden();
    const magnetic = useMagnetic<HTMLButtonElement>();
    const scoreShown = Math.round(useTweenedNumber(score ?? 0, 1200));
    const band = getScoreBand(score ?? 0);
    const ready = summary.mode === 'done' && score !== null;
    const canViewPartial = summary.mode === 'failed' || summary.mode === 'stopped' || scoreUnavailable;
    const caption = summary.mode === 'idle' ? 'Not started yet' : `${finishedChecks} of ${totalChecks} checks`;

    return (
        <section
            style={stagger(1)}
            data-mode={summary.mode}
            data-paused={hidden}
            aria-label="Scan progress"
            className={`sr-live sr-rv grid grid-cols-1 items-center gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 shadow-xs sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-5 sm:px-6 sm:py-3 xl:grid-cols-[auto_minmax(0,1fr)_18rem] ${leaving ? 'sr-live-leave' : ''}`}
        >
            <ScanLiveRing percent={percent} caption={caption} />

            <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--text-muted)]">
                    Live scan
                    <span className="normal-case tracking-normal"><StatusBadge kind={LEVEL[summary.mode].kind} label={LEVEL[summary.mode].label} /></span>
                </div>
                <div aria-live="polite" aria-atomic="true">
                    <h2 className="mt-1.5 flex flex-wrap items-baseline gap-x-2 text-lg font-bold leading-tight tracking-tight text-[var(--text-primary)] sm:text-[22px]">
                        <span>{summary.lead}</span>
                        {summary.subject && (
                            <span className="sr-now"><span key={summary.subject} title={summary.subject}>{summary.subject}</span></span>
                        )}
                        {summary.mode === 'running' && <span className="sr-dotz" aria-hidden><i /><i /><i /></span>}
                    </h2>
                    <p key={summary.activity} className="sr-activity mt-1 min-h-[20px] text-sm text-[var(--text-secondary)]">
                        {summary.activity}
                    </p>
                </div>
                <div className="mt-2.5 flex flex-wrap gap-y-2">
                    <Stat label="Elapsed" value={elapsedSeconds === null ? '—' : formatClock(elapsedSeconds)} />
                    <Stat label="Checks done" value={`${finishedChecks} / ${totalChecks}`} bump />
                    <Stat label="Findings so far" value={findingsCount ?? '—'} bump />
                </div>
            </div>

            <div
                data-ready={ready}
                className="sr-side min-h-[6.5rem] border-t border-[var(--border-subtle)] pt-4 sm:col-span-2 xl:col-span-1 xl:border-l xl:border-t-0 xl:py-1 xl:pl-7 xl:pt-1"
            >
                <div className="sr-side-lock" inert={ready}>
                    <span className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-muted)]">
                        <Lock size={13} className="text-[var(--text-faint)]" aria-hidden />
                        Your security score
                    </span>
                    <div className="font-mono text-[32px] font-bold leading-none tracking-tight text-[var(--border-default)]" aria-hidden>––</div>
                    <div className="sr-shimmer h-2.5 rounded-md bg-[color-mix(in_srgb,var(--text-primary)_7%,transparent)] shadow-[inset_0_0_0_1px_var(--border-subtle)]" aria-hidden />
                    <p className="m-0 text-[12.5px] text-[var(--text-muted)]">{lockedMessage(summary, scoreUnavailable)}</p>
                    {canViewPartial && (
                        <button
                            type="button"
                            onClick={onOpenResults}
                            className="mt-1 inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-[10px] border-0 bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] shadow-[inset_0_0_0_1px_var(--border-subtle),var(--shadow-xs)] transition-shadow hover:shadow-[inset_0_0_0_1px_var(--border-default),var(--shadow-md)]"
                        >
                            View results so far
                        </button>
                    )}
                </div>
                <div className="sr-side-result" inert={!ready}>
                    <span className="text-xs font-semibold text-[var(--text-muted)]">Your security score</span>
                    <div className="flex items-baseline gap-1.5">
                        <b className="font-mono text-[44px] font-bold leading-none tracking-tight text-[var(--text-primary)] tabular-nums">{scoreShown}</b>
                        <small className="text-sm text-[var(--text-faint)]">/ 100</small>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold" style={{ color: band.color }}>
                        <i className="size-1.5 rounded-full bg-current" />
                        {band.label}
                    </span>
                    <button
                        ref={magnetic}
                        type="button"
                        onClick={onOpenResults}
                        style={autoOpening ? cssVars({ '--sr-handoff-ms': `${AUTO_OPEN_MS}ms` }) : undefined}
                        className={`sr-shine mt-1 inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-[10px] bg-[var(--accent-primary)] px-4 text-[13px] font-semibold text-white shadow-[0_6px_16px_-8px_var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] active:scale-[0.98] ${autoOpening ? 'sr-handoff' : ''}`}
                    >
                        View full results
                        <ArrowRight size={16} aria-hidden />
                    </button>
                    {autoOpening && <HandoffNote onStay={onStay} />}
                </div>
            </div>
        </section>
    );
}
