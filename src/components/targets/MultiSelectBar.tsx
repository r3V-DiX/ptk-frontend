'use client';

import { Play, DownloadSimple as Download, Trash as Trash2, X } from '@phosphor-icons/react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

const btn =
    'group inline-flex items-center gap-1.5 h-8 px-3 rounded-lg text-[13px] font-semibold text-white bg-white/10 hover:bg-white/20 border-none cursor-pointer transition-colors duration-200';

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
        <div
            role="region"
            aria-label="Selected targets"
            style={{ zIndex: 'var(--z-sidebar)' }}
            className="ptk-bar-rise fixed left-1/2 bottom-6 max-w-[calc(100vw-24px)] flex flex-wrap items-center justify-center gap-2 py-2.5 pl-4 pr-2.5 rounded-2xl bg-[#1b2236] text-white shadow-xl"
        >
            <span className="mr-1.5 text-[13px] font-semibold" aria-live="polite">
                {count} selected
            </span>
            <button type="button" onClick={onBulkScan} className={`${btn} !bg-[var(--accent-primary)] hover:!bg-[var(--accent-primary-hover)]`}>
                <Play size={11} weight="fill" className="ptk-icon-nudge" />
                <span>Scan</span>
            </button>
            <button type="button" onClick={onExportCsv} className={btn}>
                <Download size={13} />
                <span>Export CSV</span>
            </button>
            <button type="button" onClick={onDelete} className={`${btn} hover:!bg-[var(--sev-critical)]`}>
                <Trash2 size={13} />
                <span>Delete</span>
            </button>
            <button
                type="button"
                onClick={onClear}
                aria-label="Clear selection (Esc)"
                title="Clear selection (Esc)"
                className="group size-8 grid place-items-center rounded-lg bg-transparent hover:bg-white/10 text-white border-none cursor-pointer transition-colors duration-200"
            >
                <X size={14} className="ptk-icon-turn" />
            </button>
        </div>
    );
}
