'use client';

import type { ApiTarget, SortKey, SortDir, TabKey } from '@/app/dashboard/targets/shared';
import SortHeader from '@/components/targets/SortHeader';
import TargetRow from '@/components/targets/TargetRow';
import GroupRow from '@/components/targets/GroupRow';

export default function TargetTableView({
    sortedTargets,
    childrenByGroup,
    tab,
    sortKey,
    sortDir,
    onSort,
    selectedIds,
    expandedGroups,
    onToggleGroup,
    onToggleSelect,
    onRowClick,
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
    onToggleGroup: (id: string) => void;
    onToggleSelect: (id: string) => void;
    onRowClick: (id: string) => void;
    onDeleteTarget: (id: string) => void;
    isFilterActive: boolean;
    onClearFilters: () => void;
}) {
    return (
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
            <div className="overflow-x-auto min-w-0">
                <div className="min-w-[620px] md:min-w-0">
                    {/* Table header */}
                    <div className="tgt-tbl-hdr grid grid-cols-[40px_1fr_85px_140px_140px_120px] items-center gap-4 px-6 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                        <div />
                        <SortHeader label="Target Perimeter Scope" sortKey="host" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        <SortHeader label="Grade" sortKey="risk" currentSort={sortKey} currentDir={sortDir} onSort={onSort} />
                        <div className="tgt-col-findings"><SortHeader label="Open Findings" sortKey="findings" currentSort={sortKey} currentDir={sortDir} onSort={onSort} /></div>
                        <div className="tgt-col-lastscan"><SortHeader label="Last Audit" sortKey="lastScanned" currentSort={sortKey} currentDir={sortDir} onSort={onSort} /></div>
                        <span className="tgt-col-scans text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</span>
                    </div>

            {/* Table body */}
            <div className="divide-y divide-[var(--border-subtle)]">
                {tab === 'groups' ? (
                    sortedTargets.filter(t => t.is_group).map(group => (
                        <GroupRow
                            key={group.id}
                            group={group}
                            items={childrenByGroup[group.id] ?? []}
                            expanded={expandedGroups.has(group.id)}
                            onToggle={() => onToggleGroup(group.id)}
                            selected={selectedIds.has(group.id)}
                            onSelect={onToggleSelect}
                            onClick={onRowClick}
                            onSelectChild={onToggleSelect}
                            selectedIds={selectedIds}
                            onDeleteChild={onDeleteTarget}
                        />
                    ))
                ) : (
                    <>
                        {/* Groups first */}
                        {sortedTargets.filter(t => t.is_group).map(group => (
                            <GroupRow
                                key={group.id}
                                group={group}
                                items={childrenByGroup[group.id] ?? []}
                                expanded={expandedGroups.has(group.id)}
                                onToggle={() => onToggleGroup(group.id)}
                                selected={selectedIds.has(group.id)}
                                onSelect={onToggleSelect}
                                onClick={onRowClick}
                                onSelectChild={onToggleSelect}
                                selectedIds={selectedIds}
                                onDeleteChild={onDeleteTarget}
                            />
                        ))}
                        {/* Standalone targets */}
                        {sortedTargets.filter(t => !t.is_group && !t.parent_id).map(target => (
                            <TargetRow
                                key={target.id}
                                target={target}
                                selected={selectedIds.has(target.id)}
                                onSelect={onToggleSelect}
                                onClick={onRowClick}
                                onDelete={onDeleteTarget}
                            />
                        ))}
                    </>
                )}

                {/* No results */}
                {sortedTargets.length === 0 && isFilterActive && (
                    <div className="py-12 text-center">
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
            </div>
            </div>
        </div>
    );
}
