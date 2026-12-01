'use client';

/**
 * Badge primitives — severity and finding-status badges.
 * Single source of truth. Never redefine these locally.
 *
 * Usage:
 *   import { SeverityBadge, FindingStatusBadge } from '@/lib/ui/Badge';
 *
 * Scan / run / report lifecycle statuses live in '@/components/ui/status/StatusBadge'.
 */

import React from 'react';
import { getSeverityConfig } from '@/lib/utils/severity';

// ─── SeverityBadge ────────────────────────────────────────────────────────────

interface SeverityBadgeProps {
  severity: string;
  showDot?: boolean;
  size?: 'sm' | 'md';
  className?: string;
}

export function SeverityBadge({
  severity,
  showDot = true,
  size = 'md',
  className,
}: SeverityBadgeProps) {
  const cfg      = getSeverityConfig(severity);
  const padding  = size === 'sm' ? '2px 7px'        : '3px 9px';
  const fontSize = size === 'sm' ? 'var(--text-xs)' : 'var(--text-sm)';
  const dotSize  = size === 'sm' ? '5px'            : '6px';

  return (
    <span
      className={className}
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        gap:           '5px',
        padding,
        fontSize,
        fontWeight:    500,
        fontFamily:    'var(--font-sans)',
        lineHeight:    1,
        color:         cfg.color,
        background:    cfg.bg,
        border:        `1px solid ${cfg.border}`,
        borderRadius:  'var(--radius-pill)',
        whiteSpace:    'nowrap',
        letterSpacing: '0.01em',
      }}
    >
      {showDot && (
        <span style={{ width: dotSize, height: dotSize, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
      )}
      {cfg.label}
    </span>
  );
}

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
  className?: string;
}

// ─── FindingStatusBadge ────────────────────────────────────────────────────────

const FINDING_STATUS: Record<string, { label: string; color: string; bg: string; border: string }> = {
  open:           { label: 'Open',           color: 'var(--text-secondary)', bg: 'var(--bg-elevated)',        border: 'var(--border-default)' },
  fixed:          { label: 'Fixed',          color: 'var(--status-success)', bg: 'var(--status-success-bg)',  border: 'var(--success-border)' },
  accepted_risk:  { label: 'Accepted',       color: 'var(--sev-low-text)',   bg: 'var(--sev-low-bg)',         border: 'var(--sev-low-border)' },
  false_positive: { label: 'False Positive', color: 'var(--text-muted)',     bg: 'var(--bg-elevated)',        border: 'var(--border-default)' },
};

export function FindingStatusBadge({ status, size = 'md', className }: StatusBadgeProps) {
  const c        = FINDING_STATUS[status?.toLowerCase()] ?? FINDING_STATUS.open;
  const padding  = size === 'sm' ? '2px 7px'  : '3px 9px';
  const fontSize = size === 'sm' ? 'var(--text-xs)' : 'var(--text-sm)';

  return (
    <span
      className={className}
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        gap:           '5px',
        padding,
        fontSize,
        fontWeight:    500,
        fontFamily:    'var(--font-sans)',
        lineHeight:    1,
        color:         c.color,
        background:    c.bg,
        border:        `1px solid ${c.border}`,
        borderRadius:  'var(--radius-pill)',
        whiteSpace:    'nowrap',
      }}
    >
      <span style={{ width: '5px', height: '5px', borderRadius: '50%', background: c.color, flexShrink: 0 }} />
      {c.label}
    </span>
  );
}

// ─── SeverityDot ──────────────────────────────────────────────────────────────

export function SeverityDot({ severity, size = 8 }: { severity: string; size?: number }) {
  const cfg = getSeverityConfig(severity);
  return (
    <span style={{ display: 'inline-block', width: size, height: size, borderRadius: '50%', background: cfg.dot, flexShrink: 0 }} />
  );
}
