'use client';

import type { CSSProperties, KeyboardEvent } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock, SealCheck, ShieldWarning } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { timeAgo } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';
import { isNeverScanned } from '@/components/targets/target-insights';
import {
    FindingsCell,
    GradeBadge,
    NextStepLink,
    TargetActions,
    TargetCheckbox,
} from '@/components/targets/TargetCells';

export default function TargetGridCard({
    target,
    selected,
    active,
    fresh,
    index,
    onSelect,
    onOpen,
    onDelete,
}: {
    target: ApiTarget;
    selected: boolean;
    active: boolean;
    fresh: boolean;
    index: number;
    onSelect: (id: string) => void;
    onOpen: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const handleKeyDown = (e: KeyboardEvent<HTMLElement>) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(target.id);
        }
    };

    return (
        <article
            tabIndex={0}
            aria-label={target.host}
            onClick={() => onOpen(target.id)}
            onKeyDown={handleKeyDown}
            style={{ '--ptk-delay': `${Math.min(index, 8) * 45}ms` } as CSSProperties}
            className={`ptk-rise ${fresh ? 'ptk-fresh' : ''} group/row p-4 rounded-2xl border flex flex-col gap-3 cursor-pointer outline-none transition-[background-color,border-color,box-shadow] duration-[160ms] hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                selected || active
                    ? 'border-[var(--accent-primary)] bg-[var(--accent-subtle)]/40'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
            }`}
        >
            <div className="flex items-center gap-3 min-w-0">
                <TargetCheckbox checked={selected} label={`Select ${target.host}`} onChange={() => onSelect(target.id)} />
                <span className="flex-1 min-w-0 font-mono font-semibold text-sm text-[var(--text-primary)] truncate">
                    {target.host}
                </span>
                <GradeBadge target={target} />
            </div>

            <div className="flex items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
                <span className="inline-flex items-center gap-1.5">
                    {target.type ? <TypeBadge type={target.type} size="sm" /> : null}
                    {target.is_verified ? (
                        <span
                            title={target.verified_at ? `Ownership verified ${new Date(target.verified_at).toLocaleDateString()}` : 'Ownership verified'}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border bg-[var(--status-success-bg,rgba(34,197,94,0.12))] text-[var(--status-success)] border-[var(--status-success-border,rgba(34,197,94,0.25))]"
                        >
                            <SealCheck size={12} weight="fill" />
                            Verified
                        </span>
                    ) : (
                        <Link
                            href={`/dashboard/targets/${target.id}?tab=access&view=ownership`}
                            aria-label={`Verify ownership of ${target.host}`}
                            onClick={(e) => e.stopPropagation()}
                            onKeyDown={(e) => e.stopPropagation()}
                            className="group/verify relative inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold tracking-wide border bg-[var(--bg-elevated)] text-[var(--text-muted)] border-[var(--border-default)] no-underline transition-colors duration-150 hover:border-[var(--accent-primary)] hover:bg-[var(--accent-subtle)] hover:text-[var(--accent-primary)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-primary)]"
                        >
                            <ShieldWarning size={12} weight="bold" />
                            Not verified
                            <span
                                role="tooltip"
                                aria-hidden="true"
                                className="pointer-events-none absolute bottom-full left-0 z-30 mb-2 w-56 translate-y-1 rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] p-3 text-left normal-case tracking-normal opacity-0 shadow-lg transition-[opacity,transform] duration-150 ease-out group-hover/verify:translate-y-0 group-hover/verify:opacity-100 group-focus-visible/verify:translate-y-0 group-focus-visible/verify:opacity-100"
                            >
                                <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-[var(--text-primary)]">
                                    <ShieldWarning size={14} weight="fill" className="text-[var(--accent-primary)]" />
                                    Verify this target
                                </span>
                                <span className="block text-[11px] font-normal leading-snug text-[var(--text-secondary)]">
                                    Confirm you own {target.host} to mark it as verified.
                                </span>
                                <span className="mt-2 flex items-center gap-1 text-[11px] font-semibold text-[var(--accent-primary)]">
                                    Click to start verification <ArrowRight size={11} weight="bold" />
                                </span>
                            </span>
                        </Link>
                    )}
                </span>
                <span className="inline-flex items-center gap-1.5">
                    <Clock size={12} className="opacity-60" />
                    {isNeverScanned(target) ? 'Never scanned' : timeAgo(target.last_scanned_at)}
                </span>
            </div>

            {target.tags?.length > 0 && (
                <div className="flex items-center gap-1.5 flex-wrap">
                    {target.tags.map(tag => (
                        <span key={tag} className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] font-mono">
                            {tag}
                        </span>
                    ))}
                </div>
            )}

            <FindingsCell target={target} />

            <div className="mt-auto pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-3">
                <NextStepLink target={target} />
                <TargetActions target={target} stretch onDelete={onDelete} />
            </div>
        </article>
    );
}
