'use client';

import React, { useMemo, useState, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  FileText,
  Search,
  X,
  Clock,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  ShieldCheck,
  Play,
  Filter,
  SlidersHorizontal,
  ChevronDown,
  ArrowUpDown,
  Check,
} from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { ReportRow, SkeletonRow, relativeTime, type UnifiedReport, type ReportType } from './reports-row';
import { getScanId, useIsMobile } from './shared';
import { useReports } from './_useReports';

export default function ReportsPage() {
    const router   = useRouter();
    const isMobile = useIsMobile();
    const { success, error: toastError } = useToast();

    const { scans, bulkScans, loading, refreshing, error: reportsError, refresh } = useReports();

    // Filters and search state
    const [search, setSearch]             = useState('');
    const [typeFilter, setTypeFilter]     = useState<'all' | ReportType>('all');
    const [statusFilter, setStatusFilter] = useState<'all' | 'completed' | 'running' | 'failed'>('all');
    const [sevFilter, setSevFilter]       = useState<'all' | 'critical' | 'high' | 'clean'>('all');
    const [sortBy, setSortBy]             = useState<'newest' | 'oldest' | 'findings_desc' | 'severity_desc' | 'target_asc'>('newest');

    const [filterOpen, setFilterOpen] = useState(false);
    const [sortOpen, setSortOpen]     = useState(false);
    const filterRef = useRef<HTMLDivElement>(null);
    const sortRef   = useRef<HTMLDivElement>(null);

    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [currentPage, setCurrentPage] = useState(1);
    const ITEMS_PER_PAGE = 20;

    // Close dropdowns on outside click
    useEffect(() => {
        const handler = (e: MouseEvent) => {
            if (filterRef.current && !filterRef.current.contains(e.target as Node)) {
                setFilterOpen(false);
            }
            if (sortRef.current && !sortRef.current.contains(e.target as Node)) {
                setSortOpen(false);
            }
        };
        document.addEventListener('mousedown', handler);
        return () => document.removeEventListener('mousedown', handler);
    }, []);

    // Reset pagination on filter change
    useEffect(() => {
        setCurrentPage(1);
    }, [search, typeFilter, statusFilter, sevFilter, sortBy]);

    // Build unified list
    const allReports = useMemo((): UnifiedReport[] => {
        const list: UnifiedReport[] = [];
        for (const scan of scans) {
            const type: ReportType = scan.schedule_id ? 'scheduled' : scan.bulk_scan_id ? 'bulk' : 'single';
            list.push({
                key: getScanId(scan),
                type,
                sortDate: scan.completed_at ?? scan.started_at ?? scan.created_at ?? '',
                scan,
            });
        }
        for (const bulk of bulkScans) {
            list.push({
                key: bulk.id,
                type: 'bulk',
                sortDate: bulk.completed_at ?? bulk.created_at ?? '',
                bulk,
            });
        }
        return list;
    }, [scans, bulkScans]);

    // Filter reports
    const filtered = useMemo(() => {
        let result = allReports;

        // Type filter
        if (typeFilter !== 'all') {
            result = result.filter(r => r.type === typeFilter);
        }

        // Status filter
        if (statusFilter !== 'all') {
            result = result.filter(r => {
                const s = (r.scan?.status ?? r.bulk?.status ?? 'completed').toLowerCase();
                if (statusFilter === 'completed') return s === 'completed' || s === 'ready';
                if (statusFilter === 'running') return s === 'running' || s === 'in_progress';
                if (statusFilter === 'failed') return s === 'failed' || s === 'error';
                return true;
            });
        }

        // Severity filter
        if (sevFilter !== 'all') {
            result = result.filter(r => {
                const bySev = r.scan?.findings_by_severity;
                const total = r.scan?.findings_count ?? r.bulk?.total_findings ?? 0;
                if (sevFilter === 'critical') return (bySev?.critical ?? 0) > 0;
                if (sevFilter === 'high') return (bySev?.high ?? 0) > 0;
                if (sevFilter === 'clean') return total === 0;
                return true;
            });
        }

        // Search filter
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            result = result.filter(r => {
                const target = r.scan?.target ?? r.bulk?.parent_target ?? '';
                const id     = r.scan ? getScanId(r.scan) : (r.bulk?.id ?? '');
                return target.toLowerCase().includes(q) || id.toLowerCase().includes(q);
            });
        }

        return result;
    }, [allReports, typeFilter, statusFilter, sevFilter, search]);

    // Sort reports
    const sortedReports = useMemo(() => {
        return [...filtered].sort((a, b) => {
            if (sortBy === 'oldest') {
                return new Date(a.sortDate || 0).getTime() - new Date(b.sortDate || 0).getTime();
            }
            if (sortBy === 'findings_desc') {
                const countA = a.scan?.findings_count ?? a.bulk?.total_findings ?? 0;
                const countB = b.scan?.findings_count ?? b.bulk?.total_findings ?? 0;
                return countB - countA;
            }
            if (sortBy === 'severity_desc') {
                const critA = (a.scan?.findings_by_severity?.critical ?? 0) * 10 + (a.scan?.findings_by_severity?.high ?? 0);
                const critB = (b.scan?.findings_by_severity?.critical ?? 0) * 10 + (b.scan?.findings_by_severity?.high ?? 0);
                return critB - critA;
            }
            if (sortBy === 'target_asc') {
                const targetA = a.scan?.target ?? a.bulk?.parent_target ?? '';
                const targetB = b.scan?.target ?? b.bulk?.parent_target ?? '';
                return targetA.localeCompare(targetB);
            }
            // Default: newest
            return new Date(b.sortDate || 0).getTime() - new Date(a.sortDate || 0).getTime();
        });
    }, [filtered, sortBy]);

    // Pagination
    const totalPages = Math.ceil(sortedReports.length / ITEMS_PER_PAGE) || 1;
    const paginatedReports = useMemo(() => {
        const start = (currentPage - 1) * ITEMS_PER_PAGE;
        return sortedReports.slice(start, start + ITEMS_PER_PAGE);
    }, [sortedReports, currentPage]);

    // High level metrics
    const totalFindings = useMemo(() =>
        allReports.reduce((sum, r) => sum + (r.scan?.findings_count ?? r.bulk?.total_findings ?? 0), 0),
    [allReports]);

    const totalCriticalHigh = useMemo(() =>
        allReports.reduce((sum, r) => {
            const bySev = r.scan?.findings_by_severity;
            return sum + (bySev?.critical ?? 0) + (bySev?.high ?? 0);
        }, 0),
    [allReports]);

    const latestReportDate = useMemo(() => {
        if (allReports.length === 0) return null;
        return allReports[0]?.sortDate || null;
    }, [allReports]);

    const activeFilterCount = (statusFilter !== 'all' ? 1 : 0) + (sevFilter !== 'all' ? 1 : 0);

    const handleDownload = async (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => {
        e.stopPropagation();
        const key = `${scanId}-${format}`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try {
            await downloadReport(scanId, format);
            success(`${format.toUpperCase()} report downloaded`);
        } catch (err: unknown) {
            const e = err as { error?: { detail?: string }; message?: string };
            toastError(e?.error?.detail ?? e?.message ?? 'Download failed');
        } finally {
            setDownloading(prev => ({ ...prev, [key]: false }));
        }
    };

    const handleRowClick = (report: UnifiedReport) => {
        if (report.type === 'bulk' && report.bulk) router.push(`/dashboard/reports/bulk/${report.bulk.id}`);
        else if (report.scan) router.push(`/dashboard/reports/${getScanId(report.scan)}`);
    };

    const clearAllFilters = () => {
        setSearch('');
        setTypeFilter('all');
        setStatusFilter('all');
        setSevFilter('all');
        setSortBy('newest');
    };

    const FILTER_TABS: { key: 'all' | ReportType; label: string }[] = [
        { key: 'all',       label: 'All Reports' },
        { key: 'single',    label: 'Single Scans' },
        { key: 'bulk',      label: 'Bulk Scans' },
        { key: 'scheduled', label: 'Scheduled' },
    ];

    const SORT_OPTIONS: { key: typeof sortBy; label: string }[] = [
        { key: 'newest',        label: 'Newest first' },
        { key: 'oldest',        label: 'Oldest first' },
        { key: 'findings_desc', label: 'Most findings' },
        { key: 'severity_desc', label: 'Highest severity' },
        { key: 'target_asc',    label: 'Target (A–Z)' },
    ];

    return (
        <div className="space-y-4 pb-12 animate-fadeUp">
            {/* ── 1. Compact Page Header ────────────────────────────────────────── */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
                <div>
                    <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-[var(--text-primary)] m-0">
                        Reports
                    </h1>
                    <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0">
                        Security assessment reports and generated deliverables.
                    </p>
                </div>

                <div className="flex items-center gap-2.5">
                    <button
                        type="button"
                        onClick={refresh}
                        disabled={refreshing || loading}
                        aria-label="Refresh reports list"
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50 shadow-2xs"
                    >
                        <RefreshCw size={13} className={refreshing ? 'animate-spin' : ''} />
                        <span>Refresh</span>
                    </button>

                    <Link
                        href="/dashboard/scans/new"
                        className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white transition-colors cursor-pointer no-underline shadow-2xs"
                    >
                        <Play size={12} className="fill-current" />
                        <span>New Scan</span>
                    </Link>
                </div>
            </div>

            {/* ── 2. Compact Metric Summary Strip ─────────────────────────────────── */}
            <div className="flex items-center gap-2 text-xs text-[var(--text-secondary)] font-medium bg-[var(--bg-card)] border border-[var(--border-default)] px-4 py-2.5 rounded-xl shadow-2xs flex-wrap">
                <span className="font-bold text-[var(--text-primary)] font-mono">{allReports.length}</span>
                <span>{allReports.length === 1 ? 'Report' : 'Reports'}</span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="font-bold text-[var(--text-primary)] font-mono">{totalFindings.toLocaleString()}</span>
                <span>Findings</span>
                <span className="text-[var(--text-muted)]">·</span>
                <span className="font-bold text-[var(--sev-critical-text)] font-mono">{totalCriticalHigh}</span>
                <span>Critical / High</span>
                {latestReportDate && (
                    <>
                        <span className="text-[var(--text-muted)]">·</span>
                        <span className="text-[var(--text-muted)]">Updated {relativeTime(latestReportDate)}</span>
                    </>
                )}
            </div>

            {/* ── 3. Search, Filter Tabs & Sort Controls ─────────────────────────── */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                {/* Search Bar + Filter Popover */}
                <div className="flex items-center gap-2 flex-1 max-w-xl">
                    <div className="relative flex-1">
                        <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                            <Search size={15} />
                        </div>
                        <input
                            id="reports-search-input"
                            name="reportsSearch"
                            type="text"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === 'Escape') setSearch('');
                            }}
                            placeholder="Search reports, targets, IPs, scan IDs..."
                            aria-label="Search reports by target or ID"
                            className="w-full h-9 pl-9 pr-9 rounded-lg bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-sans outline-none transition-all shadow-2xs"
                        />
                        {search && (
                            <button
                                type="button"
                                onClick={() => setSearch('')}
                                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-0.5"
                                aria-label="Clear search"
                            >
                                <X size={14} />
                            </button>
                        )}
                    </div>

                    {/* Filter Popover Button */}
                    <div ref={filterRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setFilterOpen(o => !o)}
                            className={`inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold border transition-colors cursor-pointer shadow-2xs ${
                                activeFilterCount > 0
                                    ? 'bg-[var(--accent-subtle)] text-[var(--accent-primary-text)] border-[var(--accent-border)]'
                                    : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border-[var(--border-default)]'
                            }`}
                        >
                            <SlidersHorizontal size={13} />
                            <span>Filters</span>
                            {activeFilterCount > 0 && (
                                <span className="w-4 h-4 rounded-full bg-[var(--accent-primary)] text-white text-[10px] font-bold flex items-center justify-center">
                                    {activeFilterCount}
                                </span>
                            )}
                        </button>

                        {filterOpen && (
                            <div className="absolute left-0 top-full mt-1.5 w-64 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl z-50 p-3.5 space-y-3.5 animate-fadeUp">
                                {/* Status Filter */}
                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                                        Status
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {[
                                            { key: 'all', label: 'All' },
                                            { key: 'completed', label: 'Completed' },
                                            { key: 'running', label: 'Running' },
                                            { key: 'failed', label: 'Failed' },
                                        ].map(opt => (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => setStatusFilter(opt.key as typeof statusFilter)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-medium text-left transition-colors cursor-pointer border ${
                                                    statusFilter === opt.key
                                                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {/* Severity Filter */}
                                <div>
                                    <label className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-1.5">
                                        Findings Severity
                                    </label>
                                    <div className="grid grid-cols-2 gap-1.5">
                                        {[
                                            { key: 'all', label: 'All' },
                                            { key: 'critical', label: 'Has Critical' },
                                            { key: 'high', label: 'Has High' },
                                            { key: 'clean', label: 'Clean (0)' },
                                        ].map(opt => (
                                            <button
                                                key={opt.key}
                                                type="button"
                                                onClick={() => setSevFilter(opt.key as typeof sevFilter)}
                                                className={`px-2.5 py-1 rounded-md text-xs font-medium text-left transition-colors cursor-pointer border ${
                                                    sevFilter === opt.key
                                                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                                        : 'bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)] hover:text-[var(--text-primary)]'
                                                }`}
                                            >
                                                {opt.label}
                                            </button>
                                        ))}
                                    </div>
                                </div>

                                {activeFilterCount > 0 && (
                                    <div className="pt-2 border-t border-[var(--border-subtle)] flex justify-end">
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setStatusFilter('all');
                                                setSevFilter('all');
                                            }}
                                            className="text-xs text-[var(--accent-primary)] hover:underline font-semibold cursor-pointer border-none bg-transparent"
                                        >
                                            Reset Filters
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}
                    </div>
                </div>

                {/* Right Side: Category Pills & Sorting Dropdown */}
                <div className="flex items-center gap-2 flex-wrap justify-between md:justify-end">
                    {/* Simplified Category Tabs */}
                    <div className="flex items-center gap-1 p-1 rounded-lg bg-[var(--bg-card)] border border-[var(--border-default)] shadow-2xs">
                        {FILTER_TABS.map((t) => {
                            const isActive = typeFilter === t.key;
                            return (
                                <button
                                    key={t.key}
                                    type="button"
                                    onClick={() => setTypeFilter(t.key)}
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

                    {/* Sort Dropdown */}
                    <div ref={sortRef} className="relative">
                        <button
                            type="button"
                            onClick={() => setSortOpen(o => !o)}
                            className="inline-flex items-center gap-1.5 h-9 px-3 rounded-lg text-xs font-semibold bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs whitespace-nowrap"
                        >
                            <ArrowUpDown size={12} className="text-[var(--text-muted)]" />
                            <span>{SORT_OPTIONS.find(o => o.key === sortBy)?.label}</span>
                            <ChevronDown size={12} className="text-[var(--text-muted)]" />
                        </button>

                        {sortOpen && (
                            <div className="absolute right-0 top-full mt-1.5 w-44 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xl z-50 py-1.5 animate-fadeUp">
                                {SORT_OPTIONS.map((opt) => (
                                    <button
                                        key={opt.key}
                                        type="button"
                                        onClick={() => {
                                            setSortBy(opt.key);
                                            setSortOpen(false);
                                        }}
                                        className={`w-full px-3 py-1.5 text-left text-xs font-medium flex items-center justify-between transition-colors cursor-pointer border-none bg-transparent ${
                                            sortBy === opt.key
                                                ? 'text-[var(--accent-primary)] font-bold bg-[var(--accent-subtle)]'
                                                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                                        }`}
                                    >
                                        <span>{opt.label}</span>
                                        {sortBy === opt.key && <Check size={13} />}
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {/* ── 4. Reports List & States ─────────────────────────────────────────── */}
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
                {loading && Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} idx={i} />)}

                {/* Error State */}
                {!loading && reportsError && (
                    <div className="p-10 flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-12 h-12 rounded-xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center shadow-xs">
                            <AlertTriangle size={22} />
                        </div>
                        <h3 className="text-base font-bold text-[var(--text-primary)] m-0">Reports Could Not Be Loaded</h3>
                        <p className="text-xs text-[var(--text-muted)] max-w-sm m-0">Check your network connection and retry loading report history.</p>
                        <button
                            type="button"
                            onClick={refresh}
                            className="mt-2 px-4 py-2 rounded-lg text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Zero State — No Reports Generated Yet */}
                {!loading && !reportsError && allReports.length === 0 && (
                    <div className="p-12 sm:p-16 flex flex-col items-center justify-center text-center max-w-md mx-auto">
                        <div className="w-14 h-14 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-4 shadow-xs">
                            <FileText size={26} strokeWidth={2.2} />
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">
                            No reports yet
                        </h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 mb-5 leading-relaxed">
                            Run your first security assessment to generate an automated compliance report, technical findings, and downloadable deliverables.
                        </p>
                        <Link
                            href="/dashboard/scans/new"
                            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-lg text-xs font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-white no-underline transition-colors shadow-2xs"
                        >
                            <Play size={12} className="fill-current" />
                            <span>New Scan</span>
                        </Link>
                    </div>
                )}

                {/* Filter Mismatch State */}
                {!loading && !reportsError && allReports.length > 0 && filtered.length === 0 && (
                    <div className="p-12 flex flex-col items-center justify-center text-center max-w-sm mx-auto">
                        <Search size={24} className="text-[var(--text-muted)] mb-2" />
                        <h3 className="text-sm font-bold text-[var(--text-primary)] m-0">No reports match your filters</h3>
                        <p className="text-xs text-[var(--text-muted)] mt-1 mb-4">
                            Try clearing your search query or adjusting your status and severity filters.
                        </p>
                        <button
                            type="button"
                            onClick={clearAllFilters}
                            className="px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                        >
                            Clear Filters
                        </button>
                    </div>
                )}

                {/* Report Rows */}
                {!loading && paginatedReports.map((report, idx) => (
                    <ReportRow
                        key={report.key}
                        report={report}
                        downloading={downloading}
                        generating={{}}
                        onDownload={handleDownload}
                        onClick={() => handleRowClick(report)}
                        isLast={idx === paginatedReports.length - 1}
                        isMobile={isMobile}
                    />
                ))}

                {/* ── 5. Enterprise Pagination Controls ────────────────────────── */}
                {!loading && sortedReports.length > 0 && (
                    <div className="p-4 border-t border-[var(--border-subtle)] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[var(--text-muted)]">
                        <div>
                            Showing <strong className="text-[var(--text-primary)] font-mono">{(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, sortedReports.length)}</strong> of <strong className="text-[var(--text-primary)] font-mono">{sortedReports.length}</strong> reports
                        </div>

                        {totalPages > 1 && (
                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                                    disabled={currentPage === 1}
                                    className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium transition-colors"
                                >
                                    ← Previous
                                </button>

                                {Array.from({ length: totalPages }).map((_, i) => {
                                    const pageNum = i + 1;
                                    // Show first, last, current, and adjacent pages
                                    if (
                                        pageNum === 1 ||
                                        pageNum === totalPages ||
                                        Math.abs(pageNum - currentPage) <= 1
                                    ) {
                                        return (
                                            <button
                                                key={pageNum}
                                                type="button"
                                                onClick={() => setCurrentPage(pageNum)}
                                                className={`w-7 h-7 rounded-lg text-xs font-mono font-bold transition-colors cursor-pointer border ${
                                                    currentPage === pageNum
                                                        ? 'bg-[var(--accent-primary)] text-white border-[var(--accent-primary)]'
                                                        : 'bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] border-[var(--border-default)]'
                                                }`}
                                            >
                                                {pageNum}
                                            </button>
                                        );
                                    }
                                    if (
                                        pageNum === 2 && currentPage > 3 ||
                                        pageNum === totalPages - 1 && currentPage < totalPages - 2
                                    ) {
                                        return <span key={pageNum} className="px-1 text-[var(--text-muted)] font-mono">…</span>;
                                    }
                                    return null;
                                })}

                                <button
                                    type="button"
                                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                                    disabled={currentPage === totalPages}
                                    className="px-3 py-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] hover:bg-[var(--bg-elevated)] text-[var(--text-secondary)] disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer font-medium transition-colors"
                                >
                                    Next →
                                </button>
                            </div>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
}

