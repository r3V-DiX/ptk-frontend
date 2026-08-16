'use client';
// src/app/dashboard/graph/page.tsx
// Threat Exposure Graph — Sprint 7.0
// Full-height canvas page; sidebar and topnav are provided by the dashboard layout.

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ThreatExposureGraph } from '@/features/graph';
import { Network } from 'lucide-react';
import { FeatureGate } from '@/features/entitlements/components/FeatureGate';

function GraphPageContent() {
    const searchParams = useSearchParams();
    const initialTarget = searchParams.get('target') ?? undefined;

    return (
        <FeatureGate
            feature="threat_graph"
            featureName="Threat Exposure Graph"
            description="Explore multidimensional attack surface graphs, threat topology, and vulnerability blast radius."
            requiredTier="enterprise"
        >
            <div style={{
                display: 'flex', flexDirection: 'column',
                height: 'calc(100vh - 56px)',   // 56px = topnav height
                overflow: 'hidden',
            }}>
                <ThreatExposureGraph initialTargetId={initialTarget} />
            </div>
        </FeatureGate>
    );
}

function GraphLoading() {
    return (
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: 'calc(100vh - 56px)', gap: 14, backgroundColor: 'var(--bg-primary)' }}>
            <div style={{ position: 'relative' }}>
                <Network size={40} color="var(--accent-primary)" style={{ opacity: 0.8 }} />
                <div style={{ position: 'absolute', inset: -8, borderRadius: '50%', border: '2px solid var(--accent-primary)', borderTopColor: 'transparent', animation: 'ptk-spin 1s linear infinite' }} />
            </div>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Loading graph…</p>
        </div>
    );
}

export default function GraphPage() {
    return (
        <Suspense fallback={<GraphLoading />}>
            <GraphPageContent />
        </Suspense>
    );
}
