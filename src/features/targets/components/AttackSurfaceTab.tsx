'use client';
// src/features/targets/components/AttackSurfaceTab.tsx

import React, { useState, useEffect, useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { targetsAPI, type AsmSummary } from '@/features/targets/services/targets.service';
import { useAssetIntelligence } from '@/features/targets/intelligence';
import { AttackSurfaceHeader } from '@/features/targets/intelligence/AttackSurfaceHeader';
import { useToast } from '@/contexts/toast-context';
import { AsmOverviewBanner } from './asm/AsmOverviewBanner';
import { AsmTakeoverAlert } from './asm/AsmTakeoverAlert';
import { AsmAssetInbox, type AsmFilterType } from './asm/AsmAssetInbox';
import { AsmPortsSection, HighRiskAlert } from './asm/AsmPortsSection';
import { AsmTechnologiesSection } from './asm/AsmTechnologiesSection';
import { AsmEndpointsSection } from './asm/AsmEndpointsSection';
import {
    deriveSurfaceFromFindings,
    type SurfaceFinding,
    surfaceFromIntelligence,
    type AttackSurface,
    HIGH_RISK_PORTS,
} from './attack-surface-data';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', ...extra,
});

const EMPTY_SURFACE: AttackSurface = { ports: [], technologies: [], subdomains: [], endpoints: [] };

export interface AttackSurfaceTabProps {
    targetId: string;
    /** Groups aggregate child-target findings, which /intelligence does not cover. */
    isGroup?: boolean;
    onStagedCountChange?: (count: number) => void;
}

/** Group targets: derive from the (aggregated) findings feed. */
function useGroupSurface(targetId: string, enabled: boolean) {
    const [state, setState] = useState<{ surface: AttackSurface; loading: boolean }>({
        surface: EMPTY_SURFACE, loading: enabled,
    });

    useEffect(() => {
        if (!enabled) return;
        let cancelled = false;

        const fetchAll = async () => {
            let surface = EMPTY_SURFACE;
            try {
                const all: SurfaceFinding[] = [];
                let offset = 0;
                const limit = 500;
                const MAX_PAGES = 10;

                for (let page = 0; page < MAX_PAGES; page++) {
                    if (cancelled) break;
                    const res = await targetsAPI.getFindings(targetId, { limit, offset });
                    const items = res.items || [];
                    all.push(...items);
                    if (!res.has_more || items.length === 0) break;
                    offset += limit;
                }
                surface = deriveSurfaceFromFindings(all);
            } catch {
                // leave the empty surface; the empty-state copy is shown
            } finally {
                if (!cancelled) setState({ surface, loading: false });
            }
        };

        fetchAll();
        return () => { cancelled = true; };
    }, [targetId, enabled]);

    return state;
}

export function AttackSurfaceTab({ targetId, isGroup = false, onStagedCountChange }: AttackSurfaceTabProps) {
    const { success, error: toastError } = useToast();
    const queryClient = useQueryClient();

    // Standalone targets share the page-level /intelligence profile (no extra request).
    const intel = useAssetIntelligence(targetId);
    const group = useGroupSurface(targetId, isGroup);

    // Continuous ASM state
    const [asmSummary, setAsmSummary] = useState<AsmSummary | null>(null);
    const [asmRefreshing, setAsmRefreshing] = useState(false);
    const [activeFilter, setActiveFilter] = useState<AsmFilterType>('all');

    // Fetch ASM summary
    const loadAsmSummary = useCallback(async () => {
        try {
            const data = await targetsAPI.getAsmSummary(targetId);
            setAsmSummary(data);
            const count = data?.staged_count ?? data?.staged_for_review;
            if (count !== undefined && onStagedCountChange) {
                onStagedCountChange(count);
            }
        } catch {
            // graceful fallback if not yet initialized
        }
    }, [targetId, onStagedCountChange]);

    // Initial summary load
    useEffect(() => {
        let cancelled = false;
        targetsAPI.getAsmSummary(targetId)
            .then(data => {
                if (cancelled) return;
                setAsmSummary(data);
                const count = data?.staged_count ?? data?.staged_for_review;
                if (count !== undefined && onStagedCountChange) {
                    onStagedCountChange(count);
                }
            })
            .catch(() => {
                // graceful fallback if not yet initialized
            });
        return () => { cancelled = true; };
    }, [targetId, onStagedCountChange]);

    const handleRefreshAll = useCallback(async () => {
        await loadAsmSummary();
        await intel.refetch();
    }, [loadAsmSummary, intel]);

    // Trigger on-demand ASM discovery sweep
    const handleRunDiscovery = async () => {
        setAsmRefreshing(true);
        try {
            const res = await targetsAPI.triggerAsmDiscovery(targetId, {
                enable_http_probe: true, enable_cloud_discovery: true, enable_takeover_check: true, async_mode: false,
            });
            success('ASM Discovery Complete', `Found ${res.subdomains_found ?? 0} subdomains, ${res.cloud_buckets_found ?? 0} cloud buckets (${res.assets_created ?? 0} new).`);
            await loadAsmSummary();
            await queryClient.refetchQueries({ queryKey: ['asm-assets-all'] });
            await intel.refetch();
        } catch (err: unknown) {
            const msg = err instanceof Error ? err.message : 'Discovery sweep failed';
            toastError('Discovery Failed', msg);
        } finally {
            setAsmRefreshing(false);
        }
    };

    const loading = isGroup ? group.loading : intel.loading;
    const surface = isGroup
        ? group.surface
        : (intel.data ? surfaceFromIntelligence(intel.data.intelligence) : EMPTY_SURFACE);
    const { ports, technologies, endpoints } = surface;

    if (!isGroup && !loading && (intel.error || !intel.data)) {
        return (
            <div style={card({ padding: '40px', textAlign: 'center' })}>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 8, fontFamily: 'var(--font-sans)' }}>
                    Couldn&apos;t load attack surface data.
                </p>
                <button
                    onClick={intel.refetch}
                    style={{ fontSize: 11, fontWeight: 600, color: 'var(--accent-primary)', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'var(--font-sans)' }}>
                    Retry →
                </button>
            </div>
        );
    }

    const highRiskPorts = ports.filter(p => HIGH_RISK_PORTS.has(p.port));

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, animation: 'ptk-fade-in 240ms ease-out both' }}>
            <AttackSurfaceHeader host={intel.data?.target.host} />

            {/* ASM Overview & Continuous Sweep Banner */}
            <AsmOverviewBanner
                summary={asmSummary}
                fallbackTotal={asmSummary?.total_assets ?? 0}
                isRefreshing={asmRefreshing}
                onRunDiscovery={handleRunDiscovery}
                isGroup={isGroup}
            />

            {/* Dangling CNAME Takeover Alert Banner */}
            <AsmTakeoverAlert
                takeoverRisksCount={asmSummary?.takeover_risks ?? 0}
                onFilterTakeovers={() => setActiveFilter('takeover')}
            />

            {/* Staged Discovered Assets Triage Inbox */}
            <AsmAssetInbox
                targetId={targetId}
                filterOverride={activeFilter}
                onFilterChange={setActiveFilter}
                onPromoteSuccess={handleRefreshAll}
                onDismissSuccess={handleRefreshAll}
                onRunDiscovery={handleRunDiscovery}
            />

            {/* Port and Deep Probe Breakdown */}
            <HighRiskAlert ports={highRiskPorts} />

            {ports.length > 0 && <AsmPortsSection ports={ports} />}

            {/* Fingerprinted Technologies */}
            <AsmTechnologiesSection technologies={technologies} />

            {/* Discovered API & Client Endpoints */}
            <AsmEndpointsSection endpoints={endpoints} />
        </div>
    );
}
