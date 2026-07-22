'use client';
// src/components/investigation/primitives.tsx
// Shared low-level display primitives used across investigation views.

import React from 'react';

// ── MetadataRow ───────────────────────────────────────────────────────────────
// Label-left / value-right row with a subtle bottom divider.
// Used in TechMetadata (DrawerDetail) and Risk Identifiers (DetailRight).

interface MetadataRowProps {
    label:    string;
    children: React.ReactNode;
    isLast?:  boolean;
}

export function MetadataRow({ label, children, isLast = false }: MetadataRowProps) {
    return (
        <div style={{
            display:        'flex',
            alignItems:     'flex-start',
            justifyContent: 'space-between',
            gap:            10,
            padding:        '7px 0',
            borderBottom:   isLast ? 'none' : '1px solid var(--border-subtle)',
        }}>
            <span style={{
                fontSize:      10,
                fontWeight:    600,
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
                color:         'var(--text-muted)',
                flexShrink:    0,
                paddingTop:    2,
            }}>
                {label}
            </span>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                {children}
            </div>
        </div>
    );
}
