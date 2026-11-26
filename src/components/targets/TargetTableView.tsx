'use client';

import type { ApiTarget, SortKey, SortDir, TabKey } from '@/app/dashboard/targets/shared';
import SortHeader from '@/components/targets/SortHeader';
import TargetRow from '@/components/targets/TargetRow';
import GroupRow from '@/components/targets/GroupRow';
import { TARGET_GRID_COLS, TargetCheckbox } from '@/components/targets/TargetCells';

export default function TargetTableView({
    sortedTargets,
    childrenByGroup,
    tab,
    sortKey,
    sortDir,
    onSort,
    selectedIds,
    expandedGroups,
    activeId,
    freshIds,
    onToggleGroup,
    onToggleSelect,
    onToggleAll,
    onGroupClick,
    onOpenTarget,
    onDeleteTarget,
    isFilterActive,
    onClearFilters,
}: {
    sortedTargets: ApiTarget[];
    childrenByGroup: Record<string, ApiTarget[]>;
    tab: TabKey;
    sortKey: SortKey;
    sortDir: SortDir;
    onSort: (k: SortKey) => void;
    selectedIds: Set<string>;
    expandedGroups: Set<string>;
    activeId: string | null;
    freshIds: Set<string>;
    onToggleGroup: (id: string) => void;
    onToggleSelect: (id: string) => void;
    onToggleAll: (ids: string[], checked: boolean) => void;
    onGroupClick: (id: string) => void;
    onOpenTarget: (id: string) => void;
    onDeleteTarget: (id: string) => void;
    isFilterActive: boolean;
    onClearFilters: () => void;
}) {
    const groups = sortedTargets.filter(t => t.is_group);
    const standalone = tab === 'groups' ? [] : sortedTargets.filter(t => !t.is_group && !t.parent_id);
    const rowIds = sortedTargets.map(t => t.id);
    const selectedCount = rowIds.filter(id => selectedIds.has(id)).length;
    const allSelected = rowIds.length > 0 && selectedCount === rowIds.length;
    const ariaSort = (k: SortKey) => (sortKey === k ? (sortDir === 'asc' ? 'ascending' : 'descending') : 'none');

    return (
        <div className="overflow-x-auto min-w-0 border-t border-[var(--border-default)]">
            <div role="table" aria-label="Targets" className="min-w-[820px] xl:min-w-[1000px]">
                <div role="rowgroup">
                    <div
                        role="row"
                        className={`${TARGET_GRID_COLS} grid items-center gap-4 px-6 py-2.5 bg-[var(--bg-elevated)]`}
                    >
                        <div role="columnheader" className="flex items-center justify-center">
                            <TargetCheckbox
                                checked={allSelected}
                                indeterminate={selectedCount > 0 && !allSelected}
                                label="Select all shown targets"
                                onChange={() => onToggleAll(rowIds, !allSelected)}
                            />
                        </div>
                        <div role="columnheader" aria-sort={ariaSort('host')}>
                            <SortHeader label="Target" sortKey="host" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        </div>
                        <div role="columnheader" aria-sort={ariaSort('risk')}>
                            <SortHeader label="Grade" sortKey="risk" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        </div>
                        <div role="columnheader" aria-sort={ariaSort('findings')}>
                            <SortHeader label="Findings" sortKey="findings" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        </div>
                        <div role="columnheader" aria-sort={ariaSort('lastScanned')} className="hidden xl:block">
                            <SortHeader label="Last scan" sortKey="lastScanned" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        </div>
                        <div role="columnheader" className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider">Next step</div>
                        <div role="columnheader" className="text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</div>
                    </div>
                </div>

                <div role="rowgroup">
                    {groups.map((group, i) => (
                        <GroupRow
                            key={group.id}
                            group={group}
                            index={i}
                            items={childrenByGroup[group.id] ?? []}
                            expanded={expandedGroups.has(group.id)}
                            onToggle={() => onToggleGroup(group.id)}
                            selected={selectedIds.has(group.id)}
                            onSelect={onToggleSelect}
                            onClick={onGroupClick}
                            onSelectChild={onToggleSelect}
                            selectedIds={selectedIds}
                            activeId={activeId}
                            freshIds={freshIds}
                            onOpenChild={onOpenTarget}
                            onDeleteChild={onDeleteTarget}
                        />
                    ))}
                    {standalone.map((target, i) => (
                        <TargetRow
                            key={target.id}
                            target={target}
                            index={groups.length + i}
                            selected={selectedIds.has(target.id)}
                            active={activeId === target.id}
                            fresh={freshIds.has(target.id)}
                            onSelect={onToggleSelect}
                            onOpen={onOpenTarget}
                            onDelete={onDeleteTarget}
                        />
                    ))}
                </div>
            </div>

            {sortedTargets.length === 0 && isFilterActive && (
                <div className="py-12 text-center">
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
