'use client';
// src/app/dashboard/scans/bulk/[id]/bulk-scan-severity-cards.tsx
// Authoritative Pentoolkit V2 Vulnerability Severity Breakdown

import React from 'react';
import { Filter } from 'lucide-react';
import type { Finding } from '@/features/findings/services/findings.service';

const SEVERITY_CONFIG = [
  {
    id: 'critical',
    label: 'Critical',
    sub: 'Immediate action required',
    colorText: 'text-rose-400',
    colorBg: 'bg-rose-500/10',
    colorBorder: 'border-rose-500/30',
    activeRing: 'ring-2 ring-rose-500/60 bg-rose-500/15 border-rose-500/50',
    dotColor: 'bg-rose-500 shadow-sm shadow-rose-500/50',
  },
  {
    id: 'high',
    label: 'High',
    sub: 'Urgent security risks',
    colorText: 'text-orange-400',
    colorBg: 'bg-orange-500/10',
    colorBorder: 'border-orange-500/30',
    activeRing: 'ring-2 ring-orange-500/60 bg-orange-500/15 border-orange-500/50',
    dotColor: 'bg-orange-500 shadow-sm shadow-orange-500/50',
  },
  {
    id: 'medium',
    label: 'Medium',
    sub: 'Moderate impact flaws',
    colorText: 'text-amber-400',
    colorBg: 'bg-amber-500/10',
    colorBorder: 'border-amber-500/30',
    activeRing: 'ring-2 ring-amber-500/60 bg-amber-500/15 border-amber-500/50',
    dotColor: 'bg-amber-500 shadow-sm shadow-amber-500/50',
  },
  {
    id: 'low',
    label: 'Low',
    sub: 'Low severity issues',
    colorText: 'text-sky-400',
    colorBg: 'bg-sky-500/10',
    colorBorder: 'border-sky-500/30',
    activeRing: 'ring-2 ring-sky-500/60 bg-sky-500/15 border-sky-500/50',
    dotColor: 'bg-sky-400 shadow-sm shadow-sky-400/50',
  },
  {
    id: 'info',
    label: 'Info',
    sub: 'Security telemetry & notes',
    colorText: 'text-[var(--text-secondary)]',
    colorBg: 'bg-[var(--bg-elevated)]',
    colorBorder: 'border-[var(--border-default)]',
    activeRing: 'ring-2 ring-indigo-500/60 bg-indigo-500/10 border-indigo-500/40',
    dotColor: 'bg-[var(--text-muted)]',
  },
] as const;

interface BulkScanSeverityCardsProps {
  findings: Finding[];
  severityFilter: string;
  onSeverityFilter: (sev: string) => void;
}

export function BulkScanSeverityCards({
  findings,
  severityFilter,
  onSeverityFilter,
}: BulkScanSeverityCardsProps) {
  const counts = findings.reduce((acc, f) => {
    const s = f.severity?.toLowerCase() || 'info';
    acc[s] = (acc[s] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  return (
    <section aria-labelledby="severity-breakdown-title" className="space-y-4">
      <div className="flex items-center justify-between px-0.5">
        <h2
          id="severity-breakdown-title"
          className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0 flex items-center gap-2"
        >
          <span className="size-2 rounded-full bg-rose-500" />
          Vulnerability Severity Distribution
        </h2>
        {severityFilter !== 'all' && (
          <button
            type="button"
            onClick={() => onSeverityFilter('all')}
            className="text-xs sm:text-sm font-semibold text-indigo-400 hover:text-indigo-300 transition-colors flex items-center gap-1.5 cursor-pointer bg-none border-none p-0"
          >
            <Filter size={13} />
            <span>Reset filter ({severityFilter})</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-4">
        {SEVERITY_CONFIG.map((cfg) => {
          const count = counts[cfg.id] ?? 0;
          const isActive = severityFilter === cfg.id;

          return (
            <button
              key={cfg.id}
              type="button"
              onClick={() => onSeverityFilter(isActive ? 'all' : cfg.id)}
              className={`p-5 rounded-2xl border text-left flex flex-col justify-between space-y-3.5 transition-all cursor-pointer shadow-2xs ${
                isActive
                  ? cfg.activeRing
                  : `${cfg.colorBg} ${cfg.colorBorder} hover:scale-[1.02] hover:shadow-xs`
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <span className="flex items-center gap-2 text-xs sm:text-[13px] font-bold uppercase tracking-wider text-[var(--text-primary)]">
                  <span className={`size-2.5 rounded-full ${cfg.dotColor}`} />
                  {cfg.label}
                </span>
                {isActive && (
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-[var(--bg-card)] border border-[var(--border-default)] text-indigo-400">
                    ACTIVE
                  </span>
                )}
              </div>

              <div>
                <div className={`text-3xl sm:text-[36px] font-black tracking-tight ${cfg.colorText} tabular-nums`}>
                  {count}
                </div>
                <p className="text-xs text-[var(--text-muted)] mt-1.5 m-0 truncate">
                  {cfg.sub}
                </p>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
}
