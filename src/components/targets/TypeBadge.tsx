// src/components/targets/TypeBadge.tsx
import React from 'react';

const TYPE_LABEL: Record<string, string> = {
    domain:    'Domain',
    subdomain: 'Subdomain',
    ip:        'IP',
    ipv6:      'IPv6',
    url:       'URL',
    cidr:      'CIDR',
};

interface TypeBadgeProps {
    type:   string;
    size?:  'sm' | 'md';
}

export default function TypeBadge({ type, size = 'sm' }: TypeBadgeProps) {
    const label = TYPE_LABEL[type] ?? type;

    // Plain text, no box: a quiet label that reads as metadata next to the hostname.
    return (
        <span style={{
            fontFamily:    'var(--font-sans)',
            fontSize:      size === 'md' ? 11.5 : 10,
            fontWeight:    500,
            letterSpacing: '0.01em',
            color:         'var(--text-muted)',
            whiteSpace:    'nowrap',
            flexShrink:    0,
        }}>
            {label}
        </span>
    );
}
