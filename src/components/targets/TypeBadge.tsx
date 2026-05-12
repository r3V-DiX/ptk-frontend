// src/components/targets/TypeBadge.tsx
import React from 'react';

const TYPE_CONFIG: Record<string, { label: string; color: string }> = {
    domain:    { label: 'DOMAIN', color: 'var(--accent-primary)'  },
    subdomain: { label: 'SUB',    color: 'var(--sev-info-text)'   },
    ip:        { label: 'IP',     color: 'var(--sev-medium-text)' },
    ipv6:      { label: 'IPv6',   color: 'var(--sev-medium-text)' },
    url:       { label: 'URL',    color: 'var(--sev-low-text)'    },
    cidr:      { label: 'CIDR',   color: 'var(--sev-high-text)'   },
};

interface TypeBadgeProps {
    type:   string;
    size?:  'sm' | 'md';
}

export default function TypeBadge({ type, size = 'sm' }: TypeBadgeProps) {
    const cfg   = TYPE_CONFIG[type] ?? { label: type.toUpperCase(), color: 'var(--text-muted)' };
    const color = cfg.color;
    const fs    = size === 'md' ? 10 : 8;
    const px    = size === 'md' ? '3px 7px' : '2px 5px';

    return (
        <span style={{
            fontFamily:      'var(--font-sans)',
            fontSize:        fs,
            fontWeight:      700,
            padding:         px,
            borderRadius:    'var(--radius-sm)',
            letterSpacing:   '0.05em',
            color,
            backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
            border:          `1px solid color-mix(in srgb, ${color} 28%, transparent)`,
            whiteSpace:      'nowrap',
            flexShrink:      0,
        }}>
            {cfg.label}
        </span>
    );
}
