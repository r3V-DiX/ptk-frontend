'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import type { ApiTarget } from '@/app/dashboard/targets/shared';

export function useTargetSelection(apiTargets: ApiTarget[]) {
    const [selectedIds, setSelectedIds] = useState<Set<string>>(new Set());
    const [expandedGroups, setExpandedGroups] = useState<Set<string>>(new Set());

    // Expand all groups initially
    useEffect(() => {
        const groupIds = apiTargets.filter(t => t.is_group).map(t => t.id);
        if (groupIds.length > 0 && expandedGroups.size === 0) {
            setExpandedGroups(new Set(groupIds));
        }
    }, [apiTargets]);

    const toggleSelect = useCallback((id: string) => {
        setSelectedIds(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const toggleGroup = useCallback((id: string) => {
        setExpandedGroups(prev => {
            const next = new Set(prev);
            next.has(id) ? next.delete(id) : next.add(id);
            return next;
        });
    }, []);

    const clearSelection = useCallback(() => {
        setSelectedIds(new Set());
    }, []);

    const selectedTargetsList = useMemo(() => {
        return apiTargets.filter(t => selectedIds.has(t.id));
    }, [apiTargets, selectedIds]);

    return {
        selectedIds,
        setSelectedIds,
        expandedGroups,
        setExpandedGroups,
        toggleSelect,
        toggleGroup,
        clearSelection,
        selectedTargetsList,
    };
}
