'use client';

import type { CSSProperties, KeyboardEvent } from 'react';
import { CaretRight as ChevronRight, Clock } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';
import { timeAgo } from '@/app/dashboard/targets/shared';
import SeverityBar from '@/components/targets/SeverityBar';
import TargetRow from '@/components/targets/TargetRow';
import { isNeverScanned } from '@/components/targets/target-insights';
import { GradeBadge, TARGET_GRID_COLS, TargetCheckbox } from '@/components/targets/TargetCells';

export default function GroupRow({
    group,
    items,
    expanded,
    onToggle,
    selected,
    onSelect,
    onClick,
    onSelectChild,
    selectedIds,
    activeId,
    freshIds,
    index = 0,
    onOpenChild,
    onDeleteChild,
}: {
    group: ApiTarget;
    items: ApiTarget[];
    expanded: boolean;
    onToggle: () => void;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onSelectChild: (id: string) => void;
    selectedIds: Set<string>;
    activeId: string | null;
    freshIds: Set<string>;
    index?: number;
    onOpenChild: (id: string) => void;
    onDeleteChild: (id: string) => void;
}) {
    const childCount = items.length || group.stats?.child_count || 0;
    const sev = group.stats?.open_by_severity;

    const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
        if (e.target !== e.currentTarget) return;
        if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onClick(group.id);
        }
    };

    return (
        <>
            <div
                role="row"
                tabIndex={0}
                    aria-label={`${group.host}, group`}
                onClick={() => onClick(group.id)}
                onKeyDown={handleKeyDown}
                style={{ '--ptk-i': Math.min(index, 6) } as CSSProperties}
                className={`ptk-row-in ${TARGET_GRID_COLS} grid items-center gap-4 px-6 py-3.5 border-b border-[var(--border-subtle)] transition-colors duration-200 cursor-pointer outline-none focus-visible:bg-[var(--bg-elevated)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[var(--accent-primary)] ${
                    selected
                        ? 'bg-[var(--accent-subtle)]/50 shadow-[inset_3px_0_0_var(--accent-primary)]'
                        : 'hover:bg-[var(--bg-elevated)]'
                }`}
            >
                <div role="cell" className="flex items-center justify-center">
                    <TargetCheckbox checked={selected} label={`Select ${group.host}`} onChange={() => onSelect(group.id)} />
                </div>

                <div role="cell" className="flex items-center gap-2.5 min-w-0">
                    <button
                        type="button"
                        onClick={e => { e.stopPropagation(); onToggle(); }}
                        aria-expanded={expanded}
                        aria-label={`${expanded ? 'Collapse' : 'Expand'} ${group.host}`}
                        className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer bg-transparent border-none"
                    >
                        <ChevronRight
                            size={16}
                            className="transition-transform duration-200"
                            style={{ transform: expanded ? 'rotate(90deg)' : undefined }}
                        />
                    </button>
                    <span className="text-sm sm:text-[15px] font-bold font-mono text-[var(--text-primary)] truncate">
                        {group.host}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[10px] font-mono font-bold flex-shrink-0">
                        GROUP
                    </span>
                    <span className="text-xs text-[var(--text-muted)] flex-shrink-0">
                        {childCount} {childCount === 1 ? 'asset' : 'assets'}
                    </span>
                </div>

                <div role="cell"><GradeBadge target={group} /></div>

                <div role="cell">
                    {isNeverScanned(group)
                        ? <span className="text-xs text-[var(--text-muted)]">No scan data yet</span>
                        : <SeverityBar crit={sev?.critical ?? 0} high={sev?.high ?? 0} med={sev?.medium ?? 0} low={sev?.low ?? 0} />}
                </div>

                <div role="cell" className="hidden xl:flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Clock size={13} className="opacity-60 flex-shrink-0" />
                    <span className="truncate">{isNeverScanned(group) ? 'Never scanned' : timeAgo(group.last_scanned_at)}</span>
                </div>

                <div role="cell" />

                <div role="cell" className="flex justify-end">
                    <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
                        {group.stats?.total_scans ?? 0} {(group.stats?.total_scans ?? 0) === 1 ? 'scan' : 'scans'}
                    </span>
                </div>
            </div>

            {expanded && items.map(child => (
                <div key={child.id} className="pl-6 bg-[var(--bg-elevated)]/30">
                    <TargetRow
                        target={child}
                        selected={selectedIds.has(child.id)}
                        active={activeId === child.id}
                        fresh={freshIds.has(child.id)}
                        onSelect={onSelectChild}
                        onOpen={onOpenChild}
                        onDelete={onDeleteChild}
                    />
                </div>
            ))}
        </>
    );
}
