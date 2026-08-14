'use client';
// src/app/dashboard/scans/page.tsx
// Unified scan history — single, scheduled, and bulk in one chronological list.

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { Play, RefreshCw, Shield } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import ScanRow from '@/features/scans/components/ScanRow';
import ActiveScansSection from '@/features/scans/components/ActiveScansSection';
import ScansFilterBar     from '@/features/scans/components/ScansFilterBar';
import { SkeletonRow }    from '@/features/scans/components/ScanBadges';
import { TABLE_COLS, isActiveStatus, getScanCategory, type SingleScan, type BulkScan, type UnifiedScan, type ScanCategory } from '@/features/scans/components/scans-shared';
import { enterIn as libEnterIn, staggerIn as libStaggerIn } from '@/lib/animations';
import { usePersonalContext } from '@/features/auth/hooks/usePersonalContext';
import { PersonalEmptyState } from '@/components/shell/PersonalEmptyState';

const PAGE_SIZE  = 50;   // history page size
const POLL_LIMIT = 25;   // poll fetches only the most recent 25 (always covers active scans)

function normaliseSingle(s: SingleScan): SingleScan {
    return { ...s, status: (s.status as string)?.toLowerCase() ?? s.status };
}
function normaliseBulk(b: BulkScan): BulkScan {
    return { ...b, status: (b.status as string)?.toLowerCase() ?? b.status };
}

export default function ScansPage() {
    const [singles,    setSingles]    = useState<SingleScan[]>([]);
    const [bulks,      setBulks]      = useState<BulkScan[]>([]);
    const [singlesTotal, setSinglesTotal] = useState(0);
    const [bulksTotal,   setBulksTotal]   = useState(0);
    const [loadingMore,  setLoadingMore]  = useState(false);
    const [loading,    setLoading]    = useState(true);
    const [loadError,  setLoadError]  = useState('');
    const [search,     setSearch]     = useState('');
    const [filter,     setFilter]     = useState<'all' | ScanCategory>('all');
    const [refreshing, setRefreshing] = useState(false);
    const [scanStats, setScanStats] = useState<{ total: number; completed: number; failed: number; queued: number; running: number } | null>(null);
    const pollRef      = useRef<ReturnType<typeof setInterval> | null>(null);
    const prevStatuses = useRef<Record<string, string>>({});
    const { success, error: toastError } = useToast();
    const { isPersonal } = usePersonalContext();

    const { user, hasFeature } = useAuth();
    const isAdmin  = user?.role === 'ADMIN';
    // bulk_scans is a gated feature — only fetch/merge bulk scans when it's enabled.
    const canBulk  = isAdmin || hasFeature('bulk_scans');

    // Merge polled items into existing list (upsert by id, prepend new ones)
    function mergeInto<T extends { id: string }>(existing: T[], fresh: T[]): T[] {
        const map = new Map(existing.map(x => [x.id, x]));
        for (const item of fresh) map.set(item.id, item);
        // keep original order, then prepend any brand-new ids at front
        const existingIds = new Set(existing.map(x => x.id));
        const prepend = fresh.filter(x => !existingIds.has(x.id));
        return [...prepend, ...existing.map(x => map.get(x.id)!)];
    }

    // Initial load — first PAGE_SIZE records
    const fetchInitial = useCallback(async () => {
        setLoading(true); setLoadError('');
        try {
            // Individual .catch(() => null) so a failure on one sub-resource
            // (e.g. bulk-scans 403 when the feature is disabled) never kills
            // the whole page load. bulk-scans is only fetched when enabled.
            const bulkReq = canBulk
                ? ptkClient.get('/api/v1/bulk-scans', { params: { limit: PAGE_SIZE, offset: 0 } }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes, statsRes] = await Promise.all([
                ptkClient.get('/api/v1/scans',      { params: { limit: PAGE_SIZE, offset: 0 } }),
                bulkReq,
                ptkClient.get('/api/v1/scans/stats/summary').catch(() => null),
            ]);
            if (statsRes) {
                const sd = statsRes.data?.data ?? statsRes.data;
                if (sd?.scans) setScanStats({
                    total:     sd.scans.total     ?? 0,
                    completed: sd.scans.completed ?? 0,
                    failed:    sd.scans.failed    ?? 0,
                    queued:    sd.scans.queued     ?? 0,
                    running:   sd.scans.running    ?? 0,
                });
            }
            const sRaw  = sRes.data?.data ?? sRes.data;
            const sItems: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);
            setSingles(sItems.filter((s: SingleScan) => !s.bulk_scan_id));
            setSinglesTotal(sRaw?.total ?? sItems.length);

            let bItems: BulkScan[] = [];
            if (bRes) {
                const bRaw  = bRes.data?.data ?? bRes.data;
                bItems = (Array.isArray(bRaw) ? bRaw : bRaw?.items ?? []).map(normaliseBulk);
                setBulks(bItems);
                setBulksTotal(bRaw?.total ?? bItems.length);
            } else {
                setBulks([]);
                setBulksTotal(0);
            }

            const snapshot: Record<string, string> = {};
            for (const s of sItems) snapshot[s.id] = s.status;
            for (const b of bItems) snapshot[b.id] = b.status;
            prevStatuses.current = snapshot;
        } catch {
            setLoadError('Failed to load scans. Check your connection and try again.');
        } finally { setLoading(false); }
    }, [canBulk]);

    useEffect(() => { fetchInitial(); }, [fetchInitial]);

    // Load more — appends next page to history
    const handleLoadMore = useCallback(async () => {
        setLoadingMore(true);
        try {
            const bulkReq = canBulk
                ? ptkClient.get('/api/v1/bulk-scans', { params: { limit: PAGE_SIZE, offset: bulks.length } }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes] = await Promise.all([
                ptkClient.get('/api/v1/scans',      { params: { limit: PAGE_SIZE, offset: singles.length } }),
                bulkReq,
            ]);
            const sRaw  = sRes.data?.data ?? sRes.data;
            const sMore: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);
            setSingles(prev => [...prev, ...sMore.filter((s: SingleScan) => !s.bulk_scan_id && !prev.find(p => p.id === s.id))]);
            setSinglesTotal(sRaw?.total ?? singlesTotal);

            if (bRes) {
                const bRaw  = bRes.data?.data ?? bRes.data;
                const bMore: BulkScan[] = (Array.isArray(bRaw) ? bRaw : bRaw?.items ?? []).map(normaliseBulk);
                setBulks(prev => [...prev, ...bMore.filter((b: BulkScan) => !prev.find(p => p.id === b.id))]);
                setBulksTotal(bRaw?.total ?? bulksTotal);
            }
        } catch { /* load more failure is non-critical — user can retry */ }
        finally { setLoadingMore(false); }
    }, [singles.length, bulks.length, singlesTotal, bulksTotal, canBulk]);

    // Lightweight poll — only fetches most recent POLL_LIMIT records to detect status changes
    const pollLatest = useCallback(async () => {
        try {
            const bulkReq = canBulk
                ? ptkClient.get('/api/v1/bulk-scans', { params: { limit: POLL_LIMIT, offset: 0 } }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes] = await Promise.all([
                ptkClient.get('/api/v1/scans',      { params: { limit: POLL_LIMIT, offset: 0 } }),
                bulkReq,
            ]);
            const sRaw  = sRes.data?.data ?? sRes.data;
            const fresh: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);

            // Fire toast on status transitions
            for (const s of fresh) {
                const prev = prevStatuses.current[s.id];
                if (prev && isActiveStatus(prev) && !isActiveStatus(s.status)) {
                    if (s.status === 'completed') success('Scan completed', `${s.target} — ${s.findings_count ?? 0} finding${s.findings_count === 1 ? '' : 's'}`);
                    else if (s.status === 'failed') toastError('Scan failed', s.target);
                }
            }

            let freshBulks: BulkScan[] = [];
            if (bRes) {
                const bRaw  = bRes.data?.data ?? bRes.data;
                freshBulks = (Array.isArray(bRaw) ? bRaw : bRaw?.items ?? []).map(normaliseBulk);
                for (const b of freshBulks) {
                    const prev = prevStatuses.current[b.id];
                    if (prev && isActiveStatus(prev) && !isActiveStatus(b.status)) {
                        if (b.status === 'completed') success('Bulk scan completed', b.parent_target ?? b.id);
                        else if (b.status === 'failed') toastError('Bulk scan failed', b.parent_target ?? b.id);
                    }
                }
            }

            // Snapshot and merge
            const snapshot: Record<string, string> = { ...prevStatuses.current };
            for (const s of fresh)      snapshot[s.id] = s.status;
            for (const b of freshBulks) snapshot[b.id] = b.status;
            prevStatuses.current = snapshot;

            setSingles(prev => mergeInto(prev, fresh.filter((s: SingleScan) => !s.bulk_scan_id)));
            setBulks(prev => mergeInto(prev, freshBulks));
        } catch { /* silent — poll failure shouldn't disrupt the page */ }
    }, [success, toastError, canBulk]);

    // Poll faster when active scans exist
    useEffect(() => {
        const hasActive = singles.some(s => isActiveStatus(s.status)) || bulks.some(b => isActiveStatus(b.status));
        if (pollRef.current) clearInterval(pollRef.current);
        pollRef.current = setInterval(pollLatest, hasActive ? 4000 : 20000);
        return () => { if (pollRef.current) clearInterval(pollRef.current); };
    }, [singles, bulks, pollLatest]);

    const handleManualRefresh = async () => {
        setRefreshing(true);
        await fetchInitial();
        setRefreshing(false);
    };

    const hasMoreSingles = singles.length < singlesTotal;
    const hasMoreBulks   = bulks.length   < bulksTotal;
    const hasMore        = hasMoreSingles || hasMoreBulks;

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
                    <h1 style={{ fontSize: 'var(--text-xl)', fontWeight: 600, color: 'var(--text-primary)', margin: '0 0 4px', lineHeight: 1.2 }}>
                        Scans
                    </h1>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                        {loading ? (
                            <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>Loading…</span>
                        ) : (
                            <>
                                <span style={{ fontSize: 13, color: 'var(--text-muted)' }}>
                                    {singlesTotal + bulksTotal} total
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
                        <span className="scans-btn-label">Refresh</span>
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
                        <span className="scans-btn-label">New Scan</span>
                    </Link>
                </div>
            </div>

            {/* ── STATS STRIP ─────────────────────────────────────────────────── */}
            {scanStats && !loading && (
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', ...libEnterIn('fade-in', 250, 60) }}>
                    {[
                        { label: 'Total',     value: scanStats.total,     color: 'var(--text-primary)' },
                        { label: 'Completed', value: scanStats.completed, color: 'var(--status-success)' },
                        { label: 'Running',   value: scanStats.running,   color: 'var(--accent-primary)' },
                        { label: 'Queued',    value: scanStats.queued,    color: 'var(--text-secondary)' },
                        { label: 'Failed',    value: scanStats.failed,    color: 'var(--danger)' },
                    ].map(s => (
                        <div key={s.label} style={{
                            display: 'flex', flexDirection: 'column', alignItems: 'center',
                            padding: '8px 16px', borderRadius: 'var(--radius-sm)',
                            backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-subtle)',
                            minWidth: 72,
                        }}>
                            <span style={{ fontSize: 18, fontWeight: 700, color: s.color, lineHeight: 1, fontFamily: 'var(--font-sans)' }}>{s.value}</span>
                            <span style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 3, textTransform: 'uppercase', letterSpacing: '0.05em', fontFamily: 'var(--font-sans)' }}>{s.label}</span>
                        </div>
                    ))}
                </div>
            )}

            {/* ── LOAD ERROR ──────────────────────────────────────────────────── */}
            {loadError && (
                <div style={{ padding: '12px 16px', backgroundColor: 'var(--status-error-bg)', border: '1px solid var(--danger-border)', borderRadius: 'var(--radius-sm)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12 }}>
                    <span style={{ fontSize: 13, color: 'var(--danger)' }}>{loadError}</span>
                    <button onClick={() => fetchInitial()} style={{ fontSize: 12, color: 'var(--danger)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline', flexShrink: 0 }}>Retry</button>
                </div>
            )}

            {/* ── ACTIVE SCANS ────────────────────────────────────────────────── */}
            {totalActive > 0 && (
                <div style={libEnterIn('fade-in', 300, 50)}>
                    <ActiveScansSection
                        activeSingles={activeSingles}
                        activeBulks={activeBulks}
                        totalActive={totalActive}
                        onSingleComplete={() => setTimeout(() => pollLatest(), 1500)}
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

                {/* Empty state — only show when no error */}
                {!loading && !loadError && filtered.length === 0 && (
                    !hasFilters && isPersonal ? (
                        <PersonalEmptyState
                            title="No scans yet"
                            description="You don't have an organization yet. Create one to run scans and discover security issues."
                            ctaLabel="Create organization"
                            onCreateOrg={(orgId) => {
                                window.location.reload();
                            }}
                            secondaryCta="Learn more"
                            secondaryHref="https://docs.rivedix.com/organizations"
                            icon={
                                <div style={{ width: 56, height: 56, borderRadius: 'var(--radius-lg)', display: 'flex', alignItems: 'center', justifyContent: 'center', backgroundColor: 'var(--bg-elevated)', border: '1px solid var(--border-default)' }}>
                                    <Shield size={24} color="var(--text-muted)" />
                                </div>
                            }
                        />
                    ) : (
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
                    )
                )}

                {/* Rows */}
                {!loading && filtered.map((item, idx) => (
                    <div key={item.key} style={libStaggerIn(idx, 'slide-up', 25)}>
                        <ScanRow item={item} onDelete={handleDelete} isLast={idx === filtered.length - 1} />
                    </div>
                ))}

                {/* Load more */}
                {!loading && hasMore && (
                    <div style={{ borderTop: '1px solid var(--border-subtle)', padding: '14px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
                        {hasFilters && (
                            <p style={{ margin: 0, fontSize: 11, color: 'var(--text-muted)' }}>
                                Showing {filtered.length} of {singlesTotal + bulksTotal} total — load more to search all scans
                            </p>
                        )}
                        <button
                            onClick={handleLoadMore}
                            disabled={loadingMore}
                            style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '7px 18px', fontSize: 12, fontWeight: 500, borderRadius: 'var(--radius-sm)', border: '1px solid var(--border-default)', backgroundColor: 'var(--bg-elevated)', color: 'var(--text-muted)', cursor: loadingMore ? 'not-allowed' : 'pointer', opacity: loadingMore ? 0.6 : 1, transition: 'all 0.12s' }}
                            onMouseEnter={e => { if (!loadingMore) { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-strong)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-primary)'; }}}
                            onMouseLeave={e => { (e.currentTarget as HTMLElement).style.borderColor = 'var(--border-default)'; (e.currentTarget as HTMLElement).style.color = 'var(--text-muted)'; }}
                        >
                            {loadingMore
                                ? <><div style={{ width: 12, height: 12, borderRadius: '50%', border: '1.5px solid var(--border-default)', borderTopColor: 'var(--accent-primary)', animation: 'scans-spin 0.7s linear infinite' }} /> Loading…</>
                                : <>Load more · {singlesTotal + bulksTotal - singles.length - bulks.length} remaining</>
                            }
                        </button>
                    </div>
                )}
            </div>

            <style>{`
                @keyframes scans-ping  { 75%, 100% { transform: scale(2); opacity: 0; } }
                @keyframes scans-spin  { 100% { transform: rotate(360deg); } }
                input::placeholder { color: var(--text-muted); }
                @media (max-width: 479px) {
                    .scans-btn-label { display: none; }
                }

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
