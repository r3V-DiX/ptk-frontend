'use client';
// src/features/dashboard/components/DashboardSkeleton.tsx

import React from 'react';
import Link from 'next/link';

const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    border: '1px solid var(--border-default)',
    backgroundColor: 'var(--bg-card)',
    borderRadius: '3px',
    ...extra,
});

export function DashboardSkeleton() {
    return (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, fontFamily: 'var(--font-sans)' }}>
            <div style={{ height: 100, borderRadius: 2, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', animation: 'pulse 1.5s infinite' }} />
            <div className="dash-skel-grid" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {[...Array(4)].map((_, i) => (
                    <div key={i} style={{ height: 110, borderRadius: 2, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', animation: 'pulse 1.5s infinite' }} />
                ))}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                {[...Array(2)].map((_, i) => (
                    <div key={i} style={{ height: 220, borderRadius: 2, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', animation: 'pulse 1.5s infinite' }} />
                ))}
            </div>
            <style>{`
                @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
                @media (max-width: 640px) { .dash-skel-grid { grid-template-columns: repeat(2, 1fr) !important; } }
            `}</style>
        </div>
    );
}

export function DashboardEmpty({ fullName }: { fullName: string }) {
    return (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, fontFamily: 'var(--font-sans)' }}>
            {/* Header */}
            <div style={card({ padding: '20px 24px' })}>
                <h1 style={{ fontSize: 22, fontWeight: 700, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                    Welcome, <span style={{ color: 'var(--accent-primary)' }}>{fullName || 'operator'}</span>
                </h1>
                <p style={{ fontSize: 12, color: 'var(--text-muted)', margin: 0 }}>
                    Your security score will appear here once you run your first scan.
                </p>
            </div>

            {/* Primary CTA */}
            <div style={card({
                padding: '24px',
                borderColor: 'var(--accent-border)',
                backgroundColor: 'var(--accent-subtle)',
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', gap: 20, flexWrap: 'wrap',
            })}>
                <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6 }}>
                        Add your first target
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6 }}>
                        A target is a domain, IP, or CIDR range you want to monitor.
                        Once added, run a scan to see your security score.
                    </div>
                </div>
                <Link href="/dashboard/targets" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '10px 20px', fontSize: 12, fontWeight: 600,
                    color: 'var(--text-inverse)', backgroundColor: 'var(--accent-primary)',
                    border: '1px solid var(--accent-primary)', borderRadius: 'var(--radius-sm)',
                    textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
                }}>
                    Add target →
                </Link>
            </div>

            {/* Secondary options */}
            <div className="dash-empty-grid" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Link href="/dashboard/scans/new" style={card({
                    padding: '16px 20px', textDecoration: 'none', display: 'block',
                })}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-primary)', marginBottom: 4 }}>
                        Run a quick scan
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Scan without saving a target first
                    </div>
                </Link>
                <Link href="/dashboard/scheduled-scans/new" style={card({
                    padding: '16px 20px', textDecoration: 'none', display: 'block',
                })}>
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--text-secondary)', marginBottom: 4 }}>
                        Schedule a scan
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                        Set up recurring automated scans
                    </div>
                </Link>
            </div>

            <style>{`
                @keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }
                @media (max-width: 479px) { .dash-empty-grid { grid-template-columns: 1fr !important; } }
            `}</style>
        </div>
    );
}