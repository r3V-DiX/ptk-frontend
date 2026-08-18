'use client';

import { useEffect, useState, useMemo, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { ptkClient } from '@/lib/api/client';
import { Search, Plus, Upload, Play, Trash2, ChevronDown, ChevronRight, X, AlertTriangle, Crosshair, Globe, Sparkles, Layers, FileSpreadsheet, ArrowRight, Clock } from 'lucide-react';
import type { ApiTarget } from './shared';
import { riskMeta, timeAgo } from './shared';
import TypeBadge from '@/components/targets/TypeBadge';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { PersonalEmptyState } from '@/components/shell/PersonalEmptyState';

type TabKey = 'all' | 'groups';
type SortKey = 'host' | 'risk' | 'findings' | 'lastScanned';
type SortDir = 'asc' | 'desc';

function scoreToGrade(score: number): { grade: string; color: string; bg: string } {
    if (score >= 85) return { grade: 'A', color: '#22C55E', bg: 'rgba(34,197,94,0.10)' };
    if (score >= 65) return { grade: 'B', color: '#3B82F6', bg: 'rgba(59,130,246,0.10)' };
    if (score >= 45) return { grade: 'C', color: '#F59E0B', bg: 'rgba(245,158,11,0.10)' };
    if (score >= 20) return { grade: 'D', color: '#EA580C', bg: 'rgba(234,88,12,0.10)' };
    return { grade: 'F', color: '#DC2626', bg: 'rgba(220,38,38,0.10)' };
}

function StatsStrip({ targets }: { targets: ApiTarget[] }) {
    const real = targets.filter(t => !t.is_group);
    const totalAssets = real.length;
    const atRisk = real.filter(t => t.stats?.score != null && t.stats.score < 65).length;
    const critHigh = real.reduce((s, t) =>
        s + (t.stats?.open_by_severity?.critical ?? 0) + (t.stats?.open_by_severity?.high ?? 0), 0);
    const scanned = real.filter(t => t.stats?.score != null);
    const avgScore = scanned.length > 0
        ? Math.round(scanned.reduce((s, t) => s + t.stats!.score!, 0) / scanned.length)
        : null;
    const gradeInfo = avgScore != null ? scoreToGrade(avgScore) : null;

    const cards = [
        { label: 'Total Assets', value: String(totalAssets), color: 'text-[var(--text-primary)]', sub: `${targets.filter(t => t.is_group).length} groups`, icon: Globe },
        { label: 'At Risk', value: String(atRisk), color: atRisk > 0 ? 'text-[var(--sev-high-text)]' : 'text-[var(--text-muted)]', sub: 'grade C or below', icon: AlertTriangle },
        { label: 'Critical + High', value: String(critHigh), color: critHigh > 0 ? 'text-[var(--sev-critical-text)]' : 'text-[var(--text-muted)]', sub: 'open findings', icon: Layers },
        { label: 'Portfolio Grade', value: gradeInfo?.grade ?? '—', color: gradeInfo ? 'text-[var(--accent-primary-text)]' : 'text-[var(--text-muted)]', sub: avgScore != null ? `avg score ${avgScore}` : 'no scans yet', icon: Sparkles },
    ];

    return (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 py-4">
            {cards.map(c => {
                const Icon = c.icon;
                return (
                    <div key={c.label} className="p-4 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs flex items-center justify-between">
                        <div>
                            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1">
                                {c.label}
                            </span>
                            <div className={`text-2xl sm:text-3xl font-black font-mono tracking-tight ${c.color}`}>
                                {c.value}
                            </div>
                            <span className="text-[11px] text-[var(--text-muted)] block mt-1">
                                {c.sub}
                            </span>
                        </div>
                        <div className="p-2.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] text-[var(--text-muted)]">
                            <Icon size={20} />
                        </div>
                    </div>
                );
            })}
        </div>
    );
}

function FilterBar({
    search, onSearch, typeFilter, onTypeFilter, riskFilter, onRiskFilter,
}: {
    search: string; onSearch: (v: string) => void;
    typeFilter: string; onTypeFilter: (v: string) => void;
    riskFilter: string; onRiskFilter: (v: string) => void;
}) {
    return (
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 py-2">
            <div className="relative flex-1 max-w-md">
                <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                <input
                    id="tgt-search-input"
                    name="targetSearch"
                    value={search}
                    onChange={e => onSearch(e.target.value)}
                    placeholder="Search target domain, IP, or tags..."
                    aria-label="Search targets"
                    className="w-full h-11 pl-10 pr-9 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] outline-none transition-all shadow-2xs"
                />
                {search && (
                    <button
                        onClick={() => onSearch('')}
                        aria-label="Clear search"
                        className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer"
                    >
                        <X size={14} />
                    </button>
                )}
            </div>

            <div className="flex items-center gap-2.5">
                <div className="relative">
                    <select
                        id="tgt-filter-type"
                        value={typeFilter}
                        onChange={e => onTypeFilter(e.target.value)}
                        className="h-11 pl-3.5 pr-8 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none cursor-pointer appearance-none transition-all shadow-2xs"
                    >
                        <option value="">All Types</option>
                        <option value="domain">Domain</option>
                        <option value="subdomain">Subdomain</option>
                        <option value="ip">IP</option>
                        <option value="url">URL</option>
                        <option value="cidr">CIDR</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                </div>

                <div className="relative">
                    <select
                        id="tgt-filter-risk"
                        value={riskFilter}
                        onChange={e => onRiskFilter(e.target.value)}
                        className="h-11 pl-3.5 pr-8 rounded-xl bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] outline-none cursor-pointer appearance-none transition-all shadow-2xs"
                    >
                        <option value="">All Risk</option>
                        <option value="critical">Critical</option>
                        <option value="high">High</option>
                        <option value="medium">Medium</option>
                        <option value="low">Low</option>
                        <option value="clean">Clean</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none" />
                </div>
            </div>
        </div>
    );
}

function MultiSelectBar({
    count, onDelete, onClear,
}: {
    count: number; onDelete: () => void; onClear: () => void;
}) {
    if (count === 0) return null;
    return (
        <div className="flex items-center justify-between gap-3 p-3 mb-3 rounded-xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] shadow-xs animate-fadeUp">
            <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[var(--accent-primary)] animate-pulse" />
                <span className="text-xs font-bold text-[var(--accent-primary-text)] font-mono">
                    {count} {count === 1 ? 'target' : 'targets'} selected
                </span>
            </div>
            <div className="flex items-center gap-2">
                <button
                    onClick={onDelete}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold text-[var(--sev-critical-text)] bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical-bg)]/80 transition-colors cursor-pointer shadow-2xs"
                >
                    <Trash2 size={12} />
                    <span>Delete Selected</span>
                </button>
                <button
                    onClick={onClear}
                    className="px-3 py-1.5 rounded-lg text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] transition-colors cursor-pointer"
                >
                    Cancel
                </button>
            </div>
        </div>
    );
}

function SortHeader({
    label, sortKey, currentSort, currentDir, onSort,
}: {
    label: string; sortKey: SortKey; currentSort: SortKey; currentDir: SortDir; onSort: (k: SortKey) => void;
}) {
    const active = currentSort === sortKey;
    return (
        <button
            onClick={() => onSort(sortKey)}
            className={`inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-wider transition-colors cursor-pointer ${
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

function SeverityBar({ crit, high, med, low }: { crit: number; high: number; med: number; low: number }) {
    const total = crit + high + med + low;
    if (total === 0) return <span className="text-xs text-[var(--text-muted)] font-mono">—</span>;
    const segs = [
        { val: crit, color: 'bg-[var(--sev-critical)]' },
        { val: high, color: 'bg-[var(--sev-high)]' },
        { val: med,  color: 'bg-[var(--sev-medium)]' },
        { val: low,  color: 'bg-[var(--sev-low)]' },
    ].filter(s => s.val > 0);
    return (
        <div title={`Critical: ${crit}, High: ${high}, Med: ${med}, Low: ${low}`} className="flex flex-col gap-1.5 w-full max-w-[110px]">
            <div className="flex h-2 rounded-full overflow-hidden gap-0.5 bg-[var(--bg-elevated)] p-0.5 border border-[var(--border-subtle)]">
                {segs.map((s, i) => (
                    <div key={i} className={`h-full rounded-full ${s.color}`} style={{ flex: s.val / total }} />
                ))}
            </div>
            <span className="text-[11px] font-bold font-mono text-[var(--text-secondary)]">
                {total} open
            </span>
        </div>
    );
}

function TargetRow({
    target, selected, onSelect, onClick, onDelete,
}: {
    target: ApiTarget; selected: boolean; onSelect: (id: string) => void; onClick: (id: string) => void; onDelete: (id: string) => void;
}) {
    const router = useRouter();
    const [hover, setHover] = useState(false);
    const rawScore = target.stats?.score;
    const score = rawScore != null ? Math.round(rawScore) : null;
    const gradeInfo = score != null ? scoreToGrade(score) : null;
    const { grade, color: gradeColor, bg: gradeBg } = gradeInfo ?? { grade: '?', color: 'var(--text-muted)', bg: 'var(--bg-elevated)' };
    const { color: accentColor } = score != null ? riskMeta(score) : { color: 'transparent' };
    const crit = target.stats?.open_by_severity?.critical ?? 0;
    const high = target.stats?.open_by_severity?.high ?? 0;
    const med  = target.stats?.open_by_severity?.medium ?? 0;
    const low  = target.stats?.open_by_severity?.low ?? 0;

    return (
        <div
            onMouseEnter={() => setHover(true)}
            onMouseLeave={() => setHover(false)}
            onClick={() => onClick(target.id)}
            className={`grid grid-cols-[36px_1fr_80px_130px_120px_100px] items-center gap-4 px-5 py-4 border-b border-[var(--border-subtle)] transition-all cursor-pointer ${
                selected
                    ? 'bg-[var(--accent-subtle)]/60'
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

            {/* Host + Type Badge + Name */}
            <div className="flex items-center gap-3 min-w-0 overflow-hidden">
                <span className="text-sm sm:text-[15px] font-semibold font-mono text-[var(--text-primary)] hover:text-[var(--accent-primary)] transition-colors truncate">
                    {target.host}
                </span>
                {target.type && <TypeBadge type={target.type} size="sm" />}
                {target.name && (
                    <span className="text-xs text-[var(--text-muted)] truncate hidden sm:inline">
                        ({target.name})
                    </span>
                )}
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

            {/* Last Scanned Timestamp */}
            <div className="tgt-col-lastscan flex items-center gap-1.5 text-xs text-[var(--text-muted)]">
                <Clock size={13} className="opacity-60" />
                <span>{timeAgo(target.last_scanned_at)}</span>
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
                            onClick={() => onDelete(target.id)}
                            title={`Delete ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] hover:bg-[var(--sev-critical)] hover:text-white transition-all cursor-pointer shadow-2xs"
                        >
                            <Trash2 size={13} />
                        </button>
                        <button
                            type="button"
                            onClick={() => onClick(target.id)}
                            title={`View Details for ${target.host}`}
                            className="p-1.5 rounded-lg bg-[var(--bg-elevated)] text-[var(--text-secondary)] border border-[var(--border-default)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-all cursor-pointer shadow-2xs"
                        >
                            <ChevronRight size={14} />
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

function GroupRow({
    group, items, expanded, onToggle, selected, onSelect, onClick, onSelectChild, selectedIds, onDeleteChild,
}: {
    group: ApiTarget; items: ApiTarget[]; expanded: boolean;
    onToggle: () => void; selected: boolean; onSelect: (id: string) => void;
    onClick: (id: string) => void; onSelectChild: (id: string) => void; selectedIds: Set<string>;
    onDeleteChild?: (id: string) => void;
}) {
    const router = useRouter();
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
                className={`grid grid-cols-[36px_1fr_80px_130px_120px_100px] items-center gap-4 px-5 py-4 border-b border-[var(--border-subtle)] transition-all cursor-pointer ${
                    selected
                        ? 'bg-[var(--accent-subtle)]/60'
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
                    <Clock size={13} className="opacity-60" />
                    <span>{timeAgo(group.last_scanned_at)}</span>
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

function ZeroState({ onAdd, onImport }: { onAdd: () => void; onImport: () => void }) {
    return (
        <div className="flex-1 w-full py-8 px-2 flex flex-col justify-center space-y-6">
            {/* Center Hero Banner - Full Width Card */}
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
                            <span>Add Single Target</span>
                        </button>
                        <button
                            type="button"
                            onClick={onImport}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-xs"
                        >
                            <Upload size={15} />
                            <span>Bulk CSV / Text Import</span>
                        </button>
                    </div>
                </div>
            </div>

            {/* 3 Guidance Cards - Full Width Grid */}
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

export default function TargetsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();
    const { isPersonal } = usePersonalContext();

    const [apiTargets, setApiTargets] = useState<ApiTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const [tab, setTab] = useState<TabKey>('all');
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

    // Detect ?add=... or ?target=... in searchParams
    useEffect(() => {
        const addParam = searchParams.get('add') || searchParams.get('target');
        if (addParam) {
            setInitialAddHost(addParam);
            setShowInventory(true);
        }
    }, [searchParams]);

    const [quickAddHost, setQuickAddHost] = useState('');
    const [quickAdding, setQuickAdding] = useState(false);
    const [quickAddError, setQuickAddError] = useState('');

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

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
            list = list.filter(t => {
                if (t.stats?.score == null) return false;
                const { label } = riskMeta(t.stats.score);
                return label.toLowerCase() === riskFilter;
            });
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

    const handleBulkPaste = useCallback((text: string) => {
        setBulkInitialText(text);
        setShowBulk(true);
    }, []);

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

    // Separate groups and standalone targets for "all" tab rendering
    const renderRows = useMemo(() => {
        if (tab === 'groups') {
            return sortedTargets.filter(t => t.is_group);
        }
        // "all" tab: show groups with their children, then standalone
        const groupIds = new Set(sortedTargets.filter(t => t.is_group).map(t => t.id));
        const standalone = sortedTargets.filter(t => !t.is_group && !t.parent_id);
        const childIds = new Set(sortedTargets.filter(t => !t.is_group && t.parent_id).map(t => t.id));
        return { groupIds, standalone, childIds };
    }, [sortedTargets, tab]);

    return (
        <div style={{
            display: 'flex', flexDirection: 'column',
            height: 'calc(100vh - var(--topnav-height))', overflow: 'hidden',
            backgroundColor: 'var(--bg-primary)',
        }}>
            {/* Top Enterprise Control Card */}
            <div className="p-4 sm:p-6 pb-0 flex-shrink-0">
                <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
                    {/* Upper Row: Title + Status + Action CTAs */}
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
                        <div className="flex items-center gap-4">
                            <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                                <Crosshair size={24} strokeWidth={2.2} />
                            </div>
                            <div>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                        Target Inventory &amp; Perimeter Scopes
                                    </h1>
                                    <span className="px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                                        {apiTargets.length} {apiTargets.length === 1 ? 'Asset' : 'Assets'}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                                    Cataloged external endpoints, apex domains, CIDR subnets, and active attack surfaces.
                                </p>
                            </div>
                        </div>

                        {/* Actions Group */}
                        <div className="flex items-center gap-3 flex-wrap">
                            <button
                                type="button"
                                onClick={() => setShowBulk(true)}
                                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                            >
                                <Upload size={15} />
                                <span>Bulk Import</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowInventory(true)}
                                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs"
                            >
                                <Plus size={15} strokeWidth={2.5} />
                                <span>Add Target</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => router.push('/dashboard/scans/new')}
                                className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs"
                            >
                                <Play size={14} className="fill-current" />
                                <span>Run Scan</span>
                            </button>
                        </div>
                    </div>

                    {/* Bottom Row: Quick-Add Scanner Input + Segmented Tab Switcher */}
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 pt-5 border-t border-[var(--border-subtle)]">
                        {/* Inline Quick-Add Asset Input */}
                        <div className="flex items-center gap-3 max-w-lg w-full">
                            <div className="relative flex-1">
                                <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                                    <Globe size={16} />
                                </div>
                                <input
                                    id="tgt-quick-add-input"
                                    name="quickAddHost"
                                    value={quickAddHost}
                                    onChange={(e) => setQuickAddHost(e.target.value)}
                                    onKeyDown={(e) => { if (e.key === 'Enter') handleQuickAdd(); }}
                                    aria-label="Quick-add target host"
                                    placeholder="Quick-add: e.g. api.example.com or 192.168.1.0/24"
                                    className="w-full h-11 pl-11 pr-4 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
                                />
                            </div>
                            <button
                                type="button"
                                onClick={handleQuickAdd}
                                disabled={quickAdding || !quickAddHost.trim()}
                                className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs whitespace-nowrap"
                            >
                                {quickAdding ? (
                                    <>
                                        <span className="w-3.5 h-3.5 rounded-full border-2 border-transparent border-t-white animate-spin" />
                                        <span>Adding...</span>
                                    </>
                                ) : (
                                    <>
                                        <Plus size={15} strokeWidth={2.5} />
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
                                        className={`inline-flex items-center gap-2 h-9 px-4 rounded-lg text-xs sm:text-sm font-bold transition-all duration-200 cursor-pointer whitespace-nowrap ${
                                            isActive
                                                ? 'bg-[var(--accent-primary)] text-[var(--text-inverse)] shadow-md shadow-[var(--accent-primary)]/20'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]/60'
                                        }`}
                                    >
                                        <span>{t.label}</span>
                                        <span
                                            className={`px-2 py-0.2 rounded-full text-xs font-mono font-bold ${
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
            </div>

            {/* Body */}
            <div className="tgt-body" style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '0 24px' }}>

                {/* Stats + Filter */}
                {!loading && apiTargets.length > 0 && (
                    <>
                        <StatsStrip targets={apiTargets} />
                        <FilterBar
                            search={search} onSearch={setSearch}
                            typeFilter={typeFilter} onTypeFilter={setTypeFilter}
                            riskFilter={riskFilter} onRiskFilter={setRiskFilter}
                        />
                    </>
                )}

                {/* Error */}
                {error && (
                    <div style={{
                        display: 'flex', alignItems: 'center', gap: 8,
                        padding: '10px 14px', margin: '10px 0',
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

                {/* Loading */}
                {loading && apiTargets.length === 0 && (
                    <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                        {[0, 1, 2, 3, 4].map(i => (
                            <div key={i} className="ptk-skeleton" style={{ height: 44, borderRadius: 'var(--radius-sm)', opacity: 1 - i * 0.15 }} />
                        ))}
                    </div>
                )}

                {/* Zero state */}
                {!loading && apiTargets.length === 0 && !error && (
                    <ZeroState onAdd={() => setShowInventory(true)} onImport={() => setShowBulk(true)} />
                )}

                {/* Table */}
                {!loading && apiTargets.length > 0 && (
                    <>
                        <MultiSelectBar
                            count={selectedIds.size}
                            onDelete={() => setBulkDeleteConfirm(true)}
                            onClear={() => setSelectedIds(new Set())}
                        />

                        {/* Table Container Card */}
                        <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden flex flex-col flex-1 min-h-0 mb-6">
                            {/* Table header */}
                            <div className="tgt-tbl-hdr grid grid-cols-[36px_1fr_80px_130px_120px_100px] items-center gap-4 px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)] flex-shrink-0">
                                <div />
                                <SortHeader label="Target Scope" sortKey="host" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                                <SortHeader label="Grade" sortKey="risk" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} />
                                <div className="tgt-col-findings"><SortHeader label="Findings" sortKey="findings" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                                <div className="tgt-col-lastscan"><SortHeader label="Last Scan" sortKey="lastScanned" currentSort={sortKey} currentDir={sortDir} onSort={handleSort} /></div>
                                <span className="tgt-col-scans text-[11px] font-bold text-[var(--text-muted)] uppercase tracking-wider text-right">Scans</span>
                            </div>

                            {/* Table body */}
                            <div className="flex-1 overflow-y-auto overflow-x-hidden min-h-0 divide-y divide-[var(--border-subtle)]">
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
                                            No targets match your filters
                                        </p>
                                        <button
                                            onClick={() => { setSearch(''); setTypeFilter(''); setRiskFilter(''); }}
                                            className="mt-2 text-xs font-bold text-[var(--accent-primary-text)] hover:underline cursor-pointer bg-transparent border-none"
                                        >
                                            Clear filters
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>
                    </>
                )}
            </div>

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
                message={`Delete ${selectedIds.size} selected target${selectedIds.size !== 1 ? 's' : ''}? This will remove them and all associated data.`}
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
                /* Stats strip: 4-col → 2-col on mobile */
                @media (max-width: 599px) {
                    .tgt-stats     { grid-template-columns: repeat(2, 1fr) !important; }
                    .tgt-body      { padding: 0 12px !important; }
                    .tgt-filterbar { flex-wrap: wrap !important; }
                    .tgt-btn-label { display: none; }
                }

                /* Table: hide Last Scan + Scans at ≤767px */
                @media (max-width: 767px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-tbl-row { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-col-lastscan { display: none !important; }
                    .tgt-col-scans    { display: none !important; }
                }

                /* Table: hide Findings bar at ≤479px */
                @media (max-width: 479px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-tbl-row { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-col-findings { display: none !important; }
                }

                /* Header padding reduce */
                @media (max-width: 599px) {
                    .tgt-tbl-hdr { padding-left: 8px !important; padding-right: 8px !important; }
                    .tgt-tbl-row { padding-left: 8px !important; padding-right: 8px !important; }
                }
            `}</style>
        </div>
    );
}
