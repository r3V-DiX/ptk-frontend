// Path: src/components/ui/SevPills.tsx
// Shared primitive — used in GroupedView.tsx, targets/[id]/page.tsx
// Renders severity count chips in the style: C3 H2 M1

import React from 'react';

const mono: React.CSSProperties = { fontFamily: "'JetBrains Mono', 'Fira Code', monospace" };

export interface BySeverity {
  critical?: number;
  high?:     number;
  medium?:   number;
  low?:      number;
  info?:     number;
}

interface SevPillsProps {
  bySeverity: BySeverity;
  /** Only show severities with count > 0. Default: true */
  hideZero?: boolean;
}

const SEV_CONFIG = [
  { key: 'critical' as const, label: 'C', color: 'var(--severity-critical)' },
  { key: 'high'     as const, label: 'H', color: 'var(--severity-high)'     },
  { key: 'medium'   as const, label: 'M', color: 'var(--severity-medium)'   },
  { key: 'low'      as const, label: 'L', color: 'var(--severity-low)'      },
  { key: 'info'     as const, label: 'I', color: 'var(--severity-info)'     },
];

export default function SevPills({ bySeverity, hideZero = true }: SevPillsProps) {
  const pills = SEV_CONFIG.filter(s => !hideZero || (bySeverity[s.key] ?? 0) > 0);

  if (pills.length === 0) return null;

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap' }}>
      {pills.map(({ key, label, color }) => {
        const count = bySeverity[key] ?? 0;
        return (
          <span
            key={key}
            style={{
              ...mono,
              fontSize:        9,
              fontWeight:      700,
              padding:         '1px 5px',
              borderRadius:    2,
              color,
              backgroundColor: `${color}18`,
              border:          `1px solid ${color}35`,
              whiteSpace:      'nowrap',
            }}
          >
            {label}{count}
          </span>
        );
      })}
    </div>
  );
}