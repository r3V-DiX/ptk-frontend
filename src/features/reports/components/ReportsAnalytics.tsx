'use client';

/**
 * src/features/reports/components/ReportsAnalytics.tsx
 *
 * Reports Analytics section (Chunk 8 / Phase 2):
 * 1. Reports Over Time (SVG trend line & area fill with 7d/30d/90d range switch)
 * 2. Top Targets by Findings (Horizontal bar distribution)
 * 3. Findings by Severity (Horizontal 5-severity breakdown with design tokens)
 *
 * Sourced directly from GET /api/v2/reports/summary — zero client aggregation.
 */

import React, { useEffect, useRef, useState } from 'react';
import type { ReportsSummary, ReportsSummaryRange } from '../types';
import { SEVERITY_ORDER, SEVERITY_CFG } from '@/app/dashboard/reports/[id]/report-components';
import { Skeleton } from '@/components/ui/design-system/metrics';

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

function TrendChart({
  points,
}: {
  points: { date: string; count: number }[];
}) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);

  useEffect(() => {
    if (!containerRef.current) return;
    setWidth(containerRef.current.clientWidth);
    const ro = new ResizeObserver((entries) => {
      if (entries[0]) setWidth(entries[0].contentRect.width);
    });
    ro.observe(containerRef.current);
    return () => ro.disconnect();
  }, []);

  if (width === 0) {
    return <div ref={containerRef} className="w-full h-36" />;
  }

  const P = { top: 12, right: 12, bottom: 24, left: 28 };
  const H = 140;
  const W = width;
  const innerW = Math.max(10, W - P.left - P.right);
  const innerH = Math.max(10, H - P.top - P.bottom);

  const data = points && points.length > 0 ? points : [];
  const maxCount = Math.max(...data.map((d) => d.count), 1);
  // Round up yMax to clean steps
  const yMax = maxCount <= 4 ? 4 : Math.ceil(maxCount / 4) * 4;

  const xPos = (i: number) =>
    data.length <= 1 ? P.left + innerW / 2 : P.left + (i / (data.length - 1)) * innerW;
  const yPos = (v: number) => P.top + innerH - (v / yMax) * innerH;

  const pts = data.map((d, i) => `${xPos(i)},${yPos(d.count)}`);
  const maxLabels = width < 480 ? 4 : 7;
  const step = Math.max(1, Math.ceil(data.length / maxLabels));

  return (
    <div ref={containerRef} className="w-full overflow-hidden">
      <svg width={W} height={H} className="block overflow-visible">
        <defs>
          <linearGradient id="reports-trend-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="var(--accent-primary)" stopOpacity="0.18" />
            <stop offset="100%" stopColor="var(--accent-primary)" stopOpacity="0.01" />
          </linearGradient>
        </defs>

        {/* Y Grid Lines */}
        {[0, Math.round(yMax / 2), yMax].map((v, i) => {
          const y = yPos(v);
          return (
            <g key={i}>
              <line
                x1={P.left}
                y1={y}
                x2={W - P.right}
                y2={y}
                stroke="var(--border-subtle)"
                strokeWidth="0.8"
                strokeDasharray={v === 0 ? 'none' : '3 4'}
              />
              <text
                x={P.left - 6}
                y={y + 3.5}
                textAnchor="end"
                fontSize="9.5"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
              >
                {v}
              </text>
            </g>
          );
        })}

        {/* Area fill and Line */}
        {data.length > 1 && (
          <>
            <path
              d={`M ${pts.join(' L ')} L ${xPos(data.length - 1)},${P.top + innerH} L ${xPos(0)},${P.top + innerH} Z`}
              fill="url(#reports-trend-grad)"
            />
            <path
              d={`M ${pts.join(' L ')}`}
              fill="none"
              stroke="var(--accent-primary)"
              strokeWidth="1.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </>
        )}

        {/* Data points */}
        {data.map((d, i) => {
          const cx = xPos(i);
          const cy = yPos(d.count);
          const dateLabel = new Date(d.date).toLocaleDateString('en-US', {
            month: 'short',
            day: 'numeric',
          });
          return (
            <g key={i} className="group cursor-pointer">
              <title>{`${dateLabel}: ${d.count} report${d.count === 1 ? '' : 's'}`}</title>
              <circle
                cx={cx}
                cy={cy}
                r="3"
                fill="var(--bg-card)"
                stroke="var(--accent-primary)"
                strokeWidth="1.5"
              />
              <circle cx={cx} cy={cy} r="1.2" fill="var(--accent-primary)" />
            </g>
          );
        })}

        {/* X Axis Labels */}
        {data
          .filter((_, i) => i % step === 0 || i === data.length - 1)
          .map((d, idx) => {
            const origIdx = data.indexOf(d);
            const dateLabel = new Date(d.date).toLocaleDateString('en-US', {
              month: 'short',
              day: 'numeric',
            });
            return (
              <text
                key={idx}
                x={xPos(origIdx)}
                y={H - 4}
                textAnchor="middle"
                fontSize="9.5"
                fill="var(--text-muted)"
                fontFamily="var(--font-mono)"
              >
                {dateLabel}
              </text>
            );
          })}
      </svg>
    </div>
  );
}

export function ReportsAnalytics({
  summary,
  isLoading,
  range,
  onRangeChange,
}: ReportsAnalyticsProps) {
  if (isLoading || !summary) {
    return (
      <div className="space-y-3">
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div className="flex items-center justify-between mb-3">
            <Skeleton width={130} height={13} />
            <Skeleton width={120} height={24} radius={6} />
          </div>
          <Skeleton width="100%" height={130} radius={10} />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
            <div className="mb-3">
              <Skeleton width={140} height={13} />
            </div>
            <div className="space-y-2.5">
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton key={i} width="100%" height={20} radius={6} />
              ))}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
            <div className="mb-3">
              <Skeleton width={140} height={13} />
            </div>
            <div className="space-y-2.5">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} width="100%" height={20} radius={6} />
              ))}
            </div>
          </div>
        </div>
      </div>
    );
  }

  const trendPoints = summary.reports_over_time ?? [];
  const topTargets = summary.top_targets ?? [];
  const maxTargetFindings = Math.max(...topTargets.map((t) => t.findings), 1);
  const totalFindings = summary.total_findings || 1;

  return (
    <div className="space-y-3">
      {/* ── 1. Reports Over Time (Full-Width) ────────────────────────────── */}
      <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2.5 mb-1.5 border-b border-[var(--border-subtle)]">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Reports Over Time
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 m-0">
              Generated report volume over the selected observation window.
            </p>
          </div>

          {/* Range Selector */}
          <div className="flex items-center gap-1 p-0.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-default)] self-start sm:self-auto shadow-2xs">
            {RANGE_OPTIONS.map((opt) => {
              const active = range === opt.key;
              return (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => onRangeChange(opt.key)}
                  className={`h-5.5 px-2 rounded text-[10px] font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--bg-card)] text-[var(--accent-primary)] font-bold shadow-2xs'
                      : 'text-[var(--text-muted)] hover:text-[var(--text-primary)]'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {trendPoints.length === 0 ? (
          <div className="py-8 text-center text-xs text-[var(--text-muted)]">
            No report activity recorded in this period.
          </div>
        ) : (
          <TrendChart points={trendPoints} />
        )}
      </div>

      {/* ── 2. Top Targets & Severity Breakdown (2-Column Grid) ─────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 items-start">
        {/* Top Targets by Findings */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Top Targets by Findings
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-3 m-0">
              Targets with the highest cumulative reported issues.
            </p>

            {topTargets.length === 0 ? (
              <div className="py-6 text-center text-xs text-[var(--text-muted)]">
                No target finding metrics recorded yet.
              </div>
            ) : (
              <div className="space-y-2">
                {topTargets.map((item, idx) => {
                  const pct = Math.max(4, Math.round((item.findings / maxTargetFindings) * 100));
                  return (
                    <div key={idx} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-[var(--text-primary)] truncate max-w-[240px]">
                          {item.target}
                        </span>
                        <span className="font-mono text-[var(--text-secondary)] font-bold text-[11px]">
                          {item.findings.toLocaleString()}
                        </span>
                      </div>
                      <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[var(--accent-primary)] transition-all duration-500"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Findings by Severity */}
        <div className="rounded-2xl border border-[var(--border-default)] bg-[var(--bg-card)] p-4 shadow-xs">
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] m-0">
              Findings by Severity
            </h3>
            <p className="text-[11px] text-[var(--text-muted)] mt-0.5 mb-3 m-0">
              Total security findings across all generated reports.
            </p>

            <div className="space-y-2">
              {SEVERITY_ORDER.map((sev) => {
                const count = summary.severity[sev] ?? 0;
                const cfg = SEVERITY_CFG[sev];
                const pct = Math.round((count / totalFindings) * 100);
                const barWidth = count === 0 ? 0 : Math.max(3, pct);

                return (
                  <div key={sev} className="space-y-1">
                    <div className="flex items-center justify-between text-xs font-medium">
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: cfg.color }}
                        />
                        <span className="text-[var(--text-secondary)]">{cfg.label}</span>
                      </div>
                      <div className="font-mono text-xs font-bold" style={{ color: cfg.color }}>
                        {count.toLocaleString()}
                        <span className="text-[10px] text-[var(--text-muted)] font-normal ml-1.5">
                          ({pct}%)
                        </span>
                      </div>
                    </div>
                    <div className="w-full h-1.5 rounded-full bg-[var(--bg-elevated)] overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-500"
                        style={{ width: `${barWidth}%`, backgroundColor: cfg.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
