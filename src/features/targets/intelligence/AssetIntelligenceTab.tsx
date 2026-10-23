'use client';
// AssetIntelligenceTab.tsx — Sprint 6.1: Enterprise Intelligence Hub
// 2-column layout: left = hero + tech + exposure | right = risk + findings + AI + relationships
// All sub-panels are extracted components for reuse and 350-line compliance.

import React from 'react';
import { Shield } from 'lucide-react';
import { useAssetIntelligence } from './useAssetIntelligence';
import { AssetHeroCard, AssetHeroCardSkeleton } from './AssetHeroCard';
import { AssetTechPanel }         from './AssetTechPanel';
import { AssetExposurePanel }     from './AssetExposurePanel';
import { AssetRiskPanel }         from './AssetRiskPanel';
import { AssetFindingsPanel }     from './AssetFindingsPanel';
import { AssetAISummaryPanel }    from './AssetAISummaryPanel';
import { AssetRelationshipsPanel } from './AssetRelationshipsPanel';
import { FeatureErrorBoundary } from '@/components/ui/FeatureErrorBoundary';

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

// ── Main export ───────────────────────────────────────────────────────────────

export function AssetIntelligenceTab({ targetId }: { targetId: string }) {
    const { data, loading, error } = useAssetIntelligence(targetId);

    if (loading) return <IntelligenceLoading />;
    if (error || !data) return <IntelligenceError message={error ?? 'Failed to load intelligence data'} />;

    const { intelligence, risk } = data;
    const hasIntelData =
        intelligence.open_ports.length > 0 ||
        intelligence.tech_stack.length > 0 ||
        intelligence.subdomains.length > 0;

    if (!hasIntelData && risk.total_findings === 0) return <IntelligenceEmpty />;

    return (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

            {/* ── Full-width hero ── */}
            <AssetHeroCard intel={data} />

            {/* ── 2-column workspace ── */}
            <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(min(340px, 100%), 1fr))',
                gap: 14,
                alignItems: 'start',
            }}>
                {/* Left column: Tech + Exposure */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <AssetTechPanel techs={intelligence.tech_stack} />
                    <AssetExposurePanel intelligence={intelligence} />
                </div>

                {/* Right column: Risk + Findings + AI + Relationships */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                    <AssetRiskPanel risk={risk} />
                    <AssetFindingsPanel targetId={targetId} />
                    <FeatureErrorBoundary fallbackTitle="AI Summary unavailable">
                      <AssetAISummaryPanel targetId={targetId} />
                    </FeatureErrorBoundary>
                    <AssetRelationshipsPanel intel={data} />
                </div>
            </div>
        </div>
    );
}
