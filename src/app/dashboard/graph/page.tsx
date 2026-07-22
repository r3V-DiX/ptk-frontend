'use client';
// src/app/dashboard/graph/page.tsx
// Threat Exposure Graph — Sprint 7.0
// Full-height canvas page; sidebar and topnav are provided by the dashboard layout.

import React, { Suspense } from 'react';
import { useSearchParams } from 'next/navigation';
import { ThreatExposureGraph } from '@/features/graph';
import { Network } from 'lucide-react';
import { useAuth } from '@/contexts/auth-context';

function GraphPageContent() {
    const searchParams        = useSearchParams();
    const initialTarget       = searchParams.get('target') ?? undefined;
    const { user, hasFeature } = useAuth();
    const isAdmin             = user?.role === 'ADMIN';

    if (!isAdmin && !hasFeature('threat_graph')) {
        return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', minHeight: '60vh', gap: 12, fontFamily: 'var(--font-sans)' }}>
                <Network size={32} color="var(--text-muted)" strokeWidth={1.5} />
                <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--text-primary)', margin: 0 }}>Threat Graph not available</p>
                <p style={{ fontSize: 13, color: 'var(--text-muted)', margin: 0 }}>Contact your admin to enable this feature.</p>
            </div>
        );
    }

    return (
        <div style={{
            display: 'flex', flexDirection: 'column',
            height: 'calc(100vh - 56px)',   // 56px = topnav height
            overflow: 'hidden',
        }}>
            <ThreatExposureGraph initialTargetId={initialTarget} />
        </div>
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
