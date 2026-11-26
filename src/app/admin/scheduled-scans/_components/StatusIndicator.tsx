import React from 'react';

export interface StatusIndicatorProps {
  status: 'healthy' | 'warning' | 'critical' | 'offline' | 'active' | 'paused' | string;
}

export function StatusIndicator({ status }: StatusIndicatorProps) {
  const s = (status || '').toLowerCase();

  if (s === 'healthy' || s === 'active') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
        <span className="size-2 rounded-full bg-emerald-500 shadow-xs shadow-emerald-500/50" />
        {s === 'active' ? 'Fleet Active' : 'Healthy'}
      </span>
    );
  }

  if (s === 'warning' || s === 'paused' || s === 'degraded') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-300 shadow-2xs">
        <span className="size-2 rounded-full bg-amber-500 shadow-xs shadow-amber-500/50" />
        {s === 'paused' ? 'Emergency Paused' : 'Warning'}
      </span>
    );
  }

  if (s === 'critical' || s === 'failed') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200 shadow-2xs animate-pulse">
        <span className="size-2 rounded-full bg-rose-500 shadow-xs shadow-rose-500/50" />
        Critical
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--bg-elevated)] text-[var(--text-muted)] border border-[var(--border-subtle)]">
      <span className="size-2 rounded-full bg-[var(--text-muted)]" />
      {status ? status.toUpperCase() : 'UNKNOWN'}
    </span>
  );
}
