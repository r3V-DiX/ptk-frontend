'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import { ptkClient } from '@/lib/api/client';
import { Play, RefreshCw, AlertTriangle, Radar, ArrowRight, Sparkles, Layers, Terminal } from 'lucide-react';
import { bulkScansAPI } from '@/features/bulk-scans/services/bulk-scans.service';
import { useAuth } from '@/contexts/auth-context';
import { useToast } from '@/contexts/toast-context';
import { useEntitlement, useQuota, useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

import ScanRow from '@/features/scans/components/ScanRow';
import ActiveScansSection from '@/features/scans/components/ActiveScansSection';
import ScansFilterBar     from '@/features/scans/components/ScansFilterBar';
import { SkeletonRow }    from '@/features/scans/components/ScanBadges';
import { TABLE_COLS, isActiveStatus, getScanCategory, type SingleScan, type BulkScan, type UnifiedScan, type ScanCategory } from '@/features/scans/components/scans-shared';
import { enterIn as libEnterIn, staggerIn as libStaggerIn } from '@/lib/animations';
const PAGE_SIZE  = 50;   // history page size
const POLL_LIMIT = 25;   // poll fetches only the most recent 25 (always covers active scans)

function normaliseSingle(s: SingleScan): SingleScan {
    return { ...s, status: (s.status as string)?.toLowerCase() ?? s.status };
}
function normaliseBulk(b: BulkScan): BulkScan {
    return { ...b, status: (b.status as string)?.toLowerCase() ?? b.status };
}

export default function ScansPage() {
    const { isPlatformAdmin } = useAuth();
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
    const { isEntitled: canBulk } = useEntitlement('bulk_scans');
    const { data: policy } = useOrganizationPolicy();
    const dailyQuota = policy?.quotas?.scans_per_day;
    const monthlyQuota = policy?.quotas?.scans_per_month;
    const isDailyExceeded = !isPlatformAdmin && Boolean(dailyQuota && dailyQuota.limit !== null && dailyQuota.used >= dailyQuota.limit);
    const isMonthlyExceeded = !isPlatformAdmin && Boolean(monthlyQuota && monthlyQuota.limit !== null && monthlyQuota.used >= monthlyQuota.limit);
    const isScanExceeded = isDailyExceeded || isMonthlyExceeded;
    const planName = policy?.plan?.name ?? (policy?.plan?.tier ? policy.plan.tier.toUpperCase() : 'Starter');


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
                ? bulkScansAPI.list({ limit: PAGE_SIZE, offset: 0 }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes, statsRes] = await Promise.all([
                ptkClient.get('/api/v2/scans',      { params: { limit: PAGE_SIZE, offset: 0 } }),
                bulkReq,
                ptkClient.get('/api/v2/scans/stats/summary').catch(() => null),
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
            setSinglesTotal(sRes.data?.meta?.pagination?.total ?? sRaw?.total ?? sItems.length);

            let bItems: BulkScan[] = [];
            if (bRes) {
                bItems = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
                setBulks(bItems);
                setBulksTotal(bRes.total);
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
                ? bulkScansAPI.list({ limit: PAGE_SIZE, offset: bulks.length }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes] = await Promise.all([
                ptkClient.get('/api/v2/scans',      { params: { limit: PAGE_SIZE, offset: singles.length } }),
                bulkReq,
            ]);
            const sRaw  = sRes.data?.data ?? sRes.data;
            const sMore: SingleScan[] = (Array.isArray(sRaw) ? sRaw : sRaw?.items ?? []).map(normaliseSingle);
            setSingles(prev => [...prev, ...sMore.filter((s: SingleScan) => !s.bulk_scan_id && !prev.find(p => p.id === s.id))]);
            setSinglesTotal(sRes.data?.meta?.pagination?.total ?? sRaw?.total ?? singlesTotal);

            if (bRes) {
                const bMore: BulkScan[] = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
                setBulks(prev => [...prev, ...bMore.filter((b: BulkScan) => !prev.find(p => p.id === b.id))]);
                setBulksTotal(bRes.total);
            }
        } catch { /* load more failure is non-critical — user can retry */ }
        finally { setLoadingMore(false); }
    }, [singles.length, bulks.length, singlesTotal, bulksTotal, canBulk]);

    // Lightweight poll — only fetches most recent POLL_LIMIT records to detect status changes
    const pollLatest = useCallback(async () => {
        try {
            const bulkReq = canBulk
                ? bulkScansAPI.list({ limit: POLL_LIMIT, offset: 0 }).catch(() => null)
                : Promise.resolve(null);
            const [sRes, bRes] = await Promise.all([
                ptkClient.get('/api/v2/scans',      { params: { limit: POLL_LIMIT, offset: 0 } }),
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
                freshBulks = (bRes.items as unknown as BulkScan[]).map(normaliseBulk);
                for (const b of freshBulks) {
                    const prev = prevStatuses.current[b.id];
                    if (prev && isActiveStatus(prev) && !isActiveStatus(b.status)) {
                        if (b.status === 'completed') success('Bulk scan completed', `${b.parent_target ?? b.id} — ${b.total_findings ?? 0} findings`);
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
            if (freshBulks.length > 0) {
                setBulks(prev => mergeInto(prev, freshBulks));
            }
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

            {/* ── TOP CONTROL CARD ───────────────────────────────────────────── */}
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] p-6 sm:p-7 shadow-xs">
                {/* Upper Row: Title + Stats + Action Buttons */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5 mb-6">
                    <div className="flex items-center gap-4">
                        <div className="p-3 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] shadow-2xs">
                            <Radar size={24} strokeWidth={2.2} />
                        </div>
                        <div>
                            <div className="flex items-center gap-3 flex-wrap">
                                <h1 className="text-lg sm:text-xl font-black tracking-tight text-[var(--text-primary)] m-0">
                                    Vulnerability &amp; Security Scans
                                </h1>
                                <span className="px-3 py-1 rounded-full bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-xs font-bold text-[var(--text-secondary)] shadow-2xs">
                                    {singlesTotal + bulksTotal} Total Operations
                                </span>
                            </div>
                            <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1.5 m-0 leading-relaxed max-w-2xl">
                                Automated DAST, network port auditing, sub-domain recon, and perimeter sweeps.
                            </p>
                        </div>
                    </div>

                    {/* Actions Group */}
                    <div className="flex items-center gap-2.5 sm:gap-3 flex-wrap w-full sm:w-auto">
                        <button
                            type="button"
                            onClick={handleManualRefresh}
                            disabled={refreshing}
                            className="inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-4 sm:px-5 rounded-xl text-xs sm:text-sm font-semibold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-[var(--border-default)] transition-all cursor-pointer shadow-2xs disabled:opacity-50 flex-1 sm:flex-initial"
                        >
                            <RefreshCw size={15} className={refreshing ? 'animate-spin' : ''} />
                            <span>Refresh</span>
                        </button>
                        <Link
                            href="/dashboard/scans/new"
                            className="inline-flex items-center justify-center gap-2 h-10 sm:h-11 px-5 sm:px-6 rounded-xl text-xs sm:text-sm font-bold bg-[var(--accent-primary)] hover:bg-[var(--accent-primary-hover)] text-[var(--text-inverse)] transition-all cursor-pointer shadow-xs no-underline flex-1 sm:flex-initial"
                        >
                            <Play size={14} className="fill-current" />
                            <span>New Scan</span>
                        </Link>
                    </div>
                </div>

                {/* Bottom Metric Badges Row */}
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3.5 pt-5 border-t border-[var(--border-subtle)]">
                    {[
                        { label: 'Total Scans', value: scanStats?.total ?? (singlesTotal + bulksTotal), color: 'text-[var(--text-primary)]' },
                        { label: 'Completed', value: scanStats?.completed ?? completedCount, color: 'text-[var(--status-success)]' },
                        { label: 'In Progress', value: scanStats?.running ?? runningCount, color: 'text-[var(--accent-primary)]' },
                        { label: 'Queued', value: scanStats?.queued ?? 0, color: 'text-[var(--text-secondary)]' },
                        { label: 'Failed / Error', value: scanStats?.failed ?? 0, color: 'text-[var(--sev-critical-text)]', extraClass: 'col-span-2 sm:col-span-1' },
                    ].map((s) => (
                        <div
                            key={s.label}
                            className={`p-3.5 sm:p-4 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-default)] shadow-2xs text-center flex flex-col items-center justify-center ${s.extraClass ?? ''}`}
                        >
                            <span className={`text-xl sm:text-3xl font-black font-mono leading-none tracking-tight ${s.color}`}>
                                {s.value}
                            </span>
                            <span className="text-[10px] sm:text-[11px] uppercase font-bold text-[var(--text-muted)] tracking-wider mt-1.5 sm:mt-2">
                                {s.label}
                            </span>
                        </div>
                    ))}
                </div>
            </div>

            {/* ── QUOTA WARNING BANNER ────────────────────────────────────────── */}
            {isScanExceeded && !loading && (
                <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-amber-500/40 p-5 sm:p-6 shadow-xs relative overflow-hidden">
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                            <div className="p-3 rounded-2xl bg-amber-500/15 border border-amber-500/30 text-amber-500 shadow-2xs shrink-0 mt-0.5 lg:mt-0">
                                <AlertTriangle size={22} />
                            </div>
                            <div>
                                <div className="flex items-center gap-3 flex-wrap">
                                    <h2 className="text-base sm:text-lg font-black tracking-tight text-[var(--text-primary)] m-0">
                                        {isDailyExceeded ? 'Daily Scan Quota Exhausted' : 'Monthly Scan Quota Exhausted'}
                                    </h2>
                                    <span className="px-3 py-0.5 rounded-full bg-[var(--bg-elevated)] border border-amber-500/30 font-mono text-xs font-bold text-amber-500 shadow-2xs">
                                        {isDailyExceeded
                                            ? `${dailyQuota?.used} / ${dailyQuota?.limit} Scans Used Today`
                                            : `${monthlyQuota?.used} / ${monthlyQuota?.limit} Scans This Month`}
                                    </span>
                                </div>
                                <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-1 m-0 leading-relaxed max-w-3xl">
                                    {isDailyExceeded
                                        ? `You have reached your daily scan limit for today on the ${planName} plan. Quotas reset daily at 00:00 UTC, or you can upgrade to Pro Researcher for higher scan limits.`
                                        : `You have reached the monthly scan allocation for the ${planName} plan. Your quota resets on the 1st of next month, or an administrator can upgrade your team plan.`}
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 self-end lg:self-center">
                            <Link
                                href="/dashboard/settings?tab=plan"
                                className="inline-flex items-center justify-center h-9 px-4 text-xs font-bold rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all no-underline shadow-2xs cursor-pointer"
                            >
                                Plan Details
                            </Link>
                            <Link
                                href="/pricing"
                                className="inline-flex items-center justify-center gap-1.5 h-9 px-4 text-xs font-bold rounded-xl bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-[var(--text-inverse)] transition-all no-underline shadow-2xs cursor-pointer"
                            >
                                <Sparkles size={14} />
                                <span>Upgrade Plan</span>
                                <ArrowRight size={13} />
                            </Link>
                        </div>
                    </div>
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
            <div className="w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden">
                {/* Table header — desktop only, mobile uses cards */}
                <div className="scans-table-header hidden md:grid items-center gap-4 px-6 py-3.5 border-b border-[var(--border-default)] bg-[var(--bg-elevated)]" style={{
                    gridTemplateColumns: TABLE_COLS,
                }}>
                    {['TARGET', 'TYPE', 'STATUS', 'TOOLS', 'FINDINGS', 'STARTED', ''].map((h, i) => (
                        <div key={i} className="text-[11px] font-bold tracking-wider text-[var(--text-muted)] uppercase">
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

                {/* Empty state — Full Width Security Launchpad */}
                {!loading && !loadError && filtered.length === 0 && (
                    <div className="p-8 sm:p-12 flex flex-col items-center justify-center text-center">
                        <div className="w-16 h-16 rounded-2xl bg-[var(--accent-subtle)] border border-[var(--accent-border)] text-[var(--accent-primary)] flex items-center justify-center mb-5 shadow-xs">
                            <Radar size={32} strokeWidth={2.2} />
                        </div>
                        <h2 className="text-xl sm:text-2xl font-black tracking-tight text-[var(--text-primary)] m-0">
                            {hasFilters ? 'No Matching Scans Found' : 'No Security Scans Executed Yet'}
                        </h2>
                        <p className="text-xs sm:text-sm text-[var(--text-muted)] mt-2 max-w-lg mx-auto leading-relaxed">
                            {hasFilters
                                ? 'No execution history matches your search keyword or selected category filter. Try clearing filters.'
                                : 'Launch an automated vulnerability audit against your configured targets, domain perimeters, or web applications.'}
                        </p>

                        {!hasFilters && (
                            <div className="mt-8 grid grid-cols-1 md:grid-cols-3 gap-4 w-full max-w-4xl text-left">
                                <Link
                                    href="/dashboard/scans/new?preset=quick"
                                    className="p-5 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--accent-primary)] w-fit mb-3.5 shadow-2xs group-hover:scale-105 transition-transform">
                                        <Sparkles size={18} />
                                    </div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Quick Vulnerability Scan
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1 m-0 leading-normal">
                                        Fast perimeter check with essential port auditing, SSL/TLS analysis, and security header checks.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1 mt-4">
                                        <span>Start Quick Scan</span>
                                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>

                                <Link
                                    href="/dashboard/scans/new?preset=full"
                                    className="p-5 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-info)] w-fit mb-3.5 shadow-2xs group-hover:scale-105 transition-transform">
                                        <Terminal size={18} />
                                    </div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Comprehensive Deep Audit
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1 m-0 leading-normal">
                                        Full multi-module DAST scan including CVE scanning, SQLi, XSS heuristics, and API fuzzing.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1 mt-4">
                                        <span>Launch Full Audit</span>
                                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>

                                <Link
                                    href="/dashboard/scans/new?type=bulk"
                                    className="p-5 rounded-2xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-card)] border border-[var(--border-default)] hover:border-[var(--accent-primary)] transition-all cursor-pointer group shadow-2xs no-underline block"
                                >
                                    <div className="p-2.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-default)] text-[var(--status-success)] w-fit mb-3.5 shadow-2xs group-hover:scale-105 transition-transform">
                                        <Layers size={18} />
                                    </div>
                                    <h3 className="text-sm font-bold text-[var(--text-primary)] m-0 group-hover:text-[var(--accent-primary)] transition-colors">
                                        Bulk Perimeter Sweep
                                    </h3>
                                    <p className="text-xs text-[var(--text-muted)] mt-1 m-0 leading-normal">
                                        Concurrently audit up to hundreds of subnets, root domains, or external perimeter endpoints.
                                    </p>
                                    <span className="text-xs font-bold text-[var(--accent-primary-text)] inline-flex items-center gap-1 mt-4">
                                        <span>Run Bulk Sweep</span>
                                        <ArrowRight size={13} className="group-hover:translate-x-1 transition-transform" />
                                    </span>
                                </Link>
                            </div>
                        )}

                        {hasFilters && (
                            <button
                                type="button"
                                onClick={() => {
                                    setSearch('');
                                    setFilter('all');
                                }}
                                className="mt-5 px-5 py-2.5 rounded-xl text-xs font-bold bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] border border-[var(--border-default)] transition-colors cursor-pointer shadow-2xs"
                            >
                                Clear All Search &amp; Category Filters
                            </button>
                        )}
                    </div>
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
