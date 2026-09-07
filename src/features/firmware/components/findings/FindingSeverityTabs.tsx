'use client';

import React from 'react';
import { Key } from 'lucide-react';

export type SeverityFilterType = 'ALL' | 'CRITICAL' | 'HIGH' | 'MEDIUM' | 'LOW' | 'SECRETS';

export interface SeverityCounts {
  all: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  secrets: number;
}

interface FindingSeverityTabsProps {
  severityFilter: SeverityFilterType;
  counts: SeverityCounts;
  onSelectSeverity: (sev: SeverityFilterType) => void;
}

export function FindingSeverityTabs({
  severityFilter,
  counts,
  onSelectSeverity,
}: FindingSeverityTabsProps) {
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      <button
        type="button"
        onClick={() => onSelectSeverity('ALL')}
        className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
          severityFilter === 'ALL'
            ? 'bg-indigo-500 text-white shadow-xs shadow-indigo-500/25'
            : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)]'
        }`}
      >
        All ({counts.all})
      </button>

      {counts.critical > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('CRITICAL')}
          className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'CRITICAL'
              ? 'bg-rose-500 text-white shadow-xs shadow-rose-500/25'
              : 'text-rose-400 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-500/20'
          }`}
        >
          Critical ({counts.critical})
        </button>
      )}

      {counts.high > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('HIGH')}
          className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'HIGH'
              ? 'bg-orange-500 text-white shadow-xs shadow-orange-500/25'
              : 'text-orange-400 bg-orange-500/10 hover:bg-orange-500/20 border border-orange-500/20'
          }`}
        >
          High ({counts.high})
        </button>
      )}

      {counts.medium > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('MEDIUM')}
          className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'MEDIUM'
              ? 'bg-amber-500 text-slate-950 shadow-xs'
              : 'text-amber-400 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20'
          }`}
        >
          Medium ({counts.medium})
        </button>
      )}

      {counts.secrets > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('SECRETS')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'SECRETS'
              ? 'bg-pink-600 text-white shadow-xs shadow-pink-600/25'
              : 'text-pink-400 bg-pink-500/10 hover:bg-pink-500/20 border border-pink-500/20'
          }`}
        >
          <Key size={13} strokeWidth={2.4} />
          <span>Secrets ({counts.secrets})</span>
        </button>
      )}
    </div>
  );
}
