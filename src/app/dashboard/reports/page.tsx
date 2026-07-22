'use client';

import React, { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/contexts/auth-context';
import { RefreshCw, FileText, Search, X, BarChart2, Clock, Download, AlertTriangle, Plus, BookOpen } from 'lucide-react';
import { loadAllDrafts } from '@/features/reports/store';
import { useToast } from '@/contexts/toast-context';
import { downloadReport } from '@/features/reports/services/reports.service';
import { ReportRow, SkeletonRow, type UnifiedReport, type ReportType } from './reports-row';
import { card, getScanId, useIsMobile } from './shared';
import { useReports } from './_useReports';

export default function ReportsPage() {
    const router   = useRouter();
    const isMobile = useIsMobile();
    const { success, error: toastError } = useToast();
    const { user, hasFeature } = useAuth();
    const isAdmin = user?.role === 'ADMIN';
    const newReportHref = (isAdmin || hasFeature('report_builder'))
        ? '/dashboard/reports/builder/new'
        : (hasFeature('report_wizard') ? '/dashboard/reports/wizard' : null);

    const { scans, bulkScans, loading, loadingMore, refreshing, hasMore, refresh, loadMore } = useReports();

    const [search, setSearch]           = useState('');
    const [typeFilter, setTypeFilter]   = useState<'all' | ReportType | 'drafts'>('all');
    const [downloading, setDownloading] = useState<Record<string, boolean>>({});
    const [generating, setGenerating]   = useState<Record<string, boolean>>({});
    const [drafts]                      = useState(() => loadAllDrafts());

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
        if (typeFilter === 'drafts') return [];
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
            toastError(err instanceof Error ? err.message : 'Download failed');
        } finally {
            setDownloading(prev => ({ ...prev, [key]: false }));
        }
    };

    const handleRowClick = (report: UnifiedReport) => {
        if (report.type === 'bulk' && report.bulk) router.push(`/dashboard/reports/bulk/${report.bulk.id}`);
        else if (report.scan) router.push(`/dashboard/reports/${getScanId(report.scan)}`);
    };

    const FILTER_TABS: { key: 'all' | ReportType | 'drafts'; label: string; count: number }[] = [
        { key: 'all',       label: 'All',       count: allReports.length },
        { key: 'single',    label: 'Single',    count: counts.single },
        { key: 'bulk',      label: 'Bulk',      count: counts.bulk },
        { key: 'scheduled', label: 'Scheduled', count: counts.scheduled },
        { key: 'drafts',    label: 'Drafts',    count: drafts.length },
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
        <div style={{ padding: 'clamp(20px, 3vw, 32px)', display: 'flex', flexDirection: 'column', gap: 20, fontFamily: 'var(--font-sans)' }}>

            {/* ── Header ── */}
            <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, flexWrap: 'wrap' }}>
                <div>
                    <h1 style={{ fontSize: 24, fontWeight: 700, color: 'var(--text-primary)', margin: 0, letterSpacing: '-0.025em', lineHeight: 1.2 }}>
                        Reports
                    </h1>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: '4px 0 0', lineHeight: 1.5, opacity: 0.85 }}>
                        {loading ? '—' : `${allReports.length} scan report${allReports.length !== 1 ? 's' : ''} · ${drafts.length} draft${drafts.length !== 1 ? 's' : ''}`}
                    </p>
                </div>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                    {newReportHref ? (
                        <button
                            onClick={() => router.push(newReportHref)}
                            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', color: '#fff', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 8, fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'pointer', transition: 'opacity 0.2s ease' }}
                            onMouseEnter={e => { e.currentTarget.style.opacity = '0.86'; }}
                            onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
                        >
                            <Plus size={13} /> New Report
                        </button>
                    ) : (
                        <span title="Report creation requires an upgraded plan" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', color: 'var(--text-muted)', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', borderRadius: 8, fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)', cursor: 'not-allowed', opacity: 0.5 }}>
                            <Plus size={13} /> New Report
                        </span>
                    )}
                    <button
                        onClick={refresh} disabled={refreshing || loading}
                        style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 14px', color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 8, fontSize: 12, fontWeight: 500, fontFamily: 'var(--font-sans)', cursor: (refreshing || loading) ? 'not-allowed' : 'pointer', opacity: (refreshing || loading) ? 0.45 : 1, transition: 'all 0.2s ease' }}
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
                                padding: '16px 18px',
                                background: s.tint,
                                border: `1px solid ${s.border}`,
                                borderRadius: 12,
                                display: 'flex', alignItems: 'center', gap: 12,
                                boxShadow: '0 1px 3px rgba(0,0,0,0.04)',
                                cursor: 'default',
                                transition: 'transform 200ms ease, box-shadow 200ms ease',
                            }}
                            onMouseEnter={e => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 6px 16px rgba(0,0,0,0.08)';
                            }}
                            onMouseLeave={e => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 1px 3px rgba(0,0,0,0.04)';
                            }}
                        >
                            <div style={{
                                width: 28, height: 28, borderRadius: 7,
                                background: 'rgba(255,255,255,0.75)',
                                border: `1px solid ${s.border}`,
                                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0,
                            }}>
                                <s.icon size={13} style={{ color: s.accent }} />
                            </div>
                            <div>
                                <p style={{ margin: 0, fontSize: 26, fontWeight: 600, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', lineHeight: 1, letterSpacing: '-0.03em' }}>{s.value}</p>
                                <p style={{ margin: '6px 0 0', fontSize: 11, fontWeight: 500, color: 'var(--text-muted)', letterSpacing: '0.01em', whiteSpace: 'nowrap' }}>{s.label}</p>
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
                        type="text" value={search} onChange={e => setSearch(e.target.value)}
                        onKeyDown={e => { if (e.key === 'Escape') setSearch(''); }}
                        placeholder="Search by target..."
                        style={{ width: '100%', height: 36, padding: '0 32px 0 34px', backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 8, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-sans)', outline: 'none', boxSizing: 'border-box', transition: 'border-color 0.2s ease, box-shadow 0.2s ease' }}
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
                                    height: 36, padding: '0 12px',
                                    fontSize: 12, fontWeight: active ? 600 : 500,
                                    color: active ? '#fff' : 'var(--text-secondary)',
                                    backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                                    border: `1px solid ${active ? 'var(--accent-primary)' : 'var(--border-default)'}`,
                                    borderRadius: 8, cursor: 'pointer',
                                    fontFamily: 'var(--font-sans)', transition: 'all 0.2s ease',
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

            {/* ── Drafts panel ── */}
            {typeFilter === 'drafts' && (
                <div style={{ ...card, overflow: 'hidden', borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '11px 16px', borderBottom: '1px solid var(--border-subtle)', backgroundColor: 'var(--bg-elevated)' }}>
                        <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', letterSpacing: '0.01em' }}>Report Drafts ({drafts.length})</span>
                        {newReportHref && (
                            <button
                                onClick={() => router.push(newReportHref)}
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 5, height: 28, padding: '0 12px', fontSize: 11, fontWeight: 600, color: '#fff', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 7, cursor: 'pointer', fontFamily: 'var(--font-sans)', transition: 'opacity 0.2s ease' }}
                                onMouseEnter={e => { e.currentTarget.style.opacity = '0.86'; }}
                                onMouseLeave={e => { e.currentTarget.style.opacity = '1'; }}
                            >
                                <Plus size={11} /> New Report
                            </button>
                        )}
                    </div>
                    {drafts.length === 0 ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '56px 24px', gap: 10, textAlign: 'center' }}>
                            <BookOpen size={22} style={{ color: 'var(--text-muted)', opacity: 0.3 }} />
                            <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>No report drafts</p>
                            <p style={{ margin: '2px 0 0', fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.5 }}>Create a report using the builder to get started.</p>
                        </div>
                    ) : (
                        drafts.map((d, idx) => (
                            <div
                                key={d.id}
                                onClick={() => router.push(`/dashboard/reports/builder/${d.id}`)}
                                style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '11px 16px', cursor: 'pointer', borderBottom: idx < drafts.length - 1 ? '1px solid var(--border-subtle)' : 'none', transition: 'background 200ms ease' }}
                                onMouseEnter={e => { e.currentTarget.style.backgroundColor = 'var(--bg-elevated)'; }}
                                onMouseLeave={e => { e.currentTarget.style.backgroundColor = 'transparent'; }}
                            >
                                <div style={{ width: 30, height: 30, borderRadius: 8, backgroundColor: 'var(--accent-subtle)', border: '1px solid var(--accent-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                                    <FileText size={13} color="var(--accent-primary)" />
                                </div>
                                <div style={{ flex: 1, minWidth: 0 }}>
                                    <p style={{ margin: 0, fontSize: 13, fontWeight: 600, color: 'var(--text-primary)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', lineHeight: 1.35 }}>{d.name}</p>
                                    <p style={{ margin: '2px 0 0', fontSize: 11, color: 'var(--text-muted)', lineHeight: 1.45 }}>
                                        {d.template_id.replace(/_/g, ' ')} · {d.sections.filter(s => s.enabled).length} sections · Updated {new Date(d.updated_at).toLocaleDateString()}
                                    </p>
                                </div>
                                <span style={{ fontSize: 9, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.06em', padding: '2px 7px', borderRadius: 20, backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)', color: 'var(--text-muted)' }}>
                                    {d.status}
                                </span>
                            </div>
                        ))
                    )}
                </div>
            )}

            {/* ── Reports table ── */}
            {typeFilter !== 'drafts' && (
                <div style={{ ...card, overflow: 'hidden', borderRadius: 12, boxShadow: '0 1px 4px rgba(0,0,0,0.05)' }}>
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

                    {!loading && filtered.length === 0 && (
                        allReports.length === 0 ? (
                            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: '72px 24px', gap: 12, textAlign: 'center' }}>
                                <div style={{ width: 48, height: 48, borderRadius: 12, border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                                    <FileText size={20} style={{ color: 'var(--text-muted)', opacity: 0.5 }} />
                                </div>
                                <div style={{ display: 'flex', flexDirection: 'column', gap: 4, maxWidth: 280 }}>
                                    <p style={{ margin: 0, fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', letterSpacing: '-0.01em' }}>No reports yet</p>
                                    <p style={{ margin: 0, fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.65 }}>Complete a scan, then generate a report from the scan detail page.</p>
                                </div>
                                <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                                    <Link href="/dashboard/scans" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-secondary)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 8, textDecoration: 'none' }}>View scans</Link>
                                    <Link href="/dashboard/scans/new" style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 34, padding: '0 16px', fontSize: 12, fontWeight: 600, color: '#fff', backgroundColor: 'var(--accent-primary)', border: '1px solid var(--accent-primary)', borderRadius: 8, textDecoration: 'none' }}>Run a scan</Link>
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
                                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 32, padding: '0 16px', fontSize: 12, fontWeight: 500, color: 'var(--text-muted)', backgroundColor: 'transparent', border: '1px solid var(--border-default)', borderRadius: 8, cursor: loadingMore ? 'not-allowed' : 'pointer', opacity: loadingMore ? 0.45 : 1, fontFamily: 'var(--font-sans)', transition: 'all 0.2s ease' }}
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
