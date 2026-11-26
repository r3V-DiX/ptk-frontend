'use client';
// src/features/scans/components/live/ScanCheckStep.tsx
// One check in the pipeline: queued, running, done, failed, timed out or not run.

import { Minus, Sparkles, TimerOff, X } from 'lucide-react';
import { pluralise } from '@/features/scans/lib/scan-metrics';
import type { CheckState, LiveCheck } from '@/features/scans/lib/scan-live';

const STATE_LABEL: Record<CheckState, string> = {
    queued: 'Queued',
    running: 'Running now',
    done: 'Done',
    failed: 'Could not run',
    timed_out: 'Timed out',
    skipped: 'Not run',
};

function StateIcon({ state, index, internal }: { state: CheckState; index: number; internal: boolean }) {
    if (state === 'running') return <i className="sr-step-orb" aria-hidden />;
    if (internal && state === 'queued') return <Sparkles size={15} aria-hidden />;
    switch (state) {
        case 'done':
            return (
                <svg viewBox="0 0 24 24" className="size-4 fill-none stroke-current stroke-[2.4]" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                    <path className="sr-step-tick" d="M5 12l5 5L19 7" />
                </svg>
            );
        case 'failed': return <X size={16} strokeWidth={2.4} aria-hidden />;
        case 'timed_out': return <TimerOff size={16} strokeWidth={2.2} aria-hidden />;
        case 'skipped': return <Minus size={16} strokeWidth={2.4} aria-hidden />;
        default: return <b className="font-mono">{index + 1}</b>;
    }
}

// Neutral tiles with a hairline border; only the glyph carries the state, so nothing competes with the findings count.
const TILE_CLASS: Record<CheckState, string> = {
    queued: 'text-[var(--text-faint)] border-[var(--border-subtle)] bg-transparent',
    skipped: 'text-[var(--text-faint)] border-[var(--border-subtle)] bg-transparent',
    running: 'text-[var(--accent-primary)] border-[color-mix(in_srgb,var(--accent-primary)_30%,var(--border-subtle))] bg-[var(--bg-card)]',
    done: 'text-[var(--accent-primary)] border-[var(--border-default)] bg-[var(--bg-card)]',
    failed: 'text-[var(--status-error)] border-[color-mix(in_srgb,var(--status-error)_30%,var(--border-subtle))] bg-[var(--bg-card)]',
    timed_out: 'text-[var(--status-error)] border-[color-mix(in_srgb,var(--status-error)_30%,var(--border-subtle))] bg-[var(--bg-card)]',
};

export default function ScanCheckStep({ check, index }: { check: LiveCheck; index: number }) {
    const { state } = check;
    const hasFindings = check.findings > 0;
    const showResult = state === 'done' && !check.internal;
    return (
        <li
            data-state={state}
            className="sr-step grid min-h-[3.75rem] grid-cols-[auto_minmax(0,1fr)] items-center gap-3 rounded-xl border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] px-3.5 py-2.5"
        >
            <span className={`sr-step-tile relative grid size-[30px] place-items-center ${state === 'running' ? 'rounded-full' : 'rounded-[10px]'} border text-xs font-bold ${TILE_CLASS[state]}`}>
                <StateIcon state={state} index={index} internal={Boolean(check.internal)} />
            </span>
            <div className="grid min-w-0 gap-px">
                <b title={check.name} className="truncate text-[13px] font-semibold leading-snug text-[var(--text-primary)]">
                    {check.name}
                </b>
                <small className={`flex items-center gap-1.5 truncate text-xs ${state === 'running' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                    {STATE_LABEL[state]}
                    {showResult && (
                        <span className="sr-step-badge inline-flex items-center gap-1.5 text-[var(--text-secondary)]">
                            <i aria-hidden className="size-[3px] rounded-full bg-[var(--border-strong)]" />
                            {hasFindings && <i aria-hidden className="size-[5px] rounded-full bg-[var(--sev-high)]" />}
                            {hasFindings ? pluralise(check.findings, 'finding') : 'Clear'}
                        </span>
                    )}
                </small>
            </div>
            <span className="sr-only">
                {check.name}: {STATE_LABEL[state]}
                {state === 'done' ? `, ${hasFindings ? pluralise(check.findings, 'finding') : 'no findings'}` : ''}
            </span>
        </li>
    );
}
