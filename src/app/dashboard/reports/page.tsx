'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowsClockwise as RefreshCw,
  FileText,
  MagnifyingGlass as Search,
  X,
  ChartBar as BarChart2,
  Clock,
  DownloadSimple as Download,
  Warning as AlertTriangle,
  WarningCircle as AlertCircle,
} from '@phosphor-icons/react';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { ReportRow, SkeletonRow, type UnifiedReport, type ReportType } from './reports-row';
import { card, getScanId, useIsMobile } from './shared';
import { useReports } from './_useReports';

export default function ReportsPage() {
    const router   = useRouter();
    const isMobile = useIsMobile();
    const { success, error: toastError } = useToast();

    const { scans, bulkScans, loading, loadingMore, refreshing, hasMore, error: reportsError, refresh, loadMore } = useReports();

    const [search, setSearch]           = useState('');
    const [typeFilter, setTypeFilter]   = useState<'all' | ReportType>('all');
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [generating, setGenerating]   = useState<Record<string, boolean>>({});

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

    const handleDownload = async (e: React.MouseEvent, scanId: string, format: 'html' | 'pdf' | 'csv') => {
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
        { key: 'all',       label: 'All',       count: allReports.length },
        { key: 'single',    label: 'Single',    count: counts.single },
        { key: 'bulk',      label: 'Bulk',      count: counts.bulk },
        { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
    ];

    // Softer 4–5% tints, thinner borders at 10–11% opacity
    const STATS = [
        { icon: FileText,      label: 'Total Reports',  value: allReports.length, accent: '#6366F1', tint: 'rgba(99,102,241,0.05)',   border: 'rgba(99,102,241,0.11)'  },
        { icon: BarChart2,     label: 'Bulk Scans',     value: counts.bulk,       accent: '#D97706', tint: 'rgba(217,119,6,0.05)',    border: 'rgba(217,119,6,0.11)'   },
        { icon: Clock,         label: 'Scheduled',      value: counts.scheduled,  accent: '#0284C7', tint: 'rgba(2,132,199,0.05)',    border: 'rgba(2,132,199,0.11)'   },
        { icon: AlertTriangle, label: 'Total Findings', value: totalFindings,     accent: '#DC2626', tint: 'rgba(220,38,38,0.05)',    border: 'rgba(220,38,38,0.11)'   },
        { icon: Download,      label: 'Single Scans',   value: counts.single,     accent: '#475569', tint: 'rgba(71,85,105,0.04)',    border: 'rgba(71,85,105,0.09)'   },
    ];

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'var(--font-sans)' }}>

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div>
                    <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', lineHeight: 1.2 }}>
                        Reports
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)' }}>
                            {loading ? '—' : `${allReports.length} report${allReports.length !== 1 ? 's' : ''}`}
                        </span>
                    </div>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    <button
                        onClick={refresh} disabled={refreshing || loading}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)', cursor: (refreshing || loading) ? 'not-allowed' : 'pointer', opacity: (refreshing || loading) ? 0.5 : 1, transition: 'all var(--transition-fast)' }}
                        onMouseEnter={e => { if (!refreshing && !loading) { e.currentTarget.style.borderColor = 'var(--accent-border)'; e.currentTarget.style.color = 'var(--accent-primary)'; } }}
                        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                    >
                        <RefreshCw size={13} style={{ animation: refreshing ? 'ptk-spin 0.8s linear infinite' : 'none' }} />
                        Refresh
                    </button>
                </div>
            </div>

            {/* ── Stats strip ── */}
            {!loading && allReports.length > 0 && (
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))', gap: 10 }}>
                    {STATS.map(s => (
                        <div
                            key={s.label}
                            style={{
                                padding: '14px 16px',
                                background: s.tint,
                                border: `1px solid ${s.border}`,
                                borderRadius: 'var(--radius-lg)',
                                display: 'flex', alignItems: 'center', gap: 12,
                                cursor: 'default',
                            }}
                        >
                            <div style={{
                                width: 28, height: 28, borderRadius: 'var(--radius-sm)',
                                background: 'var(--bg-elevated)',
                                border: `1px solid ${s.border}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            }}>
                                <s.icon size={13} style={{ color: s.accent }} />
                            </div>
                            <div>
                                <p style={{ margin: 0, fontSize: 22, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1, letterSpacing: '-0.03em' }}>{s.value}</p>
                                <p style={{ margin: '5px 0 0', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>{s.label}</p>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* ── Filter bar ── */}
            <div style={{ display: 'flex', alignItems: isMobile ? 'stretch' : 'center', flexDirection: isMobile ? 'column' : 'row', gap: 8 }}>
                <div style={{ position: 'relative', width: isMobile ? '100%' : 248 }}>
                    <Search size={13} style={{ position: 'absolute', left: 11, top: '50%', transform: 'translateY(-50%)', color: 'var(--text-muted)', pointerEvents: 'none' }} />
                    <input
                        id="reports-search-input"
                        name="reportsSearch"
                        type="text" value={search} onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape') setSearch(''); }}
                        placeholder="Search by target..."
                        aria-label="Search reports by target"
                        style={{ width: '100%', height: 34, padding: '0 32px 0 34px', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.15s' }}
                    />
                    {search && (
                        <button onClick={() => setSearch('')} style={{ position: 'absolute', right: 9, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', padding: 0, display: 'flex' }}>
                            <X size={13} />
                        </button>
                    )}
                </div>
                <div style={{ display: 'flex', gap: 5 }}>
                    {FILTER_TABS.map(t => {
                        const active = typeFilter === t.key;
                        return (
                            <button
                                key={t.key} onClick={() => setTypeFilter(t.key)}
                                style={{
                                    height: 34, padding: '0 12px',
                                    fontSize: 12, fontWeight: active ? 600 : 500,
                                    color: active ? 'var(--text-inverse)' : 'var(--text-secondary)',
                                    backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                    borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                                    fontFamily: 'var(--font-sans)', transition: 'all var(--transition-fast)',
                                    display: 'inline-flex', alignItems: 'center', gap: 5,
                                }}
                                onMouseEnter={e => { if (!active) { e.currentTarget.style.borderColor = 'var(--accent-border)'; e.currentTarget.style.color = 'var(--accent-primary)'; } }}
                                onMouseLeave={e => { if (!active) { e.currentTarget.style.color = 'var(--text-secondary)'; e.currentTarget.style.borderColor = 'var(--border-default)'; } }}
                            >
                                {t.label}
                                {t.count > 0 && (
                                    <span style={{
                                        fontSize: 10, fontWeight: 600, lineHeight: '16px',
                                        minWidth: 16, padding: '0 4px', borderRadius: 20, textAlign: 'center',
                                        backgroundColor: active ? 'rgba(255,255,255,0.22)' : 'var(--bg-elevated)',
                                        color: active ? '#fff' : 'var(--text-muted)',
                                    }}>
                                        {t.count}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
                {search && (
                    <button
                        onClick={() => { setSearch(''); setTypeFilter('all'); }}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: 12, padding: 0, fontFamily: 'var(--font-sans)', transition: 'color 0.18s ease' }}
                        onMouseEnter={e => { e.currentTarget.style.color = 'var(--text-primary)'; }}
                        onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; }}
                    >
                        Clear filters
                    </button>
                )}
            </div>

            {/* ── Reports table ── */}
            {(
                <div style={{ ...card, overflow: 'hidden' }}>
                    {!isMobile && (
                        <div style={{
                            display: 'grid',
                            gridTemplateColumns: '2fr 72px 100px 90px 160px 88px',
                            gap: 12, padding: '9px 16px',
                            borderBottom: '1px solid var(--border-subtle)',
                            backgroundColor: 'var(--bg-elevated)',
                        }}>
                            {['TARGET', 'TYPE', 'FINDINGS', 'GENERATED', 'EXPORT', 'ACTIONS'].map(h => (
                                <div key={h} style={{ fontSize: 11, fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-secondary)', fontFamily: 'var(--font-sans)' }}>{h}</div>
                            ))}
                        </div>
                    )}

                    {loading && Array.from({ length: 6 }).map((_, i) => <SkeletonRow key={i} idx={i} />)}

                    {/* Error state — distinct from empty state */}
                    {!loading && reportsError && (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '72px 24px', gap: 12, textAlign: 'center' }}>
                            <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--sev-critical-border)', backgroundColor: 'var(--sev-critical-bg)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                <AlertCircle size={20} style={{ color: 'var(--sev-critical)' }} />
                            </div>
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 280 }}>
                                <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>Reports couldn&apos;t be loaded</p>
                                <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65 }}>Check your connection or try again.</p>
                            </div>
                            <button
                                onClick={refresh}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--accent-primary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}
                            >
                                <RefreshCw size={12} /> Retry
                            </button>
                        </div>
                    )}

                    {!loading && !reportsError && filtered.length === 0 && (
                        allReports.length === 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '72px 24px', gap: 12, textAlign: 'center' }}>
                                <div style={{ width: 48, height: 48, borderRadius: 'var(--radius-md)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <FileText size={20} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 280 }}>
                                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>No reports yet</p>
                                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65 }}>Complete a scan, then generate a report from the scan detail page.</p>
                                </div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                                    <Link href="/dashboard/scans" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', textDecoration: 'none' }}>View scans</Link>
                                    <Link href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 600, color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)', textDecoration: 'none' }}>Run a scan</Link>
                                </div>
                            </div>
                        ) : (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '52px 24px', gap: 8 }}>
                                <FileText size={20} style={{ color: 'var(--text-muted)', opacity: 0.45 }} />
                                <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>No matching reports</p>
                                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>Try a different search or filter</p>
                            </div>
                        )
                    )}

                    {!loading && filtered.map((report, idx) => (
                        <ReportRow
                            key={report.key} report={report} downloading={downloading} generating={generating}
                            onDownload={handleDownload}
                            onClick={() => handleRowClick(report)}
                            isLast={idx === filtered.length - 1 && !hasMore}
                            isMobile={isMobile}
                        />
                    ))}

                    {!loading && hasMore && (
                        <div style={{ padding: '12px 16px', borderTop: '1px solid var(--border-subtle)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                            <button
                                onClick={loadMore} disabled={loadingMore}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-sm)', cursor: loadingMore ? 'not-allowed' : 'pointer', opacity: loadingMore ? 0.45 : 1, fontFamily: 'var(--font-sans)', transition: 'all 0.2s ease' }}
                                onMouseEnter={e => { if (!loadingMore) { e.currentTarget.style.color = 'var(--accent-primary)'; e.currentTarget.style.borderColor = 'var(--accent-border)'; } }}
                                onMouseLeave={e => { e.currentTarget.style.color = 'var(--text-muted)'; e.currentTarget.style.borderColor = 'var(--border-default)'; }}
                            >
                                {loadingMore
                                    ? <><RefreshCw size={12} style={{ animation: 'ptk-spin 0.8s linear infinite' }} /> Loading…</>
                                    : 'Load more reports'}
                            </button>
                        </div>
                    )}
                </div>
            )}

            <style>{`
                @keyframes ptk-spin { to { transform: rotate(360deg); } }
                input::placeholder { color: var(--text-muted); opacity: 0.6; }
                input:focus { border-color: var(--accent-border) !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.08) !important; outline: none; }
            `}</style>

        </div>
    );
}
