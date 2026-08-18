'use client';

import { Play, DownloadSimple as Download, Trash as Trash2 } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

export default function MultiSelectBar({
    selectedTargets,
    onDelete,
    onClear,
    onBulkScan,
    onExportCsv,
}: {
    selectedTargets: ApiTarget[];
    onDelete: () => void;
    onClear: () => void;
    onBulkScan: () => void;
    onExportCsv: () => void;
}) {
    const count = selectedTargets.length;
    if (count === 0) return null;

    return (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 mb-3.5 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] shadow-md animate-fadeUp">
            <div className="flex items-center gap-2.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                <span className="text-xs font-bold text-[var(--accent-primary-text)] font-mono">
                    {count} {count === 1 ? 'target' : 'targets'} selected for batch actions
                </span>
            </div>

            <div className="flex items-center gap-2 flex-wrap">
                <button
                    type="button"
                    onClick={onBulkScan}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-all cursor-pointer shadow-2xs"
                >
                    <Play size={12} weight="fill" />
                    <span>Scan Selected ({count})</span>
                </button>
                <button
                    type="button"
                    onClick={onExportCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                >
                    <Download size={12} />
                    <span>Export CSV</span>
                </button>
                <button
                    type="button"
                    onClick={onDelete}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-bg)]/80 transition-all cursor-pointer shadow-2xs"
                >
                    <Trash2 size={12} />
                    <span>Delete</span>
                </button>
                <button
                    type="button"
                    onClick={onClear}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer"
                >
                    Cancel (Esc)
                </button>
            </div>
        </div>
    );
}
