'use client';
// src/features/scans/components/SubfinderNmapBanner.tsx

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

interface Props {
    subdomains: string[];
    target:     string;
    onDismiss:  () => void;
    onScan:     () => void;
}

export default function SubfinderNmapBanner({ subdomains, target, onDismiss, onScan }: Props) {
    return (
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '14px 20px', borderRadius: '2px', backgroundColor: 'var(--accent-dim)', border: '1px solid var(--accent-border)', ...mono, flexWrap: 'wrap' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <span style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: 'var(--accent)', flexShrink: 0, boxShadow: '0 0 0 4px color-mix(in srgb, var(--accent) 20%, transparent)' }} />
                <div>
                    <p style={{ fontSize: 12, fontWeight: 700, color: 'var(--accent)', margin: 0 }}>
                        Subfinder discovered {subdomains.length} subdomain{subdomains.length !== 1 ? 's' : ''}
                    </p>
                    <p style={{ fontSize: 11, color: 'var(--text-muted)', margin: 0 }}>
                        Run Nmap against all discovered subdomains on{' '}
                        <span style={{ color: 'var(--text-secondary)' }}>{target}</span>
                    </p>
                </div>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexShrink: 0 }}>
                <button onClick={onScan}
                    style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '6px 14px', fontSize: 11, fontWeight: 700, borderRadius: '2px', cursor: 'pointer', color: 'var(--accent)', backgroundColor: 'var(--bg-card)', border: '1px solid var(--accent-border)', ...mono }}>
                    ▶ Scan with Nmap
                </button>
                <button onClick={onDismiss}
                    style={{ width: 28, height: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', borderRadius: '2px', cursor: 'pointer', fontSize: 11, color: 'var(--text-faint)', backgroundColor: 'transparent', border: '1px solid var(--accent-border)', ...mono }}>
                    ✕
                </button>
            </div>
        </div>
    );
}