// src/components/findings/FindingSeverityBadge.tsx
// Severity badge component — uses canonical SEVERITY_CONFIG from lib/utils/severity.
// Never recreate severity styling inline — always use this component.

import React from 'react';
import { getSeverityConfig, normalizeSeverity } from '@/lib/utils/severity';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

interface FindingSeverityBadgeProps {
  severity: Severity | string;
  showDot?: boolean;   // default true
  size?: 'sm' | 'md';
  className?: string;
}

export function FindingSeverityBadge({
  severity,
  showDot = true,
  size = 'md',
  className = '',
}: FindingSeverityBadgeProps) {
  const config  = getSeverityConfig(severity);
  const padding  = size === 'sm' ? '2px 7px'  : '3px 9px';
  const fontSize = size === 'sm' ? 'var(--text-xs)' : 'var(--text-sm)';
  const dotSize  = size === 'sm' ? '5px' : '6px';

  return (
    <span
      className={className}
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        gap:           '5px',
        padding,
        fontSize,
        fontWeight:    'var(--font-medium)' as React.CSSProperties['fontWeight'],
        fontFamily:    'var(--font-sans)',
        lineHeight:    1,
        color:         config.color,
        background:    config.bg,
        border:        `1px solid ${config.border}`,
        borderRadius:  'var(--radius-pill)',
        whiteSpace:    'nowrap',
        letterSpacing: '0.01em',
      }}
    >
      {showDot && (
        <span
          style={{
            width:        dotSize,
            height:       dotSize,
            borderRadius: '50%',
            background:   config.dot,
            flexShrink:   0,
          }}
        />
      )}
      {config.label}
    </span>
  );
}

export function SeverityDot({
  severity,
  size = 8,
}: {
  severity: Severity | string;
  size?: number;
}) {
  const config = getSeverityConfig(severity);
  return (
    <span
      style={{
        display:      'inline-block',
        width:        size,
        height:       size,
        borderRadius: '50%',
        background:   config.dot,
        flexShrink:   0,
      }}
    />
  );
}

export default FindingSeverityBadge;
