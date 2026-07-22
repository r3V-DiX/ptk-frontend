'use client';
// src/components/ui/ptk/cards/MetricCard.tsx
// Stat/KPI card with a large value, label, and optional delta trend.

import React from 'react';

type Delta = 'up' | 'down' | 'flat';

interface MetricCardProps {
  label: string;
  value: React.ReactNode;
  delta?: number;
  deltaLabel?: string;
  deltaSentiment?: Delta;
  footer?: React.ReactNode;
  className?: string;
}

const DELTA_ICON: Record<Delta, string> = {
  up:   '↑',
  down: '↓',
  flat: '→',
};

export function MetricCard({
  label,
  value,
  delta,
  deltaLabel,
  deltaSentiment = 'flat',
  footer,
  className = '',
}: MetricCardProps) {
  return (
    <div className={['ptk-metric-card', className].filter(Boolean).join(' ')}>
      <p className="ptk-metric-card__label">{label}</p>
      <p className="ptk-metric-card__value">{value}</p>
      {(delta !== undefined || deltaLabel) && (
        <span className={`ptk-metric-card__delta ptk-metric-card__delta--${deltaSentiment}`}>
          {DELTA_ICON[deltaSentiment]}
          {delta !== undefined && ` ${Math.abs(delta)}%`}
          {deltaLabel && ` ${deltaLabel}`}
        </span>
      )}
      {footer && (
        <div style={{ marginTop: 10, fontSize: 'var(--text-xs)', color: 'var(--text-muted)' }}>
          {footer}
        </div>
      )}
    </div>
  );
}
