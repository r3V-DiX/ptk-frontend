// src/features/targets/components/SectionHeader.tsx

import React from 'react';

interface Props {
    label:   string;
    count:   number;
    accent?: string;
}

export default function SectionHeader({ label, count, accent }: Props) {
    return (
        <div style={{
            display: 'flex', alignItems: 'center', gap: 8,
            padding: '8px 20px',
            borderBottom: '1px solid var(--border-default)',
            backgroundColor: 'var(--bg-elevated)',
        }}>
            <span style={{
                fontSize: 9, fontWeight: 700, letterSpacing: '0.08em',
                textTransform: 'uppercase',
                color: accent ?? 'var(--text-faint)', fontFamily: 'var(--font-sans)',
            }}>
                {label}
            </span>
            <span style={{
                fontSize: 9, fontWeight: 700, padding: '1px 5px', borderRadius: 'var(--radius-sm)',
                color: accent ?? 'var(--text-faint)',
                backgroundColor: accent ? `color-mix(in srgb, ${accent} 12%, transparent)` : 'var(--bg-primary)',
                border: `1px solid ${accent ? `color-mix(in srgb, ${accent} 25%, transparent)` : 'var(--border-subtle)'}`,
                fontFamily: 'var(--font-sans)',
            }}>
                {count}
            </span>
        </div>
    );
}
