'use client';
// src/app/dashboard/reports/[id]/report-detail-overview.tsx
// Authoritative Pentoolkit V2 Report Detail Overview Tab

import React from 'react';
import { SEVERITY_ORDER, SEVERITY_CFG, fmtDate } from './report-components';
import { getToolDisplayName } from '@/lib/config/tools';
import type { SeveritySummary } from '@/features/reports/types';

interface ReportDetailOverviewProps {
  scanId: string;
  target: string | undefined;
  status: string | undefined;
  startedAt: string | null | undefined;
  completedAt: string | null | undefined;
  totalFindings: number;
  severityCounts: SeveritySummary | Record<string, number> | undefined;
  findingsByTool: Record<string, any[]> | undefined;
}

export function ReportDetailOverview({
  scanId,
  target,
  status,
  startedAt,
  completedAt,
  totalFindings,
  severityCounts,
  findingsByTool,
}: ReportDetailOverviewProps) {
  return (
    <div className="space-y-5">
      {/* 1. Severity Distribution Bar */}
      {totalFindings > 0 && (
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
              Vulnerability Severity Distribution
            </h3>
            <span className="text-xs font-mono text-[var(--text-muted)]">
              {totalFindings} Total Discovered
            </span>
          </div>

          <div className="w-full h-3 rounded-full overflow-hidden bg-[var(--bg-elevated)] flex">
            {SEVERITY_ORDER.map((sev) => {
              const count = severityCounts?.[sev] ?? 0;
              const pct = totalFindings > 0 ? (count / totalFindings) * 100 : 0;
              if (pct === 0) return null;
              return (
                <div
                  key={sev}
                  style={{ width: `${pct}%`, backgroundColor: SEVERITY_CFG[sev].color }}
                  title={`${sev}: ${count} (${Math.round(pct)}%)`}
                />
              );
            })}
          </div>

          <div className="flex flex-wrap gap-4 pt-1">
            {SEVERITY_ORDER.map((sev) => {
              const count = severityCounts?.[sev] ?? 0;
              const cfg = SEVERITY_CFG[sev];
              return (
                <div key={sev} className="flex items-center gap-2">
                  <span
                    className="size-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cfg.color }}
                  />
                  <span className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    <span className="font-semibold">{cfg.label}:</span>{' '}
                    <span className="font-mono font-bold" style={{ color: count > 0 ? cfg.color : 'var(--text-muted)' }}>
                      {count}
                    </span>
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 2. Findings by Engine */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Findings by Engine
        </h3>
        {Object.keys(findingsByTool ?? {}).length === 0 ? (
          <p className="text-xs sm:text-sm text-[var(--text-muted)] m-0">
            No vulnerabilities detected across active scanners.
          </p>
        ) : (
          <div className="space-y-3">
            {Object.entries(findingsByTool ?? {}).map(([tool, tf]) => {
              const pct = totalFindings > 0 ? Math.round((tf.length / totalFindings) * 100) : 0;
              return (
                <div key={tool} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm font-medium">
                    <span className="font-semibold text-[var(--text-primary)]">
                      {getToolDisplayName(tool)}
                    </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">
                      {tf.length} finding{tf.length !== 1 ? 's' : ''} ({pct}%)
                    </span>
                  </div>
                  <div className="w-full h-2 rounded-full overflow-hidden bg-[var(--bg-elevated)]">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 3. Scan Specifications Grid */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-5 sm:p-6 shadow-xs space-y-4">
        <h3 className="text-xs sm:text-sm font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
          Execution Telemetry &amp; Metadata
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {[
            { label: 'Scan ID', value: scanId, isMono: true },
            { label: 'Target Host', value: target ?? '—', isMono: true },
            { label: 'Status', value: (status ?? '—').toUpperCase(), isMono: false },
            { label: 'Started', value: fmtDate(startedAt), isMono: false },
            { label: 'Completed', value: fmtDate(completedAt), isMono: false },
            { label: 'Total Findings', value: String(totalFindings), isMono: true },
          ].map(({ label, value, isMono }) => (
            <div
              key={label}
              className="p-3.5 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-subtle)] space-y-1"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {label}
              </div>
              <div className={`text-xs sm:text-sm font-semibold text-[var(--text-primary)] break-all ${isMono ? 'font-mono' : ''}`}>
                {value}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
