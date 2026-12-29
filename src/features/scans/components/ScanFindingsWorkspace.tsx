'use client';
// src/features/scans/components/ScanFindingsWorkspace.tsx
// "Issues Found" tab: one toolbar (search, view, density, filters, refresh),
// grouped finding cards and the empty / loading / error states.

import { useId, useMemo, useState } from 'react';
import { AlignJustify, Filter, LayoutList, RotateCcw, Search, ShieldCheck, ShieldAlert, X } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';
import { getToolDisplayName } from '@/lib/config/tools';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';
import { SEV_ORDER, SEVERITY_CONFIG, type SevKey } from '@/lib/utils/severity';
import {
    PRIORITY_CONFIG,
    PRIORITY_ORDER,
    SEVERITY_COLOR,
    countByPriority,
    findingSeverity,
    priorityOf,
    type PriorityId,
} from '@/features/scans/lib/scan-metrics';
import { normaliseCategory } from '@/features/scans/lib/scan-findings-utils';
import ScanFindingCard from './ScanFindingCard';
import ScanFindingGroup from './ScanFindingGroup';
import ScanSegmented, { type SegmentedOption } from './ScanSegmented';
import { stagger } from './scan-report-style';

type ViewMode = 'priority' | 'severity';
type Density = 'comfortable' | 'compact';

const PAGE_SIZES = [25, 50, 100, 0] as const;
const DEFAULT_PAGE_SIZE = 50;
const SELECT_CLASS =
    'h-[34px] min-w-[150px] cursor-pointer rounded-[9px] border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-[13px] text-[var(--text-primary)] focus:border-[var(--accent-primary)] focus:outline-none focus:ring-[3px] focus:ring-[color-mix(in_srgb,var(--accent-primary)_14%,transparent)]';

const VIEW_OPTIONS: readonly SegmentedOption<ViewMode>[] = [
    { value: 'priority', label: 'Priority' },
    { value: 'severity', label: 'Severity' },
];
const DENSITY_OPTIONS: readonly SegmentedOption<Density>[] = [
    { value: 'comfortable', label: <LayoutList size={16} />, ariaLabel: 'Comfortable view', title: 'Comfortable view' },
    { value: 'compact', label: <AlignJustify size={16} />, ariaLabel: 'Compact view', title: 'Compact view' },
];

const STATUS_OPTIONS = [
    { value: 'open', label: 'Open' },
    { value: 'fixed', label: 'Fixed / Verified' },
    { value: 'accepted_risk', label: 'Accepted Risk' },
    { value: 'false_positive', label: 'False Positive' },
] as const;

interface Props {
    scanId: string;
    target: string;
    findings: Finding[];
    findingsLoading?: boolean;
    findingsError?: string;
    isLive: boolean;
    /** Plan-to-fix toggles only make sense once a score exists. */
    severityFilter: string;
    priorityFilter: PriorityId | null;
    onPriorityFilter: (priority: PriorityId | null) => void;
    onClearSeverityFilter: () => void;
    onRefresh: () => void;
    onSelectFinding: (finding: Finding) => void;
}

function EmptyState({ icon, title, body, action }: { icon: React.ReactNode; title: string; body: string; action?: React.ReactNode }) {
    return (
        <div className="grid justify-items-center gap-1.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-11 text-center shadow-xs">
            <span className="mb-1.5 grid size-[52px] place-items-center rounded-2xl bg-[var(--bg-elevated)] text-[var(--text-muted)]">{icon}</span>
            <h3 className="m-0 text-base font-bold text-[var(--text-primary)]">{title}</h3>
            <p className="m-0 max-w-[26rem] text-[13.5px] text-[var(--text-muted)]">{body}</p>
            {action}
        </div>
    );
}

export default function ScanFindingsWorkspace({
    scanId,
    target,
    findings,
    findingsLoading = false,
    findingsError,
    isLive,
    severityFilter,
    priorityFilter,
    onPriorityFilter,
    onClearSeverityFilter,
    onRefresh,
    onSelectFinding,
}: Props) {
    const fieldId = useId();
    const [search, setSearch] = useState('');
    const [view, setView] = useState<ViewMode>('priority');
    const [density, setDensity] = useState<Density>('comfortable');
    const [statusFilter, setStatusFilter] = useState('all');
    const [moduleFilter, setModuleFilter] = useState('all');
    const [owaspFilter, setOwaspFilter] = useState('all');
    const [showFilters, setShowFilters] = useState(false);
    const [pageSize, setPageSize] = useState<number>(DEFAULT_PAGE_SIZE);
    const [noticesOpen, setNoticesOpen] = useState(false);

    const modules = useMemo(() => [...new Set(findings.map(f => f.tool).filter(Boolean))], [findings]);
    const owaspCategories = useMemo(() => [...new Set(findings.map(f => normaliseCategory(f.owasp_category)).filter((c): c is string => c !== null))], [findings]);

    // Everything except the priority chip, so the chip counts match what each chip would show.
    const matched = useMemo(() => {
        const query = search.trim().toLowerCase();
        return findings.filter(f => {
            if (severityFilter !== 'all' && findingSeverity(f) !== severityFilter.toLowerCase()) return false;
            if (statusFilter !== 'all' && (f.status || 'open').toLowerCase() !== statusFilter) return false;
            if (moduleFilter !== 'all' && f.tool !== moduleFilter) return false;
            if (owaspFilter !== 'all' && normaliseCategory(f.owasp_category) !== owaspFilter) return false;
            if (!query) return true;
            return (
                f.title?.toLowerCase().includes(query) ||
                f.tool?.toLowerCase().includes(query) ||
                getToolDisplayName(f.tool).toLowerCase().includes(query) ||
                (Array.isArray(f.cve_ids) && f.cve_ids.some(cve => cve.toLowerCase().includes(query))) ||
                normaliseCategory(f.owasp_category)?.toLowerCase().includes(query) ||
                f.cwe_id?.toLowerCase().includes(query) ||
                f.description?.toLowerCase().includes(query)
            );
        });
    }, [findings, search, severityFilter, statusFilter, moduleFilter, owaspFilter]);

    const priorityCounts = useMemo(() => countByPriority(matched), [matched]);

    // Most severe first, so a page-size cut never hides the findings that matter most.
    const visible = useMemo(() => {
        const list = priorityFilter ? matched.filter(f => priorityOf(findingSeverity(f)) === priorityFilter) : matched;
        return [...list].sort((a, b) => SEV_ORDER.indexOf(findingSeverity(a)) - SEV_ORDER.indexOf(findingSeverity(b)));
    }, [matched, priorityFilter]);
    const paged = pageSize === 0 ? visible : visible.slice(0, pageSize);

    const dropdownFilterCount = (priorityFilter !== null ? 1 : 0) + (statusFilter !== 'all' ? 1 : 0) + (moduleFilter !== 'all' ? 1 : 0) + (owaspFilter !== 'all' ? 1 : 0);
    const anyFilter = dropdownFilterCount > 0 || severityFilter !== 'all' || search.trim() !== '';

    const clearAll = () => {
        setSearch('');
        setStatusFilter('all');
        setModuleFilter('all');
        setOwaspFilter('all');
        onPriorityFilter(null);
        onClearSeverityFilter();
    };

    const priorityOptions: SegmentedOption<PriorityId | 'all'>[] = [
        { value: 'all', label: 'All', count: matched.length },
        ...PRIORITY_ORDER.map(id => ({ value: id, label: PRIORITY_CONFIG[id].label, count: priorityCounts[id] })),
    ];

    const renderCards = (list: Finding[]) =>
        list.map((finding, index) => (
            <ScanFindingCard
                key={finding.id}
                finding={finding}
                index={index}
                onSelectFinding={onSelectFinding}
            />
        ));

    let body: React.ReactNode;
    if (findingsLoading && findings.length === 0) {
        body = (
            <div className="grid gap-2.5" role="status" aria-busy="true" aria-label="Loading findings">
                {[0, 1, 2, 3].map(i => (
                    <div
                        key={i}
                        className="sr-skel-card flex items-center gap-4 rounded-2xl p-5"
                        style={{ '--sk-d': `${i * 120}ms` } as React.CSSProperties}
                    >
                        <div className="sr-skel size-10 shrink-0 rounded-xl" style={{ '--sk-d': `${i * 120}ms` } as React.CSSProperties} />
                        <div className="grid min-w-0 flex-1 gap-2.5">
                            <div className="sr-skel h-3.5 rounded-md" style={{ width: `${68 - i * 7}%`, '--sk-d': `${i * 120 + 60}ms` } as React.CSSProperties} />
                            <div className="sr-skel h-2.5 rounded-full" style={{ width: `${44 - i * 4}%`, '--sk-d': `${i * 120 + 120}ms` } as React.CSSProperties} />
                        </div>
                        <div className="sr-skel hidden h-6 w-20 shrink-0 rounded-full sm:block" style={{ '--sk-d': `${i * 120 + 180}ms` } as React.CSSProperties} />
                    </div>
                ))}
            </div>
        );
    } else if (findings.length === 0) {
        body = findingsError ? null : isLive ? (
            <EmptyState
                icon={<ShieldAlert size={24} />}
                title="No findings yet"
                body="Findings appear here as each check finishes."
            />
        ) : (
            <EmptyState
                icon={<ShieldCheck size={24} className="text-[var(--status-success)]" />}
                title="No issues found"
                body="All checks finished and nothing needs your attention."
            />
        );
    } else if (visible.length === 0) {
        body = (
            <EmptyState
                icon={<Search size={24} />}
                title="No results match"
                body="Try a different search or clear the filters."
                action={
                    <button
                        type="button"
                        onClick={clearAll}
                        className="mt-2 inline-flex h-9 cursor-pointer items-center rounded-[10px] border border-[var(--border-default)] bg-[var(--bg-card)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] shadow-xs transition-colors hover:bg-[var(--bg-hover)]"
                    >
                        Clear filters
                    </button>
                }
            />
        );
    } else if (view === 'priority') {
        body = PRIORITY_ORDER.map(id => {
            const items = paged.filter(f => priorityOf(findingSeverity(f)) === id);
            if (items.length === 0) return null;
            const config = PRIORITY_CONFIG[id];
            // Notices fold away by default, unless the user is explicitly looking for them.
            const foldable = id === 'notice' && !anyFilter;
            return (
                <ScanFindingGroup
                    key={id}
                    title={config.label}
                    color={config.color}
                    count={items.length}
                    hint={config.hint}
                    collapsed={foldable && !noticesOpen}
                    onToggle={foldable ? () => setNoticesOpen(value => !value) : undefined}
                >
                    {renderCards(items)}
                </ScanFindingGroup>
            );
        });
    } else {
        body = SEV_ORDER.map((severity: SevKey) => {
            const items = paged.filter(f => findingSeverity(f) === severity);
            if (items.length === 0) return null;
            return (
                <ScanFindingGroup key={severity} title={SEVERITY_CONFIG[severity].label} color={SEVERITY_COLOR[severity]} count={items.length}>
                    {renderCards(items)}
                </ScanFindingGroup>
            );
        });
    }

    return (
        <div className="flex flex-col">
            {/* ── One toolbar ─────────────────────────────────────────── */}
            <div
                style={stagger(6)}
                className="sr-rv flex flex-wrap items-center gap-1.5 rounded-[13px] border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5 shadow-xs transition-shadow duration-300 focus-within:border-[var(--accent-primary)] focus-within:shadow-[0_0_0_4px_color-mix(in_srgb,var(--accent-primary)_12%,transparent)]"
            >
                <label className="relative min-w-[200px] flex-[1_1_100%] lg:flex-[1_1_260px]">
                    <span className="sr-only">Search issues</span>
                    <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
                    <input
                        type="search"
                        value={search}
                        onChange={event => setSearch(event.target.value)}
                        placeholder="Search issues, CVE, CWE, category…"
                        className="h-9 w-full border-0 bg-transparent pl-9 pr-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-faint)] focus:outline-none"
                    />
                </label>
                <ScanSegmented label="View by" prefix="View by" options={VIEW_OPTIONS} value={view} onChange={setView} />
                <ScanSegmented label="Layout" options={DENSITY_OPTIONS} value={density} onChange={setDensity} className="max-sm:hidden" />
                <button
                    type="button"
                    onClick={() => setShowFilters(value => !value)}
                    aria-expanded={showFilters}
                    aria-controls={`${fieldId}-filters`}
                    className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-[9px] bg-[var(--bg-elevated)] px-3.5 text-[13px] font-semibold text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-subtle)] aria-expanded:text-[var(--accent-primary-text)]"
                >
                    <Filter size={15} />
                    Filters
                    {dropdownFilterCount > 0 && <i className="size-1.5 rounded-full bg-[var(--accent-primary)]" aria-label={`${dropdownFilterCount} active`} />}
                </button>
                <button
                    type="button"
                    onClick={onRefresh}
                    aria-label="Refresh findings"
                    title="Refresh findings"
                    className="group/refresh inline-flex size-9 cursor-pointer items-center justify-center rounded-[9px] bg-[var(--bg-elevated)] text-[var(--text-primary)] transition-colors hover:bg-[var(--accent-subtle)]"
                >
                    <RotateCcw
                        size={15}
                        className={`transition-transform duration-500 [transition-timing-function:var(--sr-ease)] group-hover/refresh:-rotate-180 ${findingsLoading ? 'animate-spin' : ''}`}
                    />
                </button>
            </div>

            <div id={`${fieldId}-filters`} className="sr-collapse" data-open={showFilters} inert={!showFilters}>
                <div>
                    <div className="my-1.5 flex flex-wrap items-end gap-3.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-3">
                        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-muted)]">
                            Priority
                            <select
                                value={priorityFilter ?? 'all'}
                                onChange={event => onPriorityFilter(event.target.value === 'all' ? null : (event.target.value as PriorityId))}
                                className={SELECT_CLASS}
                            >
                                {priorityOptions.map(option => (
                                    <option key={option.value} value={option.value}>
                                        {option.label} ({option.count})
                                    </option>
                                ))}
                            </select>
                        </label>
                        <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-muted)]">
                            Status
                            <select value={statusFilter} onChange={event => setStatusFilter(event.target.value)} className={SELECT_CLASS}>
                                <option value="all">All statuses</option>
                                {STATUS_OPTIONS.map(option => (
                                    <option key={option.value} value={option.value}>{option.label}</option>
                                ))}
                            </select>
                        </label>
                        {owaspCategories.length > 0 && (
                            <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-muted)]">
                                Category
                                <select value={owaspFilter} onChange={event => setOwaspFilter(event.target.value)} className={SELECT_CLASS}>
                                    <option value="all">All categories</option>
                                    {owaspCategories.map(category => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                        {modules.length > 0 && (
                            <label className="flex flex-col gap-1 text-[11.5px] font-semibold text-[var(--text-muted)]">
                                Found by
                                <select value={moduleFilter} onChange={event => setModuleFilter(event.target.value)} className={SELECT_CLASS}>
                                    <option value="all">All checks</option>
                                    {modules.map(module => (
                                        <option key={module} value={module}>{getToolDisplayName(module)}</option>
                                    ))}
                                </select>
                            </label>
                        )}
                        <button
                            type="button"
                            onClick={clearAll}
                            className="ml-auto h-[34px] cursor-pointer px-2 text-[13px] font-semibold text-[var(--accent-primary-text)] hover:underline"
                        >
                            Clear filters
                        </button>
                    </div>
                </div>
            </div>

            {!(findingsError && findings.length === 0) && (
                <div className="mx-0.5 mb-3.5 mt-3 flex flex-wrap items-center justify-between gap-2.5 text-[12.5px] text-[var(--text-muted)]" aria-live="polite">
                    <span className="flex flex-wrap items-center gap-2">
                        <span>
                            Showing <b className="text-[var(--text-primary)] tabular-nums">{paged.length}</b> of{' '}
                            <b className="text-[var(--text-primary)] tabular-nums">{findings.length}</b> results
                            {search.trim() && <> for “{search.trim()}”</>}
                        </span>
                        {priorityFilter !== null && (
                            <button
                                type="button"
                                onClick={() => onPriorityFilter(null)}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--accent-subtle)] px-2.5 py-0.5 text-xs font-semibold text-[var(--accent-primary-text)]"
                                aria-label={`Remove ${PRIORITY_CONFIG[priorityFilter].label} priority filter`}
                            >
                                {PRIORITY_CONFIG[priorityFilter].label}
                                <X size={12} />
                            </button>
                        )}
                        {severityFilter !== 'all' && (
                            <button
                                type="button"
                                onClick={onClearSeverityFilter}
                                className="inline-flex cursor-pointer items-center gap-1 rounded-full bg-[var(--accent-subtle)] px-2.5 py-0.5 text-xs font-semibold capitalize text-[var(--accent-primary-text)]"
                                aria-label={`Remove ${severityFilter} severity filter`}
                            >
                                {severityFilter}
                                <X size={12} />
                            </button>
                        )}
                    </span>
                    {anyFilter && (
                        <button
                            type="button"
                            onClick={clearAll}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[7px] px-2 py-0.5 text-xs font-semibold transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]"
                        >
                            <X size={13} />
                            Clear all
                        </button>
                    )}
                </div>
            )}

            {findingsError && (
                <div className="mb-3.5">
                    <ErrorRetryBanner error={findingsError} compact showRequestId={false} onRetry={onRefresh} retryLabel="Try again" />
                </div>
            )}

            <div className="sr-list group/list" data-density={density}>
                {body}
            </div>

            {visible.length > 0 && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--border-subtle)] pb-1 pt-3 text-xs text-[var(--text-muted)]">
                    <span className="font-mono text-[11px] text-[var(--text-faint)]">
                        {target} · scan #{scanId.slice(0, 8)}
                    </span>
                    {visible.length > PAGE_SIZES[0] && (
                        <div className="flex items-center gap-1.5">
                            <span>Show:</span>
                            {PAGE_SIZES.map(size => (
                                <button
                                    key={size}
                                    type="button"
                                    onClick={() => setPageSize(size)}
                                    aria-pressed={pageSize === size}
                                    className="cursor-pointer rounded border border-[var(--border-default)] bg-[var(--bg-card)] px-2 py-0.5 font-mono text-xs font-bold text-[var(--text-secondary)] transition-colors hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)] aria-pressed:border-[var(--accent-primary)] aria-pressed:bg-[var(--accent-primary)] aria-pressed:text-white"
                                >
                                    {size === 0 ? 'All' : size}
                                </button>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}
