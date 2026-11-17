'use client';

import { useEffect, useRef } from 'react';
import {
    MagnifyingGlass as Search,
    CaretDown as ChevronDown,
    X,
    SquaresFour as LayoutGrid,
    Table as TableIcon,
    ArrowsClockwise as RefreshCw,
} from '@phosphor-icons/react';
import type { ViewMode } from '@/app/dashboard/targets/shared';

const selectClass =
    'w-full sm:w-auto h-10 pl-3.5 pr-8 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none cursor-pointer appearance-none transition-colors duration-200';

export default function FilterBar({
    search,
    onSearch,
    typeFilter,
    onTypeFilter,
    riskFilter,
    onRiskFilter,
    viewMode,
    onViewModeChange,
    onRefresh,
    refreshing,
}: {
    search: string;
    onSearch: (v: string) => void;
    typeFilter: string;
    onTypeFilter: (v: string) => void;
    riskFilter: string;
    onRiskFilter: (v: string) => void;
    viewMode: ViewMode;
    onViewModeChange: (v: ViewMode) => void;
    onRefresh: () => void;
    refreshing: boolean;
}) {
    const searchInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key !== '/' || document.activeElement === searchInputRef.current) return;
            const tag = (e.target as HTMLElement).tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
            e.preventDefault();
            searchInputRef.current?.focus();
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center gap-3 px-4 sm:px-6 pt-4 pb-3">
            <div className="relative flex-1 min-w-0">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                <input
                    ref={searchInputRef}
                    id="tgt-search-input"
                    name="targetSearch"
                    value={search}
                    onChange={e => onSearch(e.target.value)}
                    placeholder="Search targets by host, IP, tag or name…"
                    aria-label="Search targets"
                    autoComplete="off"
                    className="w-full h-10 pl-10 pr-14 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans outline-none transition-colors duration-200"
                />
                <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                    {search ? (
                        <button
                            type="button"
                            onClick={() => onSearch('')}
                            aria-label="Clear search"
                            className="group p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer bg-transparent border-none"
                        >
                            <X size={14} className="ptk-icon-turn" />
                        </button>
                    ) : (
                        <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
                            /
                        </kbd>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                <div className="relative flex-1 sm:flex-none">
                    <select
                        id="tgt-filter-type"
                        value={typeFilter}
                        onChange={e => onTypeFilter(e.target.value)}
                        aria-label="Filter by type"
                        className={selectClass}
                    >
                        <option value="">All Types</option>
                        <option value="domain">Domain</option>
                        <option value="subdomain">Subdomain</option>
                        <option value="ip">IP Endpoint</option>
                        <option value="cidr">CIDR Range</option>
                        <option value="url">URL Scope</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                </div>

                <div className="relative flex-1 sm:flex-none">
                    <select
                        id="tgt-filter-risk"
                        value={riskFilter}
                        onChange={e => onRiskFilter(e.target.value)}
                        aria-label="Filter by risk grade"
                        className={selectClass}
                    >
                        <option value="">All Risk Grades</option>
                        <option value="atrisk">At risk (C–F)</option>
                        <option value="healthy">Healthy (A–B)</option>
                        <option value="critical">Critical (Grade F)</option>
                        <option value="high">High Risk (Grade D)</option>
                        <option value="medium">Medium Risk (Grade C)</option>
                        <option value="low">Low Risk (Grade B)</option>
                        <option value="clean">Clean (Grade A)</option>
                        <option value="unscanned">Not scanned</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                </div>

                <button
                    type="button"
                    onClick={onRefresh}
                    disabled={refreshing}
                    aria-label="Refresh inventory"
                    title="Refresh inventory (R)"
                    className="group size-10 flex items-center justify-center rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--accent-primary-text)] border border-[var(--border-default)] hover:border-[var(--accent-border)] transition-colors duration-200 cursor-pointer flex-shrink-0"
                >
                    <RefreshCw size={15} className={refreshing ? 'animate-spin' : 'ptk-icon-spin-once'} />
                </button>

                <div className="relative hidden min-[760px]:flex items-center p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] flex-shrink-0">
                    <span
                        aria-hidden="true"
                        className={`absolute top-1 bottom-1 left-1 w-9 rounded-lg bg-[var(--accent-primary)] transition-transform duration-300 ease-out ${viewMode === 'grid' ? 'translate-x-full' : ''}`}
                    />
                    {([
                        { mode: 'table' as ViewMode, label: 'Table view', title: 'Table View (G)', Icon: TableIcon },
                        { mode: 'grid' as ViewMode, label: 'Card view', title: 'Card View (G)', Icon: LayoutGrid },
                    ]).map(({ mode, label, title, Icon }) => (
                        <button
                            key={mode}
                            type="button"
                            onClick={() => onViewModeChange(mode)}
                            aria-label={label}
                            aria-pressed={viewMode === mode}
                            title={title}
                            className={`relative h-8 w-9 flex items-center justify-center rounded-lg transition-colors duration-[160ms] cursor-pointer border-none bg-transparent ${
                                viewMode === mode ? 'text-[var(--text-inverse)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <Icon size={15} />
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}
