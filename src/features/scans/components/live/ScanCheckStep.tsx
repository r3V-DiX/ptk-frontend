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
    if (internal && (state === 'queued' || state === 'running')) return <Sparkles size={15} aria-hidden />;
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

const TILE_CLASS: Record<CheckState, string> = {
    queued: 'text-[var(--text-faint)] bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)]',
    skipped: 'text-[var(--text-faint)] bg-[color-mix(in_srgb,var(--text-primary)_6%,transparent)]',
    running: 'text-[var(--accent-primary)] bg-[var(--accent-subtle)]',
    done: 'text-[var(--status-success)] bg-[color-mix(in_srgb,var(--status-success)_12%,var(--bg-card))]',
    failed: 'text-[var(--status-error)] bg-[color-mix(in_srgb,var(--status-error)_12%,var(--bg-card))]',
    timed_out: 'text-[var(--status-error)] bg-[color-mix(in_srgb,var(--status-error)_12%,var(--bg-card))]',
};

export default function ScanCheckStep({ check, index }: { check: LiveCheck; index: number }) {
    const { state } = check;
    const hasFindings = check.findings > 0;
    return (
        <li
            data-state={state}
            className="sr-step grid min-h-[6.75rem] content-start gap-2.5 rounded-[13px] border-[1.5px] border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5"
        >
            <span className={`sr-step-tile relative grid size-[30px] place-items-center rounded-[10px] text-xs font-bold ${TILE_CLASS[state]}`}>
                <StateIcon state={state} index={index} internal={Boolean(check.internal)} />
                {state === 'running' && <i className="sr-step-spinner" aria-hidden />}
            </span>
            {state === 'done' && !check.internal && (
                <span
                    className={`sr-step-badge absolute right-3 top-3 rounded-full px-2 py-px text-[11px] font-bold ${
                        hasFindings
                            ? 'bg-[color-mix(in_srgb,var(--sev-high)_12%,transparent)] text-[var(--sev-high)]'
                            : 'bg-[color-mix(in_srgb,var(--status-success)_11%,transparent)] text-[var(--status-success)]'
                    }`}
                >
                    {hasFindings ? pluralise(check.findings, 'finding') : 'Clear'}
                </span>
            )}
            <div className="grid min-w-0 gap-0.5">
                <b title={check.name} className="line-clamp-2 break-words text-[13px] font-semibold leading-snug text-[var(--text-primary)]">
                    {check.name}
                </b>
                <small className={`text-xs ${state === 'running' ? 'text-[var(--accent-primary)]' : 'text-[var(--text-muted)]'}`}>
                    {STATE_LABEL[state]}
                </small>
            </div>
            {state === 'running' && (
                <div className="h-[3px] overflow-hidden rounded-sm bg-[var(--border-subtle)]" aria-hidden>
                    <i className="sr-loader-bar block h-full w-2/5 rounded-sm bg-[var(--accent-primary)]" />
                </div>
            )}
            <span className="sr-only">
                {check.name}: {STATE_LABEL[state]}
                {state === 'done' ? `, ${hasFindings ? pluralise(check.findings, 'finding') : 'no findings'}` : ''}
            </span>
        </li>
    );
}
