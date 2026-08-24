'use client';

import React, { useEffect, useRef, useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ChevronDown, ArrowUpDown, Check } from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { useReportsSummary } from '@/features/reports/hooks/use-reports-summary';
import { useReportsList } from '@/features/reports/hooks/use-reports-list';
import { ReportsHeader } from '@/features/reports/components/ReportsHeader';
import { ReportsStats } from '@/features/reports/components/ReportsStats';
import { ReportsAnalytics } from '@/features/reports/components/ReportsAnalytics';
import { GenerateReportModal } from '@/features/reports/components/GenerateReportModal';
import { ReportsTable } from '@/features/reports/components/ReportsTable';
import { ReportFilters } from '@/features/reports/components/ReportFilters';
import { ActiveReportFilters } from '@/features/reports/components/ActiveReportFilters';
import { useAuth } from '@/contexts/auth-context';
import { listScans } from '@/features/scans/services/scans.service';
import { DEFAULT_REPORTS_LIST_QUERY, DEFAULT_REPORTS_SUMMARY_RANGE } from '@/features/reports/types';
import type { ReportsListQuery, ReportsListSort, ReportsSource, ReportFormat, ReportStatus, ReportsSummaryRange } from '@/features/reports/types';

// Bulk is intentionally absent — GET /api/v2/reports does not support
// unified bulk-report listing yet (bulk export never creates Report rows;
// see the Chunk 2A/5 reports). Bulk report detail/export routes elsewhere
// in the app are untouched.
const SOURCE_TABS: { key: ReportsSource | 'all'; label: string }[] = [
    { key: 'all',         label: 'All Reports' },
    { key: 'single_scan', label: 'Single Scans' },
    { key: 'scheduled',   label: 'Scheduled' },
];

// Only the three sorts the backend actually supports — "Highest severity"
// and "Target (A-Z)" from the old client-side sort have no backend
// equivalent and were dropped rather than faked over one page of results.
const SORT_OPTIONS: { key: ReportsListSort; label: string }[] = [
    { key: 'newest',        label: 'Newest first' },
    { key: 'oldest',        label: 'Oldest first' },
    { key: 'most_findings', label: 'Most findings' },
];

const SEARCH_DEBOUNCE_MS = 300;

export default function ReportsPage() {
    const router = useRouter();
    const { success, error: toastError } = useToast();

    const [searchInput, setSearchInput] = useState('');
    const [query, setQuery] = useState<Partial<ReportsListQuery>>({ ...DEFAULT_REPORTS_LIST_QUERY });
    const [summaryRange, setSummaryRange] = useState<ReportsSummaryRange>(DEFAULT_REPORTS_SUMMARY_RANGE);
    const [isGenerateModalOpen, setIsGenerateModalOpen] = useState(false);
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [sortOpen, setSortOpen] = useState(false);
    const sortRef = useRef<HTMLDivElement>(null);

    // Debounce free-text search -> query.q, resetting to page 1. Never
    // filters the currently-loaded page client-side — a new debounced
    // value always triggers a fresh server request via useReportsList.
    useEffect(() => {
        const t = setTimeout(() => {
            const trimmed = searchInput.trim();
            setQuery((q) => (((q.q ?? '') === trimmed) ? q : { ...q, q: trimmed || undefined, offset: 0 }));
        }, SEARCH_DEBOUNCE_MS);
        return () => clearTimeout(t);
    }, [searchInput]);

    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (sortRef.current && !sortRef.current.contains(e.target as Node)) setSortOpen(false);
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    const {
        reports,
        pagination,
        isLoading,
        isRefreshing: listRefreshing,
        error: listError,
        refresh: refreshList,
    } = useReportsList(query);

    const {
        summary,
        isLoading: summaryLoading,
        isRefreshing: summaryRefreshing,
        error: summaryError,
        refresh: refreshSummary,
    } = useReportsSummary(summaryRange);

    const { user, activeOrgId } = useAuth();
    const [hasCompletedScans, setHasCompletedScans] = useState(false);

    useEffect(() => {
        let mounted = true;
        (async () => {
            try {
                const res = await listScans({ limit: 1, status: 'completed' });
                if (mounted) {
                    setHasCompletedScans((res.total ?? 0) > 0 || (res.items && res.items.length > 0));
                }
            } catch {
                if (mounted) setHasCompletedScans(false);
            }
        })();
        return () => {
            mounted = false;
        };
    }, [activeOrgId]);

    const memberships = user?.memberships || [];
    const hasOtherOrgs = memberships.length > 1;
    const orgName = (activeOrgId && activeOrgId !== 'personal') ? 'this organization' : 'Personal Workspace';

    const handleRefreshAll = () => {
        refreshList();
        refreshSummary();
    };

    const limit = query.limit ?? DEFAULT_REPORTS_LIST_QUERY.limit;
    const currentPage = Math.floor((query.offset ?? 0) / limit) + 1;

    const handleSourceChange = (source: ReportsSource | 'all') => {
        setQuery((q) => ({ ...q, source: source === 'all' ? undefined : source, offset: 0 }));
    };

    const handleSortChange = (sort: ReportsListSort) => {
        setQuery((q) => ({ ...q, sort, offset: 0 }));
        setSortOpen(false);
    };

    const handlePageChange = (page: number) => {
        setQuery((q) => ({ ...q, offset: (page - 1) * limit }));
    };

    const handleApplyFilters = (filters: {
        status?: ReportStatus;
        format?: ReportFormat;
        dateFrom?: string;
        dateTo?: string;
    }) => {
        setQuery((q) => ({
            ...q,
            status: filters.status,
            format: filters.format,
            dateFrom: filters.dateFrom,
            dateTo: filters.dateTo,
            offset: 0,
        }));
    };

    const handleResetAdvancedFilters = () => {
        setQuery((q) => ({
            ...q,
            status: undefined,
            format: undefined,
            dateFrom: undefined,
            dateTo: undefined,
            offset: 0,
        }));
    };

    const clearAllCriteria = () => {
        setSearchInput('');
        setQuery({ ...DEFAULT_REPORTS_LIST_QUERY });
    };

    const handleDownload = async (scanId: string, format: ReportFormat) => {
        const key = `${scanId}-${format}`;
        setDownloading((prev) => ({ ...prev, [key]: true }));
        try {
            await downloadReport(scanId, format);
            success(`${format.toUpperCase()} report downloaded`);
        } catch (err: unknown) {
            const e = err as { error?: { detail?: string }; message?: string };
            toastError(e?.error?.detail ?? e?.message ?? 'Download failed');
        } finally {
            setDownloading((prev) => ({ ...prev, [key]: false }));
        }
    };

    const handleView = (scanId: string) => {
        router.push(`/dashboard/reports/${scanId}`);
    };

    const activeAdvancedCount = useMemo(() => {
        let count = 0;
        if (query.status) count++;
        if (query.format) count++;
        if (query.dateFrom || query.dateTo) count++;
        return count;
    }, [query.status, query.format, query.dateFrom, query.dateTo]);

    const hasActiveQuery = Boolean(
        query.q ||
        query.source ||
        query.status ||
        query.format ||
        query.dateFrom ||
        query.dateTo
    );
    const activeSource = query.source ?? 'all';

    return (
        <div className="space-y-4 pb-12 animate-fadeUp">
            {/* ── 1. Page Header ───────────────────────────────────────────────── */}
            <ReportsHeader
                onRefresh={handleRefreshAll}
                isRefreshing={listRefreshing || isLoading || summaryRefreshing}
                onGenerateReport={() => setIsGenerateModalOpen(true)}
            />

            {/* ── 2. Summary Stat Cards (GET /api/v2/reports/summary) ────────────── */}
            <ReportsStats
                summary={summary}
                isLoading={summaryLoading}
                error={summaryError}
                onRetry={refreshSummary}
            />

            {/* ── 3. Reports Analytics (Over Time, Top Targets, Severity) ────────── */}
            <ReportsAnalytics
                summary={summary}
                isLoading={summaryLoading}
                range={summaryRange}
                onRangeChange={setSummaryRange}
            />

            {/* ── 4. Search, Source Tabs, Filters & Sort (GET /api/v2/reports) ──── */}
            <div className="space-y-2.5">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                    {/* Search Input */}
                    <div className="relative flex-1 max-w-xl">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                            <Search size={15} />
                        </div>
                        <input
                            id="reports-search-input"
                            name="reportsSearch"
                            type="text"
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') setSearchInput('');
                            }}
                            placeholder="Search reports, targets, or IDs..."
                            aria-label="Search reports, targets, or IDs"
                            className="w-full h-9 pl-9 pr-9 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-sans outline-none transition-all shadow-2xs"
                        />
                        {searchInput && (
                            <button
                                type="button"
                                onClick={() => setSearchInput('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
                                aria-label="Clear search"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    <div className="flex items-center gap-2 flex-wrap justify-between md:justify-end">
                        {/* Source tabs — All / Single Scans / Scheduled (no Bulk; see module docs) */}
                        <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs">
                            {SOURCE_TABS.map((t) => {
                                const isActive = activeSource === t.key;
                                return (
                                    <button
                                        key={t.key}
                                        type="button"
                                        onClick={() => handleSourceChange(t.key)}
                                        className={`h-7 px-3 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                                            isActive
                                                ? 'bg-[var(--accent-primary)] text-white shadow-2xs'
                                                : 'text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                                        }`}
                                    >
                                        {t.label}
                                    </button>
                                );
                            })}
                        </div>

                        {/* Advanced Filters Popover */}
                        <ReportFilters
                            status={query.status}
                            format={query.format}
                            dateFrom={query.dateFrom}
                            dateTo={query.dateTo}
                            onApply={handleApplyFilters}
                            onReset={handleResetAdvancedFilters}
                            activeCount={activeAdvancedCount}
                        />

                        {/* Sort dropdown — Newest / Oldest / Most Findings */}
                        <div ref={sortRef} className="relative">
                            <button
                                type="button"
                                onClick={() => setSortOpen((o) => !o)}
                                className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                            >
                                <ArrowUpDown size={12} className="text-[var(--text-muted)]" />
                                <span>{SORT_OPTIONS.find((o) => o.key === (query.sort ?? 'newest'))?.label}</span>
                                <ChevronDown size={12} className="text-[var(--text-muted)]" />
                            </button>

                            {sortOpen && (
                                <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl z-50 py-1.5 animate-fadeUp">
                                    {SORT_OPTIONS.map((opt) => (
                                        <button
                                            key={opt.key}
                                            type="button"
                                            onClick={() => handleSortChange(opt.key)}
                                            className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer border-none bg-transparent ${
                                                (query.sort ?? 'newest') === opt.key
                                                    ? 'text-[var(--accent-primary)] font-bold bg-[var(--accent-subtle)]'
                                                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                                            }`}
                                        >
                                            <span>{opt.label}</span>
                                            {(query.sort ?? 'newest') === opt.key && <Check size={13} />}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Removable Active Filter Chips */}
                <ActiveReportFilters
                    status={query.status}
                    format={query.format}
                    dateFrom={query.dateFrom}
                    dateTo={query.dateTo}
                    onRemoveStatus={() => setQuery((q) => ({ ...q, status: undefined, offset: 0 }))}
                    onRemoveFormat={() => setQuery((q) => ({ ...q, format: undefined, offset: 0 }))}
                    onRemoveDate={() => setQuery((q) => ({ ...q, dateFrom: undefined, dateTo: undefined, offset: 0 }))}
                    onClearAll={handleResetAdvancedFilters}
                />
            </div>

            {/* ── 5. Reports Table (GET /api/v2/reports, server-side pagination) ─── */}
            <ReportsTable
                reports={reports}
                pagination={pagination}
                isLoading={isLoading}
                error={listError}
                onRetry={refreshList}
                page={currentPage}
                onPageChange={handlePageChange}
                onView={handleView}
                onDownload={handleDownload}
                downloadingKeys={downloading}
                hasActiveQuery={hasActiveQuery}
                onClearQuery={clearAllCriteria}
                onGenerateReport={() => setIsGenerateModalOpen(true)}
                hasOtherOrgs={hasOtherOrgs}
                orgName={orgName}
                hasCompletedScans={hasCompletedScans}
            />

            {/* ── 6. Generate Report Modal ─────────────────────────────────────── */}
            <GenerateReportModal
                isOpen={isGenerateModalOpen}
                onClose={() => setIsGenerateModalOpen(false)}
                onSuccess={() => {
                    refreshList();
                    refreshSummary();
                }}
            />
        </div>
    );
}
