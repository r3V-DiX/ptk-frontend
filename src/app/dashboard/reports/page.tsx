'use client';
// src/app/dashboard/reports/page.tsx

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw, FileText, ArrowRight, Search, X } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import {
    exportScan,
    viewHtmlReport,
    type ExportFormat,
} from '@/features/reports/services/reports.service';
import ReportsExportButtons from './ReportsExportButtons';
import {
    card, getScanId,
    TYPE_BADGE, useIsMobile,
    type Scan, type BulkScan,
} from './shared';

type ReportType = 'single' | 'scheduled' | 'bulk';

interface UnifiedReport {
    key: string;
    type: ReportType;
    sortDate: string;
    scan?: Scan;
    bulk?: BulkScan;
}

function relativeTime(iso: string | undefined): string {
    if (!iso) return '—';
    const diff = Date.now() - new Date(iso).getTime();
    const mins = Math.floor(diff / 60000);
    const hours = Math.floor(mins / 60);
    const days = Math.floor(hours / 24);
    if (mins < 1) return 'just now';
    if (mins < 60) return `${mins}m ago`;
    if (hours < 24) return `${hours}h ago`;
    if (days < 30) return `${days}d ago`;
    return new Date(iso).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

function formatDate(iso: string | undefined): string {
    if (!iso) return '—';
    return new Date(iso).toLocaleString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit', hour12: false,
    });
}

// ── Sub-components ────────────────────────────────────────────────────────────

function TypeBadge({ type }: { type: ReportType }) {
    const cfg = TYPE_BADGE[type];
    return (
        <span style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '2px 6px', fontSize: 9, fontWeight: 700,
            letterSpacing: '0.07em',
            color: cfg.color, backgroundColor: cfg.bg,
            border: `1px solid ${cfg.border}`,
            borderRadius: 'var(--radius-sm)', flexShrink: 0,
            fontFamily: 'var(--font-sans)',
        }}>
            {cfg.label}
        </span>
    );
}

function SeverityDots({ counts }: { counts: Record<string, number> | undefined }) {
    if (!counts) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>;
    const sevs: { key: string; color: string }[] = [
        { key: 'critical', color: 'var(--sev-critical-text)' },
        { key: 'high', color: 'var(--sev-high-text)' },
        { key: 'medium', color: 'var(--sev-medium-text)' },
        { key: 'low', color: 'var(--sev-low-text)' },
    ];
    const visible = sevs.filter(s => (counts[s.key] ?? 0) > 0);
    if (visible.length === 0) return <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>—</span>;
    return (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            {visible.map(s => (
                <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 3, fontSize: 12, fontWeight: 600, color: s.color, fontFamily: 'var(--font-sans)' }}>
                    <span style={{ width: 6, height: 6, borderRadius: '50%', backgroundColor: s.color, flexShrink: 0 }} />
                    {counts[s.key]}
                </span>
            ))}
        </div>
    );
}

function Toast({ msg, type }: { msg: string; type: 'success' | 'error' }) {
    return (
        <div style={{
            position: 'fixed', bottom: 24, right: 24, zIndex: 50,
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '10px 18px',
            backgroundColor: type === 'success' ? 'var(--accent-subtle)' : 'var(--sev-critical-bg)',
            border: `1px solid ${type === 'success' ? 'var(--accent-border)' : 'var(--sev-critical-border)'}`,
            color: type === 'success' ? 'var(--accent-primary)' : 'var(--sev-critical-text)',
            borderRadius: 'var(--radius-sm)', fontSize: 12, fontWeight: 500,
            boxShadow: '0 8px 24px rgba(0,0,0,0.25)',
            fontFamily: 'var(--font-sans)',
        }}>
            {msg}
        </div>
    );
}

function SkeletonRow({ idx }: { idx: number }) {
    return (
        <div style={{
            display: 'grid',
            gridTemplateColumns: '1.5fr 80px 120px 100px 180px 100px',
            alignItems: 'center',
            gap: 16,
            padding: '12px 16px',
            borderBottom: '1px solid var(--border-subtle)',
            opacity: 1 - idx * 0.15,
        }}>
            <div>
                <div className="ptk-skeleton" style={{ height: 14, width: '60%', borderRadius: 'var(--radius-sm)', marginBottom: 6 }} />
                <div className="ptk-skeleton" style={{ height: 11, width: '35%', borderRadius: 'var(--radius-sm)' }} />
            </div>
            <div className="ptk-skeleton" style={{ height: 20, width: 60, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 16, width: 80, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 14, width: 60, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 24, borderRadius: 'var(--radius-sm)' }} />
            <div className="ptk-skeleton" style={{ height: 28, width: 90, borderRadius: 'var(--radius-sm)' }} />
        </div>
    );
}

// ── Report Row ────────────────────────────────────────────────────────────────

interface RowProps {
    report: UnifiedReport;
    downloading: Record<string, boolean>;
    onExport: (e: React.MouseEvent, scanId: string, format: ExportFormat) => void;
    onViewHTML: (e: React.MouseEvent, scanId: string) => void;
    onClick: () => void;
    isLast: boolean;
    isMobile: boolean;
}

function ReportRow({ report, downloading, onExport, onViewHTML, onClick, isLast, isMobile }: RowProps) {
    const [hovered, setHovered] = useState(false);

    const isBulk = report.type === 'bulk' && report.bulk;
    const target = isBulk ? (report.bulk!.parent_target ?? `${report.bulk!.total_targets} targets`) : report.scan!.target;
    const id = isBulk ? report.bulk!.id : getScanId(report.scan!);
    const dateIso = isBulk
        ? (report.bulk!.completed_at ?? report.bulk!.created_at)
        : (report.scan!.completed_at ?? report.scan!.started_at);

    if (isMobile) {
        return (
            <div
                onClick={onClick}
                style={{
                    padding: '14px 16px',
                    borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                    cursor: 'pointer',
                    display: 'flex', flexDirection: 'column', gap: 10,
                    backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                    transition: 'background-color 0.12s',
                }}
                onMouseEnter={() => setHovered(true)}
                onMouseLeave={() => setHovered(false)}
            >
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)' }}>{target}</span>
                    <TypeBadge type={report.type} />
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-mono)' }}>…{id.slice(-10)}</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11 }}>·</span>
                    <span style={{ color: 'var(--text-muted)', fontSize: 11, fontFamily: 'var(--font-sans)' }}>{relativeTime(dateIso)}</span>
                </div>
                {!isBulk ? (
                    <div onClick={e => e.stopPropagation()}>
                        <ReportsExportButtons
                            scanId={getScanId(report.scan!)}
                            downloading={downloading}
                            onExport={onExport}
                            onViewHTML={onViewHTML}
                            vertical
                        />
                    </div>
                ) : (
                    <span style={{ color: 'var(--accent-primary)', fontSize: 12, fontFamily: 'var(--font-sans)', fontWeight: 500 }}>View bulk report</span>
                )}
            </div>
        );
    }

    return (
        <div
            onClick={onClick}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            style={{
                display: 'grid',
                gridTemplateColumns: '1.5fr 80px 120px 100px 180px 100px',
                alignItems: 'center',
                gap: 16,
                padding: '12px 16px',
                borderBottom: isLast ? 'none' : '1px solid var(--border-subtle)',
                cursor: 'pointer',
                backgroundColor: hovered ? 'var(--bg-elevated)' : 'transparent',
                transition: 'background-color 0.12s',
            }}>
            {/* TARGET */}
            <div style={{ minWidth: 0 }}>
                <div style={{ fontWeight: 600, fontSize: 13, color: 'var(--text-primary)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {target}
                </div>
                <div style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)', marginTop: 2 }}>
                    {isBulk
                        ? `${report.bulk!.total_targets} targets · ${relativeTime(dateIso)}`
                        : `Scan from ${relativeTime(dateIso)}`
                    }
                </div>
            </div>

            {/* TYPE */}
            <TypeBadge type={report.type} />

            {/* FINDINGS */}
            {isBulk ? (
                <span style={{ fontSize: 13, fontWeight: 600, color: report.bulk!.total_findings ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {report.bulk!.total_findings ?? 0}
                </span>
            ) : (
                <span style={{ fontSize: 13, fontWeight: 600, color: report.scan!.findings_count ? 'var(--text-primary)' : 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {report.scan!.findings_count ?? 0}
                </span>
            )}

            {/* GENERATED */}
            <div title={formatDate(dateIso)}>
                <span style={{ fontSize: 12, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>
                    {relativeTime(dateIso)}
                </span>
            </div>

            {/* FORMATS / EXPORT */}
            {!isBulk ? (
                <div onClick={e => e.stopPropagation()}>
                    <ReportsExportButtons scanId={getScanId(report.scan!)} downloading={downloading} onExport={onExport} onViewHTML={onViewHTML} />
                </div>
            ) : (
                <span style={{ fontSize: 11, color: 'var(--text-muted)', fontFamily: 'var(--font-sans)' }}>—</span>
            )}

            {/* ACTIONS */}
            <button
                onClick={onClick}
                style={{
                    display: 'inline-flex', alignItems: 'center', gap: 4,
                    padding: '6px 12px', height: 28,
                    fontSize: 12, fontWeight: 500,
                    color: 'var(--text-muted)',
                    backgroundColor: 'transparent',
                    border: '1px solid var(--border-default)',
                    borderRadius: 'var(--radius-sm)',
                    cursor: 'pointer',
                    fontFamily: 'var(--font-sans)',
                    transition: 'all 0.12s',
                    opacity: hovered ? 1 : 0.7,
                }}
                onMouseEnter={e => { e.currentTarget.style.borderColor = 'var(--accent-primary)'; e.currentTarget.style.color = 'var(--accent-primary)'; }}
                onMouseLeave={e => { e.currentTarget.style.borderColor = 'var(--border-default)'; e.currentTarget.style.color = 'var(--text-muted)'; }}
            >
                View <ArrowRight size={12} />
            </button>
        </div>
    );
}

// ── Main Page ─────────────────────────────────────────────────────────────────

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
            await viewHtmlReport(scanId);
            showToast('HTML report opened');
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
                    <div style={{
                        display: 'flex', flexDirection: 'column',
                        alignItems: 'center', justifyContent: 'center',
                        padding: '64px 24px', gap: 12,
                    }}>
                        <FileText size={40} style={{ color: 'var(--text-muted)' }} />
                        <p style={{ color: 'var(--text-primary)', fontSize: 14, fontWeight: 600, margin: 0, fontFamily: 'var(--font-sans)' }}>
                            {search || typeFilter !== 'all' ? 'No matching reports' : 'No reports yet'}
                        </p>
                        <p style={{ color: 'var(--text-muted)', fontSize: 13, margin: 0, fontFamily: 'var(--font-sans)' }}>
                            {search || typeFilter !== 'all'
                                ? 'Try a different search or filter'
                                : 'Reports are generated automatically after scans complete'}
                        </p>
                    </div>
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
