'use client';
// src/features/reports/components/ReportsAnalytics.tsx
// Authoritative Pentoolkit V2 Reports Analytics Components

import React from 'react';
import type { ReportsSummary, ReportsSummaryRange } from '../types';
import { SEVERITY_ORDER, SEVERITY_CFG } from '@/app/dashboard/reports/[id]/report-components';
import { ReportsTrendChart } from './ReportsTrendChart';

export interface ReportsAnalyticsProps {
  summary: ReportsSummary | undefined;
  isLoading: boolean;
  range: ReportsSummaryRange;
  onRangeChange: (range: ReportsSummaryRange) => void;
}

const RANGE_OPTIONS: { key: ReportsSummaryRange; label: string }[] = [
  { key: '7d', label: '7D' },
  { key: '30d', label: '30D' },
  { key: '90d', label: '90D' },
];

export function ReportsAnalytics({
  summary,
  isLoading,
  range,
  onRangeChange,
}: ReportsAnalyticsProps) {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs h-60 flex flex-col justify-between animate-pulse">
          <div className="h-4 w-32 bg-[var(--bg-elevated)] rounded-md" />
          <div className="h-36 w-full bg-[var(--bg-elevated)] rounded-md" />
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs h-60 flex flex-col justify-between animate-pulse">
          <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded-md" />
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-6 w-full bg-[var(--bg-elevated)] rounded-md" />
            ))}
          </div>
        </div>
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs h-60 flex flex-col justify-between animate-pulse">
          <div className="h-4 w-28 bg-[var(--bg-elevated)] rounded-md" />
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-5 w-full bg-[var(--bg-elevated)] rounded-md" />
            ))}
          </div>
        </div>
      </div>
    );
  }

  if (!summary) return null;

  const topTargets = summary.top_targets || [];
  const maxTargetFindings = Math.max(...topTargets.map((t) => t.findings), 1);

  const sevCounts = summary.severity || { critical: 0, high: 0, medium: 0, low: 0, info: 0 };
  const totalFindings = summary.total_findings || 0;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 sm:gap-4">
      {/* 1. Reports Over Time */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col justify-between min-h-[240px]">
        <div className="flex items-center justify-between gap-2 mb-2">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
              Reports Over Time
            </h3>
            <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
              Report volume over selected window
            </p>
          </div>
          {/* 7D / 30D / 90D segmented pill */}
          <div className="inline-flex p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)]">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.key}
                type="button"
                onClick={() => onRangeChange(opt.key)}
                className={`px-2 py-0.5 text-[10px] font-bold font-mono rounded-md transition-all cursor-pointer border-none ${
                  range === opt.key
                    ? 'bg-[var(--bg-card)] text-[var(--accent-primary-text)] shadow-2xs'
                    : 'bg-transparent text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-auto pt-2">
          <ReportsTrendChart points={summary.reports_over_time || []} />
        </div>
      </div>

      {/* 2. Top Targets by Findings */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col justify-between min-h-[240px]">
        <div className="mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
            Top Targets
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
            Highest cumulative findings
          </p>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-2.5 my-auto">
          {topTargets.length === 0 ? (
            <div className="text-center py-6 text-xs text-[var(--text-muted)]">
              No target metrics yet.
            </div>
          ) : (
            topTargets.map((item, idx) => {
              const pct = Math.max(8, Math.round((item.findings / maxTargetFindings) * 100));
              return (
                <div key={idx} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="font-mono text-[var(--text-primary)] truncate max-w-[190px]">
                      {item.target}
                    </span>
                    <span className="font-mono text-[var(--text-muted)] text-[11px]">
                      {item.findings.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500 transition-all duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* 3. Findings by Severity */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 sm:p-5 shadow-xs flex flex-col justify-between min-h-[240px]">
        <div className="mb-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] m-0">
            By Severity
          </h3>
          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5 m-0">
            Total findings distribution
          </p>
        </div>

        <div className="flex-1 flex flex-col justify-center gap-2 my-auto">
          {SEVERITY_ORDER.map((sev) => {
            const count = sevCounts[sev as keyof typeof sevCounts] || 0;
            const pct = totalFindings > 0 ? Math.round((count / totalFindings) * 100) : 0;
            const cfg = SEVERITY_CFG[sev];

            return (
              <div key={sev} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-1.5">
                    <span
                      className="size-2 rounded-full shrink-0"
                      style={{ backgroundColor: cfg.color }}
                    />
                    <span className="font-bold uppercase text-[10.5px] tracking-wider text-[var(--text-secondary)]">
                      {cfg.label}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-xs">
                    <span className="font-bold text-[var(--text-primary)]">
                      {count.toLocaleString()}
                    </span>
                    <span className="text-[var(--text-muted)] text-[10.5px]">
                      ({pct}%)
                    </span>
                  </div>
                </div>
                <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${pct}%`,
                      backgroundColor: count > 0 ? cfg.color : 'transparent',
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
