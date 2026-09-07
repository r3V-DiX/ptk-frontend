'use client';

import React from 'react';
import { Flame } from 'lucide-react';
import type { MitigationStats } from './mitigationUtils';

interface MitigationsKpiStatsProps {
  stats: MitigationStats;
}

export function MitigationsKpiStats({ stats }: MitigationsKpiStatsProps) {
  if (stats.total === 0) return null;

  return (
    <div className="px-5 py-3 border-b border-[var(--border-subtle)] bg-[var(--bg-elevated)]/40 grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono">
      <div className="flex items-center gap-2">
        <span className="text-[var(--text-muted)]">Stack Canaries:</span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          {stats.canaryPass}/{stats.total} ({stats.total ? Math.round((stats.canaryPass / stats.total) * 100) : 0}%)
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[var(--text-muted)]">NX / DEP:</span>
        <span className="font-bold text-emerald-600 dark:text-emerald-400">
          {stats.nxPass}/{stats.total} ({stats.total ? Math.round((stats.nxPass / stats.total) * 100) : 0}%)
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[var(--text-muted)]">PIE (ASLR):</span>
        <span className="font-bold text-indigo-600 dark:text-indigo-400">
          {stats.piePass}/{stats.total} ({stats.total ? Math.round((stats.piePass / stats.total) * 100) : 0}%)
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[var(--text-muted)]">Dangerous Calls:</span>
        <span className="font-bold text-rose-600 dark:text-rose-400 flex items-center gap-1">
          <Flame size={13} className="text-rose-500" />
          {stats.totalUnsafeCalls} calls in {stats.binariesWithUnsafeCalls} binaries
        </span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-[var(--text-muted)]">Fully Hardened:</span>
        <span className="font-bold text-indigo-600 dark:text-indigo-400">
          {stats.fullHardened}/{stats.total}
        </span>
      </div>
    </div>
  );
}
