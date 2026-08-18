'use client';
// src/features/scans/components/ScanRowParts.tsx
// Shared presentational atoms for ScanRow — split out to keep ScanRow under 350 lines.

import React from 'react';
import { mono } from './scans-shared';

export const SEV_DOTS = [
    { key: 'critical', dot: 'var(--sev-critical-dot)', text: 'var(--sev-critical-text)' },
    { key: 'high',     dot: 'var(--sev-high-dot)',     text: 'var(--sev-high-text)'     },
    { key: 'medium',   dot: 'var(--sev-medium-dot)',   text: 'var(--sev-medium-text)'   },
    { key: 'low',      dot: 'var(--sev-low-dot)',      text: 'var(--sev-low-text)'      },
    { key: 'info',     dot: 'var(--sev-info-dot)',     text: 'var(--sev-info-text)'     },
] as const;

import { getToolDisplayName } from '@/lib/config/tools';

export function ToolPill({ name }: { name: string }) {
    const displayName = getToolDisplayName(name);
    return (
        <span style={{
            padding: '3px 8px', fontSize: 11, fontWeight: 600,
            color: 'var(--text-secondary)',
            backgroundColor: 'var(--bg-elevated)',
            border: '1px solid var(--border-default)',
            borderRadius: 'var(--radius-sm)',
            whiteSpace: 'nowrap',
        }}>
            {displayName}
        </span>
    );
}

// Renders severity breakdown: proportional mini-bar + colored dot counts.
// Falls back to a plain count number when no breakdown is available.
export function FindingsPills({ count, bySev }: { count: number; bySev?: Record<string, number> }) {
    if (count === 0) return <span style={{ color: 'var(--text-muted)', fontSize: 13 }}>—</span>;

    if (bySev) {
        const nonZero = SEV_DOTS.filter(s => (bySev[s.key] ?? 0) > 0);
        if (nonZero.length > 0) {
            return (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 5, minWidth: 0 }}>
                    {/* Proportional mini distribution bar */}
                    <div style={{ display: 'flex', height: 3, borderRadius: 2, overflow: 'hidden', gap: 1 }}>
                        {nonZero.map(s => (
                            <div
                                key={s.key}
                                style={{ flex: bySev[s.key] ?? 0, backgroundColor: s.dot }}
                            />
                        ))}
                    </div>
                    {/* Dot + count per severity */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, flexWrap: 'wrap' }}>
                        {nonZero.map(s => (
                            <span key={s.key} style={{
                                display: 'inline-flex', alignItems: 'center', gap: 4,
                                fontSize: 11, fontWeight: 600, color: s.text, ...mono,
                            }}>
                                <span style={{
                                    width: 6, height: 6, borderRadius: '50%',
                                    backgroundColor: s.dot, flexShrink: 0,
                                }} />
                                {bySev[s.key]}
                            </span>
                        ))}
                    </div>
                </div>
            );
        }
    }

    return <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--sev-critical-text)', ...mono }}>{count}</span>;
}
