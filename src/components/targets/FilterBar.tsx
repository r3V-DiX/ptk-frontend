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
import type { ApiTarget, ViewMode } from '@/app/dashboard/targets/shared';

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
    loading,
    targets,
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
    loading: boolean;
    targets: ApiTarget[];
}) {
    const searchInputRef = useRef<HTMLInputElement>(null);

    const real = targets.filter(t => !t.is_group);
    const countCritical = real.filter(t => t.stats?.score != null && t.stats.score <= 20).length;
    const countHigh = real.filter(t => t.stats?.score != null && t.stats.score > 20 && t.stats.score <= 45).length;
    const countClean = real.filter(t => t.stats?.score != null && t.stats.score >= 85).length;
    const countUnscanned = real.filter(t => t.stats?.score == null).length;

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            if (e.key === '/' && document.activeElement !== searchInputRef.current) {
                if ((e.target as HTMLElement).tagName !== 'INPUT' && (e.target as HTMLElement).tagName !== 'TEXTAREA') {
                    e.preventDefault();
                    searchInputRef.current?.focus();
                }
            }
        };
        window.addEventListener('keydown', handleKeyDown);
        return () => window.removeEventListener('keydown', handleKeyDown);
    }, []);

    return (
        <div className="flex flex-col gap-2.5 py-1.5">
            <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
                {/* Search Bar with Hotkey hint */}
                <div className="relative flex-1">
                    <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    <input
                        ref={searchInputRef}
                        id="tgt-search-input"
                        name="targetSearch"
                        value={search}
                        onChange={e => onSearch(e.target.value)}
                        placeholder="Search targets by host, IP, tag, or name... (Press / to focus)"
                        aria-label="Search targets"
                        className="w-full h-11 pl-10 pr-14 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:font-sans outline-none transition-all shadow-2xs"
                    />
                    <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
                        {search ? (
                            <button
                                onClick={() => onSearch('')}
                                aria-label="Clear search"
                                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer bg-transparent border-none"
                            >
                                <X size={14} />
                            </button>
                        ) : (
                            <kbd className="hidden sm:inline-block px-1.5 py-0.5 rounded text-[10px] font-mono font-bold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)] shadow-2xs">
                                /
                            </kbd>
                        )}
                    </div>
                </div>

                {/* Dropdowns & View Toggles */}
                <div className="flex items-center gap-2 flex-wrap sm:flex-nowrap">
                    {/* Type Filter */}
                    <div className="relative flex-1 sm:flex-none">
                        <select
                            id="tgt-filter-type"
                            value={typeFilter}
                            onChange={e => onTypeFilter(e.target.value)}
                            className="w-full sm:w-auto h-11 pl-3.5 pr-8 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none cursor-pointer appearance-none transition-all shadow-2xs"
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

                    {/* Risk Filter */}
                    <div className="relative flex-1 sm:flex-none">
                        <select
                            id="tgt-filter-risk"
                            value={riskFilter}
                            onChange={e => onRiskFilter(e.target.value)}
                            className="w-full sm:w-auto h-11 pl-3.5 pr-8 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none cursor-pointer appearance-none transition-all shadow-2xs"
                        >
                            <option value="">All Risk Grades</option>
                            <option value="critical">Critical (Grade F)</option>
                            <option value="high">High Risk (Grade D)</option>
                            <option value="medium">Medium Risk (Grade C)</option>
                            <option value="low">Low Risk (Grade B)</option>
                            <option value="clean">Clean (Grade A)</option>
                        </select>
                        <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                    </div>

                    {/* Refresh Button */}
                    <button
                        type="button"
                        onClick={onRefresh}
                        disabled={loading}
                        title="Refresh inventory telemetry (R)"
                        className="h-11 w-11 flex items-center justify-center rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs flex-shrink-0"
                    >
                        <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
                    </button>

                    {/* View Switcher (Table vs Grid) */}
                    <div className="flex items-center p-1 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs flex-shrink-0">
                        <button
                            type="button"
                            onClick={() => onViewModeChange('table')}
                            title="Table View (G)"
                            className={`p-2 rounded-lg transition-all cursor-pointer border-none ${
                                viewMode === 'table'
                                    ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-2xs'
                                    : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <TableIcon size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onViewModeChange('grid')}
                            title="Grid Matrix View (G)"
                            className={`p-2 rounded-lg transition-all cursor-pointer border-none ${
                                viewMode === 'grid'
                                    ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-2xs'
                                    : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <LayoutGrid size={15} />
                        </button>
                    </div>
                </div>
            </div>

            {/* Quick Filter Status Pills */}
            <div className="flex items-center gap-1.5 flex-wrap overflow-x-auto pb-1">
                {[
                    { id: '', label: 'All Targets', count: targets.length },
                    { id: 'critical', label: 'Critical Flaws', count: countCritical, color: 'var(--sev-critical-text)' },
                    { id: 'high', label: 'High Risk', count: countHigh, color: 'var(--sev-high-text)' },
                    { id: 'clean', label: 'Grade A Secure', count: countClean, color: 'var(--status-success)' },
                    { id: 'unscanned', label: 'Unscanned / Fresh', count: countUnscanned, color: 'var(--accent-primary)' },
                ].map(p => {
                    const active = riskFilter === p.id;
                    if (p.count === 0 && p.id !== '') return null;
                    return (
                        <button
                            key={p.id}
                            type="button"
                            onClick={() => onRiskFilter(active ? '' : p.id)}
                            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                                active
                                    ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                    : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-subtle)]'
                            }`}
                        >
                            {p.color && <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: active ? 'white' : p.color }} />}
                            <span>{p.label}</span>
                            <span className="font-mono text-[10px] font-bold opacity-80">({p.count})</span>
                        </button>
                    );
                })}
            </div>
        </div>
    );
}
