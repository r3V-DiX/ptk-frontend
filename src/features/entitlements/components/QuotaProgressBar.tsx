/**
 * src/features/entitlements/components/QuotaProgressBar.tsx
 *
 * Server-authoritative Quota consumption visualization.
 * Shows used / limit, Unlimited state, and 80%/95%/100% threshold indicators.
 */

import React from 'react';
import type { QuotaItem } from '@/types/entitlements.types';

interface QuotaProgressBarProps {
  quota?: QuotaItem | null;
  label?: string;
  unit?: string;
  className?: string;
}

export function QuotaProgressBar({
  quota,
  label,
  unit = '',
  className = '',
}: QuotaProgressBarProps) {
  if (!quota) {
    return (
      <div className={`space-y-1 ${className}`}>
        {label && <div className="text-xs text-text-secondary font-medium">{label}</div>}
        <div className="h-1.5 w-full bg-bg-elevated rounded-full animate-pulse" />
      </div>
    );
  }

  const { used, limit, unlimited } = quota;

  if (unlimited || limit === null || limit <= 0) {
    return (
      <div className={`space-y-1.5 ${className}`}>
        <div className="flex items-center justify-between text-xs">
          {label && <span className="text-text-secondary font-medium">{label}</span>}
          <span className="text-text-muted font-mono">{used} {unit} (Unlimited)</span>
        </div>
        <div className="h-1.5 w-full bg-bg-elevated rounded-full overflow-hidden">
          <div className="h-full bg-primary/40 rounded-full w-full" />
        </div>
      </div>
    );
  }

  const pct = Math.min(100, Math.max(0, Math.round((used / limit) * 100)));
  const is100 = pct >= 100;
  const is95 = pct >= 95 && !is100;
  const is80 = pct >= 80 && pct < 95;

  let barColor = 'bg-primary';
  let statusText = '';
  let statusColor = 'text-text-muted';

  if (is100) {
    barColor = 'bg-rose-500';
    statusText = 'Limit reached';
    statusColor = 'text-rose-400 font-semibold';
  } else if (is95) {
    barColor = 'bg-rose-500';
    statusText = 'Almost at limit';
    statusColor = 'text-rose-400';
  } else if (is80) {
    barColor = 'bg-amber-500';
    statusText = 'Approaching limit';
    statusColor = 'text-amber-400';
  }

  return (
    <div className={`space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between text-xs">
        {label && <span className="text-text-secondary font-medium">{label}</span>}
        <div className="flex items-center gap-2">
          {statusText && <span className={`text-[11px] ${statusColor}`}>{statusText}</span>}
          <span className="text-text-muted font-mono tabular-nums">
            {used} / {limit} {unit}
          </span>
        </div>
      </div>
      <div className="h-1.5 w-full bg-bg-elevated rounded-full overflow-hidden">
        <div
          className={`h-full ${barColor} rounded-full transition-all duration-300`}
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  );
}
