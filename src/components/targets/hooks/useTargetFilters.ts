'use client';

import { useState, useMemo, useCallback } from 'react';
import type { ApiTarget, TabKey, ViewMode, SortKey, SortDir } from '@/app/dashboard/targets/shared';
import { riskMeta } from '@/app/dashboard/targets/shared';
import { isAtRisk, isHealthy } from '@/components/targets/target-insights';

export function useTargetFilters(apiTargets: ApiTarget[]) {
    const [tab, setTab] = useState<TabKey>('all');
    const [viewMode, setViewMode] = useState<ViewMode>('grid');
    const [search, setSearch] = useState('');
    const [typeFilter, setTypeFilter] = useState('');
    const [riskFilter, setRiskFilter] = useState('');
    const [sortKey, setSortKey] = useState<SortKey>('risk');
    const [sortDir, setSortDir] = useState<SortDir>('asc');

    const groups = useMemo(() => apiTargets.filter(t => t.is_group), [apiTargets]);

    const childrenByGroup = useMemo(() => {
        const map: Record<string, ApiTarget[]> = {};
        apiTargets.forEach(t => {
            if (!t.is_group && t.parent_id) {
                if (!map[t.parent_id]) map[t.parent_id] = [];
                map[t.parent_id].push(t);
            }
        });
        return map;
    }, [apiTargets]);

    const filteredTargets = useMemo(() => {
        let list: ApiTarget[];

        if (tab === 'groups') {
            list = apiTargets.filter(t => t.is_group);
        } else {
            list = apiTargets;
        }

        const q = search.trim().toLowerCase();
        if (q) {
            list = list.filter(t =>
                t.host.toLowerCase().includes(q) ||
                t.name?.toLowerCase().includes(q) ||
                t.tags?.some(tag => tag.toLowerCase().includes(q))
            );
        }

        if (typeFilter) {
            list = list.filter(t => t.type === typeFilter || t.is_group);
        }

        if (riskFilter) {
            if (riskFilter === 'unscanned') {
                list = list.filter(t => t.stats?.score == null);
            } else if (riskFilter === 'atrisk') {
                list = list.filter(isAtRisk);
            } else if (riskFilter === 'healthy') {
                list = list.filter(isHealthy);
            } else {
                list = list.filter(t => {
                    if (t.stats?.score == null) return false;
                    const { label } = riskMeta(t.stats.score);
                    return label.toLowerCase() === riskFilter.toLowerCase();
                });
            }
        }

        return list;
    }, [apiTargets, tab, search, typeFilter, riskFilter]);

    const sortedTargets = useMemo(() => {
        const sorted = [...filteredTargets];
        sorted.sort((a, b) => {
            let cmp = 0;
            switch (sortKey) {
                case 'host': cmp = a.host.localeCompare(b.host); break;
                case 'risk': cmp = (a.stats?.score ?? -1) - (b.stats?.score ?? -1); break;
                case 'findings': cmp = (b.stats?.open_findings ?? 0) - (a.stats?.open_findings ?? 0); break;
                case 'lastScanned': {
                    const aTime = a.last_scanned_at ? new Date(a.last_scanned_at).getTime() : 0;
                    const bTime = b.last_scanned_at ? new Date(b.last_scanned_at).getTime() : 0;
                    cmp = bTime - aTime;
                    break;
                }
            }
            return sortDir === 'desc' ? -cmp : cmp;
        });
        return sorted;
    }, [filteredTargets, sortKey, sortDir]);

    const handleSort = useCallback((key: SortKey) => {
        if (sortKey === key) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc');
        } else {
            setSortKey(key);
            setSortDir('asc');
        }
    }, [sortKey]);

    const clearFilters = useCallback(() => {
        setSearch('');
        setTypeFilter('');
        setRiskFilter('');
    }, []);

    return {
        tab,
        setTab,
        viewMode,
        setViewMode,
        search,
        setSearch,
        typeFilter,
        setTypeFilter,
        riskFilter,
        setRiskFilter,
        sortKey,
        setSortKey,
        sortDir,
        setSortDir,
        handleSort,
        clearFilters,
        groups,
        childrenByGroup,
        filteredTargets,
        sortedTargets,
    };
}
