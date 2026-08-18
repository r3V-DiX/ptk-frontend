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
        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 shadow-xs">
            {/* Upper Row: Title + Status + Action CTAs */}
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                <div className="flex items-center gap-3.5">
                    <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                        <Crosshair size={24} weight="bold" />
                    </div>
                    <div>
                        <div className="flex items-center gap-3 flex-wrap">
                            <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                Target Inventory &amp; Perimeter Scopes
                            </h1>
                            <span className="px-3 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                                {targets.length} {targets.length === 1 ? 'Asset' : 'Assets'}
                            </span>
                        </div>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-3xl">
                            Continuous attack surface tracking, apex domains, CIDR subnets, and active vulnerability boundaries.
                        </p>
                    </div>
                </div>

                {/* Actions Group */}
                <div className="flex items-center gap-2.5 flex-wrap">
                    <button
                        type="button"
                        onClick={onOpenBulk}
                        title="Bulk CSV / Hostnames Import (B)"
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Upload size={14} />
                        <span>Bulk Import</span>
                        <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">B</kbd>
                    </button>
                    <button
                        type="button"
                        onClick={onOpenAdd}
                        title="Add Single Target Asset (N)"
                        className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Plus size={14} weight="bold" />
                        <span>Add Target</span>
                        <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">N</kbd>
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push('/dashboard/scans/new')}
                        className="inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                    >
                        <Play size={13} weight="fill" />
                        <span>Run Scan</span>
                    </button>
                </div>
            </div>

            {/* Bottom Row: Quick-Add Scanner Input + Segmented Tab Switcher */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-4 border-t border-[var(--border-subtle)]">
                {/* Inline Quick-Add Asset Input */}
                <div className="flex items-center gap-2.5 max-w-xl w-full">
                    <div className="relative flex-1">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                            <Globe size={15} />
                        </div>
                        <input
                            id="tgt-quick-add-input"
                            name="quickAddHost"
                            value={quickAddHost}
                            onChange={(e) => onQuickAddHostChange(e.target.value)}
                            onKeyDown={(e) => { if (e.key === 'Enter') onQuickAdd(); }}
                            aria-label="Quick-add target host"
                            placeholder="Quick-add: e.g. api.example.com or 192.168.1.0/24"
                            className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-sans outline-none transition-all shadow-2xs"
                        />
                    </div>
                    <button
                        type="button"
                        onClick={onQuickAdd}
                        disabled={quickAdding || !quickAddHost.trim()}
                        className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                    >
                        {quickAdding ? (
                            <>
                                <span className="w-3 h-3 rounded-full border-2 border-transparent border-t-white animate-spin" />
                                <span>Adding...</span>
                            </>
                        ) : (
                            <>
                                <Plus size={14} weight="bold" />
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
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto">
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
                                className={`inline-flex items-center gap-2 h-8 px-3.5 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                                    isActive
                                        ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                                        : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
                                }`}
                            >
                                <span>{t.label}</span>
                                <span
                                    className={`px-2 py-0.2 rounded-full text-[10px] font-mono font-bold ${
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
