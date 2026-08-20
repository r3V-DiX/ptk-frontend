'use client';

import React, { useMemo, useState } from 'react';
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
  FileSpreadsheet,
  FileCode,
  Radar,
  Play,
  Layers,
} from 'lucide-react';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { ReportRow, SkeletonRow, type UnifiedReport, type ReportType } from './reports-row';
import { getScanId, useIsMobile, REPORT_TABLE_GRID } from './shared';
import { useReports } from './_useReports';

export default function ReportsPage() {
    const router   = useRouter();
    const isMobile = useIsMobile();
    const { success, error: toastError } = useToast();

    const { scans, bulkScans, loading, loadingMore, refreshing, hasMore, error: reportsError, refresh, loadMore } = useReports();

    const [search, setSearch]           = useState('');
    const [typeFilter, setTypeFilter]   = useState<'all' | ReportType>('all');
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [generating]   = useState<Record<string, boolean>>({});

    const allReports = useMemo((): UnifiedReport[] => {
        const list: UnifiedReport[] = [];
        for (const scan of scans) {
            const type: ReportType = scan.schedule_id ? 'scheduled' : scan.bulk_scan_id ? 'bulk' : 'single';
            list.push({ key: getScanId(scan), type, sortDate: scan.completed_at ?? scan.started_at ?? scan.created_at ?? '', scan });
        }
        for (const bulk of bulkScans) {
            list.push({ key: bulk.id, type: 'bulk', sortDate: bulk.completed_at ?? bulk.created_at ?? '', bulk });
        }
        return list.sort((a, b) => {
            if (!a.sortDate) return 1;
            if (!b.sortDate) return -1;
            return new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime();
        });
    }, [scans, bulkScans]);

    const filtered = useMemo(() => {
        let result = allReports;
        if (typeFilter !== 'all') result = result.filter(r => r.type === typeFilter);
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            result = result.filter(r => {
                const target = r.scan?.target ?? r.bulk?.parent_target ?? '';
                const id     = r.scan ? getScanId(r.scan) : (r.bulk?.id ?? '');
                return target.toLowerCase().includes(q) || id.toLowerCase().includes(q);
            });
        }
        return result;
    }, [allReports, typeFilter, search]);

    const counts = useMemo(() => ({
        single:    allReports.filter(r => r.type === 'single').length,
        scheduled: allReports.filter(r => r.type === 'scheduled').length,
        bulk:      allReports.filter(r => r.type === 'bulk').length,
    }), [allReports]);

    const totalFindings = useMemo(() =>
        allReports.reduce((sum, r) => sum + (r.scan?.findings_count ?? r.bulk?.total_findings ?? 0), 0),
    [allReports]);

    const handleDownload = async (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'docx' | 'csv' | 'json') => {
        e.stopPropagation();
        const key = `${scanId}-${format}`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try {
            await downloadReport(scanId, format);
            success(`${format.toUpperCase()} downloaded`);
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

    const FILTER_TABS: { key: 'all' | ReportType; label: string; count: number }[] = [
        { key: 'all',       label: 'All Reports', count: allReports.length },
        { key: 'single',    label: 'Single Scans', count: counts.single },
        { key: 'bulk',      label: 'Bulk Batches', count: counts.bulk },
        { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
    ];

    return (
        <div className="space-y-6 pb-12 animate-fadeUp">
            {/* ── Top Enterprise Header Card ────────────────────────────────────────── */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                            <FileText size={24} strokeWidth={2.2} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                    Executive Security &amp; Compliance Reports
                                </h1>
                                <span className="px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                                    {allReports.length} {allReports.length === 1 ? 'Report' : 'Reports'} Available
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                                Automated executive summaries, technical vulnerability findings, and exportable PDF, CSV, and HTML compliance deliverables.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 flex-wrap">
                        <button
                            type="button"
                            onClick={refresh}
                            disabled={refreshing || loading}
                            className="inline-flex items-center gap-2 h-11 px-5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs disabled:opacity-50"
                        >
                            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                        </button>
                        <Link
                            href="/dashboard/scans/new"
                            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs no-underline"
                        >
                            <Play size={14} className="fill-current" />
                            <span>New Scan</span>
                        </Link>
                    </div>
                </div>

                {/* 5-Column Metric Strip */}
                <div className="grid grid-cols-2 sm:grid-cols-5 gap-3.5 pt-5 border-t border-[var(--border-subtle)]">
                    {[
                        { label: 'Total Reports', value: allReports.length, color: 'text-[var(--text-primary)]', icon: FileText },
                        { label: 'Single Audits', value: counts.single, color: 'text-[var(--text-secondary)]', icon: ShieldCheck },
                        { label: 'Bulk Sweeps', value: counts.bulk, color: 'text-[var(--accent-primary)]', icon: Layers },
                        { label: 'Scheduled Runs', value: counts.scheduled, color: 'text-[var(--status-info)]', icon: Clock },
                        { label: 'Total Findings', value: totalFindings, color: 'text-[var(--sev-critical-text)]', icon: AlertTriangle },
                    ].map((s) => (
                        <div
                            key={s.label}
                            className="p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs text-center flex flex-col items-center justify-center"
                        >
                            <span className={`text-2xl sm:text-3xl font-black font-mono leading-none tracking-tight ${s.color}`}>
                                {s.value}
                            </span>
                            <span className="text-[11px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-2">
                                {s.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── Search & Filter Bar ────────────────────────────────────────── */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-4 sm:p-5 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="relative flex-1 max-w-lg w-full">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[var(--text-muted)] pointer-events-none">
                        <Search size={16} />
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
                        placeholder="Search reports by target host, IP, or scan ID..."
                        aria-label="Search reports by target"
                        className="w-full h-11 pl-11 pr-10 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-default)] focus:border-[var(--accent-primary)] text-xs sm:text-sm font-mono text-[var(--text-primary)] placeholder:text-[var(--text-muted)] placeholder:text-xs placeholder:font-mono outline-none transition-all shadow-2xs"
                    />
                    {search && (
                        <button
                            type="button"
                            onClick={() => setSearch('')}
                            className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer p-1"
                            aria-label="Clear search"
                        >
                            <X size={15} />
                        </button>
                    )}
                </div>

                {/* Segmented Filter Pills */}
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs self-start md:self-auto overflow-x-auto max-w-full">
                    {FILTER_TABS.map((t) => {
                        const isActive = typeFilter === t.key;
                        return (
                            <button
                                key={t.key}
                                type="button"
                                onClick={() => setTypeFilter(t.key)}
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

            {/* ── Reports Table & Empty State Card ────────────────────────────────────────── */}
            <div className="rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] overflow-hidden shadow-xs">
                {!isMobile && (
                    <div
                        style={{
                            display: 'grid',
                            gridTemplateColumns: REPORT_TABLE_GRID,
                            alignItems: 'center',
                            gap: 16,
                        }}
                        className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]"
                    >
                        {['TARGET', 'TYPE', 'FINDINGS', 'GENERATED', 'EXPORT', 'ACTIONS'].map((h) => (
                            <div
                                key={h}
                                className="text-xs font-bold tracking-wider uppercase text-[var(--text-muted)] font-sans"
                            >
                                {h}
                            </div>
                        ))}
                    </div>
                )}

                {loading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} idx={i} />)}

                {/* Error State */}
                {!loading && reportsError && (
                    <div className="p-12 flex flex-col items-center justify-center text-center gap-3">
                        <div className="w-14 h-14 rounded-2xl bg-[var(--sev-critical-bg)] text-[var(--sev-critical-text)] border border-[var(--sev-critical-border)] flex items-center justify-center shadow-xs">
                            <AlertTriangle size={26} />
                        </div>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)] m-0">Reports Could Not Be Loaded</h3>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] max-w-sm m-0">Check your network connection and retry loading report history.</p>
                        <button
                            type="button"
                            onClick={refresh}
                            className="mt-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                        >
                            Retry
                        </button>
                    </div>
                )}

                {/* Zero State — Full Width Security Launchpad */}
                {!loading && !reportsError && filtered.length === 0 && (
                    allReports.length === 0 ? (
                        <div className="p-8 sm:p-14 flex flex-col items-center justify-center text-center">
                            <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-5 shadow-xs">
                                <FileText size={32} strokeWidth={2.2} />
                            </div>
                            <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                No Security Reports Generated Yet
                            </h2>
                            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-lg mx-auto leading-relaxed">
                                Complete a security audit or perimeter scan to automatically generate compliance statements, PDF summaries, and technical data exports.
                            </p>

                            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4.5 w-full max-w-4xl text-left">
                                <Link
                                    href="/dashboard/scans/new?format=pdf"
                                    className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                                        <FileSpreadsheet size={20} />
                                    </div>
                                    <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Executive PDF Report
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                                        Executive summary suitable for stakeholders, board members, and compliance audits.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                                        <span>Generate from Scan</span>
                                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>

                                <Link
                                    href="/dashboard/scans/new?format=csv"
                                    className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-info)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                                        <FileCode size={20} />
                                    </div>
                                    <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Technical CSV / JSON Data
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                                        Raw finding attributes, CVSS scores, CVE references, and remediation advice for Jira or SIEM.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                                        <span>Export Raw Data</span>
                                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>

                                <Link
                                    href="/dashboard/scans/new"
                                    className="p-5 sm:p-6 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-3 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-success)] w-fit mb-4 shadow-2xs group-hover:scale-105 transition-transform">
                                        <Radar size={20} />
                                    </div>
                                    <h3 className="text-sm sm:text-[15px] font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Run New Security Scan
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed">
                                        Launch a vulnerability audit on any web application, API, or network IP range right now.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1.5 mt-4">
                                        <span>Launch Scanner</span>
                                        <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>
                            </div>
                        </div>
                    ) : (
                        <div className="p-12 flex flex-col items-center justify-center text-center gap-2">
                            <FileText size={28} className="text-[var(--text-muted)]" />
                            <h3 className="text-base font-bold text-[var(--text-primary)] m-0">No Matching Reports</h3>
                            <p className="text-xs text-[var(--text-muted)] m-0">Try adjusting your search keyword or selected category filter.</p>
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setTypeFilter('all');
                                }}
                                className="mt-3 px-4 py-2 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] cursor-pointer"
                            >
                                Clear Filters
                            </button>
                        </div>
                    )
                )}

                {/* Report Rows */}
                {!loading && filtered.map((report, idx) => (
                    <ReportRow
                        key={report.key}
                        report={report}
                        downloading={downloading}
                        generating={generating}
                        onDownload={handleDownload}
                        onClick={() => handleRowClick(report)}
                        isLast={idx === filtered.length - 1 && !hasMore}
                        isMobile={isMobile}
                    />
                ))}

                {/* Load More */}
                {!loading && hasMore && (
                    <div className="p-4 border-t border-[var(--border-subtle)] flex items-center justify-center">
                        <button
                            type="button"
                            onClick={loadMore}
                            disabled={loadingMore}
                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer disabled:opacity-50"
                        >
                            {loadingMore ? (
                                <>
                                    <RefreshCw size={14} className="animate-spin" />
                                    <span>Loading Reports...</span>
                                </>
                            ) : (
                                <span>Load More Reports</span>
                            )}
                        </button>
                    </div>
                )}
            </div>
        </div>
    );
}
