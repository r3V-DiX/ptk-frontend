'use client';
// src/app/dashboard/scans/page.tsx
// Unified scan history — single, scheduled, and bulk in one chronological list.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Play, RefreshCw, Shield } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useToast } from '@/contexts/toast-context';
import ScanRow from '@/features/scans/components/ScanRow';
import ActiveScansSection from '@/features/scans/components/ActiveScansSection';
import ScansFilterBar     from '@/features/scans/components/ScansFilterBar';
import { SkeletonRow }    from '@/features/scans/components/ScanBadges';
import { TABLE_COLS, isActiveStatus, getScanCategory, type SingleScan, type BulkScan, type UnifiedScan, type ScanCategory } from '@/features/scans/components/scans-shared';
import { enterIn as libEnterIn, staggerIn as libStaggerIn } from '@/lib/animations';

export default function ScansPage() {
    const [singles, setSingles] = useState<SingleScan[]>([]);
    const [bulks,   setBulks]   = useState<BulkScan[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [search,  setSearch]  = useState('');
    const [filter,  setFilter]  = useState<'all' | ScanCategory>('all');
    const [refreshing, setRefreshing] = useState(false);
    const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);
    const prevStatuses = useRef<Record<string, string>>({});
    const { success, error: toastError } = useToast();

    const fetchAll = useCallback(async (silent = false) => {
        if (!silent) { setLoading(true); setLoadError(''); }
        try {
            const [sRes, bRes] = await Promise.all([
                ptkClient.get('/api/v1/scans',      { params: { limit: 500, offset: 0 } }),
                ptkClient.get('/api/v1/bulk-scans', { params: { limit: 200, offset: 0 } }),
            ]);

            const sRaw = sRes.data?.data ?? sRes.data;
            const newSingles: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? [])
                .map((s: SingleScan) => ({ ...s, status: (s.status as string)?.toLowerCase() ?? s.status }));

            const bRaw = bRes.data?.data ?? bRes.data;
            const newBulks: BulkScan[] = (Array.isArray(bRaw) ? bRaw : bRaw?.items ?? [])
                .map((b: BulkScan) => ({ ...b, status: (b.status as string)?.toLowerCase() ?? b.status }));

            // Detect transitions on silent polls (not first load)
            if (silent && Object.keys(prevStatuses.current).length > 0) {
                for (const s of newSingles) {
                    const prev = prevStatuses.current[s.id];
                    if (prev && isActiveStatus(prev) && !isActiveStatus(s.status)) {
                        if (s.status === 'completed') {
                            success('Scan completed', `${s.target} — ${s.findings_count ?? 0} finding${s.findings_count === 1 ? '' : 's'}`);
                        } else if (s.status === 'failed') {
                            toastError('Scan failed', s.target);
                        }
                    }
                }
                for (const b of newBulks) {
                    const prev = prevStatuses.current[b.id];
                    if (prev && isActiveStatus(prev) && !isActiveStatus(b.status)) {
                        if (b.status === 'completed') {
                            success('Bulk scan completed', b.parent_target ?? b.id);
                        } else if (b.status === 'failed') {
                            toastError('Bulk scan failed', b.parent_target ?? b.id);
                        }
                    }
                }
            }

            // Snapshot current statuses for next poll comparison
            const snapshot: Record<string, string> = {};
            for (const s of newSingles) snapshot[s.id] = s.status;
            for (const b of newBulks)   snapshot[b.id] = b.status;
            prevStatuses.current = snapshot;

            setSingles(newSingles.filter((s: SingleScan) => !s.bulk_scan_id));
            setBulks(newBulks);
        } catch {
            if (!silent) setLoadError('Failed to load scans. Check your connection and try again.');
        } finally { if (!silent) setLoading(false); }
    }, [success, toastError]);

    useEffect(() => { fetchAll(); }, [fetchAll]);

    // Poll faster when active scans exist
    useEffect(() => {
        const hasActive = singles.some(s => isActiveStatus(s.status)) || bulks.some(b => isActiveStatus(b.status));
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(() => fetchAll(true), hasActive ? 4000 : 15000);
        return () => { if (pollRef.current) clearInterval(pollRef.current); };
    }, [singles, bulks, fetchAll]);

    const unified = useMemo((): UnifiedScan[] => {
        const list: UnifiedScan[] = [];
        for (const s of singles) {
            if (isActiveStatus(s.status)) continue;
            list.push({ key: s.id, category: getScanCategory(s), sortDate: s.completed_at ?? s.started_at ?? s.created_at, single: s });
        }
        for (const b of bulks) {
            if (isActiveStatus(b.status)) continue;
            list.push({ key: b.id, category: 'bulk', sortDate: b.completed_at ?? b.started_at ?? b.created_at, bulk: b });
        }
        return list.sort((a, b) => {
            if (!a.sortDate) return 1;
            if (!b.sortDate) return -1;
            return new Date(b.sortDate).getTime() - new Date(a.sortDate).getTime();
        });
    }, [singles, bulks]);

    const activeSingles = singles.filter(s => isActiveStatus(s.status));
    const activeBulks   = bulks.filter(b => isActiveStatus(b.status));
    const totalActive   = activeSingles.length + activeBulks.length;

    const completedCount = unified.filter(r => r.single?.status === 'completed' || r.bulk?.status === 'completed').length;
    const runningCount   = totalActive;

    const counts = useMemo(() => ({
        single:    unified.filter(r => r.category === 'single').length,
        scheduled: unified.filter(r => r.category === 'scheduled').length,
        bulk:      unified.filter(r => r.category === 'bulk').length,
    }), [unified]);

    const filtered = useMemo(() => {
        let result = unified;
        if (filter !== 'all') result = result.filter(r => r.category === filter);
        if (search.trim()) {
            const q = search.trim().toLowerCase();
            result = result.filter(r => {
                const target = r.single?.target ?? r.bulk?.parent_target ?? '';
                return target.toLowerCase().includes(q) || r.key.toLowerCase().includes(q);
            });
        }
        return result;
    }, [unified, filter, search]);

    const handleDelete = useCallback((key: string, isBulk: boolean) => {
        if (isBulk) setBulks(p => p.filter(b => b.id !== key));
        else        setSingles(p => p.filter(s => s.id !== key));
    }, []);

    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchAll(true);
        setRefreshing(false);
    };

    const hasFilters = filter !== 'all' || search.trim().length > 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20, paddingBottom: 40 }}>

            {/* ── HEADER ─────────────────────────────────────────────────────── */}
            <div
                style={{
                    display: 'flex', alignItems: 'flex-start',
                    justifyContent: 'space-between', gap: 12, flexWrap: 'wrap',
                    borderBottom: '1px solid var(--border-default)', paddingBottom: 16,
                    marginBottom: 4,
                    ...libEnterIn('slide-down', 250),
                }}
            >
                <div>
                    <h1 style={{ fontSize: 22, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', lineHeight: 1.2 }}>
                        Scans
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {loading ? (
                            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</span>
                        ) : (
                            <>
                                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                                    {unified.length} total
                                </span>
                                <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                                    {completedCount} completed
                                </span>
                                {runningCount > 0 && (
                                    <>
                                        <span style={{ color: 'var(--border-strong)', fontSize: 12 }}>·</span>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 13, color: 'var(--accent-primary)', fontWeight: 500 }}>
                                            <span style={{ position: 'relative', width: 7, height: 7 }}>
                                                <span style={{
                                                    position: 'absolute', inset: 0, borderRadius: '50%',
                                                    backgroundColor: 'var(--accent-primary)',
                                                    animation: 'scans-ping 1.2s ease-out infinite',
                                                    opacity: 0.5,
                                                }} />
                                                <span style={{ position: 'relative', display: 'block', width: 7, height: 7, borderRadius: '50%', backgroundColor: 'var(--accent-primary)' }} />
                                            </span>
                                            {runningCount} running
                                        </span>
                                    </>
                                )}
                            </>
                        )}
                    </div>
                </div>

                <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexShrink: 0 }}>
                    <button
                        onClick={handleManualRefresh}
                        disabled={refreshing}
                        style={{
                            display: 'flex', alignItems: 'center', gap: 6,
                            padding: '8px 14px', fontSize: 13, fontWeight: 500,
                            color: 'var(--text-secondary)',
                            backgroundColor: 'transparent',
                            border: '1px solid var(--border-default)',
                            borderRadius: 'var(--radius-sm)',
                            cursor: refreshing ? 'not-allowed' : 'pointer',
                            opacity: refreshing ? 0.6 : 1,
                            transition: 'all var(--transition-fast)',
                        }}
                        onMouseEnter={e => { if (!refreshing) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; } }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-secondary)'; }}
                    >
                        <RefreshCw size={14} style={{ animation: refreshing ? 'scans-spin 0.7s linear infinite' : 'none' }} />
                        Refresh
                    </button>
                    <Link
                        href="/dashboard/scans/new"
                        style={{
                            display: 'inline-flex', alignItems: 'center', gap: 6,
                            padding: '8px 16px', fontSize: 13, fontWeight: 600,
                            color: 'var(--text-inverse)',
                            backgroundColor: 'var(--accent-primary)',
                            border: '1px solid var(--accent-primary)',
                            borderRadius: 'var(--radius-sm)',
                            textDecoration: 'none',
                            transition: 'background-color var(--transition-fast)',
                        }}
                        onMouseEnter={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary-hover)'}
                        onMouseLeave={e => (e.currentTarget as HTMLElement).style.backgroundColor = 'var(--accent-primary)'}
                    >
                        <Play size={13} fill="currentColor" />
                        New Scan
                    </Link>
                </div>
            </div>

            {/* ── LOAD ERROR ──────────────────────────────────────────────────── */}
            {loadError && (
                <div style={{ padding: '12px 16px', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <span style={{ fontSize: 13, color: 'var(--danger)' }}>{loadError}</span>
                    <button onClick={() => fetchAll()} style={{ fontSize: 12, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', flexShrink: 0 }}>Retry</button>
                </div>
            )}

            {/* ── ACTIVE SCANS ────────────────────────────────────────────────── */}
            {totalActive > 0 && (
                <div style={libEnterIn('fade-in', 300, 50)}>
                    <ActiveScansSection
                        activeSingles={activeSingles}
                        activeBulks={activeBulks}
                        totalActive={totalActive}
                        onSingleComplete={() => setTimeout(() => fetchAll(true), 1500)}
                        onSingleDeleted={(id: string) => setSingles(p => p.filter((x: SingleScan) => x.id !== id))}
                    />
                </div>
            )}

            {/* ── FILTER BAR ──────────────────────────────────────────────────── */}
            <div style={libEnterIn('scale-in', 250, 80)}>
                <ScansFilterBar
                    search={search}
                    filter={filter}
                    counts={counts}
                    total={unified.length}
                    onSearch={setSearch}
                    onFilter={setFilter}
                />
            </div>

            {/* ── SCAN TABLE ──────────────────────────────────────────────────── */}
            <div style={{
                backgroundColor: 'var(--bg-card)',
                border: '1px solid var(--border-default)',
                borderRadius: 'var(--radius-md)',
                overflow: 'hidden',
            }}>
                {/* Table header */}
                <div className="scans-table-header" style={{
                    display: 'grid',
                    gridTemplateColumns: TABLE_COLS,
                    gap: 16,
                    padding: '10px 20px',
                    borderBottom: '1px solid var(--border-default)',
                    backgroundColor: 'var(--bg-elevated)',
                }}>
                    {['TARGET', 'TYPE', 'STATUS', 'TOOLS', 'FINDINGS', 'STARTED', ''].map((h, i) => (
                        <div key={i} style={{
                            fontSize: 10, fontWeight: 600,
                            letterSpacing: '0.08em',
                            color: 'var(--text-muted)',
                            textTransform: 'uppercase',
                        }}>
                            {h}
                        </div>
                    ))}
                </div>

                {/* Loading skeleton */}
                {loading && Array.from({ length: 6 }).map((_, i) => (
                    <div key={i} style={libStaggerIn(i, 'fade-in', 40)}>
                        <SkeletonRow />
                    </div>
                ))}

                {/* Empty state */}
                {!loading && filtered.length === 0 && (
                    <div style={{
                        display: 'flex', flexDirection: 'column', alignItems: 'center',
                        justifyContent: 'center', padding: '64px 24px', gap: 12,
                    }}>
                        <div style={{
                            width: 56, height: 56, borderRadius: 'var(--radius-lg)',
                            display: 'flex', alignItems: 'center', justifyContent: 'center',
                            backgroundColor: 'var(--bg-elevated)',
                            border: '1px solid var(--border-default)',
                        }}>
                            <Shield size={24} color="var(--text-muted)" />
                        </div>

                        <div style={{ textAlign: 'center' }}>
                            <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                                {hasFilters ? 'No scans match your filters' : 'No scans yet'}
                            </p>
                            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>
                                {hasFilters
                                    ? 'Try adjusting your search or filters'
                                    : 'Run your first scan to see results here'}
                            </p>
                        </div>

                        {hasFilters ? (
                            <button
                                onClick={() => { setSearch(''); setFilter('all'); }}
                                style={{
                                    marginTop: 4, padding: '6px 14px', fontSize: 13,
                                    color: 'var(--accent-primary)', background: 'none',
                                    border: 'none', cursor: 'pointer', textDecoration: 'underline',
                                }}
                            >
                                Clear filters
                            </button>
                        ) : (
                            <Link
                                href="/dashboard/scans/new"
                                style={{
                                    marginTop: 4,
                                    display: 'inline-flex', alignItems: 'center', gap: 6,
                                    padding: '8px 16px', fontSize: 13, fontWeight: 600,
                                    color: 'var(--text-inverse)',
                                    backgroundColor: 'var(--accent-primary)',
                                    borderRadius: 'var(--radius-sm)',
                                    textDecoration: 'none',
                                }}
                            >
                                <Play size={13} fill="currentColor" />
                                New Scan
                            </Link>
                        )}
                    </div>
                )}

                {/* Rows */}
                {!loading && filtered.map((item, idx) => (
                    <div key={item.key} style={libStaggerIn(idx, 'slide-up', 25)}>
                        <ScanRow item={item} onDelete={handleDelete} isLast={idx === filtered.length - 1} />
                    </div>
                ))}
            </div>

            <style>{`
                @keyframes scans-ping  { 75%, 100% { transform: scale(2); opacity: 0; } }
                @keyframes scans-spin  { 100% { transform: rotate(360deg); } }
                input::placeholder { color: var(--text-muted); }

                @media (max-width: 1023px) {
                    .scans-table-header { grid-template-columns: minmax(0,1fr) 80px 100px 90px 90px 48px !important; }
                    .scans-table-header > div:nth-child(4) { display: none; }
                    .scan-row-grid { grid-template-columns: minmax(0,1fr) 80px 100px 90px 90px 48px !important; }
                    .scan-row-grid > div:nth-child(4) { display: none !important; }
                }
                @media (max-width: 767px) {
                    .scans-table-header { display: none !important; }
                    .scan-row-grid { grid-template-columns: minmax(0,1fr) 80px 100px 48px !important; }
                    .scan-row-grid > div:nth-child(4),
                    .scan-row-grid > div:nth-child(6) { display: none !important; }
                }
            `}</style>
        </div>
    );
}
