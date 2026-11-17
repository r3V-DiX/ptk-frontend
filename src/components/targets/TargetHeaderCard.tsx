'use client';

import type { CSSProperties } from 'react';
import Link from 'next/link';
import { Plus, UploadSimple as Upload, Play } from '@phosphor-icons/react';
import { useBumpKey } from '@/components/targets/hooks/useBumpKey';

const kbdClass =
    'hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10.5px] font-mono font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-default)] shadow-2xs';
const secondaryBtn =
    'group inline-flex items-center justify-center gap-2 h-9.5 px-3.5 sm:px-4 text-[13px] font-semibold rounded-xl border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] hover:border-[var(--accent-border)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] shadow-2xs transition-all duration-150 cursor-pointer no-underline whitespace-nowrap active:scale-[0.98]';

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
        <header className="ptk-rise flex flex-col sm:flex-row sm:items-center justify-between gap-4" style={{ '--ptk-delay': '0ms' } as CSSProperties}>
            <div className="min-w-0">
                <div className="flex items-center gap-2.5">
                    <h1 className="text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">Targets</h1>
                    {totalCount !== null && (
                        <span key={bump} className={`${bump > 0 ? 'ptk-bump' : ''} px-2.5 py-0.5 rounded-full text-xs font-mono font-semibold bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary-text)] shadow-2xs`}>
                            {totalCount}
                        </span>
                    )}
                </div>
                <p className="text-sm text-[var(--text-muted)] mt-1.5 mb-0 max-w-xl leading-relaxed">
                    Everything you monitor, in one place. Add a target first, then scan it when you are ready.
                </p>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
                <button type="button" onClick={onOpenBulk} title="Bulk CSV / Hostnames Import (B)" className={secondaryBtn}>
                    <Upload size={16} className="text-[var(--text-muted)] group-hover:text-[var(--text-primary)] transition-colors shrink-0" />
                    <span>Bulk Import</span>
                    <kbd className={kbdClass}>B</kbd>
                </button>
                {selectedCount > 0 ? (
                    <button type="button" onClick={onScanSelected} className={secondaryBtn}>
                        <Play size={13} weight="fill" className="ptk-icon-nudge text-[var(--accent-primary)] shrink-0" />
                        <span>Scan {selectedCount} selected</span>
                    </button>
                ) : (
                    <Link prefetch={false} href="/dashboard/scans/new" className={secondaryBtn}>
                        <Play size={13} weight="fill" className="ptk-icon-nudge text-[var(--accent-primary)] shrink-0" />
                        <span>Run Scan</span>
                    </Link>
                )}
                <button
                    type="button"
                    onClick={onOpenAdd}
                    title="Add Single Target Asset (N)"
                    className="group ptk-press inline-flex items-center justify-center gap-2 h-9.5 px-4 text-[13px] font-semibold rounded-xl border border-[var(--accent-primary)] bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] shadow-xs hover:shadow-[0_10px_24px_-8px_color-mix(in_srgb,var(--accent-primary)_70%,transparent)] transition-all duration-150 cursor-pointer whitespace-nowrap active:scale-[0.98]"
                >
                    <Plus size={15} weight="bold" className="ptk-icon-turn shrink-0" />
                    <span>Add Target</span>
                    <kbd className="hidden sm:inline-flex items-center px-1.5 py-0.5 rounded-md text-[10.5px] font-mono font-semibold bg-white/20 border border-white/20 text-[var(--text-inverse)]">N</kbd>
                </button>
            </div>
        </header>
    );
}
