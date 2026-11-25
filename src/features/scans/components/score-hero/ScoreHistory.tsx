'use client';
// src/features/scans/components/score-hero/ScoreHistory.tsx
// "Score history" panel: change chip, then the chart, a same-size skeleton while loading, or a
// small retry state if the history could not be loaded. It never blocks the rest of the hero.

import { useMemo } from 'react';
import { ArrowDown, ArrowUp, Minus } from 'lucide-react';
import type { ScoreHistoryState } from '@/features/scans/hooks/use-score-history';
import { scoreDelta, selectHistory } from '@/features/scans/lib/score-history';
import ScoreHistoryChart, { CHART_HEIGHT } from './ScoreHistoryChart';

interface Props {
    state: ScoreHistoryState;
    /** This scan, always the last point. */
    scanId: string;
    completedTime: number;
    score: number;
    issues: number;
    color: string;
    onRetry: () => void;
}

function DeltaChip({ delta }: { delta: number }) {
    const tone = delta > 0 ? 'var(--status-success)' : delta < 0 ? 'var(--status-error)' : 'var(--text-muted)';
    const Icon = delta > 0 ? ArrowUp : delta < 0 ? ArrowDown : Minus;
    return (
        <span
            className="sh-chip inline-flex items-center gap-1 rounded-full py-[3px] pl-1.5 pr-2.5 text-[11.5px] font-bold tabular-nums"
            style={{ color: tone, backgroundColor: `color-mix(in srgb, ${tone} 12%, transparent)` }}
        >
            <Icon size={13} strokeWidth={2.4} aria-hidden />
            {delta > 0 ? '+' : delta < 0 ? '−' : ''}{Math.abs(delta)} vs last scan
        </span>
    );
}

export default function ScoreHistory({ state, scanId, completedTime, score, issues, color, onRetry }: Props) {
    const points = useMemo(
        () => (state.status === 'ready' ? selectHistory(state.entries, { id: scanId, time: completedTime, score, issues }) : null),
        [state, scanId, completedTime, score, issues],
    );
    const delta = points ? scoreDelta(points) : null;
    // New data replays the entrance animation; an unchanged poll does not.
    const signature = points?.map(point => `${point.id}:${point.score}`).join('|');

    return (
        <div className="grid gap-2.5">
            <div className="flex min-h-6 items-center justify-between gap-2.5">
                <span className="text-xs font-semibold text-[var(--text-muted)]">Score history</span>
                {delta !== null && <DeltaChip delta={delta} />}
            </div>
            {points ? (
                <ScoreHistoryChart key={signature} points={points} color={color} />
            ) : state.status === 'error' ? (
                <div
                    className="flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-[var(--border-default)] text-center"
                    style={{ height: CHART_HEIGHT }}
                >
                    <p className="m-0 text-[12.5px] text-[var(--text-muted)]">Score history is unavailable right now.</p>
                    <button
                        type="button"
                        onClick={onRetry}
                        className="cursor-pointer rounded-lg border border-[var(--border-default)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
                    >
                        Try again
                    </button>
                </div>
            ) : (
                <div
                    className="animate-pulse rounded-xl bg-[var(--bg-elevated)]"
                    style={{ height: CHART_HEIGHT }}
                    aria-busy="true"
                    aria-label="Loading score history"
                />
            )}
        </div>
    );
}
