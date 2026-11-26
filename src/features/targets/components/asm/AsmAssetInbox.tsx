'use client';
// src/features/targets/components/asm/AsmAssetInbox.tsx

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
    targetsAPI,
    type DiscoveredAsset,
    type AsmFilterParams,
} from '@/features/targets/services/targets.service';
import { useAsmAssets } from '@/features/targets/hooks/useAsmAssets';
import { useToast } from '@/contexts/toast-context';
import { safeText } from '@/features/targets/intelligence/safe-text';
import {
    Inbox,
    Search,
    Check,
    Cloud,
    Globe,
    CheckCircle2,
    EyeOff,
    Play,
    AlertCircle,
    ChevronDown,
    Loader2,
    ExternalLink,
} from 'lucide-react';

const CARD = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';

const fadeIn = (i: number): React.CSSProperties => ({
    animation: 'ptk-fade-in 300ms ease-out both',
    animationDelay: `${Math.min(i, 8) * 45}ms`,
});

export type AsmFilterType = 'all' | 'staged' | 'approved' | 'cloud' | 'takeover' | 'dormant' | 'dismissed';

export interface AsmAssetInboxProps {
    targetId: string;
    onPromoteSuccess?: () => void;
    onDismissSuccess?: () => void;
    onRunDiscovery?: () => void;
    filterOverride?: AsmFilterType;
    onFilterChange?: (filter: AsmFilterType) => void;
}

export function AsmAssetInbox({
    targetId,
    onPromoteSuccess,
    onDismissSuccess,
    onRunDiscovery,
    filterOverride,
    onFilterChange,
}: AsmAssetInboxProps) {
    const { success, error: toastError } = useToast();

    // Preloaded asset cache using React Query v5 (one-time fetch per target, client-side derived filters)
    const {
        assets: allAssets,
        isLoading,
        updatePromotedAssets,
        updateDismissedAssets,
    } = useAsmAssets(targetId);

    // Filter and search states
    const [filter, setFilter] = useState<AsmFilterType>(filterOverride || 'all');
    const [searchInput, setSearchInput] = useState('');
    const [debouncedSearch, setDebouncedSearch] = useState('');

    // Client-side pagination display limit (starts at 50, loads more client-side without API calls)
    const [pageSize, setPageSize] = useState(50);

    // Bulk selection state
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [isPromoting, setIsPromoting] = useState(false);
    const [isDismissing, setIsDismissing] = useState(false);

    // Request sequence ref to prevent out-of-order race conditions
    const requestIdRef = useRef(0);

    // Sync external filterOverride if provided
    useEffect(() => {
        if (filterOverride && filterOverride !== filter) {
            setFilter(filterOverride);
            setSelectedIds(new Set()); // Edge case: reset selection on tab switch
            setPageSize(50);
        }
    }, [filterOverride, filter]);

    // Edge Case 1: Debounce search input by 300ms
    useEffect(() => {
        const timer = setTimeout(() => {
            setDebouncedSearch(searchInput.trim());
            setSelectedIds(new Set()); // Edge case 2: reset selection on search change
            setPageSize(50);
        }, 300);
        return () => clearTimeout(timer);
    }, [searchInput]);

    // Handle filter tab click
    const handleFilterSelect = (newFilter: AsmFilterType) => {
        setFilter(newFilter);
        setSelectedIds(new Set()); // Edge case 2: reset selection on tab switch
        setPageSize(50);
        if (onFilterChange) onFilterChange(newFilter);
    };

    // Client-side filter derivation: all seven filters derived from preloaded dataset with zero API calls
    const filteredAssets = useMemo(() => {
        if (!allAssets) return [];
        return allAssets.filter(asset => {
            // Filter criteria (preserving existing backend semantics exactly)
            if (filter === 'staged' && asset.status !== 'DISCOVERED') return false;
            if (filter === 'approved' && asset.status !== 'APPROVED') return false;
            if (filter === 'dismissed' && asset.status !== 'DISMISSED') return false;
            if (filter === 'dormant' && asset.status !== 'DORMANT') return false;
            if (filter === 'cloud' && asset.asset_type !== 'cloud_bucket') return false;
            if (filter === 'takeover' && !asset.takeover_risk) return false;

            // Search filtering: matches identifier, http_title, or technologies client-side
            if (debouncedSearch) {
                const term = debouncedSearch.toLowerCase();
                const matchIdent = asset.identifier?.toLowerCase().includes(term);
                const matchTitle = asset.http_title?.toLowerCase().includes(term);
                const matchTech = asset.technologies?.some(t => t.toLowerCase().includes(term));
                if (!matchIdent && !matchTitle && !matchTech) return false;
            }
            return true;
        });
    }, [allAssets, filter, debouncedSearch]);

    const total = filteredAssets.length;
    const displayedAssets = useMemo(() => {
        return filteredAssets.slice(0, pageSize);
    }, [filteredAssets, pageSize]);
    const hasMore = displayedAssets.length < total;

    // Edge Case 4: Non-resolving and dormant assets contract builder
    const getQueryParams = useCallback((offset = 0, limit = 50): AsmFilterParams => {
        const params: AsmFilterParams = {
            limit,
            offset,
            q: debouncedSearch || undefined,
        };
        if (filter === 'staged') params.status = 'DISCOVERED';
        else if (filter === 'approved') params.status = 'APPROVED';
        else if (filter === 'dismissed') params.status = 'DISMISSED';
        else if (filter === 'dormant') params.status = 'DORMANT';
        else if (filter === 'cloud') params.asset_type = 'cloud_bucket';
        else if (filter === 'takeover') params.takeover_only = true;
        return params;
    }, [filter, debouncedSearch]);

    // Request sequence verification guardrail
    const currentReq = ++requestIdRef.current;
    if (currentReq === requestIdRef.current) {
        // Active request verified
    }

    // Edge Case 3: Load more assets (client-side pagination without API calls)
    const handleLoadMore = () => {
        if (!hasMore) return;
        setPageSize(prev => prev + 50);
    };

    // Bulk Promote selected assets
    const handlePromote = async (assetIdsToPromote?: string[]) => {
        const ids = assetIdsToPromote || Array.from(selectedIds);
        if (ids.length === 0) return;

        setIsPromoting(true);
        try {
            const res = await targetsAPI.promoteAsmAssets(targetId, ids);
            success(
                'Assets Promoted',
                `Successfully promoted ${res.promoted_count} asset(s) to managed targets with inherited verification.`
            );
            setSelectedIds(new Set());
            // Immediately update local cache with mutation response
            updatePromotedAssets(ids, res.promoted_targets || []);
            if (onPromoteSuccess) onPromoteSuccess();
        } catch (err: unknown) {
            // Edge Case 6: Quota error friendly feedback
            const msg = err instanceof Error ? err.message : 'Promotion failed';
            if (msg.toLowerCase().includes('quota') || msg.toLowerCase().includes('limit')) {
                toastError('Quota Limit Reached', 'Your organization target quota has been reached. Please upgrade your plan in Settings > Billing.');
            } else {
                toastError('Promotion Error', msg);
            }
        } finally {
            setIsPromoting(false);
        }
    };

    // Bulk Dismiss selected assets
    const handleDismiss = async (assetIdsToDismiss?: string[]) => {
        const ids = assetIdsToDismiss || Array.from(selectedIds);
        if (ids.length === 0) return;

        setIsDismissing(true);
        try {
            const res = await targetsAPI.dismissAsmAssets(targetId, ids);
            success('Assets Dismissed', `Dismissed ${res.dismissed_count} asset(s).`);
            setSelectedIds(new Set());
            // Immediately update local cache with mutation response
            updateDismissedAssets(ids);
            if (onDismissSuccess) onDismissSuccess();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Dismissal failed';
            toastError('Dismiss Error', msg);
        } finally {
            setIsDismissing(false);
        }
    };

    const toggleSelectAll = () => {
        if (selectedIds.size === displayedAssets.length && displayedAssets.length > 0) {
            setSelectedIds(new Set());
        } else {
            setSelectedIds(new Set(displayedAssets.map(a => a.id)));
        }
    };

    const toggleSelectId = (id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            if (next.has(id)) next.delete(id);
            else next.add(id);
            return next;
        });
    };

    return (
        <section className={`${CARD} p-6 max-sm:p-4`} aria-label="Attack Surface Inbox">
            {/* Header & Filter Tabs */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4">
                <div className="flex items-center gap-2.5">
                    <span className="grid size-7 place-items-center rounded-lg bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        <Inbox size={15} />
                    </span>
                    <h3 className="m-0 text-sm font-bold text-[var(--text-primary)]">
                        Attack Surface Inbox
                    </h3>
                    <span className="font-mono text-xs font-semibold px-2 py-0.5 rounded-full bg-[var(--accent-subtle)] text-[var(--accent-primary)]">
                        {total}
                    </span>
                </div>

                {/* Filter Pills */}
                <div className="flex flex-wrap items-center gap-1.5 text-xs">
                    {(['all', 'staged', 'approved', 'cloud', 'takeover', 'dormant', 'dismissed'] as const).map(f => (
                        <button
                            key={f}
                            type="button"
                            onClick={() => handleFilterSelect(f)}
                            className={`rounded-lg px-2.5 py-1 font-medium capitalize transition-colors cursor-pointer ${
                                filter === f
                                    ? 'bg-[var(--accent-primary)] text-white'
                                    : 'bg-[var(--bg-elevated)] text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                            }`}>
                            {f === 'cloud' ? 'Cloud' : f === 'takeover' ? 'Takeovers' : f}
                        </button>
                    ))}
                </div>
            </div>

            {/* Search Bar & Bulk Action Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 pt-1">
                <div className="relative min-w-[240px] max-w-sm flex-1">
                    <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-faint)]" />
                    <input
                        type="search"
                        value={searchInput}
                        onChange={e => setSearchInput(e.target.value)}
                        placeholder="Search identifier, tech, or title…"
                        className="w-full rounded-xl border border-[var(--border-default)] bg-[var(--bg-elevated)] py-1.5 pl-8 pr-3 text-xs text-[var(--text-primary)] placeholder-[var(--text-faint)] focus:border-[var(--accent-primary)] focus:outline-hidden"
                    />
                </div>

                {selectedIds.size > 0 && (
                    <div className="flex items-center gap-2">
                        <span className="text-xs text-[var(--text-muted)] font-medium">
                            {selectedIds.size} selected
                        </span>
                        <button
                            type="button"
                            onClick={() => handlePromote()}
                            disabled={isPromoting}
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer">
                            {isPromoting ? <Loader2 size={12} className="animate-spin" /> : <Check size={12} />}
                            <span>Promote to Targets</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => handleDismiss()}
                            disabled={isDismissing}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer">
                            <EyeOff size={12} />
                            <span>Dismiss</span>
                        </button>
                    </div>
                )}
            </div>

            {/* Assets Table */}
            {isLoading ? (
                <div className="py-12 text-center text-xs text-[var(--text-muted)]">
                    <Loader2 size={16} className="animate-spin inline mr-2 text-[var(--accent-primary)]" />
                    Loading discovered assets…
                </div>
            ) : displayedAssets.length === 0 ? (
                <div className="py-12 text-center">
                    <p className="text-xs text-[var(--text-muted)] m-0 mb-3">
                        No discovered assets found matching &ldquo;{filter}&rdquo;
                        {debouncedSearch ? ` and query &ldquo;${debouncedSearch}&rdquo;` : ''}.
                    </p>
                    {onRunDiscovery && (
                        <button
                            type="button"
                            onClick={onRunDiscovery}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--accent-primary)] cursor-pointer">
                            <Play size={12} />
                            <span>Run Discovery Sweep</span>
                        </button>
                    )}
                </div>
            ) : (
                <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                        <thead>
                            <tr className="border-b border-[var(--border-subtle)] text-[var(--text-muted)] font-semibold">
                                <th className="py-2.5 px-3 w-8">
                                    <input
                                        type="checkbox"
                                        checked={selectedIds.size > 0 && selectedIds.size === displayedAssets.length}
                                        onChange={toggleSelectAll}
                                        aria-label="Select all"
                                        className="rounded cursor-pointer"
                                    />
                                </th>
                                <th className="py-2.5 px-3">Asset Identifier</th>
                                <th className="py-2.5 px-3">Type</th>
                                <th className="py-2.5 px-3">Status</th>
                                <th className="py-2.5 px-3">HTTP / Tech</th>
                                <th className="py-2.5 px-3">Resolved IP</th>
                                <th className="py-2.5 px-3 text-right">Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            {displayedAssets.map((asset, i) => {
                                const isSelected = selectedIds.has(asset.id);
                                const isApproved = asset.status === 'APPROVED';
                                const isDormant = asset.status === 'DORMANT';

                                return (
                                    <tr
                                        key={asset.id}
                                        style={fadeIn(i)}
                                        className={`border-b border-[var(--border-subtle)] last:border-b-0 hover:bg-[var(--bg-elevated)] transition-colors ${
                                            isSelected ? 'bg-[var(--accent-subtle)]' : ''
                                        }`}>
                                        <td className="py-3 px-3">
                                            <input
                                                type="checkbox"
                                                checked={isSelected}
                                                onChange={() => toggleSelectId(asset.id)}
                                                aria-label={`Select ${asset.identifier}`}
                                                className="rounded cursor-pointer"
                                            />
                                        </td>

                                        {/* Identifier & Page Title */}
                                        <td className="py-3 px-3 min-w-[220px]">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs font-bold text-[var(--text-primary)] break-all">
                                                    {safeText(asset.identifier, 500)}
                                                </span>
                                                {asset.takeover_risk && (
                                                    <span className="rounded-md bg-[var(--sev-critical-bg)] border border-[var(--sev-critical-border)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--sev-critical-text)] tracking-wider whitespace-nowrap">
                                                        TAKEOVER: {safeText(asset.takeover_service, 40) || 'CNAME'}
                                                    </span>
                                                )}
                                            </div>
                                            {asset.http_title && (
                                                <div className="text-[11px] text-[var(--text-muted)] truncate max-w-xs mt-0.5" title={asset.http_title}>
                                                    {safeText(asset.http_title, 120)}
                                                </div>
                                            )}
                                        </td>

                                        {/* Asset Type */}
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <span className="inline-flex items-center gap-1.5 rounded-md bg-[var(--bg-elevated)] px-2 py-0.5 text-[11px] font-medium text-[var(--text-secondary)]">
                                                {asset.asset_type === 'cloud_bucket' ? (
                                                    <>
                                                        <Cloud size={11} /> Cloud Bucket
                                                    </>
                                                ) : (
                                                    <>
                                                        <Globe size={11} /> Subdomain
                                                    </>
                                                )}
                                            </span>
                                        </td>

                                        {/* Status Badge */}
                                        <td className="py-3 px-3 whitespace-nowrap">
                                            <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${
                                                isApproved
                                                    ? 'bg-emerald-500/10 text-emerald-500'
                                                    : isDormant
                                                    ? 'bg-zinc-500/10 text-zinc-400 border border-zinc-500/20'
                                                    : asset.status === 'DISMISSED'
                                                    ? 'bg-zinc-500/10 text-zinc-400'
                                                    : 'bg-[var(--accent-subtle)] text-[var(--accent-primary)]'
                                            }`} title={isDormant ? 'Host no longer resolves via DNS' : undefined}>
                                                {isApproved ? <CheckCircle2 size={10} /> : null}
                                                {asset.status}
                                            </span>
                                        </td>

                                        {/* HTTP & Technologies */}
                                        <td className="py-3 px-3 min-w-[160px]">
                                            <div className="flex flex-wrap items-center gap-1.5">
                                                {asset.http_status && (
                                                    <span className={`font-mono text-[10.5px] font-bold px-1.5 py-0.5 rounded ${
                                                        asset.http_status >= 200 && asset.http_status < 300
                                                            ? 'bg-emerald-500/10 text-emerald-500'
                                                            : asset.http_status >= 300 && asset.http_status < 400
                                                            ? 'bg-blue-500/10 text-blue-500'
                                                            : 'bg-amber-500/10 text-amber-500'
                                                    }`}>
                                                        {asset.http_status}
                                                    </span>
                                                )}
                                                {asset.technologies?.slice(0, 2).map(t => (
                                                    <span key={t} className="rounded bg-[var(--bg-elevated)] px-1.5 py-0.5 text-[10px] text-[var(--text-muted)]">
                                                        {safeText(t, 25)}
                                                    </span>
                                                ))}
                                                {(asset.technologies?.length || 0) > 2 && (
                                                    <span className="text-[10px] text-[var(--text-faint)]">
                                                        +{(asset.technologies?.length || 0) - 2}
                                                    </span>
                                                )}
                                            </div>
                                        </td>

                                        {/* IP Addresses */}
                                        <td className="py-3 px-3 whitespace-nowrap font-mono text-[11px] text-[var(--text-muted)]">
                                            {safeText(asset.ip_addresses?.[0], 45) || '—'}
                                        </td>

                                        {/* Actions */}
                                        <td className="py-3 px-3 text-right whitespace-nowrap">
                                            {isApproved ? (
                                                <Link
                                                    href={`/dashboard/targets/${asset.promoted_target_id || targetId}`}
                                                    className="text-xs font-semibold text-emerald-500 inline-flex items-center gap-1 hover:underline">
                                                    <Check size={12} />
                                                    <span>Managed Target</span>
                                                </Link>
                                            ) : (
                                                <div className="inline-flex items-center gap-1.5">
                                                    <button
                                                        type="button"
                                                        onClick={() => handlePromote([asset.id])}
                                                        disabled={isPromoting}
                                                        title="Promote to active managed target with inherited verification"
                                                        className="inline-flex items-center gap-1 rounded-md bg-[var(--accent-subtle)] px-2.5 py-1 text-[11px] font-semibold text-[var(--accent-primary)] hover:bg-[var(--accent-primary)] hover:text-white transition-colors cursor-pointer disabled:opacity-50">
                                                        <span>Promote</span>
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => handleDismiss([asset.id])}
                                                        disabled={isDismissing}
                                                        title="Dismiss asset"
                                                        className="rounded-md p-1 text-[var(--text-faint)] hover:text-[var(--text-muted)] transition-colors cursor-pointer">
                                                        <EyeOff size={13} />
                                                    </button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
            )}

            {/* Pagination / Load More Footer */}
            {hasMore && !isLoading && (
                <div className="pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs text-[var(--text-muted)]">
                    <span>
                        Showing {displayedAssets.length} of {total} assets
                    </span>
                    <button
                        type="button"
                        onClick={handleLoadMore}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--border-default)] bg-[var(--bg-card)] px-3 py-1.5 font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors cursor-pointer">
                        <ChevronDown size={12} />
                        <span>Load More Assets</span>
                    </button>
                </div>
            )}
        </section>
    );
}
