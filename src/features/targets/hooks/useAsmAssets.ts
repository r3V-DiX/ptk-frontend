'use client';
// src/features/targets/hooks/useAsmAssets.ts

import { useCallback } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { targetsAPI, type DiscoveredAsset } from '@/features/targets/services/targets.service';
import { sessionStore } from '@/lib/store/sessionStore';

export const ASM_QUERY_KEYS = {
    all: (orgId: string, targetId: string) => ['asm-assets-all', orgId, targetId] as const,
};

export function useAsmAssets(targetId: string) {
    const queryClient = useQueryClient();
    const effectiveOrgId = sessionStore.getActiveOrgId() ?? 'personal';
    const queryKey = ASM_QUERY_KEYS.all(effectiveOrgId, targetId);

    const query = useQuery<DiscoveredAsset[], Error>({
        queryKey,
        queryFn: ({ signal }) => targetsAPI.getAllAsmAssets(targetId, signal),
        enabled: Boolean(targetId),
        staleTime: 5 * 60 * 1000, // 5 minutes cache
        gcTime: 10 * 60 * 1000,    // 10 minutes cache
        refetchOnWindowFocus: false,
    });

    /** Locally update status of promoted assets without requiring a full refetch */
    const updatePromotedAssets = useCallback((assetIds: string[], promotedTargets: { id: string; host: string }[]) => {
        const hostToIdMap = new Map<string, string>();
        for (const pt of promotedTargets) {
            if (pt.host) hostToIdMap.set(pt.host, pt.id);
        }

        queryClient.setQueryData<DiscoveredAsset[]>(queryKey, (old) => {
            if (!old) return [];
            return old.map(asset => {
                if (assetIds.includes(asset.id)) {
                    return {
                        ...asset,
                        status: 'APPROVED',
                        promoted_target_id: hostToIdMap.get(asset.identifier) || asset.promoted_target_id || targetId,
                    };
                }
                return asset;
            });
        });
    }, [queryClient, queryKey, targetId]);

    /** Locally update status of dismissed assets without requiring a full refetch */
    const updateDismissedAssets = useCallback((assetIds: string[]) => {
        queryClient.setQueryData<DiscoveredAsset[]>(queryKey, (old) => {
            if (!old) return [];
            return old.map(asset => {
                if (assetIds.includes(asset.id)) {
                    return {
                        ...asset,
                        status: 'DISMISSED',
                    };
                }
                return asset;
            });
        });
    }, [queryClient, queryKey]);

    /** Invalidate target assets query (e.g., after on-demand discovery sweep) */
    const invalidateAssets = useCallback(() => {
        return queryClient.invalidateQueries({ queryKey });
    }, [queryClient, queryKey]);

    return {
        assets: query.data ?? [],
        isLoading: query.isLoading,
        isFetching: query.isFetching,
        isError: query.isError,
        error: query.error,
        refetch: query.refetch,
        updatePromotedAssets,
        updateDismissedAssets,
        invalidateAssets,
    };
}
