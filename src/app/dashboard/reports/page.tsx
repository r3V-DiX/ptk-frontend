'use client';
// src/app/dashboard/reports/page.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, FileText, Search, X } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import {
    exportScan,
    viewHtmlReport,
    type ExportFormat,
} from '@/features/reports/services/reports.service';
import {
    ReportRow, SkeletonRow, Toast,
    type UnifiedReport, type ReportType,
} from './reports-row';
import { card, getScanId, useIsMobile, type Scan, type BulkScan } from './shared';

export default function ReportsPage() {
    const router = useRouter();

    const [scans, setScans] = useState<Scan[]>([]);
    const [bulkScans, setBulkScans] = useState<BulkScan[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState<'all' | ReportType>('all');
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [toast, setToast] = useState<{ msg: string; type: 'success' | 'error' } | null>(null);
    const isMobile = useIsMobile();

    const showToast = (msg: string, type: 'success' | 'error' = 'success') => {
        setToast({ msg, type });
        setTimeout(() => setToast(null), 3200);
    };

    const fetchAll = useCallback(async () => {
        try {
            const [scansRes, bulkRes] = await Promise.all([
                ptkClient.get('/api/v1/scans', { params: { limit: 100, offset: 0 } }),
                ptkClient.get('/api/v1/bulk-scans', { params: { limit: 50, offset: 0 } }),
            ]);

            const scanList: Scan[] = (() => {
                const d = scansRes.data;
                return Array.isArray(d) ? d : d?.items ?? d?.scans ?? [];
            })();
            setScans(scanList.filter((s: Scan) => s.status?.toLowerCase() === 'completed'));

            const bulkList: BulkScan[] = (() => {
                const d = bulkRes.data;
                return Array.isArray(d) ? d : d?.items ?? d?.bulk_scans ?? [];
            })();
            setBulkScans(bulkList.filter((b: BulkScan) => b.status?.toLowerCase() === 'completed'));
        } catch {
            showToast('Failed to load reports', 'error');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    const handleRefresh = async () => {
        setRefreshing(true);
        setLoading(true);
        await fetchAll();
        setRefreshing(false);
    };

    const allReports = useMemo((): UnifiedReport[] => {
        const list: UnifiedReport[] = [];

        for (const scan of scans) {
            const type: ReportType = scan.schedule_id
                ? 'scheduled'
                : scan.bulk_scan_id
                    ? 'bulk'
                    : 'single';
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

        return list.sort((a, b) => {
            if (!a.sortDate) return 1;
            if (!b.sortDate) return -1;
            return new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime();
        });
    }, [scans, bulkScans]);

    const filtered = useMemo(() => {
        let result = allReports;
        if (typeFilter !== 'all') {
            result = result.filter(r => r.type === typeFilter);
        }
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            result = result.filter(r => {
                const target = r.scan?.target ?? r.bulk?.parent_target ?? '';
                const id = r.scan ? getScanId(r.scan) : (r.bulk?.id ?? '');
                return target.toLowerCase().includes(q) || id.toLowerCase().includes(q);
            });
        }
        return result;
    }, [allReports, typeFilter, search]);

    const counts = useMemo(() => ({
        single: allReports.filter(r => r.type === 'single').length,
        scheduled: allReports.filter(r => r.type === 'scheduled').length,
        bulk: allReports.filter(r => r.type === 'bulk').length,
    }), [allReports]);

    const handleExport = async (e: React.MouseEvent, scanId: string, format: ExportFormat) => {
        e.stopPropagation();
        const key = `${scanId}-${format}`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try {
            await exportScan(scanId, format);
            showToast(`${format.toUpperCase()} export ready`);
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Export failed', 'error');
        } finally {
            setDownloading(prev => ({ ...prev, [key]: false }));
        }
    };

    const handleViewHTML = async (e: React.MouseEvent, scanId: string) => {
        e.stopPropagation();
        const key = `${scanId}-html`;
        setDownloading(prev => ({ ...prev, [key]: true }));
        try {
            const opened = await viewHtmlReport(scanId);
            if (opened) {
                showToast('HTML report opened');
            } else {
                showToast('No report yet — generate one from the scan detail page', 'error');
            }
        } catch (err: unknown) {
            showToast(err instanceof Error ? err.message : 'Report not available yet', 'error');
        } finally {
            setDownloading(prev => ({ ...prev, [key]: false }));
        }
    };

    const handleRowClick = (report: UnifiedReport) => {
        if (report.type === 'bulk' && report.bulk) {
            router.push(`/dashboard/reports/bulk/${report.bulk.id}`);
        } else if (report.scan) {
            router.push(`/dashboard/reports/${getScanId(report.scan)}`);
        }
    };

    const FILTER_TABS: { key: 'all' | ReportType; label: string; count: number }[] = [
        { key: 'all', label: 'All', count: allReports.length },
        { key: 'single', label: 'Single', count: counts.single },
        { key: 'bulk', label: 'Bulk', count: counts.bulk },
        { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
    ];

    return (
        <div style={{ padding: 'clamp(16px, 3vw, 24px)', display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'var(--font-sans)' }}>

            {/* Header */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div>
                    <h1 style={{ fontSize: 20, fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>
                        Reports
                    </h1>
                    <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: '4px 0 0', fontFamily: 'var(--font-sans)' }}>
                        {loading ? '…' : `${allReports.length} reports generated`}
                    </p>
                </div>
                <button
                    onClick={handleRefresh}
                    disabled={refreshing || loading}
                    style={{
                        display: 'flex', alignItems: 'center', gap: 6,
                        padding: '8px 14px',
                        color: 'var(--text-muted)',
                        backgroundColor: 'transparent',
                        border: '1px solid var(--border-default)',
                        borderRadius: 'var(--radius-sm)',
                        fontSize: 12, fontWeight: 500,
                        fontFamily: 'var(--font-sans)',
                        cursor: (refreshing || loading) ? 'not-allowed' : 'pointer',
                        opacity: (refreshing || loading) ? 0.6 : 1,
                        transition: 'all 0.12s',
                    }}
                    onMouseEnter={e => { if (!refreshing && !loading) { e.currentTarget.style.color = 'var(--accent-primary)'; e.currentTarget.style.borderColor = 'var(--accent-border)'; } }}
                    onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border-default)'; }}>
                    <RefreshCw size={13} style={{ animation: refreshing ? 'spin 0.8s linear infinite' : 'none' }} />
                    Refresh
                </button>
            </div>

            {/* Filter bar */}
            <div style={{
                display: 'flex', alignItems: isMobile ? 'stretch' : 'center',
                flexDirection: isMobile ? 'column' : 'row',
                gap: 10, paddingBottom: 0,
            }}>
                {/* Search */}
                <div style={{ position: 'relative', width: isMobile ? '100%' : 240 }}>
                    <Search size={14} style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                    <input
                        type="text"
                        value={search}
                        onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape') setSearch(''); }}
                        placeholder="Search by target..."
                        style={{
                            width: '100%', height: 34, padding: '0 32px 0 32px',
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            fontSize: 12, color: 'var(--text-primary)',
                            fontFamily: 'var(--font-sans)',
                            outline: 'none',
                        }}
                    />
                    {search && (
                        <button
                            onClick={() => setSearch('')}
                            style={{
                                position: 'absolute', right: 8, top: '50%', transform: 'translateY(-50%)',
                                background: 'none', border: 'none', cursor: 'pointer',
                                color: 'var(--text-muted)', padding: 0, display: 'flex',
                            }}>
                            <X size={13} />
                        </button>
                    )}
                </div>

                {/* Filter pills */}
                <div style={{ display: 'flex', gap: 4 }}>
                    {FILTER_TABS.map(t => {
                        const active = typeFilter === t.key;
                        return (
                            <button
                                key={t.key}
                                onClick={() => setTypeFilter(t.key)}
                                style={{
                                    padding: '6px 12px', height: 34,
                                    fontSize: 12, fontWeight: active ? 600 : 500,
                                    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                                    backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-elevated)',
                                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                    borderRadius: 'var(--radius-sm)',
                                    cursor: 'pointer',
                                    fontFamily: 'var(--font-sans)',
                                    transition: 'all 0.12s',
                                }}>
                                {t.label}
                            </button>
                        );
                    })}
                </div>

                {/* Clear */}
                {search && (
                    <button
                        onClick={() => { setSearch(''); setTypeFilter('all'); }}
                        style={{
                            background: 'none', border: 'none', cursor: 'pointer',
                            color: 'var(--text-muted)', fontSize: 12, padding: 0,
                            fontFamily: 'var(--font-sans)',
                        }}>
                        Clear filters
                    </button>
                )}
            </div>

            {/* Table card */}
            <div style={{ ...card, overflow: 'hidden' }}>

                {/* Table header — desktop */}
                {!isMobile && (
                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: '1.5fr 80px 120px 100px 180px 100px',
                        gap: 16,
                        padding: '10px 16px',
                        borderBottom: '1px solid var(--border-default)',
                        backgroundColor: 'var(--bg-elevated)',
                    }}>
                        {['TARGET', 'TYPE', 'FINDINGS', 'GENERATED', 'EXPORT', 'ACTIONS'].map(h => (
                            <div key={h} style={{
                                fontSize: 10, fontWeight: 600,
                                letterSpacing: '0.08em', textTransform: 'uppercase',
                                color: 'var(--text-muted)',
                                fontFamily: 'var(--font-sans)',
                            }}>
                                {h}
                            </div>
                        ))}
                    </div>
                )}

                {/* Loading */}
                {loading && (
                    <div>
                        {Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} idx={i} />)}
                    </div>
                )}

                {/* Empty state */}
                {!loading && filtered.length === 0 && (
                    allReports.length === 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '64px 24px', gap: 10, textAlign: 'center' }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <FileText size={20} style={{ color: 'var(--text-muted)' }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 300 }}>
                                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', letterSpacing: '-0.01em' }}>No reports yet</p>
                                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', lineHeight: 1.6 }}>
                                    Complete a scan, then generate a report from the scan detail page.
                                </p>
                            </div>
                            <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
                                <a href="/dashboard/scans" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}>
                                    View scans
                                </a>
                                <a href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none', fontFamily: 'var(--font-sans)' }}>
                                    Run a scan
                                </a>
                            </div>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '48px 24px', gap: 8 }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <FileText size={20} style={{ color: 'var(--text-muted)' }} />
                            </div>
                            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0, fontFamily: 'var(--font-sans)' }}>No matching reports</p>
                            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, fontFamily: 'var(--font-sans)' }}>Try a different search or filter</p>
                        </div>
                    )
                )}

                {/* Rows */}
                {!loading && filtered.map((report, idx) => (
                    <ReportRow
                        key={report.key}
                        report={report}
                        downloading={downloading}
                        onExport={handleExport}
                        onViewHTML={handleViewHTML}
                        onClick={() => handleRowClick(report)}
                        isLast={idx === filtered.length - 1}
                        isMobile={isMobile}
                    />
                ))}
            </div>

            <style>{`
                @keyframes spin { to { transform: rotate(360deg); } }
                input::placeholder { color: var(--text-muted); }
                input:focus { border-color: var(--accent-border) !important; outline: none; }
            `}</style>

            {toast && <Toast msg={toast.msg} type={toast.type} />}
        </div>
    );
}
