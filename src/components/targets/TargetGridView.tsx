'use client';

import type { ApiTarget } from '@/app/dashboard/targets/shared';
import TargetGridCard from '@/components/targets/TargetGridCard';

export default function TargetGridView({
    sortedTargets,
    selectedIds,
    onToggleSelect,
    onRowClick,
    onDeleteTarget,
    isFilterActive,
    onClearFilters,
}: {
    sortedTargets: ApiTarget[];
    selectedIds: Set<string>;
    onToggleSelect: (id: string) => void;
    onRowClick: (id: string) => void;
    onDeleteTarget: (id: string) => void;
    isFilterActive: boolean;
    onClearFilters: () => void;
}) {
    return (
        <div className="w-full">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
                {sortedTargets.map(target => (
                    <TargetGridCard
                        key={target.id}
                        target={target}
                        selected={selectedIds.has(target.id)}
                        onSelect={onToggleSelect}
                        onClick={onRowClick}
                        onDelete={onDeleteTarget}
                    />
                ))}
            </div>

            {sortedTargets.length === 0 && isFilterActive && (
                <div className="py-12 text-center bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)]">
                    <p className="text-sm text-[var(--text-muted)] m-0">
                        No targets match your active filters
                    </p>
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
