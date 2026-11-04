'use client';

import { X } from '@phosphor-icons/react';
import { RISK_FILTER_LABELS } from '@/components/targets/target-insights';

type FilterKey = 'search' | 'type' | 'risk';

export default function FilterStatusRow({
    shown,
    total,
    search,
    typeFilter,
    riskFilter,
    onRemove,
    onClearAll,
}: {
    shown: number;
    total: number;
    search: string;
    typeFilter: string;
    riskFilter: string;
    onRemove: (key: FilterKey) => void;
    onClearAll: () => void;
}) {
    const tags: { key: FilterKey; label: string }[] = [];
    if (riskFilter) tags.push({ key: 'risk', label: RISK_FILTER_LABELS[riskFilter] ?? riskFilter });
    if (search.trim()) tags.push({ key: 'search', label: `Search: ${search.trim()}` });
    if (typeFilter) tags.push({ key: 'type', label: `Type: ${typeFilter}` });

    return (
        <div
            className="flex items-center gap-2.5 flex-wrap px-4 sm:px-6 pb-3 min-h-9 text-[13px] text-[var(--text-muted)]"
            aria-live="polite"
        >
            <span>
                Showing <b className="font-semibold text-[var(--text-primary)]">{shown}</b> of{' '}
                <b className="font-semibold text-[var(--text-primary)]">{total}</b> target{total === 1 ? '' : 's'}
            </span>
            {tags.map(tag => (
                <span
                    key={tag.key}
                    className="ptk-row-in inline-flex items-center gap-1.5 py-0.5 pl-3 pr-1 rounded-full bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-xs font-semibold text-[var(--accent-primary-text)] max-w-full"
                >
                    <span className="truncate max-w-56">{tag.label}</span>
                    <button
                        type="button"
                        onClick={() => onRemove(tag.key)}
                        aria-label={`Remove filter: ${tag.label}`}
                        className="group size-5 rounded-full flex items-center justify-center bg-transparent border-none cursor-pointer text-[var(--accent-primary-text)] hover:bg-[var(--accent-primary)]/15 transition-colors"
                    >
                        <X size={11} weight="bold" className="ptk-icon-turn" />
                    </button>
                </span>
            ))}
            {tags.length > 1 && (
                <button
                    type="button"
                    onClick={onClearAll}
                    className="text-xs font-semibold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none p-0"
                >
                    Clear all
                </button>
            )}
        </div>
    );
}
