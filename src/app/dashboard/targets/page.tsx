'use client';
// src/app/dashboard/targets/page.tsx — Overengineered SOC Target Inventory & Attack Surface Perimeter HUD

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import {
    Search,
    Plus,
    Upload,
    Play,
    Trash2,
    ChevronDown,
    ChevronRight,
    X,
    AlertTriangle,
    Crosshair,
    Globe,
    Sparkles,
    Layers,
    FileSpreadsheet,
    ArrowRight,
    Clock,
    LayoutGrid,
    Table as TableIcon,
    Download,
    RefreshCw,
    Network,
} from 'lucide-react';
import type { ApiTarget } from './shared';
import { riskMeta, timeAgo } from './shared';
import TypeBadge from '@/components/targets/TypeBadge';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';

type TabKey = 'all' | 'groups';
type ViewMode = 'table' | 'grid';
type SortKey = 'host' | 'risk' | 'findings' | 'lastScanned';
type SortDir = 'asc' | 'desc';

function scoreToGrade(score: number): { grade: string; color: string; bg: string; glow: string } {
    if (score >= 85) return { grade: 'A', color: '#10B981', bg: 'rgba(16, 185, 129, 0.12)', glow: 'rgba(16, 185, 129, 0.3)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59, 130, 246, 0.12)', glow: 'rgba(59, 130, 246, 0.3)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245, 158, 11, 0.12)', glow: 'rgba(245, 158, 11, 0.3)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234, 88, 12, 0.12)', glow: 'rgba(234, 88, 12, 0.3)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220, 38, 38, 0.12)', glow: 'rgba(220, 38, 38, 0.3)' };
}

// ── Overengineered Attack Surface HUD Telemetry Strip ─────────────────────────

function StatsStrip({
    targets,
    activeRiskFilter,
    onSelectFilter,
}: {
    targets: ApiTarget[];
    activeRiskFilter: string;
    onSelectFilter: (risk: string) => void;
}) {
    const real = targets.filter(t => !t.is_group);
    const totalAssets = real.length;
    const atRisk = real.filter(t => t.stats?.score != null && t.stats.score < 65).length;
    const critHigh = real.reduce((s, t) =>
        s + (t.stats?.open_by_severity?.critical ?? 0) + (t.stats?.open_by_severity?.high ?? 0), 0);
    const scanned = real.filter(t => t.stats?.score != null);
    const unscanned = real.filter(t => t.stats?.score == null).length;
    const avgScore = scanned.length > 0
        ? Math.round(scanned.reduce((s, t) => s + t.stats!.score!, 0) / scanned.length)
        : null;
    const gradeInfo = avgScore != null ? scoreToGrade(avgScore) : null;

    const cards = [
        {
            id: '',
            label: 'Total Attack Surface',
            value: String(totalAssets),
            color: 'text-[var(--text-primary)]',
            sub: `${targets.filter(t => t.is_group).length} scope groups`,
            icon: Globe,
            badge: `${unscanned} unscanned`,
            badgeColor: unscanned > 0 ? 'var(--sev-medium-text)' : 'var(--status-success)',
        },
        {
            id: 'risk',
            label: 'Perimeter Risk Exposure',
            value: String(atRisk),
            color: atRisk > 0 ? 'text-[var(--sev-high-text)]' : 'text-[var(--status-success)]',
            sub: atRisk > 0 ? 'Grade C/D/F assets' : 'All assets hardened',
            icon: AlertTriangle,
            badge: atRisk > 0 ? `${Math.round((atRisk / (totalAssets || 1)) * 100)}% of scope` : '0% breach risk',
            badgeColor: atRisk > 0 ? 'var(--sev-high-text)' : 'var(--status-success)',
        },
        {
            id: 'critical',
            label: 'High & Critical Flaws',
            value: String(critHigh),
            color: critHigh > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--status-success)]',
            sub: 'Open blast radius',
            icon: Layers,
            badge: critHigh > 0 ? 'Immediate Fix Required' : 'Clean Perimeter',
            badgeColor: critHigh > 0 ? 'var(--sev-critical-text)' : 'var(--status-success)',
        },
        {
            id: 'health',
            label: 'Portfolio Resilience',
            value: gradeInfo?.grade ?? '—',
            color: gradeInfo ? '' : 'text-[var(--text-muted)]',
            colorCustom: gradeInfo?.color,
            sub: avgScore != null ? `Mean score: ${avgScore}/100` : 'Awaiting baseline audit',
            icon: Sparkles,
            badge: avgScore != null ? `Health: ${avgScore}%` : 'Unrated',
            badgeColor: gradeInfo?.color || 'var(--text-muted)',
        },
    ];

    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3.5 py-1">
            {cards.map(c => {
                const Icon = c.icon;
                const isSelected = activeRiskFilter === c.id && c.id !== '';
                return (
                    <div
                        key={c.label}
                        onClick={() => {
                            if (c.id === 'risk') onSelectFilter(activeRiskFilter === 'high' ? '' : 'high');
                            else if (c.id === 'critical') onSelectFilter(activeRiskFilter === 'critical' ? '' : 'critical');
                            else if (c.id === '') onSelectFilter('');
                        }}
                        className={`p-4 rounded-2xl bg-[var(--bg-card)] border transition-all duration-200 flex items-center justify-between relative overflow-hidden shadow-2xs group ${
                            isSelected
                                ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 bg-[var(--bg-elevated)]'
                                : 'border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
                        } ${c.id ? 'cursor-pointer' : ''}`}
                    >
                        <div
                            className="absolute -right-6 -bottom-6 w-24 h-24 rounded-full opacity-5 pointer-events-none transition-all group-hover:scale-125"
                            style={{ backgroundColor: c.colorCustom || 'var(--accent-primary)' }}
                        />

                        <div className="min-w-0 flex-1 pr-2">
                            <div className="flex items-center gap-2 mb-1">
                                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--text-muted)] truncate">
                                    {c.label}
                                </span>
                            </div>
                            <div
                                className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${c.color}`}
                                style={c.colorCustom ? { color: c.colorCustom } : undefined}
                            >
                                {c.value}
                            </div>
                            <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                                <span className="text-[11px] text-[var(--text-muted)] truncate">
                                    {c.sub}
                                </span>
                                <span
                                    className="text-[9.5px] font-mono font-bold px-1.5 py-0.2 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)]"
                                    style={{ color: c.badgeColor }}
                                >
                                    {c.badge}
                                </span>
                            </div>
                        </div>

                        <div
                            className="p-3 rounded-2xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)] group-hover:text-[var(--text-primary)] group-hover:scale-105 transition-all flex-shrink-0 shadow-2xs"
                            style={isSelected ? { color: 'var(--accent-primary)', borderColor: 'var(--accent-border)' } : undefined}
                        >
                            <Icon size={20} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

// ── Interactive Quick Filter & View Toolbar ───────────────────────────────────

function FilterBar({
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
                                className="p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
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
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'table'
                                    ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-2xs'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}
                        >
                            <TableIcon size={15} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onViewModeChange('grid')}
                            title="Grid Matrix View (G)"
                            className={`p-2 rounded-lg transition-all cursor-pointer ${
                                viewMode === 'grid'
                                    ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-2xs'
                                    : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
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

// ── Multi-Select Batch Action Bar ─────────────────────────────────────────────

function MultiSelectBar({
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
                    onClick={onBulkScan}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] transition-all cursor-pointer shadow-2xs"
                >
                    <Play size={12} className="fill-current" />
                    <span>Scan Selected ({count})</span>
                </button>
                <button
                    onClick={onExportCsv}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-primary)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                >
                    <Download size={12} />
                    <span>Export CSV</span>
                </button>
                <button
                    onClick={onDelete}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl text-xs font-bold text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-bg)]/80 transition-all cursor-pointer shadow-2xs"
                >
                    <Trash2 size={12} />
                    <span>Delete</span>
                </button>
                <button
                    onClick={onClear}
                    className="px-3 py-1.5 rounded-xl text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-all cursor-pointer"
                >
                    Cancel (Esc)
                </button>
            </div>
        </div>
    );
}

// ── Table Header Sort Component ───────────────────────────────────────────────

function SortHeader({
    label,
    sortKey,
    currentSort,
    currentDir,
    onSort,
}: {
    label: string;
    sortKey: SortKey;
    currentSort: SortKey;
    currentDir: SortDir;
    onSort: (k: SortKey) => void;
}) {
    const active = currentSort === sortKey;
    return (
        <button
            onClick={() => onSort(sortKey)}
            className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer select-none ${
                active ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
            }`}
        >
            <span>{label}</span>
            {active && (
                <span className="text-[9px]">{currentDir === 'asc' ? '▲' : '▼'}</span>
            )}
        </button>
    );
}

// ── Micro Severity Sparkline Bar ──────────────────────────────────────────────

function SeverityBar({ crit, high, med, low }: { crit: number; high: number; med: number; low: number }) {
    const total = crit + high + med + low;
    if (total === 0) return <span className="text-xs text-[var(--status-success)] font-mono font-bold">0 flaws</span>;
    const segs = [
        { val: crit, color: 'bg-[var(--sev-critical)]' },
        { val: high, color: 'bg-[var(--sev-high)]' },
        { val: med,  color: 'bg-[var(--sev-medium)]' },
        { val: low,  color: 'bg-[var(--sev-low)]' },
    ].filter(s => s.val > 0);

    return (
        <div title={`Critical: ${crit}, High: ${high}, Med: ${med}, Low: ${low}`} className="flex flex-col gap-1.5 w-full max-w-[130px]">
            <div className="flex h-2 rounded-full overflow-hidden gap-0.5 bg-[var(--bg-elevated)] p-0.5 border border-[var(--border-subtle)]">
                {segs.map((s, i) => (
                    <div key={i} className={`h-full rounded-full ${s.color}`} style={{ flex: s.val / total }} />
                ))}
            </div>
            <span className="text-[11px] font-bold font-mono text-[var(--text-secondary)]">
                {total} open {total === 1 ? 'vuln' : 'vulns'}
            </span>
        </div>
    );
}

// ── Target Table Row (Interactive Data-Dense Row) ─────────────────────────────

function TargetRow({
    target,
    selected,
    onSelect,
    onClick,
    onDelete,
}: {
    target: ApiTarget;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const router = useRouter();
    const [hover, setHover] = useState(false);
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg, glow: gradeGlow } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)', glow: 'transparent' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;

    const isUnscanned = !target.last_scanned_at;

    return (
        <div
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => onClick(target.id)}
            className={`grid grid-cols-[40px_1fr_85px_140px_140px_120px] items-center gap-4 px-6 py-4 border-b border-[var(--border-subtle)] transition-all cursor-pointer ${
                selected
                    ? 'bg-[var(--accent-subtle)]/70'
                    : hover
                    ? 'bg-[var(--bg-elevated)]'
                    : 'bg-[var(--bg-card)]'
            }`}
            style={{ borderLeft: `3px solid ${accentColor}` }}
        >
            {/* Checkbox */}
            <div onClick={e => { e.stopPropagation(); onSelect(target.id); }} className="flex items-center justify-center">
                <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                    selected
                        ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-2xs'
                        : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                }`}>
                    {selected && (
                        <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                            <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                    )}
                </div>
            </div>

            {/* Host + Type Badge + Tags */}
            <div className="flex items-center gap-3 min-w-0 overflow-hidden">
                <div
                    className={`w-2 h-2 rounded-full flex-shrink-0 ${
                        isUnscanned
                            ? 'bg-[var(--text-muted)]'
                            : (crit > 0 || high > 0)
                            ? 'bg-[var(--sev-critical)] animate-pulse'
                            : 'bg-[var(--status-success)]'
                    }`}
                    title={isUnscanned ? 'Unscanned' : `${target.host} active`}
                />
                <span className="text-sm sm:text-[14.5px] font-semibold font-mono text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors truncate">
                    {target.host}
                </span>
                {target.type && <TypeBadge type={target.type} size="sm" />}
                {target.name && (
                    <span className="text-xs text-[var(--text-muted)] truncate hidden sm:inline">
                        ({target.name})
                    </span>
                )}
            </div>

            {/* Security Grade Box */}
            <div
                className="flex flex-col items-center justify-center w-12 h-11 rounded-xl border shadow-2xs transition-transform group-hover:scale-105"
                style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40`, boxShadow: `0 0 12px ${gradeGlow}` }}
            >
                <span className="text-lg font-black leading-none" style={{ color: gradeColor }}>
                    {grade}
                </span>
                <span className="text-[10px] font-mono font-bold mt-0.5 opacity-80" style={{ color: gradeColor }}>
                    {score ?? '—'}
                </span>
            </div>

            {/* Severity Breakdown Bar */}
            <div className="tgt-col-findings">
                <SeverityBar crit={crit} high={high} med={med} low={low} />
            </div>

            {/* Last Scanned Timestamp */}
            <div className="tgt-col-lastscan flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock size={13} className="opacity-60 flex-shrink-0" />
                <span className="truncate">{timeAgo(target.last_scanned_at)}</span>
            </div>

            {/* Quick Actions & Scans count */}
            <div className="tgt-col-scans flex items-center justify-end gap-1.5" onClick={e => e.stopPropagation()}>
                {hover ? (
                    <div className="flex items-center gap-1.5 animate-fadeIn">
                        <button
                            type="button"
                            onClick={() => router.push(`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`)}
                            title={`Run Quick Scan on ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer shadow-2xs"
                        >
                            <Play size={13} className="fill-current" />
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push(`/dashboard/graph?target=${encodeURIComponent(target.id)}`)}
                            title={`Explore ${target.host} in Threat Graph`}
                            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer shadow-2xs"
                        >
                            <Network size={13} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onDelete(target.id)}
                            title={`Delete ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs"
                        >
                            <Trash2 size={13} />
                        </button>
                    </div>
                ) : (
                    <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
                        {target.stats?.total_scans ?? 0} { (target.stats?.total_scans ?? 0) === 1 ? 'scan' : 'scans' }
                    </span>
                )}
            </div>
        </div>
    );
}

// ── Target Group Row ──────────────────────────────────────────────────────────

function GroupRow({
    group,
    items,
    expanded,
    onToggle,
    selected,
    onSelect,
    onClick,
    onSelectChild,
    selectedIds,
    onDeleteChild,
}: {
    group: ApiTarget;
    items: ApiTarget[];
    expanded: boolean;
    onToggle: () => void;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onSelectChild: (id: string) => void;
    selectedIds: Set<string>;
    onDeleteChild?: (id: string) => void;
}) {
    const [hover, setHover] = useState(false);
    const rawScore = group.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const childCount = items.length || group.stats?.child_count || 0;
    const crit = group.stats?.open_by_severity?.critical ?? 0;
    const high = group.stats?.open_by_severity?.high ?? 0;
    const med  = group.stats?.open_by_severity?.medium ?? 0;
    const low  = group.stats?.open_by_severity?.low ?? 0;

    return (
        <>
            <div
                onMouseEnter={() => setHover(true)}
                onMouseLeave={() => setHover(false)}
                onClick={() => onClick(group.id)}
                className={`grid grid-cols-[40px_1fr_85px_140px_140px_120px] items-center gap-4 px-6 py-4 border-b border-[var(--border-subtle)] transition-all cursor-pointer ${
                    selected
                        ? 'bg-[var(--accent-subtle)]/70'
                        : hover
                        ? 'bg-[var(--bg-elevated)]'
                        : 'bg-[var(--bg-card)]'
                }`}
                style={{ borderLeft: `3px solid ${accentColor}` }}
            >
                {/* Checkbox */}
                <div onClick={e => { e.stopPropagation(); onSelect(group.id); }} className="flex items-center justify-center">
                    <div className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                        selected
                            ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white shadow-2xs'
                            : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                    }`}>
                        {selected && (
                            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                            </svg>
                        )}
                    </div>
                </div>

                {/* Group Host + Expand Accordion */}
                <div className="flex items-center gap-2.5 min-w-0" onClick={() => onClick(group.id)}>
                    <button
                        type="button"
                        onClick={e => { e.stopPropagation(); onToggle(); }}
                        className="p-1 rounded-md hover:bg-[var(--bg-hover)] text-[var(--text-muted)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
                    >
                        {expanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                    </button>
                    <span className="text-sm sm:text-[15px] font-bold font-mono text-[var(--text-primary)] truncate">
                        {group.host}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[10px] font-mono font-bold flex-shrink-0">
                        GROUP
                    </span>
                    <span className="text-xs text-[var(--text-muted)] flex-shrink-0">
                        {childCount} {childCount === 1 ? 'asset' : 'assets'}
                    </span>
                </div>

                {/* Grade Box */}
                <div
                    className="flex flex-col items-center justify-center w-12 h-11 rounded-xl border shadow-2xs"
                    style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40` }}
                >
                    <span className="text-lg font-black leading-none" style={{ color: gradeColor }}>
                        {grade}
                    </span>
                    <span className="text-[10px] font-mono font-bold mt-0.5 opacity-80" style={{ color: gradeColor }}>
                        {score ?? '—'}
                    </span>
                </div>

                {/* Severity Breakdown Bar */}
                <div className="tgt-col-findings">
                    <SeverityBar crit={crit} high={high} med={med} low={low} />
                </div>

                {/* Last Scanned */}
                <div className="tgt-col-lastscan flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                    <Clock size={13} className="opacity-60 flex-shrink-0" />
                    <span className="truncate">{timeAgo(group.last_scanned_at)}</span>
                </div>

                {/* Scans Count */}
                <div className="tgt-col-scans flex items-center justify-end">
                    <span className="text-xs font-mono font-medium text-[var(--text-muted)]">
                        {group.stats?.total_scans ?? 0} { (group.stats?.total_scans ?? 0) === 1 ? 'scan' : 'scans' }
                    </span>
                </div>
            </div>

            {/* Expanded Child Targets */}
            {expanded && items.map(child => (
                <div key={child.id} className="pl-6 bg-[var(--bg-elevated)]/30 border-b border-[var(--border-subtle)]">
                    <TargetRow
                        target={child}
                        selected={selectedIds.has(child.id)}
                        onSelect={onSelectChild}
                        onClick={onClick}
                        onDelete={onDeleteChild ?? (() => {})}
                    />
                </div>
            ))}
        </>
    );
}

// ── Target Grid Matrix Card (Visual SOC Card Layout) ──────────────────────────

function TargetGridCard({
    target,
    selected,
    onSelect,
    onClick,
    onDelete,
}: {
    target: ApiTarget;
    selected: boolean;
    onSelect: (id: string) => void;
    onClick: (id: string) => void;
    onDelete: (id: string) => void;
}) {
    const router = useRouter();
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg, glow: gradeGlow } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)', glow: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;
    const totalFlaws = crit + high + med + low;

    return (
        <div
            onClick={() => onClick(target.id)}
            className={`p-5 rounded-2xl border transition-all duration-200 cursor-pointer flex flex-col justify-between relative overflow-hidden group shadow-2xs ${
                selected
                    ? 'border-[var(--accent-primary)] ring-2 ring-[var(--accent-primary)]/20 bg-[var(--accent-subtle)]/40'
                    : 'border-[var(--border-default)] bg-[var(--bg-card)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)]'
            }`}
        >
            {/* Top Row: Checkbox, Host, Grade Pill */}
            <div>
                <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-2.5 min-w-0 flex-1">
                        <div
                            onClick={e => { e.stopPropagation(); onSelect(target.id); }}
                            className={`w-4 h-4 rounded-md border flex items-center justify-center transition-all cursor-pointer flex-shrink-0 ${
                                selected
                                    ? 'bg-[var(--accent-primary)] border-[var(--accent-primary)] text-white'
                                    : 'border-[var(--border-strong)] hover:border-[var(--accent-primary)] bg-[var(--bg-elevated)]'
                            }`}
                        >
                            {selected && (
                                <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
                                    <path d="M2 5l2.5 2.5L8 3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
                                </svg>
                            )}
                        </div>
                        <span className="font-mono font-bold text-sm text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors truncate">
                            {target.host}
                        </span>
                    </div>

                    <div
                        className="flex items-center justify-center w-8 h-8 rounded-xl border shadow-2xs flex-shrink-0"
                        style={{ backgroundColor: gradeBg, borderColor: `${gradeColor}40`, boxShadow: `0 0 8px ${gradeGlow}` }}
                    >
                        <span className="text-sm font-black" style={{ color: gradeColor }}>
                            {grade}
                        </span>
                    </div>
                </div>

                {/* Subtitle / Type */}
                <div className="flex items-center gap-2 mb-4 flex-wrap">
                    {target.type && <TypeBadge type={target.type} size="sm" />}
                    {target.is_group && (
                        <span className="px-2 py-0.5 rounded-md bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] text-[10px] font-mono font-bold">
                            GROUP
                        </span>
                    )}
                    {target.tags?.map((t, idx) => (
                        <span key={idx} className="px-2 py-0.5 rounded-md bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[10px] text-[var(--text-muted)] font-mono">
                            {t}
                        </span>
                    ))}
                </div>
            </div>

            {/* Bottom Row: Flaws Breakdown & Quick Actions */}
            <div className="pt-3 border-t border-[var(--border-subtle)]">
                <div className="flex items-center justify-between gap-2 mb-3">
                    <div className="flex items-center gap-1.5 text-[11px] text-[var(--text-muted)]">
                        <Clock size={12} className="opacity-60" />
                        <span>{timeAgo(target.last_scanned_at)}</span>
                    </div>
                    <span className="text-xs font-mono font-bold" style={{ color: totalFlaws > 0 ? 'var(--sev-high-text)' : 'var(--status-success)' }}>
                        {totalFlaws} {totalFlaws === 1 ? 'flaw' : 'flaws'}
                    </span>
                </div>

                <div className="flex items-center justify-between gap-2" onClick={e => e.stopPropagation()}>
                    <button
                        type="button"
                        onClick={() => router.push(`/dashboard/scans/new?target=${encodeURIComponent(target.host)}&preset=quick`)}
                        className="flex-1 inline-flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-xl text-xs font-bold bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border border-[var(--accent-border)] hover:bg-[var(--accent-primary)] hover:text-white transition-all cursor-pointer shadow-2xs"
                    >
                        <Play size={11} className="fill-current" />
                        <span>Run Scan</span>
                    </button>
                    <button
                        type="button"
                        onClick={() => router.push(`/dashboard/graph?target=${encodeURIComponent(target.id)}`)}
                        title="Explore Threat Graph"
                        className="p-1.5 rounded-xl bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--accent-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer shadow-2xs"
                    >
                        <Network size={13} />
                    </button>
                    <button
                        type="button"
                        onClick={() => onDelete(target.id)}
                        title="Delete Target"
                        className="p-1.5 rounded-xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs"
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            </div>
        </div>
    );
}

// ── Zero State ────────────────────────────────────────────────────────────────

function ZeroState({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
    return (
        <div className="flex-1 w-full py-8 px-2 flex flex-col justify-center space-y-6">
            <div className="w-full rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-8 sm:p-10 shadow-xs text-center relative overflow-hidden">
                <div className="relative z-10 max-w-2xl mx-auto flex flex-col items-center">
                    <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 shadow-2xs">
                        <Crosshair size={32} strokeWidth={2.2} />
                    </div>
                    <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] mb-3 shadow-2xs">
                        <Sparkles size={12} className="text-[var(--accent-primary-text)]" />
                        <span>Attack Surface Inventory</span>
                    </div>
                    <h2 className="text-2xl sm:text-3xl font-black text-[var(--text-primary)] m-0 tracking-tight">
                        No Target Assets Configured
                    </h2>
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-2.5 mb-7 leading-relaxed max-w-xl">
                        Catalog your external assets, root domains, CIDR network subnets, and host endpoints to enable automated vulnerability scanning, asset discovery, and perimeter tracking.
                    </p>
                    <div className="flex items-center justify-center flex-wrap gap-3">
                        <button
                            type="button"
                            onClick={onAdd}
                            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                        >
                            <Plus size={15} strokeWidth={2.5} />
                            <span>Add Single Target (N)</span>
                        </button>
                        <button
                            type="button"
                            onClick={onImport}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-xs"
                        >
                            <Upload size={15} />
                            <span>Bulk CSV / Text Import (B)</span>
                        </button>
                    </div>
                </div>
            </div>

            <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-5">
                <div
                    onClick={onAdd}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <Globe size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Root Domains &amp; Web Apps
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Track apex domains and web applications for sub-domain enumeration, DNS records, and SSL/TLS checks.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Add Domain <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onAdd}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <Layers size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            CIDR IP Ranges &amp; Subnets
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Define network subnets (e.g. <span className="font-mono text-[var(--text-secondary)]">192.168.1.0/24</span>) to automatically discover and audit responsive hosts.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Define Subnet <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>

                <div
                    onClick={onImport}
                    className="p-6 rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-elevated)] transition-all cursor-pointer shadow-2xs group flex flex-col justify-between"
                >
                    <div>
                        <div className="w-11 h-11 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] flex items-center justify-center text-[var(--accent-primary)] mb-4 group-hover:scale-105 transition-transform shadow-2xs">
                            <FileSpreadsheet size={20} />
                        </div>
                        <h3 className="text-sm font-bold text-[var(--text-primary)] group-hover:text-[var(--accent-primary)] transition-colors m-0">
                            Bulk Asset Upload
                        </h3>
                        <p className="text-xs text-[var(--text-muted)] mt-2 leading-relaxed m-0">
                            Paste hundreds of target hostnames, IP addresses, or upload raw discovery files in seconds.
                        </p>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-primary-text)] mt-5">
                        Import List <ArrowRight size={13} className="group-hover:translate-x-0.5 transition-transform" />
                    </span>
                </div>
            </div>
        </div>
    );
}

// ── Main Targets Page Component ───────────────────────────────────────────────

export default function TargetsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();

    const [apiTargets, setApiTargets] = useState<ApiTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [tab, setTab] = useState<TabKey>('all');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [riskFilter, setRiskFilter] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());
    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [singleDeleteId, setSingleDeleteId] = useState<string | null>(null);
    const [singleDeleting, setSingleDeleting] = useState(false);
    const [singleDeleteError, setSingleDeleteError] = useState<string | null>(null);

    const [showInventory, setShowInventory] = useState(false);
    const [initialAddHost, setInitialAddHost] = useState('');
    const [showBulk, setShowBulk] = useState(false);
    const [bulkInitialText, setBulkInitialText] = useState('');

    const [quickAddHost, setQuickAddHost] = useState('');
    const [quickAdding, setQuickAdding] = useState(false);
    const [quickAddError, setQuickAddError] = useState('');

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    // Detect ?add=... or ?target=... in searchParams
    useEffect(() => {
        const addParam = searchParams.get('add') || searchParams.get('target');
        if (addParam) {
            setInitialAddHost(addParam);
            setShowInventory(true);
        }
    }, [searchParams]);

    // Keyboard Shortcuts (N for New Target, B for Bulk Import, G for Grid Toggle, R for Refresh, Esc to Clear)
    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
                if (e.key === 'Escape') {
                    (e.target as HTMLElement).blur();
                }
                return;
            }
            if (e.key === 'n' || e.key === 'N') {
                e.preventDefault();
                setShowInventory(true);
            } else if (e.key === 'b' || e.key === 'B') {
                e.preventDefault();
                setShowBulk(true);
            } else if (e.key === 'g' || e.key === 'G') {
                e.preventDefault();
                setViewMode(v => v === 'table' ? 'grid' : 'table');
            } else if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                fetchAll(true);
            } else if (e.key === 'Escape') {
                setSelectedIds(new Set());
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, []);

    const fetchAll = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setError('');
        try {
            const res = await ptkClient.get('/api/v2/targets', { params: { limit: 200 } });
            const raw = res.data?.data ?? res.data;
            const items: ApiTarget[] = Array.isArray(raw) ? raw : (raw?.items ?? []);
            setApiTargets(items);
        } catch {
            setError('Failed to load targets');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        intervalRef.current = setInterval(() => fetchAll(true), 60_000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [fetchAll]);

    // Expand all groups initially
    useEffect(() => {
        const groupIds = apiTargets.filter(t => t.is_group).map(t => t.id);
        if (groupIds.length > 0 && expandedGroups.size === 0) {
            setExpandedGroups(new Set(groupIds));
        }
    }, [apiTargets]);

    const groups = useMemo(() => apiTargets.filter(t => t.is_group), [apiTargets]);

    const childrenByGroup = useMemo(() => {
        const map: Record<string, ApiTarget[]> = {};
        apiTargets.forEach(t => {
            if (!t.is_group && t.parent_id) {
                if (!map[t.parent_id]) map[t.parent_id] = [];
                map[t.parent_id].push(t);
            }
        });
        return map;
    }, [apiTargets]);

    const filteredTargets = useMemo(() => {
        let list: ApiTarget[];

        if (tab === 'groups') {
            list = apiTargets.filter(t => t.is_group);
        } else {
            list = apiTargets;
        }

        const q = search.trim().toLowerCase();
        if (q) {
            list = list.filter(t =>
                t.host.toLowerCase().includes(q) ||
                t.name?.toLowerCase().includes(q) ||
                t.tags?.some(tag => tag.toLowerCase().includes(q))
            );
        }

        if (typeFilter) {
            list = list.filter(t => t.type === typeFilter || t.is_group);
        }

        if (riskFilter) {
            if (riskFilter === 'unscanned') {
                list = list.filter(t => t.stats?.score == null);
            } else {
                list = list.filter(t => {
                    if (t.stats?.score == null) return false;
                    const { label } = riskMeta(t.stats.score);
                    return label.toLowerCase() === riskFilter.toLowerCase();
                });
            }
        }

        return list;
    }, [apiTargets, tab, search, typeFilter, riskFilter]);

    const sortedTargets = useMemo(() => {
        const sorted = [...filteredTargets];
        sorted.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case 'host': cmp = a.host.localeCompare(b.host); break;
                case 'risk': cmp = (a.stats?.score ?? -1) - (b.stats?.score ?? -1); break;
                case 'findings': cmp = (b.stats?.open_findings ?? 0) - (a.stats?.open_findings ?? 0); break;
                case 'lastScanned': {
                    const aTime = a.last_scanned_at ? new Date(a.last_scanned_at).getTime() : 0;
                    const bTime = b.last_scanned_at ? new Date(b.last_scanned_at).getTime() : 0;
                    cmp = bTime - aTime;
                    break;
                }
            }
            return sortDir === 'desc' ? -cmp : cmp;
        });
        return sorted;
    }, [filteredTargets, sortKey, sortDir]);

    const handleSort = useCallback((key: SortKey) => {
        if (sortKey === key) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDir('asc');
        }
    }, [sortKey]);

    const toggleSelect = useCallback((id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const toggleGroup = useCallback((id: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const handleCreated = useCallback((t: ApiTarget | ApiTarget[]) => {
        const targets = Array.isArray(t) ? t : [t];
        setApiTargets(prev => [...targets, ...prev]);
        if (targets.length === 1) {
            toastSuccess('Target added', `${targets[0].host} added to your inventory.`);
        } else {
            toastSuccess('Targets added', `${targets.length} targets added to your inventory.`);
        }
    }, [toastSuccess]);

    const handleDeleted = useCallback((ids: string[]) => {
        setApiTargets(prev => prev.filter(t => !ids.includes(t.id)));
        setSelectedIds(new Set());
    }, []);

    const handleBulkDelete = async () => {
        setBulkDeleting(true);
        try {
            const ids = Array.from(selectedIds);
            const results = await Promise.allSettled(ids.map(id => ptkClient.delete(`/api/v2/targets/${id}`)));
            const succeeded = ids.filter((_, i) => results[i].status === 'fulfilled');
            const failCount = ids.length - succeeded.length;
            if (succeeded.length > 0) handleDeleted(succeeded);
            if (failCount > 0) {
                fetchAll(true);
                if (succeeded.length === 0) {
                    toastError('Delete failed', `Failed to delete ${failCount} target${failCount !== 1 ? 's' : ''}.`);
                } else {
                    toastWarning('Partial delete', `${succeeded.length} deleted, ${failCount} failed to delete.`);
                }
            } else if (succeeded.length > 0) {
                toastSuccess('Targets deleted', `${succeeded.length} target${succeeded.length !== 1 ? 's' : ''} removed.`);
            }
        } finally {
            setBulkDeleting(false);
            setBulkDeleteConfirm(false);
        }
    };

    const handleSingleDelete = async () => {
        if (!singleDeleteId || singleDeleting) return;
        setSingleDeleteError(null);
        setSingleDeleting(true);
        try {
            await ptkClient.delete(`/api/v2/targets/${singleDeleteId}`);
            handleDeleted([singleDeleteId]);
            setSingleDeleteId(null);
        } catch (err: unknown) {
            setSingleDeleteError(extractApiError(err, 'Failed to delete target.'));
        } finally {
            setSingleDeleting(false);
        }
    };

    const handleQuickAdd = useCallback(async () => {
        const host = quickAddHost.trim();
        if (!host) return;
        setQuickAdding(true);
        setQuickAddError('');
        try {
            const res = await ptkClient.post('/api/v2/targets/quick-add', { host });
            const data = res.data;
            if (data?.target) {
                setApiTargets(prev => [data.target, ...prev]);
                setQuickAddHost('');
                toastSuccess('Target added', `${data.target.host} added to your inventory.`);
            }
        } catch (err: unknown) {
            setQuickAddError(extractApiError(err, 'Failed to add target'));
            setTimeout(() => setQuickAddError(''), 3000);
        } finally {
            setQuickAdding(false);
        }
    }, [quickAddHost, toastSuccess]);

    const handleRowClick = useCallback((id: string) => {
        router.push(`/dashboard/targets/${id}`);
    }, [router]);

    const selectedTargetsList = useMemo(() => {
        return apiTargets.filter(t => selectedIds.has(t.id));
    }, [apiTargets, selectedIds]);

    // Bulk Scan Selected Action
    const handleBulkScanSelected = useCallback(() => {
        if (selectedTargetsList.length === 0) return;
        const hosts = selectedTargetsList.map(t => t.host).join(',');
        router.push(`/dashboard/scans/new?target=${encodeURIComponent(hosts)}&preset=quick`);
    }, [selectedTargetsList, router]);

    // Export Selected CSV Action
    const handleExportCsv = useCallback(() => {
        const targetsToExport = selectedTargetsList.length > 0 ? selectedTargetsList : apiTargets;
        const headers = ['Host', 'Type', 'Grade', 'Score', 'Open Findings', 'Last Scanned At', 'Created At'];
        const rows = targetsToExport.map(t => {
            const score = t.stats?.score != null ? Math.round(t.stats.score) : '—';
            const grade = t.stats?.score != null ? scoreToGrade(t.stats.score).grade : '—';
            const findings = t.stats?.open_findings ?? 0;
            return [
                `"${t.host}"`,
                `"${t.type || 'domain'}"`,
                `"${grade}"`,
                `"${score}"`,
                `"${findings}"`,
                `"${t.last_scanned_at || 'Never'}"`,
                `"${t.created_at}"`,
            ].join(',');
        });

        const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n');
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `pentoolkit-targets-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toastSuccess('Export ready', 'Target inventory CSV successfully generated.');
    }, [selectedTargetsList, apiTargets, toastSuccess]);

    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4 font-sans animate-fadeIn">
            {/* Top Enterprise Control Card */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-5 sm:p-6 shadow-xs">
                {/* Upper Row: Title + Status + Action CTAs */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-5">
                    <div className="flex items-center gap-3.5">
                        <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                            <Crosshair size={24} strokeWidth={2.2} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                    Target Inventory &amp; Perimeter Scopes
                                </h1>
                                <span className="px-3 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                                    {apiTargets.length} {apiTargets.length === 1 ? 'Asset' : 'Assets'}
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
                            onClick={() => setShowBulk(true)}
                            title="Bulk CSV / Hostnames Import (B)"
                            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                        >
                            <Upload size={14} />
                            <span>Bulk Import</span>
                            <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">B</kbd>
                        </button>
                        <button
                            type="button"
                            onClick={() => setShowInventory(true)}
                            title="Add Single Target Asset (N)"
                            className="inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                            <span>Add Target</span>
                            <kbd className="hidden sm:inline-block px-1 py-0.2 rounded text-[9px] font-mono bg-[var(--bg-card)] text-[var(--text-muted)] border border-[var(--border-subtle)]">N</kbd>
                        </button>
                        <button
                            type="button"
                            onClick={() => router.push('/dashboard/scans/new')}
                            className="inline-flex items-center gap-2 h-10 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                        >
                            <Play size={13} className="fill-current" />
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
                                onChange={(e) => setQuickAddHost(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAdd(); }}
                                aria-label="Quick-add target host"
                                placeholder="Quick-add: e.g. api.example.com or 192.168.1.0/24"
                                className="w-full h-10 pl-10 pr-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-sans outline-none transition-all shadow-2xs"
                            />
                        </div>
                        <button
                            type="button"
                            onClick={handleQuickAdd}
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
                                    <Plus size={14} strokeWidth={2.5} />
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
                            { key: 'all' as TabKey, label: 'All Targets', count: apiTargets.length },
                            { key: 'groups' as TabKey, label: 'Groups & Subnets', count: groups.length },
                        ]).map((t) => {
                            const isActive = tab === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTab(t.key)}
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

            {/* Stats + Filter Controls */}
            {!loading && apiTargets.length > 0 && (
                <div className="flex flex-col gap-1 w-full">
                    <StatsStrip
                        targets={apiTargets}
                        activeRiskFilter={riskFilter}
                        onSelectFilter={setRiskFilter}
                    />
                    <FilterBar
                        search={search}
                        onSearch={setSearch}
                        typeFilter={typeFilter}
                        onTypeFilter={setTypeFilter}
                        riskFilter={riskFilter}
                        onRiskFilter={setRiskFilter}
                        viewMode={viewMode}
                        onViewModeChange={setViewMode}
                        onRefresh={() => fetchAll(true)}
                        loading={loading}
                        targets={apiTargets}
                    />
                </div>
            )}

            {/* Error Banner */}
            {error && (
                <div style={{
                    display: 'flex', alignItems: 'center', gap: 8,
                    padding: '10px 14px',
                    backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)',
                    borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)',
                }}>
                    <AlertTriangle size={14} />
                    <span>{error}</span>
                    <button onClick={() => fetchAll()} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                        Retry
                    </button>
                </div>
            )}

            {/* Skeleton Loading */}
            {loading && apiTargets.length === 0 && (
                <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[0, 1, 2, 3, 4].map(i => (
                        <div key={i} className="ptk-skeleton" style={{ height: 48, borderRadius: 'var(--radius-md)', opacity: 1 - i * 0.15 }} />
                    ))}
                </div>
            )}

            {/* Zero state */}
            {!loading && apiTargets.length === 0 && !error && (
                <ZeroState onAdd={() => setShowInventory(true)} onImport={() => setShowBulk(true)} />
            )}

            {/* Inventory Table or Grid View */}
            {!loading && apiTargets.length > 0 && (
                <div className="w-full">
                    <MultiSelectBar
                        selectedTargets={selectedTargetsList}
                        onDelete={() => setBulkDeleteConfirm(true)}
                        onClear={() => setSelectedIds(new Set())}
                        onBulkScan={handleBulkScanSelected}
                        onExportCsv={handleExportCsv}
                    />

                    {/* View Mode: Table vs Grid */}
                    {viewMode === 'table' ? (
                        /* Table Container Card */
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                            {/* Table header */}
                            <div className="tgt-tbl-hdr grid grid-cols-[40px_1fr_85px_140px_140px_120px] items-center gap-4 px-6 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]">
                                <div />
                                <SortHeader label="Target Perimeter Scope" sortKey="host" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                                <SortHeader label="Grade" sortKey="risk" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                                <div className="tgt-col-findings"><SortHeader label="Open Findings" sortKey="findings" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                                <div className="tgt-col-lastscan"><SortHeader label="Last Audit" sortKey="lastScanned" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                                <span className="tgt-col-scans text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Actions</span>
                            </div>

                            {/* Table body */}
                            <div className="divide-y divide-[var(--border-subtle)]">
                                {tab === 'groups' ? (
                                    sortedTargets.filter(t => t.is_group).map(group => (
                                        <GroupRow
                                            key={group.id}
                                            group={group}
                                            items={childrenByGroup[group.id] ?? []}
                                            expanded={expandedGroups.has(group.id)}
                                            onToggle={() => toggleGroup(group.id)}
                                            selected={selectedIds.has(group.id)}
                                            onSelect={toggleSelect}
                                            onClick={handleRowClick}
                                            onSelectChild={toggleSelect}
                                            selectedIds={selectedIds}
                                            onDeleteChild={id => setSingleDeleteId(id)}
                                        />
                                    ))
                                ) : (
                                    <>
                                        {/* Groups first */}
                                        {sortedTargets.filter(t => t.is_group).map(group => (
                                            <GroupRow
                                                key={group.id}
                                                group={group}
                                                items={childrenByGroup[group.id] ?? []}
                                                expanded={expandedGroups.has(group.id)}
                                                onToggle={() => toggleGroup(group.id)}
                                                selected={selectedIds.has(group.id)}
                                                onSelect={toggleSelect}
                                                onClick={handleRowClick}
                                                onSelectChild={toggleSelect}
                                                selectedIds={selectedIds}
                                                onDeleteChild={id => setSingleDeleteId(id)}
                                            />
                                        ))}
                                        {/* Standalone targets */}
                                        {sortedTargets.filter(t => !t.is_group && !t.parent_id).map(target => (
                                            <TargetRow
                                                key={target.id}
                                                target={target}
                                                selected={selectedIds.has(target.id)}
                                                onSelect={toggleSelect}
                                                onClick={handleRowClick}
                                                onDelete={id => setSingleDeleteId(id)}
                                            />
                                        ))}
                                    </>
                                )}

                                {/* No results */}
                                {sortedTargets.length === 0 && (search || typeFilter || riskFilter) && (
                                    <div className="py-12 text-center">
                                        <p className="text-sm text-[var(--text-muted)] m-0">
                                            No targets match your active filters
                                        </p>
                                        <button
                                            onClick={() => { setSearch(''); setTypeFilter(''); setRiskFilter(''); }}
                                            className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                                        >
                                            Clear all filters
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    ) : (
                        /* Grid Matrix View - Expanded for full width displays */
                        <div className="w-full">
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 2xl:grid-cols-5 gap-4">
                                {sortedTargets.map(target => (
                                    <TargetGridCard
                                        key={target.id}
                                        target={target}
                                        selected={selectedIds.has(target.id)}
                                        onSelect={toggleSelect}
                                        onClick={handleRowClick}
                                        onDelete={id => setSingleDeleteId(id)}
                                    />
                                ))}
                            </div>

                            {sortedTargets.length === 0 && (search || typeFilter || riskFilter) && (
                                <div className="py-12 text-center bg-[var(--bg-card)] rounded-2xl border border-[var(--border-default)]">
                                    <p className="text-sm text-[var(--text-muted)] m-0">
                                        No targets match your active filters
                                    </p>
                                    <button
                                        onClick={() => { setSearch(''); setTypeFilter(''); setRiskFilter(''); }}
                                        className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                                    >
                                        Clear all filters
                                    </button>
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Modals */}
            {showInventory && (
                <AddInventoryModal
                    groups={groups}
                    initialMode="asset"
                    initialHost={initialAddHost}
                    preselectedGroup={null}
                    onClose={() => { setShowInventory(false); setInitialAddHost(''); }}
                    onCreated={(t: ApiTarget) => handleCreated(t)}
                />
            )}

            {showBulk && (
                <BulkImportModal
                    groups={groups}
                    initialText={bulkInitialText}
                    onClose={() => { setShowBulk(false); setBulkInitialText(''); }}
                    onCreated={newTargets => {
                        handleCreated(newTargets);
                        setShowBulk(false);
                        setBulkInitialText('');
                    }}
                />
            )}

            <ConfirmDialog
                open={bulkDeleteConfirm}
                title="Delete targets"
                message={`Delete ${selectedIds.size} selected target${selectedIds.size !== 1 ? 's' : ''}? This will remove them and all associated scan data.`}
                confirmLabel="Delete"
                variant="danger"
                loading={bulkDeleting}
                onConfirm={handleBulkDelete}
                onCancel={() => setBulkDeleteConfirm(false)}
            />

            <ConfirmDialog
                open={!!singleDeleteId}
                title="Delete target"
                message={`Remove "${apiTargets.find(t => t.id === singleDeleteId)?.host ?? singleDeleteId}" from your inventory? Scans and findings are preserved.`}
                detail={singleDeleteError ?? undefined}
                confirmLabel={singleDeleting ? 'Deleting…' : 'Delete'}
                variant="danger"
                onConfirm={handleSingleDelete}
                onCancel={() => { setSingleDeleteId(null); setSingleDeleteError(null); }}
            />

            <style>{`
                @media (max-width: 767px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-col-lastscan { display: none !important; }
                    .tgt-col-scans    { display: none !important; }
                }
                @media (max-width: 479px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-col-findings { display: none !important; }
                }
            `}</style>
        </div>
    );
}
