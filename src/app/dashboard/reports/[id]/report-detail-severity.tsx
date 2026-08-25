'use client';
// src/app/dashboard/reports/[id]/report-detail-severity.tsx
// Authoritative Pentoolkit V2 Report Detail Severity Strip

import React from 'react';
import { SEVERITY_ORDER, SEVERITY_CFG } from './report-components';
import type { SeveritySummary } from '@/features/reports/types';

interface ReportDetailSeverityProps {
  severityCounts: SeveritySummary | Record<string, number> | undefined;
  severityFilter: string;
  onSelectSeverity: (sev: string) => void;
}

export function ReportDetailSeverity({
  severityCounts,
  severityFilter,
  onSelectSeverity,
}: ReportDetailSeverityProps) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 sm:gap-4">
      {SEVERITY_ORDER.map((sev) => {
        const count = severityCounts?.[sev] ?? 0;
        const cfg = SEVERITY_CFG[sev];
        const active = severityFilter === sev;

        return (
          <button
            key={sev}
            type="button"
            onClick={() => onSelectSeverity(active ? 'all' : sev)}
            className={`p-4 sm:p-5 rounded-2xl border text-center transition-all cursor-pointer shadow-xs flex flex-col items-center justify-between ${
              active
                ? 'border-current shadow-md'
                : 'bg-[var(--bg-card)] border-[var(--border-default)] hover:border-[var(--border-strong)]'
            }`}
            style={{
              backgroundColor: active ? cfg.bg : undefined,
              borderColor: active ? cfg.color : undefined,
            }}
          >
            <div
              className="text-2xl sm:text-3xl font-black font-mono tracking-tight"
              style={{ color: count > 0 ? cfg.color : 'var(--text-muted)' }}
            >
              {count}
            </div>
            <div className="flex items-center gap-1.5 mt-2">
              <span
                className="size-2 rounded-full shrink-0"
                style={{ backgroundColor: cfg.color }}
              />
              <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {cfg.label}
              </span>
            </div>
          </button>
        );
      })}
    </div>
  );
}
