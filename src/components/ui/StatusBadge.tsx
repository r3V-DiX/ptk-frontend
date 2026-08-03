// Path: src/components/ui/StatusBadge.tsx
// Shared primitive — used in dashboard, scans, targets pages

import React from 'react';

type Status = 'completed' | 'running' | 'failed' | 'queued' | string;

interface StatusBadgeProps {
  status: Status;
}

const STATUS_CONFIG: Record<string, { color: string; bg: string; border: string; label: string }> = {
  completed: {
    color:  'var(--status-success)',
    bg:     'var(--status-success-bg)',
    border: 'var(--success-border)',
    label:  'Complete',
  },
  running: {
    color:  'var(--status-warning)',
    bg:     'var(--status-warning-bg)',
    border: 'var(--warning-border)',
    label:  'Running',
  },
  failed: {
    color:  'var(--status-error)',
    bg:     'var(--status-error-bg)',
    border: 'var(--danger-border)',
    label:  'Failed',
  },
  queued: {
    color:  'var(--status-neutral)',
    bg:     'var(--status-neutral-bg)',
    border: 'var(--border-default)',
    label:  'Queued',
  },
  timeout: {
    color:  'var(--status-error)',
    bg:     'var(--status-error-bg)',
    border: 'var(--danger-border)',
    label:  'Timeout',
  },
  cancelled: {
    color:  'var(--status-neutral)',
    bg:     'var(--status-neutral-bg)',
    border: 'var(--border-default)',
    label:  'Cancelled',
  },
  initializing: {
    color:  'var(--status-neutral)',
    bg:     'var(--status-neutral-bg)',
    border: 'var(--border-default)',
    label:  'Initializing',
  },
  cancelling: {
    color:  'var(--status-neutral)',
    bg:     'var(--status-neutral-bg)',
    border: 'var(--border-default)',
    label:  'Cancelling',
  },
};

export default function StatusBadge({ status }: StatusBadgeProps) {
  const c = STATUS_CONFIG[status] ?? STATUS_CONFIG.queued;
  return (
    <span
      style={{
        display:         'inline-flex',
        alignItems:      'center',
        gap:             6,
        fontSize:        11,
        fontFamily:      'var(--font-sans)',
        fontWeight:      500,
        borderRadius:    'var(--radius-sm)',
        padding:         '2px 8px',
        flexShrink:      0,
        color:           c.color,
        backgroundColor: c.bg,
        border:          `1px solid ${c.border}`,
        whiteSpace:      'nowrap',
      }}
    >
      <span
        style={{
          width:           6,
          height:          6,
          borderRadius:    '50%',
          flexShrink:      0,
          backgroundColor: c.color,
        }}
      />
      {c.label}
    </span>
  );
}
