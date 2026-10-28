'use client';
// AssetIntelligenceTab.tsx — Sprint 6.1: Enterprise Intelligence Hub
// Three stacked surfaces (presentation only — data comes from the shared useAssetIntelligence):
//   1. KPI strip + findings by severity + remediation
//   2. Attack surface: Technologies | Open Ports | Subdomains in one card
//   3. AI briefing | Relationships & recent scans
// Risk and AI Summary used to be standalone tabs; they are sections here (#intel-risk, #intel-ai-summary).
// The full, filterable findings list lives in the Findings tab only.
// All sub-panels are extracted components for reuse and 350-line compliance.

import React, { useEffect } from 'react';
import { Shield } from 'lucide-react';
import { useAssetIntelligence } from './useAssetIntelligence';
import { AssetHeroCard, AssetHeroCardSkeleton } from './AssetHeroCard';
import { AssetTechPanel }         from './AssetTechPanel';
import { AssetExposurePanel }     from './AssetExposurePanel';
import { AssetRiskPanel }         from './AssetRiskPanel';
import { AssetAISummaryPanel }    from './AssetAISummaryPanel';
import { AssetRelationshipsPanel } from './AssetRelationshipsPanel';
import { FeatureErrorBoundary } from '@/components/ui/FeatureErrorBoundary';
import { staggerIn } from '@/lib/animations';
import type { IntelligenceSection } from '@/features/targets/components/target-tabs';

// ── Loading state ─────────────────────────────────────────────────────────────

function IntelligenceLoading() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            <AssetHeroCardSkeleton />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))', gap: 14, alignItems: 'start' }}>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[0, 1].map(i => (
                        <div key={i} style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '20px' }}>
                            <div className="ptk-skeleton" style={{ height: 14, width: '40%', borderRadius: 4, marginBottom: 14 }} />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {[0, 1, 2].map(j => (
                                    <div key={j} className="ptk-skeleton" style={{ height: 32, borderRadius: 'var(--radius-sm)' }} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    {[0, 1].map(i => (
                        <div key={i} style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '20px' }}>
                            <div className="ptk-skeleton" style={{ height: 14, width: '35%', borderRadius: 4, marginBottom: 14 }} />
                            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                {[0, 1].map(j => (
                                    <div key={j} className="ptk-skeleton" style={{ height: 40, borderRadius: 'var(--radius-sm)' }} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

// ── Error state ───────────────────────────────────────────────────────────────

function IntelligenceError({ message }: { message: string }) {
    return (
        <div style={{ padding: '24px', backgroundColor: 'var(--sev-high-bg)', border: '1px solid var(--sev-high-border)', borderRadius: 'var(--radius-sm)', color: 'var(--sev-high-text)', fontSize: 12 }}>
            {message}
        </div>
    );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function IntelligenceEmpty() {
    return (
        <div style={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', borderRadius: 'var(--radius-md)', padding: '56px 24px', textAlign: 'center' }}>
            <Shield size={36} color="var(--border-strong)" style={{ display: 'block', margin: '0 auto 14px' }} />
            <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-secondary)', margin: '0 0 8px' }}>No intelligence data yet</p>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0, maxWidth: 340, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.6 }}>
                Run a scan to start building the intelligence profile. Use nmap for ports · httpx or whatweb for technologies · subfinder for subdomains.
            </p>
        </div>
    );
}

// ── Shared surface style (only the four cards get a surface; nothing nests another box) ──

const SURFACE = 'w-full rounded-[22px] bg-[var(--bg-card)] border border-[var(--border-default)] shadow-xs overflow-hidden';
const GAP = 22;

// ── Main export ───────────────────────────────────────────────────────────────

export interface AssetIntelligenceTabProps {
    targetId: string;
    /** Section to scroll to once data has loaded (set when a legacy Risk / AI Summary link is followed). */
    focusSection?: IntelligenceSection | null;
    onViewFindings?: () => void;
    /** Opens the Scans & Timeline tab (used by Relationships' "View all scans →"). */
    onViewScans?: () => void;
}

export function AssetIntelligenceTab({ targetId, focusSection = null, onViewFindings, onViewScans }: AssetIntelligenceTabProps) {
    const { data, loading, error } = useAssetIntelligence(targetId);
    const ready = !loading && !error && !!data;

    useEffect(() => {
        if (!ready || !focusSection) return;
        document.getElementById(`intel-${focusSection}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, [ready, focusSection]);

    if (loading) return <IntelligenceLoading />;
    if (error || !data) return <IntelligenceError message={error ?? 'Failed to load intelligence data'} />;

    const { intelligence, risk, relationships } = data;
    const hasIntelData =
        intelligence.open_ports.length > 0 ||
        intelligence.tech_stack.length > 0 ||
        intelligence.subdomains.length > 0;

    const riskSection = (
        <div id="intel-risk" style={{ scrollMarginTop: 16 }}>
            <AssetRiskPanel risk={risk} onViewFindings={onViewFindings} />
        </div>
    );
    const aiSection = (
        <div id="intel-ai-summary" style={{ scrollMarginTop: 16 }}>
            <FeatureErrorBoundary fallbackTitle="AI Summary unavailable">
                <AssetAISummaryPanel targetId={targetId} />
            </FeatureErrorBoundary>
        </div>
    );

    // Nothing scanned yet: keep Risk and AI Summary reachable (they had their own tabs).
    if (!hasIntelData && risk.total_findings === 0) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>
                <IntelligenceEmpty />
                <div className={SURFACE} style={staggerIn(0, 'slide-up', 70)}>{riskSection}</div>
                <div style={staggerIn(1, 'slide-up', 70)}>{aiSection}</div>
            </div>
        );
    }

    // Mirrors the panel's own render condition so the AI card can take the full row when it renders nothing.
    const showRelationships =
        !!relationships.parent ||
        relationships.children.length > 0 ||
        relationships.siblings.length > 0 ||
        data.recent_scans.length > 0;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: GAP }}>

            {/* ── 1. KPI strip · severity · remediation ── */}
            <section aria-label="Asset risk overview" className={SURFACE} style={staggerIn(0, 'slide-up', 70)}>
                <div className="p-2">
                    <AssetHeroCard intel={data} />
                </div>
                <div className="mx-4 border-t border-[var(--border-subtle)]">
                    {riskSection}
                </div>
            </section>

            {/* ── 2. Attack surface: Technologies | Open Ports | Subdomains ── */}
            <section aria-label="Attack surface" className={SURFACE} style={staggerIn(1, 'slide-up', 70)}>
                <h2 className="m-0 px-7 pt-6 pb-2 text-[15px] font-semibold tracking-tight text-[var(--text-primary)]">
                    Attack surface
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-3 px-3.5 pb-3.5">
                    <AssetTechPanel techs={intelligence.tech_stack} />
                    <AssetExposurePanel intelligence={intelligence} />
                </div>
            </section>

            {/* ── 3. AI briefing | Relationships ── */}
            <div className={`grid items-start ${showRelationships ? 'lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]' : ''}`} style={{ gap: GAP }}>
                <div style={staggerIn(2, 'slide-up', 70)}>{aiSection}</div>
                {showRelationships && (
                    <div style={staggerIn(3, 'slide-up', 70)}>
                        <AssetRelationshipsPanel intel={data} onViewAllScans={onViewScans} />
                    </div>
                )}
            </div>
        </div>
    );
}
