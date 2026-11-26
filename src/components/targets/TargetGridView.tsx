'use client';

import type { ApiTarget } from '@/app/dashboard/targets/shared';
import TargetGridCard from '@/components/targets/TargetGridCard';

export default function TargetGridView({
    sortedTargets,
    selectedIds,
    activeId,
    freshIds,
    onToggleSelect,
    onOpenTarget,
    onDeleteTarget,
    isFilterActive,
    onClearFilters,
}: {
    sortedTargets: ApiTarget[];
    selectedIds: Set<string>;
    activeId: string | null;
    freshIds: Set<string>;
    onToggleSelect: (id: string) => void;
    onOpenTarget: (id: string) => void;
    onDeleteTarget: (id: string) => void;
    isFilterActive: boolean;
    onClearFilters: () => void;
}) {
    return (
        <div className="w-full px-4 sm:px-6 pt-2 pb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                {sortedTargets.map((target, i) => (
                    <TargetGridCard
                        key={target.id}
                        target={target}
                        index={i}
                        selected={selectedIds.has(target.id)}
                        active={activeId === target.id}
                        fresh={freshIds.has(target.id)}
                        onSelect={onToggleSelect}
                        onOpen={onOpenTarget}
                        onDelete={onDeleteTarget}
                    />
                ))}
            </div>

            {sortedTargets.length === 0 && isFilterActive && (
                <div className="py-12 text-center rounded-2xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elevated)]">
                    <p className="text-sm text-[var(--text-muted)] m-0">No targets match your active filters</p>
                    <button
                        type="button"
                        onClick={onClearFilters}
                        className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                    >
                        Clear all filters
                    </button>
                </div>
            )}
        </div>
    );
}
