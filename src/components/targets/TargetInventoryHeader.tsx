'use client';

import type { RefObject } from 'react';
import QuickAddBar from '@/components/targets/QuickAddBar';
import { useBumpKey } from '@/components/targets/hooks/useBumpKey';

export default function TargetInventoryHeader({
    totalCount,
    quickAddHost,
    onQuickAddHostChange,
    onQuickAdd,
    quickAdding,
    quickAdded,
    quickAddError,
    quickAddRef,
    quickAddAttention,
}: {
    totalCount: number;
    quickAddHost: string;
    onQuickAddHostChange: (v: string) => void;
    onQuickAdd: () => void;
    quickAdding: boolean;
    quickAdded: boolean;
    quickAddError: string;
    quickAddRef: RefObject<HTMLInputElement | null>;
    quickAddAttention: number;
}) {
    const bump = useBumpKey(totalCount);

    return (
        <>
            <div className="flex items-center gap-2.5 px-4 sm:px-6 pt-4 pb-3.5 border-b border-[var(--border-default)]">
                <h2 className="m-0 text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">All Targets</h2>
                <span
                    key={bump}
                    className={`${bump > 0 ? 'ptk-bump' : ''} px-2 rounded-full text-[11px] font-mono font-semibold border bg-[var(--accent-subtle)] border-[var(--accent-border)] text-[var(--accent-primary-text)]`}
                >
                    {totalCount}
                </span>
            </div>
            <QuickAddBar
                value={quickAddHost}
                onChange={onQuickAddHostChange}
                onSubmit={onQuickAdd}
                pending={quickAdding}
                added={quickAdded}
                error={quickAddError}
                inputRef={quickAddRef}
                attentionKey={quickAddAttention}
            />
        </>
    );
}
