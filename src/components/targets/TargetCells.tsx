'use client';

import { useEffect, useRef } from 'react';
import Link from 'next/link';
import { ArrowRight, Play, TreeStructure as Network, Trash as Trash2 } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { scoreToGrade } from '@/app/dashboard/targets/shared';
import SeverityBar from '@/components/targets/SeverityBar';
import { getNextStep, isNeverScanned } from '@/components/targets/target-insights';

/** Table columns; the Last audit column only appears from xl up. */
export const TARGET_GRID_COLS =
    'grid-cols-[40px_minmax(190px,1.5fr)_56px_minmax(140px,1fr)_minmax(140px,1fr)_168px] xl:grid-cols-[40px_minmax(190px,1.5fr)_56px_minmax(140px,1fr)_100px_minmax(140px,1fr)_168px]';

export function TargetCheckbox({
    checked,
    indeterminate = false,
    label,
    onChange,
}: {
    checked: boolean;
    indeterminate?: boolean;
    label: string;
    onChange: () => void;
}) {
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (inputRef.current) inputRef.current.indeterminate = indeterminate;
    }, [indeterminate]);

    return (
        <label className="relative inline-grid size-5 cursor-pointer" onClick={e => e.stopPropagation()}>
            <input
                ref={inputRef}
                type="checkbox"
                checked={checked}
                onChange={onChange}
                aria-label={label}
                className="peer absolute inset-0 m-0 opacity-0 cursor-pointer"
            />
            <span
                className={`size-5 rounded-md border grid place-items-center transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[var(--accent-primary)] ${
                    checked || indeterminate
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-[var(--text-inverse)]'
                        : 'bg-[var(--bg-elevated)] border-[var(--border-strong)] peer-hover:border-[var(--accent-primary)]'
                }`}
            >
                {indeterminate ? (
                    <span className="h-0.5 w-2.5 rounded-sm bg-current" />
                ) : checked && (
                    <svg width="11" height="11" viewBox="0 0 10 10" fill="none" aria-hidden="true">
                        <path className="ptk-check-draw" d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                    </svg>
                )}
            </span>
        </label>
    );
}

export function GradeBadge({ target, size = 'md' }: { target: ApiTarget; size?: 'md' | 'lg' }) {
    const score = target.stats?.score != null ? Math.round(target.stats.score) : null;
    const info = score != null ? scoreToGrade(score) : null;
    const dim = size === 'lg' ? 'size-11 text-lg' : 'size-9 text-sm';
    if (!info || score == null) {
        return (
            <span
                className={`${dim} rounded-full grid place-items-center font-bold shrink-0 border border-dashed border-[var(--border-strong)] bg-[var(--bg-elevated)] text-[var(--text-muted)]`}
                title="Not scanned yet"
                aria-label="Not scanned yet"
            >
                –
            </span>
        );
    }
    const R = 15.5;
    const C = 2 * Math.PI * R;
    const pct = Math.max(0, Math.min(100, score)) / 100;
    return (
        <span
            className={`${dim} relative grid place-items-center shrink-0 rounded-full bg-[var(--bg-card)] font-semibold tracking-tight text-[var(--text-primary)]`}
            title={`Grade ${info.grade} · score ${score}/100`}
            aria-label={`Grade ${info.grade}, score ${score} out of 100`}
        >
            <svg viewBox="0 0 36 36" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r={R} fill="none" strokeWidth="2" stroke="var(--border-subtle)" />
                <circle
                    cx="18"
                    cy="18"
                    r={R}
                    fill="none"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    stroke={info.color}
                    strokeDasharray={`${C * pct} ${C}`}
                />
            </svg>
            <span className="relative leading-none">{info.grade}</span>
        </span>
    );
}

export function FindingsCell({ target }: { target: ApiTarget }) {
    if (isNeverScanned(target)) {
        return <span className="text-xs text-[var(--text-muted)]">No scan data yet</span>;
    }
    const sev = target.stats?.open_by_severity;
    return (
        <SeverityBar crit={sev?.critical ?? 0} high={sev?.high ?? 0} med={sev?.medium ?? 0} low={sev?.low ?? 0} info={sev?.info ?? 0} />
    );
}

export function NextStepLink({ target }: { target: ApiTarget }) {
    const step = getNextStep(target);
    if (!step) return <span className="text-sm text-[var(--text-muted)]" aria-label="No next step">–</span>;
    const urgent = step.kind === 'findings';
    return (
        <Link
            prefetch={false}
            href={step.href}
            onClick={e => e.stopPropagation()}
            className={`group inline-flex items-center gap-1.5 px-2.5 py-1 -ml-2.5 rounded-lg text-[13px] font-semibold no-underline transition-colors duration-200 ${
                urgent
                    ? 'text-[var(--sev-critical-text)] hover:bg-[var(--sev-critical-bg)]'
                    : 'text-[var(--accent-primary-text)] hover:bg-[var(--accent-subtle)]'
            }`}
        >
            <span className="truncate">{step.label}</span>
            <ArrowRight size={13} weight="bold" className="ptk-icon-nudge shrink-0" />
        </Link>
    );
}

const iconBtn =
    'group size-8 grid place-items-center rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] text-[var(--text-secondary)] transition-colors duration-200 cursor-pointer';

export function TargetActions({
    target,
    stretch = false,
    onDelete,
}: {
    target: ApiTarget;
    stretch?: boolean;
    onDelete: (id: string) => void;
}) {
    return (
        <div
            className={`flex items-center gap-1.5 ${stretch ? '' : 'justify-end'}`}
            onClick={e => e.stopPropagation()}
        >
            <Link
                prefetch={false}
                href={`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`}
                aria-label={`Run quick scan on ${target.host}`}
                className={`group inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold no-underline bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:border-[var(--accent-primary)] hover:text-[var(--text-inverse)] transition-colors duration-200 ${stretch ? 'flex-1' : ''}`}
            >
                <Play size={11} weight="fill" className="ptk-icon-nudge" />
                <span>Scan</span>
            </Link>
            <Link
                prefetch={false}
                href={`/dashboard/graph?target=${encodeURIComponent(target.id)}`}
                aria-label={`Explore ${target.host} in Threat Graph`}
                title="Threat Graph"
                className={`${iconBtn} no-underline hover:text-[var(--accent-primary-text)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)]`}
            >
                <Network size={14} />
            </Link>
            <button
                type="button"
                onClick={() => onDelete(target.id)}
                aria-label={`Delete ${target.host}`}
                title="Delete"
                className={`${iconBtn} hover:bg-[var(--sev-critical)] hover:border-[var(--sev-critical)] hover:text-white`}
            >
                <Trash2 size={14} />
            </button>
        </div>
    );
}
