'use client';

import { useEffect, useState, useCallback, useRef, type CSSProperties } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Warning as AlertTriangle, Sparkle as Sparkles, ArrowSquareOut as ArrowUpRight } from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from './shared';
import { scoreToGrade } from './shared';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
import TargetOverview from '@/components/targets/TargetOverview';
import FilterBar from '@/components/targets/FilterBar';
import MultiSelectBar from '@/components/targets/MultiSelectBar';
import TargetHeaderCard from '@/components/targets/TargetHeaderCard';
import TargetInventoryHeader from '@/components/targets/TargetInventoryHeader';
import FilterStatusRow from '@/components/targets/FilterStatusRow';
import TargetDetailsDialog from '@/components/targets/TargetDetailsDialog';
import TargetTableView from '@/components/targets/TargetTableView';
import TargetGridView from '@/components/targets/TargetGridView';
import ZeroState from '@/components/targets/ZeroState';
import { useTargetFilters } from '@/components/targets/hooks/useTargetFilters';
import { useTargetSelection } from '@/components/targets/hooks/useTargetSelection';
import { useMediaQuery } from '@/hooks/use-media-query';
import { useToast } from '@/contexts/toast-context';
import { useAuth } from '@/contexts/auth-context';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
import { Skeleton, SkeletonContainer } from '@/lib/ui/Skeleton';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';
import { ErrorRetryBanner } from '@/components/ui/ErrorRetryBanner';

export default function TargetsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { isPlatformAdmin } = useAuth();
    const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();

    const [apiTargets, setApiTargets] = useState<ApiTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const { data: policy } = useOrganizationPolicy();
    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const targetQuota = policy?.quotas?.targets;
    const targetUsed = targetQuota?.used ?? apiTargets.filter(t => !t.is_group).length;
    const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? 2 : planTier === 'PRO' ? 25 : null);
    const isTargetLimitReached = !isPlatformAdmin && targetLimit !== null && targetUsed >= targetLimit;


    const filters = useTargetFilters(apiTargets);
    const selection = useTargetSelection(apiTargets);

    const [bulkDeleteConfirm, setBulkDeleteConfirm] = useState(false);
    const [bulkDeleting, setBulkDeleting] = useState(false);
    const [singleDeleteId, setSingleDeleteId] = useState<string | null>(null);
    const [singleDeleting, setSingleDeleting] = useState(false);
    const [singleDeleteError, setSingleDeleteError] = useState<string | null>(null);

    const [showInventory, setShowInventory] = useState(false);
    const [initialAddHost, setInitialAddHost] = useState('');
    const [showBulk, setShowBulk] = useState(false);
    const [bulkInitialText, setBulkInitialText] = useState('');

    const [quickAddHost, setQuickAddHost] = useState('');
    const [quickAdding, setQuickAdding] = useState(false);
    const [quickAddError, setQuickAddError] = useState('');
    const [quickAdded, setQuickAdded] = useState(false);
    const [quickAddAttention, setQuickAddAttention] = useState(0);
    const quickAddRef = useRef<HTMLInputElement>(null);

    const [peekId, setPeekId] = useState<string | null>(null);
    const [freshIds, setFreshIds] = useState<Set<string>>(new Set());
    const [refreshing, setRefreshing] = useState(false);
    const isNarrow = useMediaQuery('(max-width: 759px)');
    const viewMode = isNarrow ? 'grid' : filters.viewMode;

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
    const freshTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

    const markFresh = useCallback((ids: string[]) => {
        setFreshIds(new Set(ids));
        if (freshTimerRef.current) clearTimeout(freshTimerRef.current);
        freshTimerRef.current = setTimeout(() => {
            setFreshIds(new Set());
            setQuickAdded(false);
        }, 2000);
    }, []);

    useEffect(() => () => { if (freshTimerRef.current) clearTimeout(freshTimerRef.current); }, []);

    useEffect(() => {
        const addParam = searchParams.get('add') || searchParams.get('target');
        if (addParam) {
            // `?add=1` just opens the popup; any other value prefills the host.
            setInitialAddHost(addParam === '1' || addParam === 'true' ? '' : addParam);
            setShowInventory(true);
        }
    }, [searchParams]);

    const fetchAll = useCallback(async (silent = false) => {
        if (!silent) setLoading(true);
        setError('');
        try {
            const res = await ptkClient.get('/api/v2/targets', { params: { limit: 200 } });
            const raw = res.data?.data ?? res.data;
            const items: ApiTarget[] = Array.isArray(raw) ? raw : (raw?.items ?? []);
            setApiTargets(items);
        } catch (err) {
            const parsed = extractApiError(err, 'Failed to load targets');
            logger.error('[TargetsPage] Failed to fetch targets list', { error: parsed });
            setError(parsed);
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        intervalRef.current = setInterval(() => fetchAll(true), 60_000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [fetchAll]);

    const handleRefresh = useCallback(async () => {
        setRefreshing(true);
        try {
            await fetchAll(true);
        } finally {
            setRefreshing(false);
        }
    }, [fetchAll]);

    const focusQuickAdd = useCallback(() => {
        quickAddRef.current?.focus({ preventScroll: true });
        setQuickAddAttention(k => k + 1);
    }, []);

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            const tag = (e.target as HTMLElement).tagName;
            if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') {
                if (e.key === 'Escape' && tag !== 'SELECT') (e.target as HTMLElement).blur();
                return;
            }
            if (e.metaKey || e.ctrlKey || e.altKey || peekId) return;
            if (e.key === 'n' || e.key === 'N') {
                e.preventDefault();
                setShowInventory(true);
            } else if (e.key === 'b' || e.key === 'B') {
                e.preventDefault();
                setShowBulk(true);
            } else if (e.key === 'g' || e.key === 'G') {
                e.preventDefault();
                filters.setViewMode(v => v === 'table' ? 'grid' : 'table');
            } else if (e.key === 'r' || e.key === 'R') {
                e.preventDefault();
                handleRefresh();
            } else if (e.key === 'Escape') {
                selection.clearSelection();
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [filters, selection, handleRefresh, peekId]);

    const handleCreated = useCallback((t: ApiTarget | ApiTarget[]) => {
        const targets = Array.isArray(t) ? t : [t];
        setApiTargets(prev => [...targets, ...prev]);
        markFresh(targets.map(x => x.id));
        const msg = targets.length === 1 ? `${targets[0].host} added to your inventory.` : `${targets.length} targets added to your inventory.`;
        toastSuccess(targets.length === 1 ? 'Target added' : 'Targets added', msg);
    }, [toastSuccess, markFresh]);

    const handleDeleted = useCallback((ids: string[]) => {
        setApiTargets(prev => prev.filter(t => !ids.includes(t.id)));
        setPeekId(current => (current && ids.includes(current) ? null : current));
        selection.clearSelection();
    }, [selection]);

    const handleBulkDelete = async () => {
        setBulkDeleting(true);
        try {
            const ids = Array.from(selection.selectedIds);
            const results = await Promise.allSettled(ids.map(id => ptkClient.delete(`/api/v2/targets/${id}`)));
            const succeeded = ids.filter((_, i) => results[i].status === 'fulfilled');
            const failCount = ids.length - succeeded.length;
            if (succeeded.length > 0) {
                handleDeleted(succeeded);
                setBulkDeleteConfirm(false);
            }
            if (failCount > 0) {
                fetchAll(true);
                if (succeeded.length === 0) toastError('Delete failed', `Failed to delete ${failCount} target${failCount !== 1 ? 's' : ''}.`);
                else toastWarning('Partial delete', `${succeeded.length} deleted, ${failCount} failed to delete.`);
            } else if (succeeded.length > 0) {
                toastSuccess('Targets deleted', `${succeeded.length} target${succeeded.length !== 1 ? 's' : ''} removed.`);
            }
        } finally {
            setBulkDeleting(false);
        }
    };

    const handleSingleDelete = async () => {
        if (!singleDeleteId || singleDeleting) return;
        setSingleDeleteError(null);
        setSingleDeleting(true);
        try {
            await ptkClient.delete(`/api/v2/targets/${singleDeleteId}`);
            handleDeleted([singleDeleteId]);
            setSingleDeleteId(null);
            toastSuccess('Target deleted', 'The target was removed from your inventory.');
        } catch (err: unknown) {
            setSingleDeleteError(extractApiError(err, 'Failed to delete target.'));
        } finally {
            setSingleDeleting(false);
        }
    };

    const handleQuickAdd = useCallback(async () => {
        const host = quickAddHost.trim();
        if (!host) return;
        setQuickAdding(true);
        setQuickAddError('');
        try {
            const res = await ptkClient.post('/api/v2/targets/quick-add', { host });
            const data = res.data;
            if (data?.target) {
                setApiTargets(prev => [data.target, ...prev]);
                markFresh([data.target.id]);
                setQuickAdded(true);
                setQuickAddHost('');
                toastSuccess('Target added', `${data.target.host} added to your inventory.`);
            }
        } catch (err: unknown) {
            setQuickAddError(extractApiError(err, 'Failed to add target'));
            setTimeout(() => setQuickAddError(''), 3000);
        } finally {
            setQuickAdding(false);
        }
    }, [quickAddHost, toastSuccess, markFresh]);

    const handleBulkScanSelected = useCallback(() => {
        if (selection.selectedTargetsList.length === 0) return;
        const hosts = selection.selectedTargetsList.map(t => t.host).join(',');
        router.push(`/dashboard/scans/new?target=${encodeURIComponent(hosts)}&preset=quick`);
    }, [selection.selectedTargetsList, router]);

    const handleExportCsv = useCallback(() => {
        const targetsToExport = selection.selectedTargetsList.length > 0 ? selection.selectedTargetsList : apiTargets;
        const headers = ['Host', 'Type', 'Grade', 'Score', 'Open Findings', 'Last Scanned At', 'Created At'];
        const rows = targetsToExport.map(t => {
            const score = t.stats?.score != null ? Math.round(t.stats.score) : '—';
            const grade = t.stats?.score != null ? scoreToGrade(t.stats.score).grade : '—';
            const findings = t.stats?.open_findings ?? 0;
            return [`"${t.host}"`, `"${t.type || 'domain'}"`, `"${grade}"`, `"${score}"`, `"${findings}"`, `"${t.last_scanned_at || 'Never'}"`, `"${t.created_at}"`].join(',');
        });
        const encodedUri = encodeURI('data:text/csv;charset=utf-8,' + [headers.join(','), ...rows].join('\n'));
        const link = document.createElement('a');
        link.setAttribute('href', encodedUri);
        link.setAttribute('download', `pentoolkit-targets-inventory-${new Date().toISOString().slice(0, 10)}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        toastSuccess('Export ready', 'Target inventory CSV successfully generated.');
    }, [selection.selectedTargetsList, apiTargets, toastSuccess]);

    const peekTarget = peekId ? apiTargets.find(t => t.id === peekId) ?? null : null;
    const isFilterActive = Boolean(filters.search || filters.typeFilter || filters.riskFilter);

    return (
        <div className="flex flex-col gap-6 pb-20">
            {isTargetLimitReached && (
                <div className="w-full rounded-xl bg-[var(--bg-card)] border border-amber-500/40 px-4 py-3.5 sm:px-5 sm:py-4 shadow-2xs relative overflow-hidden">
                    {/* Top ambient accent glow */}
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="size-8 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
                                <AlertTriangle size={16} weight="bold" />
                            </div>
                            <div>
                                <div className="flex items-center gap-2.5 flex-wrap">
                                    <h2 className="text-base sm:text-lg font-bold tracking-tight text-[var(--text-primary)] m-0">
                                        Target Inventory Capacity Reached
                                    </h2>
                                    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-[var(--bg-elevated)] border border-[var(--border-default)] font-mono text-[var(--text-secondary)]">
                                        {targetUsed} / {targetLimit} Targets ({planTier} Plan)
                                    </span>
                                </div>
                                <p className="text-xs text-[var(--text-muted)] mt-0.5 m-0 leading-relaxed max-w-3xl">
                                    You have utilized all allocated target slots on the <strong className="text-[var(--text-primary)] font-semibold">{planTier} Plan</strong>. To register new domains, IPs, or CIDR blocks, delete inactive targets or upgrade to <strong className="text-[var(--accent-primary)] font-semibold">Pro Researcher</strong> for higher capacity.
                                </p>
                            </div>
                        </div>

                        {/* Action buttons */}
                        <div className="flex items-center gap-2 shrink-0 self-end lg:self-center">
                            <Link
                                href="/dashboard/billing"
                                className="inline-flex items-center justify-center h-8 px-3 text-xs font-semibold rounded-lg border border-[var(--border-default)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] text-[var(--text-primary)] hover:border-[var(--accent-primary)] transition-all no-underline shadow-2xs cursor-pointer"
                            >
                                Plan Details
                            </Link>
                            <Link
                                href="/dashboard/billing"
                                className="inline-flex items-center justify-center gap-1.5 h-8 px-3.5 text-xs font-semibold rounded-lg bg-[var(--accent-primary)] hover:bg-[var(--accent-hover)] text-[var(--text-inverse)] transition-all no-underline shadow-2xs cursor-pointer"
                            >
                                <Sparkles size={13} weight="bold" />
                                <span>Upgrade Plan</span>
                                <ArrowUpRight size={12} weight="bold" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            <TargetHeaderCard
                totalCount={loading ? undefined : apiTargets.filter(t => !t.is_group).length}
                onOpenAdd={() => setShowInventory(true)}
                onOpenBulk={() => setShowBulk(true)}
                selectedCount={selection.selectedIds.size}
                onScanSelected={handleBulkScanSelected}
            />

            {loading && apiTargets.length === 0 ? (
                <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] px-5 pb-4 pt-3.5 shadow-sm sm:px-6 space-y-4" aria-hidden="true">
                    <div className="flex items-center gap-3">
                        <Skeleton width={120} height={12} />
                        <Skeleton width={76} height={24} radius={999} />
                        <Skeleton width={180} height={12} className="hidden sm:block" />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)] gap-6 items-center">
                        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:gap-6 md:col-span-2 xl:col-span-1">
                            <Skeleton width={128} height={128} radius={999} className="shrink-0" />
                            <div className="flex-1 space-y-2">
                                <Skeleton width={110} height={11} />
                                {[0, 1, 2].map(i => <Skeleton key={i} width="100%" height={28} radius={8} />)}
                            </div>
                        </div>
                        <div className="space-y-2.5 xl:border-l xl:border-[var(--border-default)] xl:px-6">
                            <Skeleton width={140} height={11} />
                            <Skeleton width={64} height={32} />
                            <Skeleton width={130} height={12} />
                            <Skeleton width="100%" height={10} radius={999} />
                            <div className="flex gap-3 pt-1">
                                {[0, 1, 2, 3].map(i => <Skeleton key={i} width={54} height={12} />)}
                            </div>
                        </div>
                        <div className="space-y-2.5 md:border-l md:border-[var(--border-default)] md:pl-6">
                            <Skeleton width={64} height={11} />
                            {[0, 1, 2].map(i => (
                                <div key={i} className="flex items-center gap-3">
                                    <Skeleton width={28} height={28} radius={999} />
                                    <Skeleton width="100%" height={14} className="flex-1" />
                                    <Skeleton width={28} height={14} />
                                </div>
                            ))}
                        </div>
                    </div>
                </div>
            ) : apiTargets.length > 0 && (
                <TargetOverview
                    targets={apiTargets}
                    activeRiskFilter={filters.riskFilter}
                    onSelectFilter={filters.setRiskFilter}
                    onOpenTarget={setPeekId}
                />
            )}

            <section
                aria-label="Target inventory"
                className="ptk-rise w-full rounded-2xl bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden"
                style={{ '--ptk-delay': '110ms' } as CSSProperties}
            >
                <TargetInventoryHeader
                    totalCount={apiTargets.length}
                    quickAddHost={quickAddHost}
                    onQuickAddHostChange={setQuickAddHost}
                    onQuickAdd={handleQuickAdd}
                    quickAdding={quickAdding}
                    quickAdded={quickAdded}
                    quickAddError={quickAddError}
                    quickAddRef={quickAddRef}
                    quickAddAttention={quickAddAttention}
                />

                {loading && apiTargets.length === 0 && (
                    <SkeletonContainer label="Loading targets">
                        {/* FilterBar skeleton */}
                        <div className="flex flex-col items-stretch gap-3 px-4 pb-3 pt-4 sm:px-6 lg:flex-row lg:items-center">
                            <Skeleton width="100%" height={40} radius={12} className="flex-1" />
                            <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                                <Skeleton width={110} height={40} radius={12} />
                                <Skeleton width={132} height={40} radius={12} />
                                <Skeleton width={40} height={40} radius={12} />
                                <Skeleton width={76} height={40} radius={12} />
                            </div>
                        </div>
                        {/* FilterStatusRow skeleton */}
                        <div className="flex min-h-9 items-center px-4 pb-3 sm:px-6">
                            <Skeleton width={150} height={14} />
                        </div>
                        {/* 4-column TargetGridView card grid skeleton */}
                        <div className="w-full px-4 sm:px-6 pt-2 pb-6">
                            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
                                {[0, 1, 2, 3].map(i => (
                                    <div
                                        key={i}
                                        className="p-4 rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] flex flex-col gap-3"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <Skeleton width={18} height={18} radius={999} className="shrink-0" />
                                            <Skeleton width="62%" height={15} className="flex-1" />
                                            <Skeleton width={30} height={30} radius={999} className="shrink-0" />
                                        </div>
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex items-center gap-1.5">
                                                <Skeleton width={64} height={20} radius={6} />
                                                <Skeleton width={64} height={20} radius={999} />
                                            </div>
                                            <Skeleton width={46} height={12} />
                                        </div>
                                        <div className="space-y-1.5 py-1">
                                            <Skeleton width="85%" height={6} radius={999} />
                                            <Skeleton width={72} height={12} />
                                        </div>
                                        <Skeleton width={128} height={13} />
                                        <div className="flex items-center gap-2 pt-1">
                                            <Skeleton width="100%" height={32} radius={8} className="flex-1" />
                                            <Skeleton width={32} height={32} radius={8} />
                                            <Skeleton width={32} height={32} radius={8} />
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </SkeletonContainer>
                )}

                {!loading && apiTargets.length > 0 && (
                    <>
                        <FilterBar
                            search={filters.search}
                            onSearch={filters.setSearch}
                            typeFilter={filters.typeFilter}
                            onTypeFilter={filters.setTypeFilter}
                            riskFilter={filters.riskFilter}
                            onRiskFilter={filters.setRiskFilter}
                            viewMode={filters.viewMode}
                            onViewModeChange={filters.setViewMode}
                            onRefresh={handleRefresh}
                            refreshing={refreshing}
                        />
                        <FilterStatusRow
                            shown={filters.sortedTargets.length}
                            total={apiTargets.length}
                            search={filters.search}
                            typeFilter={filters.typeFilter}
                            riskFilter={filters.riskFilter}
                            onRemove={key => {
                                if (key === 'search') filters.setSearch('');
                                else if (key === 'type') filters.setTypeFilter('');
                                else filters.setRiskFilter('');
                            }}
                            onClearAll={filters.clearFilters}
                        />
                        <div key={`${viewMode}|${filters.typeFilter}|${filters.riskFilter}`} className="ptk-fade">
                            {viewMode === 'table' ? (
                                <TargetTableView
                                    sortedTargets={filters.sortedTargets}
                                    childrenByGroup={filters.childrenByGroup}
                                    tab="all"
                                    sortKey={filters.sortKey}
                                    sortDir={filters.sortDir}
                                    onSort={filters.handleSort}
                                    selectedIds={selection.selectedIds}
                                    expandedGroups={selection.expandedGroups}
                                    activeId={peekId}
                                    freshIds={freshIds}
                                    onToggleGroup={selection.toggleGroup}
                                    onToggleSelect={selection.toggleSelect}
                                    onToggleAll={(ids, checked) => selection.setSelectedIds(prev => {
                                        const next = new Set(prev);
                                        ids.forEach(id => (checked ? next.add(id) : next.delete(id)));
                                        return next;
                                    })}
                                    onGroupClick={(id) => router.push(`/dashboard/targets/${encodeURIComponent(id)}`)}
                                    onOpenTarget={setPeekId}
                                    onDeleteTarget={(id) => setSingleDeleteId(id)}
                                    isFilterActive={isFilterActive}
                                    onClearFilters={filters.clearFilters}
                                />
                            ) : (
                                <TargetGridView
                                    sortedTargets={filters.sortedTargets}
                                    selectedIds={selection.selectedIds}
                                    activeId={peekId}
                                    freshIds={freshIds}
                                    onToggleSelect={selection.toggleSelect}
                                    onOpenTarget={setPeekId}
                                    onDeleteTarget={(id) => setSingleDeleteId(id)}
                                    isFilterActive={isFilterActive}
                                    onClearFilters={filters.clearFilters}
                                />
                            )}
                        </div>
                    </>
                )}
            </section>

            {error && (
                <ErrorRetryBanner
                    error={error}
                    title="Failed to load target inventory"
                    onRetry={() => fetchAll()}
                />
            )}

            {!loading && apiTargets.length === 0 && !error && (
                <ZeroState onAdd={() => setShowInventory(true)} onImport={() => setShowBulk(true)} />
            )}

            <MultiSelectBar
                selectedTargets={selection.selectedTargetsList}
                onDelete={() => setBulkDeleteConfirm(true)}
                onClear={selection.clearSelection}
                onBulkScan={handleBulkScanSelected}
                onExportCsv={handleExportCsv}
            />

            {peekTarget && (
                <TargetDetailsDialog
                    target={peekTarget}
                    onClose={() => setPeekId(null)}
                    onDelete={(id) => setSingleDeleteId(id)}
                />
            )}

            {showInventory && (
                <AddInventoryModal
                    groups={filters.groups}
                    initialMode="asset"
                    initialHost={initialAddHost}
                    preselectedGroup={null}
                    onClose={() => { setShowInventory(false); setInitialAddHost(''); }}
                    onCreated={(t: ApiTarget) => handleCreated(t)}
                />
            )}

            {showBulk && (
                <BulkImportModal
                    groups={filters.groups}
                    initialText={bulkInitialText}
                    onClose={() => { setShowBulk(false); setBulkInitialText(''); }}
                    onCreated={newTargets => {
                        handleCreated(newTargets);
                        setShowBulk(false);
                        setBulkInitialText('');
                    }}
                />
            )}

            <ActionConfirmModal
                open={bulkDeleteConfirm}
                intent="danger"
                title="Delete targets"
                description={`Delete ${selection.selectedIds.size} selected target${selection.selectedIds.size !== 1 ? 's' : ''}? This will remove them and all associated scan data.`}
                consequences={[
                    { icon: 'lose', text: `${selection.selectedIds.size} target${selection.selectedIds.size !== 1 ? 's' : ''} will be permanently removed` },
                    { icon: 'lose', text: 'All associated scans and findings will be deleted' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel="Delete"
                cancelLabel="Cancel"
                loading={bulkDeleting}
                onConfirm={handleBulkDelete}
                onCancel={() => setBulkDeleteConfirm(false)}
                onOpenChange={setBulkDeleteConfirm}
            />

            <ActionConfirmModal
                open={!!singleDeleteId}
                intent="danger"
                title="Delete target"
                description={`Remove "${apiTargets.find(t => t.id === singleDeleteId)?.host ?? singleDeleteId}" from your inventory? Scans and findings are preserved.`}
                consequences={[
                    { icon: 'lose', text: 'The target will be removed from inventory' },
                    { icon: 'gain', text: 'Scans and findings are preserved' },
                    { icon: 'neutral', text: 'This action cannot be undone' },
                ]}
                confirmLabel={singleDeleting ? 'Deleting…' : 'Delete'}
                cancelLabel="Cancel"
                error={singleDeleteError}
                loading={singleDeleting}
                onConfirm={handleSingleDelete}
                onCancel={() => { setSingleDeleteId(null); setSingleDeleteError(null); }}
                onOpenChange={() => setSingleDeleteId(null)}
            />
        </div>
    );
}
