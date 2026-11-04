'use client';

import type { CSSProperties, KeyboardEvent } from 'react';
import { Clock } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { timeAgo } from '@/app/dashboard/targets/shared';
import TypeBadge from '@/components/targets/TypeBadge';
import { isNeverScanned } from '@/components/targets/target-insights';
import {
    FindingsCell,
    GradeBadge,
    NextStepLink,
    TARGET_GRID_COLS,
    TargetActions,
    TargetCheckbox,
} from '@/components/targets/TargetCells';

export default function TargetRow({
    target,
    selected,
    active = false,
    fresh = false,
    index = 0,
    onSelect,
    onOpen,
    onDelete,
}: {
    target: ApiTarget;
    selected: boolean;
    active?: boolean;
    fresh?: boolean;
    index?: number;
    onSelect: (id: string) => void;
    onOpen: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpen(target.id);
        }
    };

    return (
        <div
            role="row"
            tabIndex={0}
            aria-label={target.host}
            onClick={() => onOpen(target.id)}
            onKeyDown={handleKeyDown}
            style={{ '--ptk-delay': `${Math.min(index, 8) * 45}ms` } as CSSProperties}
            className={`ptk-rise ${fresh ? 'ptk-fresh' : ''} group/row relative ${TARGET_GRID_COLS} grid items-center gap-4 px-6 py-3.5 border-b border-[var(--border-subtle)] transition-colors duration-[160ms] cursor-pointer outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                active ? 'bg-[var(--accent-subtle)]' : selected ? 'bg-[var(--accent-subtle)]/50' : 'hover:bg-[var(--bg-elevated)]'
            }`}
        >
            <span
                aria-hidden="true"
                className={`absolute left-0 top-2.5 bottom-2.5 w-[3px] rounded-full bg-[var(--accent-primary)] transition-opacity duration-200 ${active || selected ? 'opacity-100' : 'opacity-0'}`}
            />
            <div role="cell" className="flex items-center justify-center">
                <TargetCheckbox checked={selected} label={`Select ${target.host}`} onChange={() => onSelect(target.id)} />
            </div>

            <div role="cell" className="min-w-0">
                <div className="flex items-center gap-2 min-w-0">
                    <span className="text-sm sm:text-[14.5px] font-semibold font-mono text-[var(--text-primary)] truncate">
                        {target.host}
                    </span>
                    {target.type && <TypeBadge type={target.type} size="sm" />}
                </div>
                {target.name && (
                    <div className="text-xs text-[var(--text-muted)] truncate mt-0.5">{target.name}</div>
                )}
            </div>

            <div role="cell"><GradeBadge target={target} /></div>

            <div role="cell"><FindingsCell target={target} /></div>

            <div role="cell" className="hidden xl:flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock size={13} className="opacity-60 flex-shrink-0" />
                <span className="truncate">{isNeverScanned(target) ? 'Never scanned' : timeAgo(target.last_scanned_at)}</span>
            </div>

            <div role="cell" className="min-w-0"><NextStepLink target={target} /></div>

            <div role="cell"><TargetActions target={target} onDelete={onDelete} /></div>
        </div>
    );
}
