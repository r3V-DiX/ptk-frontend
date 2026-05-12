'use client';
// src/features/dashboard/components/DashboardSkeleton.tsx

import Link from 'next/link';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };
const card = (extra?: React.CSSProperties): React.CSSProperties => ({
    border: '1px solid var(--border-default)',
    backgroundColor: 'var(--bg-card)',
    borderRadius: '3px',
    ...extra,
});

export function DashboardSkeleton() {
    return (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, ...mono }}>
            <div style={{ height: 100, borderRadius: 2, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', animation: 'pulse 1.5s infinite' }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
                {[...Array(4)].map((_, i) => (
                    <div key={i} style={{ height: 110, borderRadius: 2, backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-default)', animation: 'pulse 1.5s infinite' }} />
                ))}
            </div>
            <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
    );
}

export function DashboardEmpty({ fullName }: { fullName: string }) {
    return (
        <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16, ...mono }}>
            {/* Header */}
            <div style={card({ padding: '20px 24px' })}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                    <span style={{ fontSize: 11, color: 'var(--accent)' }}>$</span>
                    <span style={{ fontSize: 11, color: 'var(--text-faint)', letterSpacing: '0.06em' }}>pentoolkit --dashboard</span>
                </div>
                <h1 style={{ fontSize: 22, fontWeight: 800, color: 'var(--text-primary)', margin: '0 0 6px' }}>
                    Welcome, <span style={{ color: 'var(--accent)' }}>{fullName || 'operator'}</span>
                </h1>
                <p style={{ fontSize: 12, color: 'var(--text-faint)', margin: 0 }}>
                    Your security score will appear here once you run your first scan.
                </p>
            </div>

            {/* Primary CTA */}
            <div style={card({
                padding: '28px 28px',
                borderColor: 'var(--accent-border)',
                backgroundColor: 'color-mix(in srgb, var(--accent) 4%, var(--bg-card))',
                display: 'flex', alignItems: 'center',
                justifyContent: 'space-between', gap: 24, flexWrap: 'wrap',
            })}>
                <div>
                    <div style={{ fontSize: 14, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 6, ...mono }}>
                        Add your first target
                    </div>
                    <div style={{ fontSize: 12, color: 'var(--text-faint)', lineHeight: 1.6, ...mono }}>
                        A target is a domain, IP, or CIDR range you want to monitor.
                        Once added, run a scan to see your security score.
                    </div>
                </div>
                <Link href="/dashboard/targets" style={{
                    display: 'inline-flex', alignItems: 'center', gap: 6,
                    padding: '10px 24px', fontSize: 12, fontWeight: 700,
                    color: 'var(--bg-base)', backgroundColor: 'var(--accent)',
                    border: '1px solid var(--accent)', borderRadius: '2px',
                    textDecoration: 'none', whiteSpace: 'nowrap', ...mono,
                }}>
                    ◎ Add target →
                </Link>
            </div>

            {/* Secondary options */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
                <Link href="/dashboard/scans/new" style={card({
                    padding: '16px 20px', textDecoration: 'none', display: 'block',
                })}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', marginBottom: 4, ...mono }}>
                        ▶ Run a quick scan
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)', ...mono }}>
                        Scan without saving a target first
                    </div>
                </Link>
                <Link href="/dashboard/scheduled-scans/new" style={card({
                    padding: '16px 20px', textDecoration: 'none', display: 'block',
                })}>
                    <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-secondary)', marginBottom: 4, ...mono }}>
                        ⏱ Schedule a scan
                    </div>
                    <div style={{ fontSize: 11, color: 'var(--text-faint)', ...mono }}>
                        Set up recurring automated scans
                    </div>
                </Link>
            </div>

            <style>{`@keyframes pulse { 0%,100%{opacity:1} 50%{opacity:0.5} }`}</style>
        </div>
    );
}