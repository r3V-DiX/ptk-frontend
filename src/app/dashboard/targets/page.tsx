'use client';

import { useEffect, useState, useCallback, useRef } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Warning as AlertTriangle, Sparkle as Sparkles, ArrowSquareOut as ArrowUpRight } from '@phosphor-icons/react';
import { Trash2 } from 'lucide-react';
import { ptkClient } from '@/lib/api/client';
import type { ApiTarget } from './shared';
import { scoreToGrade } from './shared';
import BulkImportModal from '@/components/targets/BulkImportModal';
import AddInventoryModal from '@/components/targets/AddInventoryModal';
import ActionConfirmModal from '@/components/ui/ActionConfirmModal';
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
import { useAuth } from '@/contexts/auth-context';
import { extractApiError } from '@/lib/utils/api-error';
import { logger } from '@/lib/utils/logger';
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
                <div className="flex flex-col gap-6 w-full">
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
                <ErrorRetryBanner
                    error={error}
                    title="Failed to load target inventory"
                    onRetry={() => fetchAll()}
                />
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

            <ActionConfirmModal
                open={bulkDeleteConfirm}
                icon={<Trash2 size={20} strokeWidth={1.5} />}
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
                icon={<Trash2 size={20} strokeWidth={1.5} />}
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
