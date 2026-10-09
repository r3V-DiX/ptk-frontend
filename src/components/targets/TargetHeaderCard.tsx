'use client';

import { useRouter } from 'next/navigation';
import { Crosshair, Plus, UploadSimple as Upload, Play, Globe } from '@phosphor-icons/react';
import type { ApiTarget, TabKey } from '@/app/dashboard/targets/shared';

export default function TargetHeaderCard({
    targets,
    groupsCount,
    tab,
    onTabChange,
    onOpenAdd,
    onOpenBulk,
    quickAddHost,
    onQuickAddHostChange,
    onQuickAdd,
    quickAdding,
    quickAddError,
}: {
    targets: ApiTarget[];
    groupsCount: number;
    tab: TabKey;
    onTabChange: (tab: TabKey) => void;
    onOpenAdd: () => void;
    onOpenBulk: () => void;
    quickAddHost: string;
    onQuickAddHostChange: (v: string) => void;
    onQuickAdd: () => void;
    quickAdding: boolean;
    quickAddError: string;
}) {
    const router = useRouter();

    return (
        <div className="w-full rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs">
            {/* Upper Row: Title + Status + Action CTAs */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 sm:gap-4 mb-3 sm:mb-3.5">
                <div className="flex items-center gap-3 min-w-0">
                    <div className="size-8 rounded-lg bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center justify-center shrink-0">
                        <Crosshair size={16} weight="bold" />
                    </div>
                    <div className="min-w-0">
                        <div className="flex items-center gap-2.5 flex-wrap">
                            <h1 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                                Target Inventory &amp; Perimeter Scopes
                            </h1>
                            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                                <span className="size-1.5 rounded-full bg-indigo-500" />
                                {targets.length} Total Asset{targets.length !== 1 ? 's' : ''}
                            </span>
                        </div>
                        <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 truncate hidden sm:block">
                            Continuous attack surface tracking, apex domains, CIDR subnets, and active vulnerability boundaries.
                        </p>
                    </div>
                </div>

                {/* Actions Group */}
                <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto flex-wrap sm:flex-nowrap">
                    <button
                        type="button"
                        onClick={onOpenBulk}
                        title="Bulk CSV / Hostnames Import (B)"
                        className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Upload size={13} />
                        <span>Bulk Import</span>
                        <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">B</kbd>
                    </button>
                    <button
                        type="button"
                        onClick={onOpenAdd}
                        title="Add Single Target Asset (N)"
                        className="inline-flex items-center justify-center gap-1.5 h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Plus size={13} weight="bold" />
                        <span>Add Target</span>
                        <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">N</kbd>
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push('/dashboard/scans/new')}
                        className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg text-white bg-indigo-600 hover:bg-indigo-500 shadow-2xs transition-all cursor-pointer whitespace-nowrap"
                    >
                        <Play size={12} weight="fill" />
                        <span>Run Scan</span>
                    </button>
                </div>
            </div>

            {/* Bottom Row: Quick-Add Scanner Input + Segmented Tab Switcher */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-3 border-t border-[var(--border-subtle)]">
                {/* Inline Quick-Add Asset Input */}
                <div className="flex items-center gap-2 max-w-xl w-full">
                    <div className="relative flex-1">
                        <div className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                            <Globe size={13} />
                        </div>
                        <input
                            id="tgt-quick-add-input"
                            name="quickAddHost"
                            value={quickAddHost}
                            onChange={(e) => onQuickAddHostChange(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') onQuickAdd(); }}
                            aria-label="Quick-add target host"
                            placeholder="Quick-add: e.g. api.example.com or 192.168.1.0/24"
                            className="w-full h-8 pl-8 pr-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-indigo-500 text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-[11px] placeholder:font-sans outline-none transition-all shadow-2xs"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={onQuickAdd}
                        disabled={quickAdding || !quickAddHost.trim()}
                        className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-500 text-white disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                    >
                        {quickAdding ? (
                            <>
                                <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                                <span>Adding...</span>
                            </>
                        ) : (
                            <>
                                <Plus size={13} weight="bold" />
                                <span>Add</span>
                            </>
                        )}
                    </button>
                    {quickAddError && (
                        <span className="text-xs text-[var(--sev-critical-text)] font-semibold truncate">
                            {quickAddError}
                        </span>
                    )}
                </div>

                {/* Elevated Segmented Tab Switcher */}
                <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto">
                    {([
                        { key: 'all' as TabKey, label: 'All Targets', count: targets.length },
                        { key: 'groups' as TabKey, label: 'Groups & Subnets', count: groupsCount },
                    ]).map((t) => {
                        const isActive = tab === t.key;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => onTabChange(t.key)}
                                className={`inline-flex items-center gap-1.5 h-7 px-2.5 rounded-md text-xs font-semibold transition-all duration-200 cursor-pointer whitespace-nowrap border-none ${
                                    isActive
                                        ? 'bg-indigo-600 text-white shadow-2xs'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60 bg-transparent'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span
                                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold ${
                                        isActive
                                            ? 'bg-white/20 text-white'
                                            : 'bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]'
                                    }`}
                                >
                                    {t.count}
                                </span>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
}
