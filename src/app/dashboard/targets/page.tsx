'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Warning as AlertTriangle, Sparkle as Sparkles, ArrowSquareOut as ArrowUpRight } from '@phosphor-icons/react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from './shared';
import { scoreToGrade } from './shared';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ConfirmDialog from '@/components/ui/ConfirmDialog';
import StatsStrip from '@/components/targets/StatsStrip';
import FilterBar from '@/components/targets/FilterBar';
import MultiSelectBar from '@/components/targets/MultiSelectBar';
import TargetHeaderCard from '@/components/targets/TargetHeaderCard';
import TargetTableView from '@/components/targets/TargetTableView';
import TargetGridView from '@/components/targets/TargetGridView';
import ZeroState from '@/components/targets/ZeroState';
import { useTargetFilters } from '@/components/targets/hooks/useTargetFilters';
import { useTargetSelection } from '@/components/targets/hooks/useTargetSelection';
import { useToast } from '@/contexts/toast-context';
import { extractApiError } from '@/lib/utils/api-error';
import { useOrganizationPolicy } from '@/features/entitlements/hooks/use-organization-policy';

export default function TargetsPage() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const { success: toastSuccess, warning: toastWarning, error: toastError } = useToast();

    const [apiTargets, setApiTargets] = useState<ApiTarget[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const { data: policy } = useOrganizationPolicy();
    const planTier = (policy?.plan?.tier ?? 'FREE').toUpperCase();
    const targetQuota = policy?.quotas?.targets;
    const targetUsed = targetQuota?.used ?? apiTargets.filter(t => !t.is_group).length;
    const targetLimit = targetQuota?.limit ?? (planTier === 'FREE' ? 2 : planTier === 'PRO' ? 25 : null);
    const isTargetLimitReached = targetLimit !== null && targetUsed >= targetLimit;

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

    const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

    useEffect(() => {
        const addParam = searchParams.get('add') || searchParams.get('target');
        if (addParam) {
            setInitialAddHost(addParam);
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
        } catch {
            setError('Failed to load targets');
        } finally {
            setLoading(false);
        }
    }, []);

    useEffect(() => {
        fetchAll();
        intervalRef.current = setInterval(() => fetchAll(true), 60_000);
        return () => { if (intervalRef.current) clearInterval(intervalRef.current); };
    }, [fetchAll]);

    useEffect(() => {
        const handleGlobalKeyDown = (e: KeyboardEvent) => {
            if ((e.target as HTMLElement).tagName === 'INPUT' || (e.target as HTMLElement).tagName === 'TEXTAREA') {
                if (e.key === 'Escape') (e.target as HTMLElement).blur();
                return;
            }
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
                fetchAll(true);
            } else if (e.key === 'Escape') {
                selection.clearSelection();
            }
        };
        window.addEventListener('keydown', handleGlobalKeyDown);
        return () => window.removeEventListener('keydown', handleGlobalKeyDown);
    }, [filters, selection, fetchAll]);

    const handleCreated = useCallback((t: ApiTarget | ApiTarget[]) => {
        const targets = Array.isArray(t) ? t : [t];
        setApiTargets(prev => [...targets, ...prev]);
        const msg = targets.length === 1 ? `${targets[0].host} added to your inventory.` : `${targets.length} targets added to your inventory.`;
        toastSuccess(targets.length === 1 ? 'Target added' : 'Targets added', msg);
    }, [toastSuccess]);

    const handleDeleted = useCallback((ids: string[]) => {
        setApiTargets(prev => prev.filter(t => !ids.includes(t.id)));
        selection.clearSelection();
    }, [selection]);

    const handleBulkDelete = async () => {
        setBulkDeleting(true);
        try {
            const ids = Array.from(selection.selectedIds);
            const results = await Promise.allSettled(ids.map(id => ptkClient.delete(`/api/v2/targets/${id}`)));
            const succeeded = ids.filter((_, i) => results[i].status === 'fulfilled');
            const failCount = ids.length - succeeded.length;
            if (succeeded.length > 0) handleDeleted(succeeded);
            if (failCount > 0) {
                fetchAll(true);
                if (succeeded.length === 0) toastError('Delete failed', `Failed to delete ${failCount} target${failCount !== 1 ? 's' : ''}.`);
                else toastWarning('Partial delete', `${succeeded.length} deleted, ${failCount} failed to delete.`);
            } else if (succeeded.length > 0) {
                toastSuccess('Targets deleted', `${succeeded.length} target${succeeded.length !== 1 ? 's' : ''} removed.`);
            }
        } finally {
            setBulkDeleting(false);
            setBulkDeleteConfirm(false);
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
                setQuickAddHost('');
                toastSuccess('Target added', `${data.target.host} added to your inventory.`);
            }
        } catch (err: unknown) {
            setQuickAddError(extractApiError(err, 'Failed to add target'));
            setTimeout(() => setQuickAddError(''), 3000);
        } finally {
            setQuickAdding(false);
        }
    }, [quickAddHost, toastSuccess]);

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

    const isFilterActive = Boolean(filters.search || filters.typeFilter || filters.riskFilter);

    return (
        <div className="w-full px-4 sm:px-6 lg:px-8 py-5 pb-16 flex flex-col gap-4 font-sans animate-fadeIn">
            {isTargetLimitReached && (
                <div className="relative overflow-hidden rounded-2xl border border-amber-500/40 bg-amber-50/80 dark:bg-amber-950/20 p-4 sm:p-5 shadow-xs backdrop-blur-md">
                    {/* Top ambient accent glow */}
                    <div className="absolute top-0 left-0 right-0 h-[2px] bg-gradient-to-r from-transparent via-amber-500 to-transparent" />

                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                        <div className="flex items-start gap-3.5">
                            <div className="size-10 rounded-xl bg-amber-500/20 border border-amber-500/40 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0 shadow-xs mt-0.5 md:mt-0">
                                <AlertTriangle size={20} weight="fill" />
                            </div>
                            <div className="space-y-1.5">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h3 className="text-sm font-bold text-slate-900 dark:text-white m-0 leading-snug">
                                        Target Asset Limit Reached
                                    </h3>
                                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-mono font-bold bg-amber-500/20 text-amber-800 dark:text-amber-300 border border-amber-500/40 shadow-2xs">
                                        <span className="size-1.5 rounded-full bg-amber-500 mr-1.5 animate-pulse" />
                                        {targetUsed} / {targetLimit} TARGETS ({planTier} TIER)
                                    </span>
                                </div>
                                <p className="text-xs text-slate-700 dark:text-slate-300 m-0 leading-relaxed max-w-2xl">
                                    You have reached the maximum active target capacity for your <span className="font-bold text-slate-900 dark:text-white">{planTier} Plan</span>. To add new perimeter domains, subnets, or URLs, delete inactive assets or upgrade to <span className="font-bold text-amber-700 dark:text-amber-300 underline decoration-amber-500/40">Pro Researcher</span> for higher capacity.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-center gap-2.5 shrink-0 self-end md:self-center pl-13 md:pl-0">
                            <Link
                                href="/dashboard/settings?tab=plan"
                                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:text-slate-900 dark:hover:text-white bg-white dark:bg-slate-800/80 hover:bg-slate-100 dark:hover:bg-slate-700/80 border border-amber-300 dark:border-amber-700/50 transition-colors no-underline shadow-2xs cursor-pointer"
                            >
                                Plan Details
                            </Link>
                            <Link
                                href="/pricing"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-950 bg-amber-400 hover:bg-amber-300 dark:bg-amber-400 dark:hover:bg-amber-300 transition-all no-underline shadow-sm hover:shadow-md cursor-pointer"
                            >
                                <Sparkles size={14} weight="bold" />
                                <span>Upgrade Plan</span>
                                <ArrowUpRight size={13} weight="bold" />
                            </Link>
                        </div>
                    </div>
                </div>
            )}

            <TargetHeaderCard
                targets={apiTargets}
                groupsCount={filters.groups.length}
                tab={filters.tab}
                onTabChange={filters.setTab}
                onOpenAdd={() => setShowInventory(true)}
                onOpenBulk={() => setShowBulk(true)}
                quickAddHost={quickAddHost}
                onQuickAddHostChange={setQuickAddHost}
                onQuickAdd={handleQuickAdd}
                quickAdding={quickAdding}
                quickAddError={quickAddError}
            />

            {!loading && apiTargets.length > 0 && (
                <div className="flex flex-col gap-1 w-full">
                    <StatsStrip targets={apiTargets} activeRiskFilter={filters.riskFilter} onSelectFilter={filters.setRiskFilter} />
                    <FilterBar
                        search={filters.search}
                        onSearch={filters.setSearch}
                        typeFilter={filters.typeFilter}
                        onTypeFilter={filters.setTypeFilter}
                        riskFilter={filters.riskFilter}
                        onRiskFilter={filters.setRiskFilter}
                        viewMode={filters.viewMode}
                        onViewModeChange={filters.setViewMode}
                        onRefresh={() => fetchAll(true)}
                        loading={loading}
                        targets={apiTargets}
                    />
                </div>
            )}

            {error && (
                <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '10px 14px', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', fontSize: 12, color: 'var(--sev-high-text)', fontFamily: 'var(--font-sans)' }}>
                    <AlertTriangle size={14} />
                    <span>{error}</span>
                    <button onClick={() => fetchAll()} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--accent-primary)', fontSize: 12, fontWeight: 600, fontFamily: 'var(--font-sans)' }}>
                        Retry
                    </button>
                </div>
            )}

            {loading && apiTargets.length === 0 && (
                <div style={{ padding: '24px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {[0, 1, 2, 3, 4].map(i => (
                        <div key={i} className="ptk-skeleton" style={{ height: 48, borderRadius: 'var(--radius-md)', opacity: 1 - i * 0.15 }} />
                    ))}
                </div>
            )}

            {!loading && apiTargets.length === 0 && !error && (
                <ZeroState onAdd={() => setShowInventory(true)} onImport={() => setShowBulk(true)} />
            )}

            {!loading && apiTargets.length > 0 && (
                <div className="w-full">
                    <MultiSelectBar
                        selectedTargets={selection.selectedTargetsList}
                        onDelete={() => setBulkDeleteConfirm(true)}
                        onClear={selection.clearSelection}
                        onBulkScan={handleBulkScanSelected}
                        onExportCsv={handleExportCsv}
                    />

                    {filters.viewMode === 'table' ? (
                        <TargetTableView
                            sortedTargets={filters.sortedTargets}
                            childrenByGroup={filters.childrenByGroup}
                            tab={filters.tab}
                            sortKey={filters.sortKey}
                            sortDir={filters.sortDir}
                            onSort={filters.handleSort}
                            selectedIds={selection.selectedIds}
                            expandedGroups={selection.expandedGroups}
                            onToggleGroup={selection.toggleGroup}
                            onToggleSelect={selection.toggleSelect}
                            onRowClick={(id) => router.push(`/dashboard/targets/${id}`)}
                            onDeleteTarget={(id) => setSingleDeleteId(id)}
                            isFilterActive={isFilterActive}
                            onClearFilters={filters.clearFilters}
                        />
                    ) : (
                        <TargetGridView
                            sortedTargets={filters.sortedTargets}
                            selectedIds={selection.selectedIds}
                            onToggleSelect={selection.toggleSelect}
                            onRowClick={(id) => router.push(`/dashboard/targets/${id}`)}
                            onDeleteTarget={(id) => setSingleDeleteId(id)}
                            isFilterActive={isFilterActive}
                            onClearFilters={filters.clearFilters}
                        />
                    )}
                </div>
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

            <ConfirmDialog
                open={bulkDeleteConfirm}
                title="Delete targets"
                message={`Delete ${selection.selectedIds.size} selected target${selection.selectedIds.size !== 1 ? 's' : ''}? This will remove them and all associated scan data.`}
                confirmLabel="Delete"
                variant="danger"
                loading={bulkDeleting}
                onConfirm={handleBulkDelete}
                onCancel={() => setBulkDeleteConfirm(false)}
            />

            <ConfirmDialog
                open={!!singleDeleteId}
                title="Delete target"
                message={`Remove "${apiTargets.find(t => t.id === singleDeleteId)?.host ?? singleDeleteId}" from your inventory? Scans and findings are preserved.`}
                detail={singleDeleteError ?? undefined}
                confirmLabel={singleDeleting ? 'Deleting…' : 'Delete'}
                variant="danger"
                onConfirm={handleSingleDelete}
                onCancel={() => { setSingleDeleteId(null); setSingleDeleteError(null); }}
            />

            <style>{`
                @media (max-width: 767px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px 110px !important; }
                    .tgt-col-lastscan { display: none !important; }
                    .tgt-col-scans    { display: none !important; }
                }
                @media (max-width: 479px) {
                    .tgt-tbl-hdr { grid-template-columns: 32px 1fr 70px !important; }
                    .tgt-col-findings { display: none !important; }
                }
            `}</style>
        </div>
    );
}
