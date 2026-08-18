'use client';

import type { SortKey, SortDir } from '@/app/dashboard/targets/shared';

export default function SortHeader({
    label,
    sortKey,
    currentSort,
    currentDir,
    onSort,
}: {
    label: string;
    sortKey: SortKey;
    currentSort: SortKey;
    currentDir: SortDir;
    onSort: (k: SortKey) => void;
}) {
    const active = currentSort === sortKey;
    return (
        <button
            type="button"
            onClick={() => onSort(sortKey)}
            className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer select-none bg-transparent border-none p-0 ${
                active ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
        >
            <span>{label}</span>
            {active && (
                <span className="text-[9px]">{currentDir === 'asc' ? '▲' : '▼'}</span>
            )}
        </button>
    );
}
