'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Plus, UploadSimple as Upload, Play } from '@phosphor-icons/react';
import { useBumpKey } from '@/components/targets/hooks/useBumpKey';

const kbdClass =
    'hidden sm:inline-block px-1 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]';
const secondaryBtn =
    'group inline-flex items-center justify-center gap-1.5 h-9 px-3.5 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] text-[var(--text-primary)] transition-colors duration-200 cursor-pointer no-underline whitespace-nowrap';

export default function TargetHeaderCard({
    totalCount,
    onOpenAdd,
    onOpenBulk,
    selectedCount,
    onScanSelected,
}: {
    /** Hidden until the list has loaded. */
    totalCount: number | null;
    onOpenAdd: () => void;
    onOpenBulk: () => void;
    selectedCount: number;
    onScanSelected: () => void;
}) {
    const bump = useBumpKey(totalCount);

    return (
        <header className="ptk-rise flex flex-col sm:flex-row sm:items-end justify-between gap-4" style={{ '--ptk-delay': '0ms' } as CSSProperties}>
            <div className="min-w-0">
                <div className="flex items-center gap-3">
                    <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">Targets</h1>
                    {totalCount !== null && (
                        <span key={bump} className={`${bump > 0 ? 'ptk-bump' : ''} px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)]`}>
                            {totalCount}
                        </span>
                    )}
                </div>
                <p className="text-sm text-[var(--text-muted)] mt-1.5 mb-0 max-w-xl">
                    Everything you monitor, in one place. Add a target first, then scan it when you are ready.
                </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
                <button type="button" onClick={onOpenBulk} title="Bulk CSV / Hostnames Import (B)" className={secondaryBtn}>
                    <Upload size={14} />
                    <span>Bulk Import</span>
                    <kbd className={kbdClass}>B</kbd>
                </button>
                {selectedCount > 0 ? (
                    <button type="button" onClick={onScanSelected} className={secondaryBtn}>
                        <Play size={12} weight="fill" className="ptk-icon-nudge" />
                        <span>Scan {selectedCount} selected</span>
                    </button>
                ) : (
                    <Link prefetch={false} href="/dashboard/scans/new" className={secondaryBtn}>
                        <Play size={12} weight="fill" className="ptk-icon-nudge" />
                        <span>Run Scan</span>
                    </Link>
                )}
                <button
                    type="button"
                    onClick={onOpenAdd}
                    title="Add Single Target Asset (N)"
                    className="group ptk-press inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-semibold rounded-lg border border-[var(--accent-primary)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-[background-color,transform] duration-[160ms] cursor-pointer whitespace-nowrap"
                >
                    <Plus size={13} weight="bold" className="ptk-icon-turn" />
                    <span>Add Target</span>
                    <kbd className="hidden sm:inline-block px-1 rounded text-[9px] font-mono bg-white/20 text-[var(--text-inverse)]">N</kbd>
                </button>
            </div>
        </header>
    );
}
