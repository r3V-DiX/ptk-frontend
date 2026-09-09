'use client';

import React from 'react';
import { Key, Flame, Zap, ExternalLink } from 'lucide-react';

export type SeverityFilterType =
  | 'ALL'
  | 'CRITICAL'
  | 'HIGH'
  | 'MEDIUM'
  | 'LOW'
  | 'SECRETS'
  | 'CISA_KEV'
  | 'HIGH_EPSS'
  | 'HAS_POC';

export interface SeverityCounts {
  all: number;
  critical: number;
  high: number;
  medium: number;
  low: number;
  secrets: number;
  cisaKev?: number;
  highEpss?: number;
  hasPoc?: number;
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

      {/* Threat Intel / Active Exploit Quick Filters */}
      {(counts.cisaKev || 0) > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('CISA_KEV')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'CISA_KEV'
              ? 'bg-rose-600 text-white shadow-xs shadow-rose-600/30'
              : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25'
          }`}
          title="Filter findings listed in CISA Known Exploited Vulnerabilities catalog"
        >
          <Flame size={13} className="text-rose-600 dark:text-rose-400" />
          <span>CISA KEV ({counts.cisaKev})</span>
        </button>
      )}

      {(counts.highEpss || 0) > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('HIGH_EPSS')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'HIGH_EPSS'
              ? 'bg-amber-600 text-white shadow-xs shadow-amber-600/30'
              : 'text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/25'
          }`}
          title="Filter findings with EPSS exploit probability ≥ 50%"
        >
          <Zap size={13} className="text-amber-600 dark:text-amber-400" />
          <span>High EPSS ({counts.highEpss})</span>
        </button>
      )}

      {(counts.hasPoc || 0) > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('HAS_POC')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'HAS_POC'
              ? 'bg-purple-600 text-white shadow-xs shadow-purple-600/30'
              : 'text-purple-700 dark:text-purple-400 bg-purple-50 dark:bg-purple-500/10 hover:bg-purple-100 dark:hover:bg-purple-500/20 border border-purple-200 dark:border-purple-500/25'
          }`}
          title="Filter findings with verified public exploit PoC"
        >
          <ExternalLink size={13} className="text-purple-600 dark:text-purple-400" />
          <span>Public PoC ({counts.hasPoc})</span>
        </button>
      )}

      {counts.critical > 0 && (
        <button
          type="button"
          onClick={() => onSelectSeverity('CRITICAL')}
          className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-all cursor-pointer ${
            severityFilter === 'CRITICAL'
              ? 'bg-rose-600 text-white shadow-xs shadow-rose-600/30'
              : 'text-rose-700 dark:text-rose-400 bg-rose-50 dark:bg-rose-500/10 hover:bg-rose-100 dark:hover:bg-rose-500/20 border border-rose-200 dark:border-rose-500/25'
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
              ? 'bg-orange-600 text-white shadow-xs shadow-orange-600/30'
              : 'text-orange-700 dark:text-orange-400 bg-orange-50 dark:bg-orange-500/10 hover:bg-orange-100 dark:hover:bg-orange-500/20 border border-orange-200 dark:border-orange-500/25'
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
              ? 'bg-amber-500 text-slate-950 shadow-xs font-black'
              : 'text-amber-800 dark:text-amber-400 bg-amber-50 dark:bg-amber-500/10 hover:bg-amber-100 dark:hover:bg-amber-500/20 border border-amber-200 dark:border-amber-500/25'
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
              ? 'bg-pink-600 text-white shadow-xs shadow-pink-600/30'
              : 'text-pink-700 dark:text-pink-400 bg-pink-50 dark:bg-pink-500/10 hover:bg-pink-100 dark:hover:bg-pink-500/20 border border-pink-200 dark:border-pink-500/25'
          }`}
        >
          <Key size={13} strokeWidth={2.4} />
          <span>Secrets ({counts.secrets})</span>
        </button>
      )}
    </div>
  );
}
